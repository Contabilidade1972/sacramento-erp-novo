// POST /api/dctfweb  { operacao, empresa_id, competencia 'AAAA-MM', categoria (40 mensal | 41 13º), confirmar_custo, numero_recibo?, data_acolhimento? }
// DCTFWeb da Receita pelo Integra Contador, com as credenciais do escritorio de quem esta logado.
// operacoes: recibo | completa | guia | guia_andamento | previa (resumo da declaracao em andamento) | transmitir
// transmitir: busca o XML da declaracao em andamento, assina com o certificado do autor do pedido
// (e-CPF do procurador, se houver; senao o e-CNPJ do escritorio) e entrega. Depois busca o recibo.
// Quem pode: quem lanca o fiscal da empresa (contab_pode). O CNPJ vem do cadastro, nunca do navegador.
const B = require('./_banco');
const I = require('./_integra');
const C = require('./_integra_conta');
const D = require('./_dctfweb');

function resp(res, code, obj) { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(obj)); }
function lerCorpo(req) {
  return new Promise(function (resolve, reject) {
    if (req.body && typeof req.body === 'object') return resolve(req.body);
    let s = ''; req.on('data', function (d) { s += d; if (s.length > 100000) { reject(new Error('Corpo grande demais.')); req.destroy(); } });
    req.on('end', function () { try { resolve(s ? JSON.parse(s) : {}); } catch (e) { reject(new Error('Pedido inválido.')); } });
    req.on('error', reject);
  });
}
const soDig = function (s) { return String(s == null ? '' : s).replace(/\D/g, ''); };
async function rpcUsuario(token, fn, args) { return B.sbFetch('/rest/v1/rpc/' + fn, { method: 'POST', token: token, body: args || {} }); }
function msgsDe(j) { return (j && Array.isArray(j.mensagens)) ? j.mensagens.map(function (m) { return { codigo: m.codigo, texto: m.texto }; }) : []; }
// Custo de cada operacao da tela (a transmissao faz duas chamadas: XML + entrega)
const CUSTO = { recibo: 0.24, completa: 0.24, guia: 0.32, guia_andamento: 0.32, previa: 0.24, transmitir: 0.64 };

module.exports = async function (req, res) {
  try {
    if (req.method !== 'POST') return resp(res, 405, { ok: false, erro: 'Use POST.' });
    const auth = String(req.headers.authorization || '');
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    if (!token) return resp(res, 401, { ok: false, erro: 'Faça login novamente.' });
    const b = await lerCorpo(req);
    if (!CUSTO[b.operacao]) return resp(res, 400, { ok: false, erro: 'Operação desconhecida.' });
    const empresa = parseInt(b.empresa_id, 10);
    const comp = String(b.competencia || '');
    const categoria = Number(b.categoria || 40);
    if (!empresa || !/^\d{4}-\d{2}$/.test(comp) || !D.CATEGORIAS[categoria]) return resp(res, 400, { ok: false, erro: 'Empresa, mês ou tipo de declaração inválido.' });

    // 1) permissao
    if ((await rpcUsuario(token, 'contab_pode', { p_cliente: empresa })) !== true) return resp(res, 403, { ok: false, erro: 'Somente a contabilidade responsável por esta empresa pode usar a DCTFWeb.' });
    let escritorio = parseInt(await rpcUsuario(token, 'app_cliente_id', {}), 10);
    // Master: usa as credenciais do escritorio que atende a empresa
    if ((await rpcUsuario(token, 'app_is_master', {})) === true) escritorio = (await C.escritorioDaEmpresa(empresa)) || escritorio;
    if (!escritorio) return resp(res, 403, { ok: false, erro: 'Não consegui identificar o seu escritório.' });
    const email = await B.emailDoToken(token);

    // 2) CNPJ da empresa pelo cadastro
    const emps = await B.sbFetch('/rest/v1/clientes_contratantes?id=eq.' + empresa + '&select=cnpj,cnpj_cpf', { service: true });
    const cnpj = soDig((emps && emps[0] && (emps[0].cnpj_cpf || emps[0].cnpj)) || '');
    if (cnpj.length !== 14) return resp(res, 400, { ok: false, erro: 'A empresa não tem CNPJ válido no cadastro.' });

    // 3) credenciais do escritorio
    const cfg = await C.carregarConfig(escritorio);
    if (!cfg) return resp(res, 400, { ok: false, erro: 'O seu escritório ainda não cadastrou as credenciais do Integra Contador (tela Integração com a Receita).' });
    if (b.confirmar_custo !== true) return resp(res, 200, { ok: false, precisa_confirmar: true, custo_estimado: CUSTO[b.operacao], erro: 'Esta operação é cobrada pelo Serpro. Confirme para continuar.' });
    let cred; try { cred = C.abrirCred(cfg); } catch (e) { return resp(res, 500, { ok: false, erro: 'Não consegui abrir as credenciais guardadas. Cadastre-as de novo.' }); }

    const chave = 'c' + escritorio;
    const proc = C.abrirProcurador(cfg);
    const contr = proc ? { cnpj: cfg.cnpj_contratante, nome: await C.nomeContratante(escritorio) } : null;
    let tk = await I.tokenDe(chave, cred, false);
    async function pedir(op, dados) {
      const pedido = { contratante: cfg.cnpj_contratante, contribuinte: cnpj, idSistema: 'DCTFWEB', idServico: op.servico, versao: '1.0', dados: dados };
      if (proc) { pedido.autor = proc.cpf; pedido.autorTipo = 1; pedido.procuradorToken = await I.tokenProcurador('p' + escritorio, tk, contr, proc, false); }
      let r = await I.chamar(tk, op.metodo, pedido);
      if (r.status === 401) {
        tk = await I.tokenDe(chave, cred, true);
        if (proc) pedido.procuradorToken = await I.tokenProcurador('p' + escritorio, tk, contr, proc, true);
        r = await I.chamar(tk, op.metodo, pedido);
      }
      const ok = r.status >= 200 && r.status < 300;
      const msgs = msgsDe(r.json);
      const txt = msgs.map(function (m) { return m.texto; }).join(' ');
      await C.registrarUso(escritorio, { contribuinte: cnpj, sistema: 'DCTFWEB', servico: op.servico, custo: ok ? op.custo : 0, ok: ok, status: r.status, mensagem: txt || null, por: email });
      return { ok: ok, status: r.status, msgs: msgs, txt: txt, dados: D.lerDados(r.json) };
    }
    async function guardar(reg) {
      try {
        const ins = await B.sbFetch('/rest/v1/dctfweb_registros', { method: 'POST', service: true, prefer: 'return=representation', body: Object.assign({ cliente_id: empresa, competencia: comp, categoria: categoria, escritorio_id: escritorio, criado_por: email }, reg) });
        return ins && ins[0] ? ins[0].id : null;
      } catch (e) { return null; }
    }
    function falha(r, oQue) {
      return resp(res, 200, { ok: false, status: r.status, mensagens: r.msgs, erro: r.txt || (oQue + ': a Receita respondeu ' + r.status + '.') });
    }

    const extra = { numeroReciboEntrega: b.numero_recibo || null, dataAcolhimento: b.data_acolhimento || null };
    let r;
    try {
      if (b.operacao === 'recibo' || b.operacao === 'completa') {
        r = await pedir(D.OPS[b.operacao], D.dadosDe(categoria, comp, { numeroReciboEntrega: extra.numeroReciboEntrega }));
        if (!r.ok || !r.dados.PDFByteArrayBase64) { if (r.ok) r.txt = r.txt || 'Nenhuma declaração entregue encontrada para este mês.'; await guardar({ operacao: b.operacao, ok: false, mensagens: r.msgs }); return falha(r, 'Consulta'); }
        const id = await guardar({ operacao: b.operacao, ok: true, mensagens: r.msgs, pdf: r.dados.PDFByteArrayBase64, numero_recibo: extra.numeroReciboEntrega ? String(extra.numeroReciboEntrega) : null });
        return resp(res, 200, { ok: true, mensagens: r.msgs, pdf: r.dados.PDFByteArrayBase64, registro_id: id });
      }
      if (b.operacao === 'guia' || b.operacao === 'guia_andamento') {
        const ex = b.operacao === 'guia' ? extra : { dataAcolhimento: extra.dataAcolhimento };
        r = await pedir(D.OPS[b.operacao], D.dadosDe(categoria, comp, ex));
        if (!r.ok || !r.dados.PDFByteArrayBase64) { if (r.ok) r.txt = r.txt || 'A Receita não devolveu a guia.'; await guardar({ operacao: b.operacao, ok: false, mensagens: r.msgs }); return falha(r, 'Guia'); }
        const id = await guardar({ operacao: b.operacao, ok: true, mensagens: r.msgs, pdf: r.dados.PDFByteArrayBase64 });
        return resp(res, 200, { ok: true, mensagens: r.msgs, pdf: r.dados.PDFByteArrayBase64, registro_id: id });
      }
      // previa e transmitir: XML da declaracao em andamento
      r = await pedir(D.OPS.xml, D.dadosDe(categoria, comp));
      const xmlB64 = r.dados.XMLStringBase64;
      if (!r.ok || !xmlB64) { if (r.ok) r.txt = r.txt || 'Não há declaração em andamento para este mês.'; await guardar({ operacao: b.operacao, ok: false, mensagens: r.msgs }); return falha(r, 'XML'); }
      const xml = Buffer.from(xmlB64, 'base64').toString('utf8');
      const resumo = D.resumoXml(xml);
      if (resumo.contribuinte == null && !/ConteudoDeclaracao/.test(xml)) return resp(res, 200, { ok: false, erro: 'A Receita devolveu um XML que não reconheço.' });
      if (b.operacao === 'previa') return resp(res, 200, { ok: true, mensagens: r.msgs, resumo: resumo, autor: proc ? 'procurador' : 'escritório' });

      // assinatura: certificado do autor do pedido
      let ch;
      if (proc) ch = { keyPem: proc.keyPem, certPem: proc.certPem };
      else { const N = require('./_nfse_nacional'); ch = N.abrirPfx(cred.pfx, cred.pfx_senha); }
      let assinado;
      try { assinado = D.assinarDeclaracao(xml, ch.keyPem, ch.certPem); }
      catch (e) { return resp(res, 200, { ok: false, erro: 'Não consegui assinar a declaração: ' + B.msgSegura(e) }); }
      const t = await pedir(D.OPS.transmitir, D.dadosDe(categoria, comp, { xmlAssinadoBase64: Buffer.from(assinado, 'utf8').toString('base64') }));
      if (!t.ok) { await guardar({ operacao: 'transmitir', ok: false, mensagens: t.msgs }); return falha(t, 'Transmissão'); }
      const td = t.dados; const recibo = soDig((td && typeof td === 'object') ? (td.NumeroRecibo || td.numeroRecibo || td.texto || '') : td) || null;
      // recibo em PDF (uma consulta a mais; se falhar, a entrega continua valendo)
      let pdf = null;
      try { const rr = await pedir(D.OPS.recibo, D.dadosDe(categoria, comp, recibo ? { numeroReciboEntrega: recibo } : {})); if (rr.ok) pdf = rr.dados.PDFByteArrayBase64 || null; } catch (e) { pdf = null; }
      const id = await guardar({ operacao: 'transmitir', ok: true, mensagens: t.msgs, numero_recibo: recibo, pdf: pdf, transmitida_em: new Date().toISOString() });
      return resp(res, 200, { ok: true, mensagens: t.msgs, numero_recibo: recibo, pdf: pdf, registro_id: id });
    } catch (e) {
      const m = B.msgSegura(e);
      await C.registrarUso(escritorio, { contribuinte: cnpj, sistema: 'DCTFWEB', servico: b.operacao, custo: 0, ok: false, mensagem: m, por: email });
      return resp(res, 200, { ok: false, erro: m });
    }
  } catch (e) {
    return resp(res, 500, { ok: false, erro: B.msgSegura(e) });
  }
};

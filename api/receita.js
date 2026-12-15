// POST /api/receita — Monitor da Receita (Integra Contador), sempre em nome do escritório que atende a empresa.
//  { operacao: 'caixa_lista', empresa_id, status: 0|1|2 (todas|lidas|não lidas), ponteiro? }  -> lista da Caixa Postal (NÃO dá ciência)
//  { operacao: 'caixa_ler', empresa_id, isn, ciente: true }                                    -> abre a mensagem (DÁ CIÊNCIA: Decreto 70.235/1972, art. 23, § 2º, III)
//  { operacao: 'sitfis', empresa_id, protocolo? }                                              -> relatório de Situação Fiscal (PDF)
// Quem pode: quem lança o fiscal da empresa (contab_pode). O CNPJ vem do cadastro. Toda consulta paga pede confirmar_custo.
const B = require('./_banco');
const I = require('./_integra');
const C = require('./_integra_conta');

const OPS = {
  caixa_lista: { sistema: 'CAIXAPOSTAL', servico: 'MSGCONTRIBUINTE61', metodo: 'Consultar', versao: '1.0', custo: 0.24 },
  caixa_ler:   { sistema: 'CAIXAPOSTAL', servico: 'MSGDETALHAMENTO62', metodo: 'Consultar', versao: '1.0', custo: 0.24 },
  sitfis_apoiar: { sistema: 'SITFIS', servico: 'SOLICITARPROTOCOLO91', metodo: 'Apoiar', versao: '2.0', custo: 0.24 },
  sitfis_emitir: { sistema: 'SITFIS', servico: 'RELATORIOSITFIS92', metodo: 'Emitir', versao: '2.0', custo: 0.24 }
};
const CUSTO = { caixa_lista: 0.24, caixa_ler: 0.24, sitfis: 0.48 };

function resp(res, code, obj) { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(obj)); }
function lerCorpo(req) {
  return new Promise(function (resolve, reject) {
    if (req.body && typeof req.body === 'object') return resolve(req.body);
    let s = ''; req.on('data', function (d) { s += d; if (s.length > 20000) { reject(new Error('Corpo grande demais.')); req.destroy(); } });
    req.on('end', function () { try { resolve(s ? JSON.parse(s) : {}); } catch (e) { reject(new Error('Pedido inválido.')); } });
    req.on('error', reject);
  });
}
const soDig = function (s) { return String(s == null ? '' : s).replace(/\D/g, ''); };
const espera = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
async function rpcUsuario(token, fn, args) { return B.sbFetch('/rest/v1/rpc/' + fn, { method: 'POST', token: token, body: args || {} }); }
function lerDados(j) { if (!j || j.dados == null || j.dados === '') return {}; if (typeof j.dados === 'object') return j.dados; try { return JSON.parse(j.dados); } catch (e) { return {}; } }
function etagValor(h, chave) { const et = String((h && (h.etag || h.ETag)) || '').replace(/"/g, ''); const i = et.indexOf(chave + ':'); return i >= 0 ? et.slice(i + chave.length + 1) : null; }

module.exports = async function (req, res) {
  try {
    if (req.method !== 'POST') return resp(res, 405, { ok: false, erro: 'Use POST.' });
    const auth = String(req.headers.authorization || '');
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    if (!token) return resp(res, 401, { ok: false, erro: 'Faça login novamente.' });
    const b = await lerCorpo(req);
    const empresa = parseInt(b.empresa_id, 10);
    if (!empresa || !CUSTO[b.operacao]) return resp(res, 400, { ok: false, erro: 'Pedido inválido.' });
    if (b.operacao === 'caixa_ler' && b.ciente !== true) return resp(res, 400, { ok: false, erro: 'Abrir a mensagem dá ciência da intimação. Confirme a ciência para continuar.' });

    if ((await rpcUsuario(token, 'contab_pode', { p_cliente: empresa })) !== true) return resp(res, 403, { ok: false, erro: 'Somente a contabilidade responsável por esta empresa pode consultar a Receita por ela.' });
    let escritorio = parseInt(await rpcUsuario(token, 'app_cliente_id', {}), 10);
    if ((await rpcUsuario(token, 'app_is_master', {})) === true) escritorio = (await C.escritorioDaEmpresa(empresa)) || escritorio;
    if (!escritorio) return resp(res, 403, { ok: false, erro: 'Não consegui identificar o seu escritório.' });
    const email = await B.emailDoToken(token);
    const emps = await B.sbFetch('/rest/v1/clientes_contratantes?id=eq.' + empresa + '&select=cnpj,cnpj_cpf', { service: true });
    const cnpj = soDig((emps && emps[0] && (emps[0].cnpj_cpf || emps[0].cnpj)) || '');
    if (cnpj.length !== 14) return resp(res, 400, { ok: false, erro: 'A empresa não tem CNPJ válido no cadastro.' });
    const cfg = await C.carregarConfig(escritorio);
    if (!cfg) return resp(res, 400, { ok: false, erro: 'O escritório ainda não cadastrou as credenciais do Integra Contador (tela Integração com a Receita).' });
    if (b.confirmar_custo !== true) return resp(res, 200, { ok: false, precisa_confirmar: true, custo_estimado: CUSTO[b.operacao], erro: 'Esta consulta é cobrada pelo Serpro. Confirme para continuar.' });
    let cred; try { cred = C.abrirCred(cfg); } catch (e) { return resp(res, 500, { ok: false, erro: 'Não consegui abrir as credenciais guardadas. Cadastre-as de novo.' }); }

    const chave = 'c' + escritorio;
    const proc = C.abrirProcurador(cfg);
    const contr = proc ? { cnpj: cfg.cnpj_contratante, nome: await C.nomeContratante(escritorio) } : null;
    let tk = await I.tokenDe(chave, cred, false);
    async function pedir(op, dados) {
      const pedido = { contratante: cfg.cnpj_contratante, contribuinte: cnpj, idSistema: op.sistema, idServico: op.servico, versao: op.versao, dados: dados };
      if (proc) { pedido.autor = proc.cpf; pedido.autorTipo = 1; pedido.procuradorToken = await I.tokenProcurador('p' + escritorio, tk, contr, proc, false); }
      let r = await I.chamar(tk, op.metodo, pedido);
      if (r.status === 401) { tk = await I.tokenDe(chave, cred, true); if (proc) pedido.procuradorToken = await I.tokenProcurador('p' + escritorio, tk, contr, proc, true); r = await I.chamar(tk, op.metodo, pedido); }
      const ok = r.status >= 200 && r.status < 400;
      const msgs = (r.json && Array.isArray(r.json.mensagens)) ? r.json.mensagens.map(function (m) { return { codigo: m.codigo, texto: m.texto }; }) : [];
      const txt = msgs.map(function (m) { return m.texto; }).join(' ');
      await C.registrarUso(escritorio, { contribuinte: cnpj, sistema: op.sistema, servico: op.servico, custo: ok ? op.custo : 0, ok: ok, status: r.status, mensagem: txt || null, por: email });
      return { ok: ok, status: r.status, headers: r.headers || {}, msgs: msgs, txt: txt, dados: lerDados(r.json) };
    }
    async function guardar(reg) {
      try { const ins = await B.sbFetch('/rest/v1/receita_monitor', { method: 'POST', service: true, prefer: 'return=representation', body: Object.assign({ cliente_id: empresa, escritorio_id: escritorio, criado_por: email }, reg) }); return ins && ins[0] ? ins[0].id : null; }
      catch (e) { return null; }
    }

    try {
      if (b.operacao === 'caixa_lista') {
        const st = [0, 1, 2].indexOf(Number(b.status)) >= 0 ? Number(b.status) : 0;
        const dados = { statusLeitura: String(st), indicadorPagina: b.ponteiro ? '1' : '0' };
        if (b.ponteiro) dados.ponteiroPagina = String(b.ponteiro).replace(/\D/g, '').slice(0, 24);
        const r = await pedir(OPS.caixa_lista, dados);
        const d = r.dados || {}; const cont = Array.isArray(d.conteudo) ? d.conteudo[0] || {} : d;
        const semMsg = /CAIXAPOSTAL-02/.test(JSON.stringify(r.msgs)) || String(d.codigo) === '02';
        if (!r.ok && !semMsg) return resp(res, 200, { ok: false, erro: r.txt || ('A Receita respondeu ' + r.status) });
        const lista = (cont.listaMensagens || []).map(function (m) {
          const ass = String(m.assuntoModelo || '').replace('++VARIAVEL++', m.valorParametroAssunto || '');
          return { isn: m.isn, controle: m.numeroControle, envio: m.dataEnvio, assunto: ass, lida: String(m.indicadorLeitura) === '1', ciencia: m.dataCiencia || null,
            validade: m.dataValidade || null, relevante: String(m.relevancia) === '2', origem: m.descricaoOrigem || '' };
        });
        const resumo = { status: st, total: lista.length, naoLidas: lista.filter(function (m) { return !m.lida; }).length, relevantes: lista.filter(function (m) { return m.relevante && !m.lida; }).length,
          ultimaPagina: cont.indicadorUltimaPagina !== 'N', proximo: cont.ponteiroProximaPagina || null };
        await guardar({ tipo: 'caixa', ok: true, dados: { resumo: resumo, lista: lista } });
        return resp(res, 200, Object.assign({ ok: true, lista: lista }, resumo));
      }
      if (b.operacao === 'caixa_ler') {
        const isn = String(b.isn || '').replace(/\D/g, ''); if (!isn) return resp(res, 400, { ok: false, erro: 'Mensagem não informada.' });
        const r = await pedir(OPS.caixa_ler, { isn: isn });
        if (!r.ok) return resp(res, 200, { ok: false, erro: r.txt || ('A Receita respondeu ' + r.status) });
        const m = (Array.isArray(r.dados.conteudo) ? r.dados.conteudo[0] : r.dados) || {};
        const msg = { isn: isn, assunto: String(m.assuntoModelo || '').replace('++VARIAVEL++', m.valorParametroAssunto || ''), envio: m.dataEnvio, ciencia: m.dataCiencia, controle: m.numeroControle,
          corpo: String(m.corpoModelo || '').replace(/\+\+(\d+)\+\+/g, function (x, n) { const v = Array.isArray(m.variaveis) ? m.variaveis[Number(n) - 1] : null; return v == null ? '' : String(v); }) };
        await guardar({ tipo: 'caixa_msg', ok: true, dados: msg });
        return resp(res, 200, { ok: true, mensagem: msg });
      }
      // sitfis: protocolo (ou o que o cliente já tem) e emissão, esperando o tempo pedido pela Receita (até ~40 s)
      let protocolo = b.protocolo ? String(b.protocolo) : null;
      let inicio = Date.now();
      if (!protocolo) {
        const a = await pedir(OPS.sitfis_apoiar, '');
        protocolo = (a.dados && a.dados.protocoloRelatorio) || etagValor(a.headers, 'protocoloRelatorio');
        if (!protocolo) return resp(res, 200, { ok: false, erro: a.txt || ('A Receita não devolveu o protocolo (' + a.status + ').') });
        const te = Number((a.dados && a.dados.tempoEspera) || 0); if (te > 0) await espera(Math.min(te, 15000));
      }
      for (let i = 0; i < 6 && Date.now() - inicio < 40000; i++) {
        const e = await pedir(OPS.sitfis_emitir, { protocoloRelatorio: protocolo });
        if (e.status === 200 && e.dados && e.dados.pdf) {
          const id = await guardar({ tipo: 'sitfis', ok: true, pdf: e.dados.pdf, dados: { mensagens: e.msgs } });
          return resp(res, 200, { ok: true, pdf: e.dados.pdf, registro_id: id });
        }
        if (e.status === 202 || e.status === 204 || e.status === 304) {
          const te = Number((e.dados && e.dados.tempoEspera) || etagValor(e.headers, 'tempoEspera') || 4000);
          await espera(Math.min(Math.max(te, 1000), 12000)); continue;
        }
        return resp(res, 200, { ok: false, erro: e.txt || ('A Receita respondeu ' + e.status) });
      }
      return resp(res, 200, { ok: false, em_processamento: true, protocolo: protocolo, erro: 'A Receita ainda está preparando o relatório. Clique de novo em alguns instantes (o pedido já feito é aproveitado).' });
    } catch (e) {
      return resp(res, 200, { ok: false, erro: B.msgSegura(e) });
    }
  } catch (e) {
    return resp(res, 500, { ok: false, erro: B.msgSegura(e) });
  }
};

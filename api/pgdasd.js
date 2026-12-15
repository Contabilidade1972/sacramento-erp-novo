// POST /api/pgdasd  { operacao: 'calcular' | 'transmitir' | 'gerar_das' | 'ultima', empresa_id, competencia, declaracao?, confirmar_custo? }
// Fala com o PGDAS-D da Receita pelo Integra Contador, usando as credenciais do escritorio de quem esta logado.
// - calcular: a Receita calcula os valores devidos SEM transmitir (indicadorTransmissao = false).
// - transmitir: entrega a declaracao, comparando os valores com os informados (diferenca de 1 centavo bloqueia).
// - gerar_das: gera o DAS (PDF) de uma declaracao ja transmitida.
// - ultima: busca a ultima declaracao e o recibo do mes.
// - historico_ano: busca a declaracao de dezembro do ano (ou a do ultimo mes declarado nele) para trazer o historico de receitas.
// Quem pode: quem tem permissao de lancar o fiscal da empresa (contab_pode). O CNPJ vem do cadastro, nunca do navegador.
const B = require('./_banco');
const I = require('./_integra');
const C = require('./_integra_conta');
const S = require('../erp-simples.js');

// Custos da faixa 1 da tabela do Serpro (estimativa exibida antes de confirmar)
const OPS = {
  calcular:   { metodo: 'Declarar', servico: 'TRANSDECLARACAO11', custo: 0.40 },
  transmitir: { metodo: 'Declarar', servico: 'TRANSDECLARACAO11', custo: 0.40 },
  gerar_das:  { metodo: 'Emitir', servico: 'GERARDAS12', custo: 0.32 },
  ultima:     { metodo: 'Consultar', servico: 'CONSULTIMADECREC14', custo: 0.24 },
  // historico do ano: ultima declaracao de dezembro (ou do ultimo mes declarado no ano), para ler as receitas do PDF
  historico_ano: { metodo: 'Consultar', servico: 'CONSULTIMADECREC14', custo: 0.24 }
};
const INDICE = { metodo: 'Consultar', servico: 'CONSDECLARACAO13', custo: 0.24 };

function resp(res, code, obj) { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(obj)); }
function lerCorpo(req) {
  return new Promise(function (resolve, reject) {
    if (req.body && typeof req.body === 'object') return resolve(req.body);
    let s = ''; req.on('data', function (d) { s += d; if (s.length > 400000) { reject(new Error('Corpo grande demais.')); req.destroy(); } });
    req.on('end', function () { try { resolve(s ? JSON.parse(s) : {}); } catch (e) { reject(new Error('Pedido inválido.')); } });
    req.on('error', reject);
  });
}
const soDig = function (s) { return String(s == null ? '' : s).replace(/\D/g, ''); };
function lerDados(j) { if (!j || j.dados == null) return null; if (typeof j.dados === 'object') return j.dados; try { return JSON.parse(j.dados); } catch (e) { return null; } }
function dataDe(aaaammdd) { const s = soDig(aaaammdd); return s.length >= 8 ? s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6, 8) : null; }
function dataHoraDe(s) { s = soDig(s); return s.length >= 14 ? s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6, 8) + 'T' + s.slice(8, 10) + ':' + s.slice(10, 12) + ':' + s.slice(12, 14) + '-03:00' : null; }
function valoresObj(lista) { return S.valoresDaReceita(lista); }

async function rpcUsuario(token, fn, args) { return B.sbFetch('/rest/v1/rpc/' + fn, { method: 'POST', token: token, body: args || {} }); }

module.exports = async function (req, res) {
  try {
    if (req.method !== 'POST') return resp(res, 405, { ok: false, erro: 'Use POST.' });
    const auth = String(req.headers.authorization || '');
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    if (!token) return resp(res, 401, { ok: false, erro: 'Faça login novamente.' });
    const b = await lerCorpo(req);
    const op = OPS[b.operacao];
    if (!op) return resp(res, 400, { ok: false, erro: 'Operação desconhecida.' });
    const empresa = parseInt(b.empresa_id, 10);
    const comp = String(b.competencia || '');
    if (!empresa || !/^\d{4}-\d{2}$/.test(comp)) return resp(res, 400, { ok: false, erro: 'Empresa ou mês inválido.' });

    // 1) permissão: só quem lança o fiscal desta empresa
    if ((await rpcUsuario(token, 'contab_pode', { p_cliente: empresa })) !== true) return resp(res, 403, { ok: false, erro: 'Somente a contabilidade responsável por esta empresa pode usar o PGDAS-D.' });
    let escritorio = parseInt(await rpcUsuario(token, 'app_cliente_id', {}), 10);
    // Master: usa as credenciais do escritorio que atende a empresa
    if ((await rpcUsuario(token, 'app_is_master', {})) === true) escritorio = (await C.escritorioDaEmpresa(empresa)) || escritorio;
    if (!escritorio) return resp(res, 403, { ok: false, erro: 'Não consegui identificar o seu escritório.' });
    const email = await B.emailDoToken(token);

    // 2) CNPJ da empresa pelo cadastro
    const emps = await B.sbFetch('/rest/v1/clientes_contratantes?id=eq.' + empresa + '&select=cnpj,cnpj_cpf', { service: true });
    const cnpj = soDig((emps && emps[0] && (emps[0].cnpj_cpf || emps[0].cnpj)) || '');
    if (cnpj.length !== 14) return resp(res, 400, { ok: false, erro: 'A empresa não tem CNPJ válido no cadastro.' });

    // 3) credenciais do escritório
    const cfg = await C.carregarConfig(escritorio);
    if (!cfg) return resp(res, 400, { ok: false, erro: 'O seu escritório ainda não cadastrou as credenciais do Integra Contador (tela Integração com a Receita).' });
    if (b.confirmar_custo !== true) return resp(res, 200, { ok: false, precisa_confirmar: true, custo_estimado: b.operacao === 'historico_ano' ? 0.72 : op.custo, erro: 'Esta operação é cobrada pelo Serpro (estimativa R$ ' + op.custo.toFixed(2).replace('.', ',') + '). Confirme para continuar.' });
    let cred; try { cred = C.abrirCred(cfg); } catch (e) { return resp(res, 500, { ok: false, erro: 'Não consegui abrir as credenciais guardadas. Cadastre-as de novo.' }); }

    // 3b) historico do ano: ate 2 consultas (dezembro; se nao houver, o indice do ano e o ultimo mes declarado)
    if (b.operacao === 'historico_ano') {
      const ano = comp.slice(0, 4);
      const chaveH = 'c' + escritorio;
      const procH = C.abrirProcurador(cfg);
      const contrH = procH ? { cnpj: cfg.cnpj_contratante, nome: await C.nomeContratante(escritorio) } : null;
      let tkH = await I.tokenDe(chaveH, cred, false);
      async function pedir(o, dados) {
        const pedido = { contratante: cfg.cnpj_contratante, contribuinte: cnpj, idSistema: 'PGDASD', idServico: o.servico, versao: '1.0', dados: dados };
        if (procH) { pedido.autor = procH.cpf; pedido.autorTipo = 1; pedido.procuradorToken = await I.tokenProcurador('p' + escritorio, tkH, contrH, procH, false); }
        let r = await I.chamar(tkH, o.metodo, pedido);
        if (r.status === 401) { tkH = await I.tokenDe(chaveH, cred, true); if (procH) pedido.procuradorToken = await I.tokenProcurador('p' + escritorio, tkH, contrH, procH, true); r = await I.chamar(tkH, o.metodo, pedido); }
        const ok = r.status >= 200 && r.status < 300;
        const msgs = (r.json && Array.isArray(r.json.mensagens)) ? r.json.mensagens.map(function (m) { return { codigo: m.codigo, texto: m.texto }; }) : [];
        const txt = msgs.map(function (m) { return m.texto; }).join(' ');
        await C.registrarUso(escritorio, { contribuinte: cnpj, sistema: 'PGDASD', servico: o.servico, custo: ok ? o.custo : 0, ok: ok, status: r.status, mensagem: txt || null, por: email });
        return { ok: ok, status: r.status, msgs: msgs, txt: txt, dados: lerDados(r.json) };
      }
      try {
        let pa = ano + '12';
        let r = await pedir(OPS.historico_ano, { periodoApuracao: pa });
        let dc = r.dados && (Array.isArray(r.dados) ? r.dados[0] : r.dados);
        let indice = null;
        if (!r.ok || !dc || !dc.declaracao) {
          // sem declaracao de dezembro: procura o ultimo mes declarado no ano
          const ix = await pedir(INDICE, { anoCalendario: ano });
          const d = ix.dados || {};
          const periodos = (d.periodos || (d.periodo ? [d.periodo] : [])).filter(function (p) {
            return (p.operacoes || []).some(function (o) { return o.indiceDeclaracao && o.indiceDeclaracao.numeroDeclaracao; });
          }).map(function (p) { return String(p.periodoApuracao); }).sort();
          indice = periodos;
          if (!periodos.length) return resp(res, 200, { ok: true, ano: ano, sem_declaracao: true, mensagens: ix.msgs.length ? ix.msgs : r.msgs });
          pa = periodos[periodos.length - 1];
          r = await pedir(OPS.historico_ano, { periodoApuracao: pa });
          dc = r.dados && (Array.isArray(r.dados) ? r.dados[0] : r.dados);
          if (!r.ok || !dc || !dc.declaracao) return resp(res, 200, { ok: false, ano: ano, mensagens: r.msgs, erro: r.txt || 'A Receita não devolveu a declaração de ' + pa.slice(4) + '/' + ano + '.' });
        }
        const compPa = pa.slice(0, 4) + '-' + pa.slice(4, 6);
        const reg = { cliente_id: empresa, competencia: compPa, operacao: 'consulta', ok: true, mensagens: r.msgs, escritorio_id: escritorio, criado_por: email,
          numero_declaracao: dc.numeroDeclaracao || null, recibo_pdf: dc.recibo ? dc.recibo.pdf || null : null, declaracao_pdf: dc.declaracao ? dc.declaracao.pdf || null : null };
        if (dc.maed) { reg.maed_pdf = dc.maed.pdfNotificacao || null; reg.maed_darf_pdf = dc.maed.pdfDarf || null; }
        let regId = null;
        try { const ins = await B.sbFetch('/rest/v1/pgdasd_declaracoes', { method: 'POST', service: true, prefer: 'return=representation', body: reg }); regId = ins && ins[0] ? ins[0].id : null; } catch (e) { regId = null; }
        return resp(res, 200, { ok: true, ano: ano, pa: compPa, numero_declaracao: reg.numero_declaracao, declaracao_pdf: reg.declaracao_pdf, registro_id: regId, meses_declarados: indice, mensagens: r.msgs });
      } catch (e) {
        const m = B.msgSegura(e);
        await C.registrarUso(escritorio, { contribuinte: cnpj, sistema: 'PGDASD', servico: 'historico_ano', custo: 0, ok: false, mensagem: m, por: email });
        return resp(res, 200, { ok: false, ano: ano, erro: m });
      }
    }

    // 4) dados do pedido
    const pa = comp.replace('-', '');
    let dados;
    if (b.operacao === 'calcular' || b.operacao === 'transmitir') {
      const d = b.declaracao;
      if (!d || typeof d !== 'object' || !d.declaracao) return resp(res, 400, { ok: false, erro: 'Declaração não enviada.' });
      if (soDig(d.cnpjCompleto) !== cnpj) return resp(res, 400, { ok: false, erro: 'O CNPJ da declaração não é o da empresa.' });
      if (String(d.pa) !== pa) return resp(res, 400, { ok: false, erro: 'O mês da declaração não confere.' });
      d.indicadorTransmissao = b.operacao === 'transmitir';
      if (b.operacao === 'transmitir') {
        if (!Array.isArray(d.valoresParaComparacao)) return resp(res, 400, { ok: false, erro: 'Faça primeiro a conferência com a Receita.' });
        d.indicadorComparacao = true;
      } else { d.indicadorComparacao = false; delete d.valoresParaComparacao; }
      dados = d;
    } else if (b.operacao === 'gerar_das') {
      dados = { periodoApuracao: pa };
      const dc = soDig(b.data_consolidacao); if (dc.length === 8) dados.dataConsolidacao = dc;
    } else dados = { periodoApuracao: pa };

    // 5) chamada ao Serpro
    const chave = 'c' + escritorio;
    let r;
    try {
      let tk = await I.tokenDe(chave, cred, false);
      const pedido = { contratante: cfg.cnpj_contratante, contribuinte: cnpj, idSistema: 'PGDASD', idServico: op.servico, versao: '1.0', dados: dados };
      // Procurações no e-CAC dadas a um CPF: o procurador assina o Termo de Autorização e os pedidos saem em nome dele
      const proc = C.abrirProcurador(cfg);
      const contr = proc ? { cnpj: cfg.cnpj_contratante, nome: await C.nomeContratante(escritorio) } : null;
      if (proc) { pedido.autor = proc.cpf; pedido.autorTipo = 1; pedido.procuradorToken = await I.tokenProcurador('p' + escritorio, tk, contr, proc, false); }
      r = await I.chamar(tk, op.metodo, pedido);
      if (r.status === 401) {
        tk = await I.tokenDe(chave, cred, true);
        if (proc) pedido.procuradorToken = await I.tokenProcurador('p' + escritorio, tk, contr, proc, true);
        r = await I.chamar(tk, op.metodo, pedido);
      }
    } catch (e) {
      const m = B.msgSegura(e);
      await C.registrarUso(escritorio, { contribuinte: cnpj, sistema: 'PGDASD', servico: op.servico, custo: 0, ok: false, mensagem: m, por: email });
      return resp(res, 200, { ok: false, erro: m });
    }
    const ok = r.status >= 200 && r.status < 300;
    const msgs = (r.json && Array.isArray(r.json.mensagens)) ? r.json.mensagens.map(function (m) { return { codigo: m.codigo, texto: m.texto }; }) : [];
    const msgTxt = msgs.map(function (m) { return m.texto; }).join(' ');
    await C.registrarUso(escritorio, { contribuinte: cnpj, sistema: 'PGDASD', servico: op.servico, custo: ok ? op.custo : 0, ok: ok, status: r.status, mensagem: msgTxt || null, por: email });
    if (!ok) return resp(res, 200, { ok: false, status: r.status, mensagens: msgs, erro: msgTxt || ('A Receita respondeu ' + r.status) });

    // 6) guarda o resultado
    const x = lerDados(r.json) || {};
    const reg = { cliente_id: empresa, competencia: comp, operacao: b.operacao === 'calcular' ? 'calculo' : b.operacao === 'transmitir' ? 'transmissao' : b.operacao === 'gerar_das' ? 'das' : 'consulta',
      ok: true, mensagens: msgs, escritorio_id: escritorio, criado_por: email };
    const saida = { ok: true, mensagens: msgs };
    if (b.operacao === 'calcular' || b.operacao === 'transmitir') {
      const vd = Array.isArray(x) ? x : (x.valoresDevidos || []);
      reg.valores = valoresObj(vd); saida.valores = reg.valores;
      reg.tipo_declaracao = dados.declaracao.tipoDeclaracao;
      if (b.operacao === 'transmitir') {
        reg.numero_declaracao = x.idDeclaracao || null; reg.data_transmissao = dataHoraDe(x.dataHoraTransmissao);
        reg.recibo_pdf = x.recibo || null; reg.declaracao_pdf = x.declaracao || null; reg.maed_pdf = x.notificacaoMaed || null; reg.maed_darf_pdf = x.darf || null;
        Object.assign(saida, { numero_declaracao: reg.numero_declaracao, data_transmissao: reg.data_transmissao, tem_maed: !!x.notificacaoMaed });
      }
    } else if (b.operacao === 'gerar_das') {
      const das = Array.isArray(x) ? x[0] : x; const det = (das && das.detalhamento) || {};
      reg.numero_das = det.numeroDocumento || null; reg.das_vencimento = dataDe(det.dataVencimento); reg.das_valor = det.valores ? Number(det.valores.total || 0) : null; reg.das_pdf = das ? das.pdf || null : null;
      Object.assign(saida, { numero_das: reg.numero_das, das_vencimento: reg.das_vencimento, das_valor: reg.das_valor, das_pdf: reg.das_pdf, composicao: det.composicao || [] });
    } else {
      const dc = Array.isArray(x) ? x[0] : x;
      reg.numero_declaracao = dc ? dc.numeroDeclaracao || null : null;
      reg.recibo_pdf = dc && dc.recibo ? dc.recibo.pdf || null : null; reg.declaracao_pdf = dc && dc.declaracao ? dc.declaracao.pdf || null : null;
      if (dc && dc.maed) { reg.maed_pdf = dc.maed.pdfNotificacao || null; reg.maed_darf_pdf = dc.maed.pdfDarf || null; }
      Object.assign(saida, { numero_declaracao: reg.numero_declaracao });
    }
    try {
      const ins = await B.sbFetch('/rest/v1/pgdasd_declaracoes', { method: 'POST', service: true, prefer: 'return=representation', body: reg });
      saida.registro_id = ins && ins[0] ? ins[0].id : null;
    } catch (e) { saida.aviso = 'A operação deu certo na Receita, mas não consegui guardar o registro: ' + B.msgSegura(e); }
    return resp(res, 200, saida);
  } catch (e) {
    return resp(res, 500, { ok: false, erro: B.msgSegura(e) });
  }
};

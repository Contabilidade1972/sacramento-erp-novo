// POST /api/esocial-historico — traz do eSocial os eventos já enviados (histórico da folha), sem enviar nada.
//  { acao: 'listar', empresa_id, tpEvt: 'S-1200', perApur: 'AAAA-MM' }            -> identificadores dos eventos do mês
//  { acao: 'trabalhador', empresa_id, cpf, dtIni: 'AAAA-MM-DD', dtFim: 'AAAA-MM-DD' } -> identificadores dos eventos do trabalhador
//  { acao: 'baixar', empresa_id, ids: ['ID...'] }  (até 50)                         -> baixa, guarda e devolve o resumo de cada evento
// Certificado: o do procurador (e-CPF) cadastrado em Integração com a Receita; sem procurador, o e-CNPJ do escritório.
// Quem pode: quem lança o fiscal da empresa (contab_pode). O CNPJ vem do cadastro.
const B = require('./_banco');
const C = require('./_integra_conta');
const E = require('./_esocial');
const D = require('./_esocial_download');

function resp(res, code, obj) { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(obj)); }
function lerCorpo(req) {
  return new Promise(function (resolve, reject) {
    if (req.body && typeof req.body === 'object') return resolve(req.body);
    let s = ''; req.on('data', function (d) { s += d; if (s.length > 50000) { reject(new Error('Corpo grande demais.')); req.destroy(); } });
    req.on('end', function () { try { resolve(s ? JSON.parse(s) : {}); } catch (e) { reject(new Error('Pedido inválido.')); } });
    req.on('error', reject);
  });
}
const soDig = function (s) { return String(s == null ? '' : s).replace(/\D/g, ''); };
async function rpcUsuario(token, fn, args) { return B.sbFetch('/rest/v1/rpc/' + fn, { method: 'POST', token: token, body: args || {} }); }

module.exports = async function (req, res) {
  try {
    if (req.method !== 'POST') return resp(res, 405, { ok: false, erro: 'Use POST.' });
    const auth = String(req.headers.authorization || '');
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    if (!token) return resp(res, 401, { ok: false, erro: 'Faça login novamente.' });
    const b = await lerCorpo(req);
    const empresa = parseInt(b.empresa_id, 10);
    if (!empresa || ['listar', 'trabalhador', 'baixar'].indexOf(b.acao) < 0) return resp(res, 400, { ok: false, erro: 'Pedido inválido.' });

    if ((await rpcUsuario(token, 'contab_pode', { p_cliente: empresa })) !== true) return resp(res, 403, { ok: false, erro: 'Somente a contabilidade responsável por esta empresa pode trazer o histórico do eSocial.' });
    let escritorio = parseInt(await rpcUsuario(token, 'app_cliente_id', {}), 10);
    if ((await rpcUsuario(token, 'app_is_master', {})) === true) escritorio = (await C.escritorioDaEmpresa(empresa)) || escritorio;
    if (!escritorio) return resp(res, 403, { ok: false, erro: 'Não consegui identificar o seu escritório.' });
    const email = await B.emailDoToken(token);

    const emps = await B.sbFetch('/rest/v1/clientes_contratantes?id=eq.' + empresa + '&select=cnpj,cnpj_cpf', { service: true });
    const cnpj = soDig((emps && emps[0] && (emps[0].cnpj_cpf || emps[0].cnpj)) || '');
    if (cnpj.length !== 14) return resp(res, 400, { ok: false, erro: 'A empresa não tem CNPJ válido no cadastro.' });

    const cfg = await C.carregarConfig(escritorio);
    if (!cfg) return resp(res, 400, { ok: false, erro: 'O escritório ainda não cadastrou o certificado em Integração com a Receita.' });
    let cert = C.abrirProcurador(cfg);
    if (!cert) { const N = require('./_nfse_nacional'); const cr = C.abrirCred(cfg); cert = N.abrirPfx(cr.pfx, cr.pfx_senha); }
    const cred = { keyPem: cert.keyPem, certPem: cert.certPem };
    const url = D.URLS.producao;

    if (b.acao === 'listar' || b.acao === 'trabalhador') {
      let soap, acao;
      if (b.acao === 'listar') { soap = D.soapEmpregador({ cnpj: cnpj, tpEvt: String(b.tpEvt || ''), perApur: String(b.perApur || '') }, cred); acao = D.ACAO.empregador; }
      else {
        const di = String(b.dtIni || ''), df = String(b.dtFim || '');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(di) || !/^\d{4}-\d{2}-\d{2}$/.test(df)) return resp(res, 400, { ok: false, erro: 'Datas inválidas.' });
        soap = D.soapTrabalhador({ cnpj: cnpj, cpf: b.cpf, dtIni: di + 'T00:00:00', dtFim: df + 'T23:59:59' }, cred); acao = D.ACAO.trabalhador;
      }
      const r = await E.postSoap(url.identificadores, acao, soap, cred);
      const l = D.lerIdentificadores(r.texto);
      if (!l.ok) return resp(res, 200, { ok: false, cd: l.cd, erro: (l.desc || ('O eSocial respondeu ' + r.status)) + (l.ocorrencias && l.ocorrencias.length ? ' — ' + l.ocorrencias.join('; ') : '') });
      // já baixados antes: não precisa baixar de novo
      let ja = {};
      if (l.ids.length) {
        const q = await B.sbFetch('/rest/v1/esocial_historico?cliente_id=eq.' + empresa + '&id_evento=in.(' + l.ids.map(function (x) { return x.id; }).join(',') + ')&select=id_evento', { service: true });
        (Array.isArray(q) ? q : []).forEach(function (x) { ja[x.id_evento] = true; });
      }
      const diag = (!l.ids.length && l.total > 0) ? String(r.texto || '').replace(/<(?:\w+:)?Signature[\s\S]*?<\/(?:\w+:)?Signature>/g, '').slice(0, 3000) : undefined;
      return resp(res, 200, { ok: true, diag: diag, cd: l.cd, desc: l.desc, parcial: l.parcial, total: l.total, ids: l.ids.map(function (x) { return { id: x.id, nrRec: x.nrRec, ja: !!ja[x.id] }; }) });
    }

    // baixar
    const ids = Array.isArray(b.ids) ? b.ids.slice(0, 50) : [];
    const r = await E.postSoap(url.download, D.ACAO.download, D.soapDownload({ cnpj: cnpj, ids: ids }, cred), cred);
    const l = D.lerDownload(r.texto);
    if (!l.ok) return resp(res, 200, { ok: false, cd: l.cd, erro: (l.desc || ('O eSocial respondeu ' + r.status)) + (l.ocorrencias && l.ocorrencias.length ? ' — ' + l.ocorrencias.join('; ') : '') });
    const linhas = [], resumos = [];
    l.arquivos.forEach(function (a) {
      if (!a.xml || !a.id) return;
      const s = D.resumoEvento(a.xml);
      resumos.push(Object.assign({ id: a.id, nrRec: a.nrRec }, s));
      linhas.push({ cliente_id: empresa, id_evento: a.id, nr_recibo: a.nrRec || null, tipo: s.evento, per_apur: s.perApur || null, cpf: s.cpf || null, resumo: s, xml: a.xml, baixado_por: email });
    });
    if (linhas.length) await B.sbFetch('/rest/v1/esocial_historico?on_conflict=cliente_id,id_evento', { method: 'POST', service: true, prefer: 'resolution=merge-duplicates,return=minimal', body: linhas });
    const falhas = l.arquivos.filter(function (a) { return !a.xml; }).map(function (a) { return (a.id || '') + ' ' + (a.desc || a.cd || ''); });
    return resp(res, 200, { ok: true, baixados: resumos.length, falhas: falhas, resumos: resumos });
  } catch (e) {
    return resp(res, 200, { ok: false, erro: B.msgSegura(e) });
  }
};

// POST /api/esocial-historico — traz do eSocial os eventos já enviados (histórico da folha), sem enviar nada.
//  { acao: 'listar', empresa_id, tpEvt: 'S-1200', perApur: 'AAAA-MM' }            -> identificadores dos eventos do mês
//  { acao: 'trabalhador', empresa_id, cpf, dtIni: 'AAAA-MM-DD', dtFim: 'AAAA-MM-DD' } -> identificadores dos eventos do trabalhador
//  { acao: 'baixar', empresa_id, itens: [{ id: 'ID...', nrRec }] } (até 50; ou ids: ['ID...'])                         -> baixa, guarda e devolve o resumo de cada evento
//  { acao: 'importar', empresa_id, itens: [{ id: 'ID...', nrRec, xml }] }                                             -> guarda eventos já aceitos pelo eSocial vindos de arquivos de outro sistema (ex.: Domínio); não fala com o governo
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
    let s = ''; req.on('data', function (d) { s += d; if (s.length > 400000) { reject(new Error('Corpo grande demais.')); req.destroy(); } });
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
    if (!empresa || ['listar', 'trabalhador', 'baixar', 'importar'].indexOf(b.acao) < 0) return resp(res, 400, { ok: false, erro: 'Pedido inválido.' });

    if ((await rpcUsuario(token, 'contab_pode', { p_cliente: empresa })) !== true) return resp(res, 403, { ok: false, erro: 'Somente a contabilidade responsável por esta empresa pode trazer o histórico do eSocial.' });
    let escritorio = parseInt(await rpcUsuario(token, 'app_cliente_id', {}), 10);
    if ((await rpcUsuario(token, 'app_is_master', {})) === true) escritorio = (await C.escritorioDaEmpresa(empresa)) || escritorio;
    if (!escritorio) return resp(res, 403, { ok: false, erro: 'Não consegui identificar o seu escritório.' });
    const email = await B.emailDoToken(token);

    const emps = await B.sbFetch('/rest/v1/clientes_contratantes?id=eq.' + empresa + '&select=cnpj,cnpj_cpf', { service: true });
    const cnpj = soDig((emps && emps[0] && (emps[0].cnpj_cpf || emps[0].cnpj)) || '');
    if (cnpj.length !== 14) return resp(res, 400, { ok: false, erro: 'A empresa não tem CNPJ válido no cadastro.' });

    if (b.acao === 'importar') {
      // Eventos já processados pelo eSocial, lidos dos arquivos de envio/retorno de outro sistema. Só guarda; não envia nada.
      const itensI = (Array.isArray(b.itens) ? b.itens : []).slice(0, 200);
      const linhasI = [], recusados = [];
      itensI.forEach(function (it) {
        const id = String(it && it.id || ''), xml = String(it && it.xml || '');
        if (!/^ID\d{34}$/.test(id) || xml.length > 200000) { recusados.push(id + ' (identificador inválido)'); return; }
        if (xml.indexOf('Id="' + id + '"') < 0 || !/<evt\w+\s/.test(xml)) { recusados.push(id + ' (o arquivo não corresponde ao evento)'); return; }
        const ie = /<ideEmpregador>\s*<tpInsc>(\d)<\/tpInsc>\s*<nrInsc>(\d+)<\/nrInsc>/.exec(xml);
        const raiz = ie ? ie[2] : '';
        if (!raiz || cnpj.indexOf(raiz.slice(0, 8)) !== 0 || (raiz.length === 14 && raiz !== cnpj)) { recusados.push(id + ' (é de outro CNPJ)'); return; }
        const s = D.resumoEvento(xml);
        const nr = /^[\d.]{5,40}$/.test(String(it.nrRec || '')) ? String(it.nrRec) : null;
        linhasI.push({ cliente_id: empresa, id_evento: id, nr_recibo: nr, tipo: s.evento, per_apur: s.perApur || null, cpf: s.cpf || null, resumo: Object.assign(s, { origem: 'arquivo' }), xml: xml, baixado_por: email + ' (importado de arquivo)' });
      });
      if (linhasI.length) await B.sbFetch('/rest/v1/esocial_historico?on_conflict=cliente_id,id_evento', { method: 'POST', service: true, prefer: 'resolution=ignore-duplicates,return=minimal', body: linhasI });
      return resp(res, 200, { ok: true, importados: linhasI.length, recusados: recusados });
    }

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

    // baixar: por identificador; os que o eSocial recusar pelo identificador (totalizadores) vão pelo número do recibo
    const itens = (Array.isArray(b.itens) ? b.itens : (Array.isArray(b.ids) ? b.ids.map(function (i) { return { id: i }; }) : [])).slice(0, 50);
    const recDe = {}; itens.forEach(function (x) { if (x.id && x.nrRec) recDe[x.id] = x.nrRec; });
    const arquivos = [], falhas = [];
    const r1 = await E.postSoap(url.download, D.ACAO.download, D.soapDownload({ cnpj: cnpj, ids: itens.map(function (x) { return x.id; }) }, cred), cred);
    const l1 = D.lerDownload(r1.texto);
    if (!l1.ok && !l1.arquivos.length) return resp(res, 200, { ok: false, cd: l1.cd, erro: (l1.desc || ('O eSocial respondeu ' + r1.status)) + (l1.ocorrencias && l1.ocorrencias.length ? ' — ' + l1.ocorrencias.join('; ') : '') });
    const porRecibo = [];
    l1.arquivos.forEach(function (a, i) {
      if (a.xml && a.id) { arquivos.push(a); return; }
      const idPed = a.id || (itens[i] && itens[i].id);
      if (idPed && recDe[idPed] && b.tentar_recibo === true) porRecibo.push(recDe[idPed]); else falhas.push((idPed || '') + ' ' + (a.desc || a.cd || ''));
    });
    // pelo recibo só quando pedido (gasta um dos poucos pedidos diários do eSocial; os totalizadores do governo costumam não estar disponíveis)
    if (porRecibo.length && b.tentar_recibo === true) {
      const r2 = await E.postSoap(url.download, D.ACAO.downloadRecibo, D.soapDownloadRecibo({ cnpj: cnpj, recibos: porRecibo }, cred), cred);
      const l2 = D.lerDownload(r2.texto);
      l2.arquivos.forEach(function (a, i) { if (a.xml && a.id) arquivos.push(Object.assign(a, { nrRec: a.nrRec || porRecibo[i] })); else falhas.push('Recibo ' + (porRecibo[i] || '') + ' ' + (a.desc || a.cd || '')); });
      if (!l2.arquivos.length && !l2.ok) falhas.push('Recibos: ' + (l2.desc || ('resposta ' + r2.status)));
    }
    const linhas = [], resumos = [];
    arquivos.forEach(function (a) {
      const s = D.resumoEvento(a.xml);
      const nr = a.nrRec || (itens.find(function (x) { return x.id === a.id; }) || {}).nrRec || null;
      resumos.push(Object.assign({ id: a.id, nrRec: nr }, s));
      linhas.push({ cliente_id: empresa, id_evento: a.id, nr_recibo: nr, tipo: s.evento, per_apur: s.perApur || null, cpf: s.cpf || null, resumo: s, xml: a.xml, baixado_por: email });
    });
    if (linhas.length) await B.sbFetch('/rest/v1/esocial_historico?on_conflict=cliente_id,id_evento', { method: 'POST', service: true, prefer: 'resolution=merge-duplicates,return=minimal', body: linhas });
    return resp(res, 200, { ok: true, baixados: resumos.length, falhas: falhas, resumos: resumos });
  } catch (e) {
    return resp(res, 200, { ok: false, erro: B.msgSegura(e) });
  }
};

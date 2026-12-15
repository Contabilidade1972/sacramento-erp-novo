// Download de eventos já enviados ao eSocial ("download cirúrgico"), para trazer o histórico da folha.
// Leiautes: ConsultaIdentificadoresEventos (Empregador/Trabalhador) v1_0_0 e SolicitacaoDownloadEventosPorId v1_0_0
// (WSDL v1_0_0, mesma base do pacote de comunicação v1_5_0 do eSocial). Serviço gratuito do governo.
// A requisição é assinada (XMLDSig, RSA-SHA256, Enveloped + C14N, Reference URI vazio) e enviada com mTLS
// pelo certificado do autor: o do procurador (e-CPF) quando as procurações foram dadas ao CPF do contador.
const { SignedXml } = require('xml-crypto');

const C14N = 'http://www.w3.org/TR/2001/REC-xml-c14n-20010315';
const URLS = {
  producao: {
    identificadores: 'https://webservices.download.esocial.gov.br/servicos/empregador/dwlcirurgico/WsConsultarIdentificadoresEventos.svc',
    download: 'https://webservices.download.esocial.gov.br/servicos/empregador/dwlcirurgico/WsSolicitarDownloadEventos.svc'
  },
  restrita: {
    identificadores: 'https://webservices.producaorestrita.esocial.gov.br/servicos/empregador/dwlcirurgico/WsConsultarIdentificadoresEventos.svc',
    download: 'https://webservices.producaorestrita.esocial.gov.br/servicos/empregador/dwlcirurgico/WsSolicitarDownloadEventos.svc'
  }
};
const NS_WS_ID = 'http://www.esocial.gov.br/servicos/empregador/consulta/identificadores-eventos/v1_0_0';
const NS_WS_DW = 'http://www.esocial.gov.br/servicos/empregador/download/solicitacao/v1_0_0';
const ACAO = {
  empregador: NS_WS_ID + '/ServicoConsultarIdentificadoresEventos/ConsultarIdentificadoresEventosEmpregador',
  trabalhador: NS_WS_ID + '/ServicoConsultarIdentificadoresEventos/ConsultarIdentificadoresEventosTrabalhador',
  download: NS_WS_DW + '/ServicoSolicitarDownloadEventos/SolicitarDownloadEventosPorId',
  downloadRecibo: NS_WS_DW + '/ServicoSolicitarDownloadEventos/SolicitarDownloadEventosPorNrRecibo'
};
const XSI = 'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"';
const so = function (s) { return String(s == null ? '' : s).replace(/\D/g, ''); };
const tag = function (n, v) { return '<' + n + '>' + v + '</' + n + '>'; };

function ideEmpregador(cnpj) {
  const c = so(cnpj);
  if (c.length !== 14) throw new Error('CNPJ do empregador inválido.');
  return '<ideEmpregador>' + tag('tpInsc', 1) + tag('nrInsc', c.slice(0, 8)) + '</ideEmpregador>';
}
// tpEvt: 'S-1200', 'S-1210', 'S-1299'... ; perApur: 'AAAA-MM' (ou 'AAAA' no 13º)
function consultaEmpregador(p) {
  if (!/^S-\d{4}$/.test(String(p.tpEvt))) throw new Error('Tipo de evento inválido.');
  if (!/^\d{4}(-\d{2})?$/.test(String(p.perApur))) throw new Error('Período inválido.');
  return '<eSocial xmlns="http://www.esocial.gov.br/schema/consulta/identificadores-eventos/empregador/v1_0_0" ' + XSI + '><consultaIdentificadoresEvts>' +
    ideEmpregador(p.cnpj) + '<consultaEvtsEmpregador>' + tag('tpEvt', p.tpEvt) + tag('perApur', p.perApur) + '</consultaEvtsEmpregador></consultaIdentificadoresEvts></eSocial>';
}
// dtIni/dtFim: 'AAAA-MM-DDThh:mm:ss'
function consultaTrabalhador(p) {
  const cpf = so(p.cpf); if (cpf.length !== 11) throw new Error('CPF do trabalhador inválido.');
  return '<eSocial xmlns="http://www.esocial.gov.br/schema/consulta/identificadores-eventos/trabalhador/v1_0_0" ' + XSI + '><consultaIdentificadoresEvts>' +
    ideEmpregador(p.cnpj) + '<consultaEvtsTrabalhador>' + tag('cpfTrab', cpf) + tag('dtIni', p.dtIni) + tag('dtFim', p.dtFim) + '</consultaEvtsTrabalhador></consultaIdentificadoresEvts></eSocial>';
}
function downloadPorId(p) {
  const ids = (p.ids || []).filter(Boolean);
  if (!ids.length || ids.length > 50) throw new Error('Peça de 1 a 50 eventos por vez.');
  ids.forEach(function (i) { if (!/^ID\d{20,40}$/.test(i)) throw new Error('Identificador de evento inválido: ' + i); });
  return '<eSocial xmlns="http://www.esocial.gov.br/schema/download/solicitacao/id/v1_0_0" ' + XSI + '><download>' + ideEmpregador(p.cnpj) +
    '<solicDownloadEvtsPorId>' + ids.map(function (i) { return tag('id', i); }).join('') + '</solicDownloadEvtsPorId></download></eSocial>';
}
// Totalizadores gerados pelo próprio eSocial (S-5001, S-5011, S-5013...) só saem pelo número do recibo
function downloadPorRecibo(p) {
  const recs = (p.recibos || []).filter(Boolean);
  if (!recs.length || recs.length > 50) throw new Error('Peça de 1 a 50 recibos por vez.');
  recs.forEach(function (r) { if (!/^[\d.\-]{5,40}$/.test(r)) throw new Error('Número de recibo inválido: ' + r); });
  return '<eSocial xmlns="http://www.esocial.gov.br/schema/download/solicitacao/nrRecibo/v1_0_0" ' + XSI + '><download>' + ideEmpregador(p.cnpj) +
    '<solicDownloadEventosPorNrRecibo>' + recs.map(function (r) { return tag('nrRec', r); }).join('') + '</solicDownloadEventosPorNrRecibo></download></eSocial>';
}
function assinar(xml, cred) {
  const b64 = String(cred.certPem).replace(/-----(BEGIN|END) CERTIFICATE-----/g, '').replace(/\s+/g, '');
  const sig = new SignedXml({ privateKey: cred.keyPem, publicCert: cred.certPem, signatureAlgorithm: 'http://www.w3.org/2001/04/xmldsig-more#rsa-sha256', canonicalizationAlgorithm: C14N,
    getKeyInfoContent: function () { return '<X509Data><X509Certificate>' + b64 + '</X509Certificate></X509Data>'; } });
  sig.addReference({ xpath: '/*', isEmptyUri: true, transforms: ['http://www.w3.org/2000/09/xmldsig#enveloped-signature', C14N], digestAlgorithm: 'http://www.w3.org/2001/04/xmlenc#sha256' });
  sig.computeSignature(xml, { location: { reference: '/*', action: 'append' } });
  return sig.getSignedXml();
}
function envelope(ns, metodo, campo, xml) {
  return '<?xml version="1.0" encoding="UTF-8"?><soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:v1="' + ns + '"><soapenv:Header/><soapenv:Body>' +
    '<v1:' + metodo + '><v1:' + campo + '>' + xml + '</v1:' + campo + '></v1:' + metodo + '></soapenv:Body></soapenv:Envelope>';
}
function soapEmpregador(p, cred) { return envelope(NS_WS_ID, 'ConsultarIdentificadoresEventosEmpregador', 'consultaEventosEmpregador', assinar(consultaEmpregador(p), cred)); }
function soapTrabalhador(p, cred) { return envelope(NS_WS_ID, 'ConsultarIdentificadoresEventosTrabalhador', 'consultaEventosTrabalhador', assinar(consultaTrabalhador(p), cred)); }
function soapDownloadRecibo(p, cred) { return envelope(NS_WS_DW, 'SolicitarDownloadEventosPorNrRecibo', 'solicitacao', assinar(downloadPorRecibo(p), cred)); }
function soapDownload(p, cred) { return envelope(NS_WS_DW, 'SolicitarDownloadEventosPorId', 'solicitacao', assinar(downloadPorId(p), cred)); }

// ---- leitura das respostas ----
function desesc(t) { return String(t || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(Number(n)); }).replace(/&amp;/g, '&'); }
function pegar(xml, nome) { const m = new RegExp('<(?:[\\w-]+:)?' + nome + '(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w-]+:)?' + nome + '>').exec(xml); return m ? m[1] : null; }
function todos(xml, nome) { const r = [], re = new RegExp('<(?:[\\w-]+:)?' + nome + '(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w-]+:)?' + nome + '>', 'g'); let m; while ((m = re.exec(xml))) r.push(m[1]); return r; }
function txt(xml, nome) { const v = pegar(xml, nome); return v == null ? null : desesc(v.replace(/<[^>]+>/g, '')).trim(); }
// A resposta pode vir com o XML interno escapado (&lt;eSocial...): desfaz uma vez se for o caso
function abrir(resp) { const s = String(resp || ''); return /&lt;eSocial/.test(s) && !/<(?:\w+:)?eSocial[\s>]/.test(s) ? desesc(s) : s; }
function fault(xml) { const f = pegar(xml, 'Fault'); return f ? (txt(f, 'faultstring') || 'Erro SOAP') : null; }
function status(xml) { const st = pegar(xml, 'status') || ''; return { cd: txt(st, 'cdResposta'), desc: txt(st, 'descResposta'), ocorrencias: todos(st, 'ocorrencia').map(function (o) { return (txt(o, 'codigo') || '') + ' ' + (txt(o, 'descricao') || ''); }) }; }
// cdResposta 2xx = sucesso (o eSocial usa 200, 201, 202 e 203 conforme a quantidade encontrada); 4xx/5xx = erro.
// A descricao informa o total encontrado; se for maior que os identificadores devolvidos, a resposta foi parcial.
function lerIdentificadores(resp) {
  const x = abrir(resp); const f = fault(x); if (f) return { ok: false, cd: null, desc: f, ids: [] };
  const s = status(x);
  const ids = todos(x, 'identificadorEvt').map(function (e) { return { id: txt(e, 'id'), nrRec: txt(e, 'nrRec') }; }).filter(function (e) { return e.id; });
  const mt = /encontrados[^:]*:\s*(\d+)/i.exec(s.desc || '');
  const tot = Number(txt(x, 'qtdeTotEvtsConsulta') || (mt ? mt[1] : ids.length));
  return { ok: /^2\d\d$/.test(String(s.cd || '')), parcial: tot > ids.length, cd: s.cd, desc: s.desc, ocorrencias: s.ocorrencias,
    total: tot, ultimo: txt(x, 'dhUltimoEvtRetornado'), ids: ids };
}
function lerDownload(resp) {
  const x = abrir(resp); const f = fault(x); if (f) return { ok: false, cd: null, desc: f, arquivos: [] };
  const geral = status(pegar(x, 'download') || x);
  const arquivos = todos(x, 'arquivo').map(function (a) {
    const s = status(a); let evt = pegar(a, 'evt') || '';
    if (/&lt;/.test(evt) && !/<eSocial/.test(evt)) evt = desesc(evt);
    const mId = /<evt\w+\s+Id="(ID\d+)"/.exec(evt) || /Id="(ID\d+)"/.exec(a);
    return { cd: s.cd, desc: s.desc, id: mId ? mId[1] : null, nrRec: txt(a, 'nrRec') || txt(pegar(a, 'rec') || '', 'nrRec'), xml: evt.trim() || null };
  });
  return { ok: /^2\d\d$/.test(String(geral.cd || '')) || arquivos.some(function (a) { return a.xml; }), cd: geral.cd, desc: geral.desc, ocorrencias: geral.ocorrencias, arquivos: arquivos };
}

// ---- resumo de cada evento (o que interessa ao histórico da folha) ----
function num(v) { return v == null || v === '' ? 0 : Number(v); }
function resumoEvento(xml) {
  const m = /<(evt\w+)\s/.exec(xml || ''); const tipo = m ? m[1] : null;
  const r = { evento: tipo, perApur: txt(xml, 'perApur'), indRetif: txt(xml, 'indRetif') };
  if (tipo === 'evtRemun') {
    r.cpf = txt(xml, 'cpfTrab');
    const dm = todos(xml, 'dmDev');
    r.categorias = dm.map(function (d) { return txt(d, 'codCateg'); }).filter(Boolean);
    r.matriculas = todos(xml, 'matricula').map(function (t) { return desesc(t).trim(); });
    r.rubricas = todos(xml, 'itensRemun').map(function (i) { return { cod: txt(i, 'codRubr'), tabela: txt(i, 'ideTabRubr'), valor: num(txt(i, 'vrRubr')) }; });
    r.total = Math.round(r.rubricas.reduce(function (s, i) { return s + i.valor; }, 0) * 100) / 100;
  } else if (tipo === 'evtPgtos') {
    r.cpf = txt(xml, 'cpfBenef');
    r.pagamentos = todos(xml, 'infoPgto').map(function (p) { return { data: txt(p, 'dtPgto'), tipo: txt(p, 'tpPgto'), periodo: txt(p, 'perRef'), liquido: num(txt(p, 'vrLiq')) }; });
  } else if (tipo === 'evtAdmissao') {
    r.cpf = txt(xml, 'cpfTrab'); r.nome = txt(xml, 'nmTrab'); r.nascimento = txt(xml, 'dtNascto');
    r.matricula = txt(xml, 'matricula'); r.admissao = txt(xml, 'dtAdm'); r.categoria = txt(xml, 'codCateg');
    r.cargo = txt(xml, 'nmCargo') || txt(xml, 'CBOCargo'); r.cbo = txt(xml, 'CBOCargo'); r.salario = num(txt(xml, 'vrSalFx')); r.undSalFixo = txt(xml, 'undSalFixo');
  } else if (tipo === 'evtTSVInicio') {
    r.cpf = txt(xml, 'cpfTrab'); r.nome = txt(xml, 'nmTrab'); r.inicio = txt(xml, 'dtInicio'); r.categoria = txt(xml, 'codCateg'); r.matricula = txt(xml, 'matricula');
  } else if (tipo === 'evtDeslig') {
    r.cpf = txt(xml, 'cpfTrab'); r.matricula = txt(xml, 'matricula'); r.desligamento = txt(xml, 'dtDeslig'); r.motivo = txt(xml, 'mtvDeslig');
  } else if (tipo === 'evtTSVTermino') {
    r.cpf = txt(xml, 'cpfTrab'); r.matricula = txt(xml, 'matricula'); r.termino = txt(xml, 'dtTerm');
  } else if (tipo === 'evtCS') {
    // S-5011: contribuições sociais consolidadas do mês (o que a empresa deve de INSS e terceiros, por código de receita)
    r.creditos = todos(xml, 'infoCRContrib').map(function (c) { return { codigo: txt(c, 'tpCR'), valor: num(txt(c, 'vrCR')) }; });
    r.totalDevido = Math.round(r.creditos.reduce(function (s, c) { return s + c.valor; }, 0) * 100) / 100;
    r.baseCp = Math.round(todos(xml, 'basesCp').reduce(function (s, b) { return s + num(txt(b, 'vrBcCp00')); }, 0) * 100) / 100;
  } else if (tipo === 'evtBasesTrab') {
    r.cpf = txt(xml, 'cpfTrab');
    r.baseCp = Math.round(todos(xml, 'infoBaseCS').reduce(function (s, b) { return s + num(txt(b, 'valor')); }, 0) * 100) / 100;
  } else if (tipo === 'evtFGTS') {
    r.baseFgts = Math.round(todos(xml, 'basePerApur').reduce(function (s, b) { return s + num(txt(b, 'remFGTS')); }, 0) * 100) / 100;
    r.fgts = Math.round(todos(xml, 'basePerApur').reduce(function (s, b) { return s + num(txt(b, 'dpsFGTS')); }, 0) * 100) / 100;
  } else if (tipo === 'evtTSVAltContr') {
    r.cpf = txt(xml, 'cpfTrab'); r.categoria = txt(xml, 'codCateg'); r.alteracao = txt(xml, 'dtAlteracao'); r.cargo = txt(xml, 'nmCargo'); r.salario = num(txt(xml, 'vrSalFx'));
  } else if (tipo === 'evtTabRubrica') {
    r.rubrica = { cod: txt(xml, 'codRubr'), tabela: txt(xml, 'ideTabRubr'), descricao: txt(xml, 'dscRubr'), natureza: txt(xml, 'natRubr'), tipo: txt(xml, 'tpRubr'), inicio: txt(xml, 'iniValid') };
  } else if (tipo === 'evtFechaEvPer') {
    r.semMovimento = !!txt(xml, 'compSemMovto');
  }
  return r;
}

module.exports = { URLS, ACAO, consultaEmpregador, consultaTrabalhador, downloadPorId, downloadPorRecibo, soapDownloadRecibo, assinar, soapEmpregador, soapTrabalhador, soapDownload, lerIdentificadores, lerDownload, resumoEvento };

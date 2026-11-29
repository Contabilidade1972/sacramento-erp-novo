// eSocial - montagem e assinatura de eventos (layout S-1.3).
// Primeiro evento: S-1000 (informacoes do empregador).
var SignedXml = require('xml-crypto').SignedXml;
var nfse = require('./_nfse_nacional.js');

var NS_S1000 = 'http://www.esocial.gov.br/schema/evt/evtInfoEmpregador/v_S_01_03_00';
var NS_S1010 = 'http://www.esocial.gov.br/schema/evt/evtTabRubrica/v_S_01_03_00';
var C14N = 'http://www.w3.org/TR/2001/REC-xml-c14n-20010315';

function so(v) { return String(v == null ? '' : v).replace(/\D/g, ''); }
function esc(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function tag(n, v) { return '<' + n + '>' + esc(v) + '</' + n + '>'; }
function p2(n) { return (n < 10 ? '0' : '') + n; }

// Id do evento: "ID" + tpInsc(1) + CNPJ/CPF com 14 posicoes + AAAAMMDDHHMMSS + sequencial(5) = 36 posicoes
function idEvento(tpInsc, nrInsc, quando, seq) {
  var d = quando || new Date();
  var ts = d.getUTCFullYear() + p2(d.getUTCMonth() + 1) + p2(d.getUTCDate()) + p2(d.getUTCHours()) + p2(d.getUTCMinutes()) + p2(d.getUTCSeconds());
  var nr = so(nrInsc);
  while (nr.length < 14) nr += '0';
  var s = String(seq || 1);
  while (s.length < 5) s = '0' + s;
  return 'ID' + String(tpInsc) + nr + ts + s;
}

// dados: { cnpj, ambiente (1 producao, 2 producao restrita), iniValid 'AAAA-MM', classTrib, indPorte (true/false),
//          indCoop, indConstr, indDesFolha, seq, quando }
function montarS1000(dados) {
  var cnpj = so(dados.cnpj);
  if (cnpj.length !== 14) throw new Error('CNPJ invalido para o S-1000.');
  if (!/^\d{4}-\d{2}$/.test(dados.iniValid || '')) throw new Error('Inicio de validade deve ser AAAA-MM.');
  if (!/^\d{2}$/.test(String(dados.classTrib || ''))) throw new Error('Classificacao tributaria invalida (2 digitos).');
  var amb = Number(dados.ambiente) === 1 ? 1 : 2;
  var id = idEvento(1, cnpj, dados.quando, dados.seq);
  var x = '<?xml version="1.0" encoding="UTF-8"?>';
  x += '<eSocial xmlns="' + NS_S1000 + '">';
  x += '<evtInfoEmpregador Id="' + id + '">';
  x += '<ideEvento>' + tag('tpAmb', amb) + tag('procEmi', 1) + tag('verProc', 'SacramentoERP-1.0') + '</ideEvento>';
  x += '<ideEmpregador>' + tag('tpInsc', 1) + tag('nrInsc', cnpj.slice(0, 8)) + '</ideEmpregador>';
  x += '<infoEmpregador><inclusao>';
  x += '<idePeriodo>' + tag('iniValid', dados.iniValid) + '</idePeriodo>';
  x += '<infoCadastro>';
  x += tag('classTrib', dados.classTrib);
  x += tag('indCoop', dados.indCoop == null ? 0 : dados.indCoop);
  x += tag('indConstr', dados.indConstr == null ? 0 : dados.indConstr);
  x += tag('indDesFolha', dados.indDesFolha == null ? 0 : dados.indDesFolha);
  if (dados.indPorte) x += tag('indPorte', 'S');
  x += '</infoCadastro></inclusao></infoEmpregador>';
  x += '</evtInfoEmpregador></eSocial>';
  return { id: id, xml: x };
}


// Rubricas basicas sugeridas (a confirmar com a contabilidade antes de qualquer envio).
// natRubr = Tabela 03; tpRubr 1 provento, 2 desconto.
var RUBRICAS_BASE = [
  { cod: 'SAL001', dsc: 'Salario mensal', nat: '1000', tp: 1, cp: '01', irrf: '11', fgts: '11', pis: '11' },
  { cod: 'INSS01', dsc: 'Desconto INSS do empregado', nat: '9201', tp: 2, cp: '00', irrf: '31', fgts: '00', pis: '00' },
  { cod: 'IRRF01', dsc: 'Desconto IRRF', nat: '9203', tp: 2, cp: '00', irrf: '00', fgts: '00', pis: '00' }
];

function montarS1010(dados, r) {
  var cnpj = so(dados.cnpj);
  if (cnpj.length !== 14) throw new Error('CNPJ invalido para o S-1010.');
  if (!/^\d{4}-\d{2}$/.test(dados.iniValid || '')) throw new Error('Inicio de validade deve ser AAAA-MM.');
  var amb = Number(dados.ambiente) === 1 ? 1 : 2;
  var id = idEvento(1, cnpj, dados.quando, dados.seq);
  var x = '<?xml version="1.0" encoding="UTF-8"?>';
  x += '<eSocial xmlns="' + NS_S1010 + '">';
  x += '<evtTabRubrica Id="' + id + '">';
  x += '<ideEvento>' + tag('tpAmb', amb) + tag('procEmi', 1) + tag('verProc', 'SacramentoERP-1.0') + '</ideEvento>';
  x += '<ideEmpregador>' + tag('tpInsc', 1) + tag('nrInsc', cnpj.slice(0, 8)) + '</ideEmpregador>';
  x += '<infoRubrica><inclusao>';
  x += '<ideRubrica>' + tag('codRubr', r.cod) + tag('ideTabRubr', 'TAB01') + tag('iniValid', dados.iniValid) + '</ideRubrica>';
  x += '<dadosRubrica>' + tag('dscRubr', r.dsc) + tag('natRubr', r.nat) + tag('tpRubr', r.tp) + tag('codIncCP', r.cp) + tag('codIncIRRF', r.irrf) + tag('codIncFGTS', r.fgts) + tag('codIncPisPasep', r.pis) + '</dadosRubrica>';
  x += '</inclusao></infoRubrica>';
  x += '</evtTabRubrica></eSocial>';
  return { id: id, xml: x };
}

// Assina o evento (RSA-SHA256, enveloped, c14n) e devolve o XML assinado.
// cred = retorno de abrirPfx: { keyPem, certPem }
function assinarEvento(xml, id, cred) {
  var sig = new SignedXml({
    privateKey: cred.keyPem,
    publicCert: cred.certPem,
    signatureAlgorithm: 'http://www.w3.org/2001/04/xmldsig-more#rsa-sha256',
    canonicalizationAlgorithm: C14N,
    getKeyInfoContent: function () {
      return '<X509Data><X509Certificate>' + nfse.certBase64(cred.certPem) + '</X509Certificate></X509Data>';
    }
  });
  sig.addReference({
    xpath: "//*[@Id='" + id + "']",
    transforms: ['http://www.w3.org/2000/09/xmldsig#enveloped-signature', C14N],
    digestAlgorithm: 'http://www.w3.org/2001/04/xmlenc#sha256'
  });
  sig.computeSignature(xml, { location: { reference: "//*[local-name()='" + (xml.indexOf('<evtTabRubrica') > -1 ? 'evtTabRubrica' : 'evtInfoEmpregador') + "']", action: 'after' } });
  return sig.getSignedXml();
}

module.exports = { montarS1000: montarS1000, montarS1010: montarS1010, RUBRICAS_BASE: RUBRICAS_BASE, assinarEvento: assinarEvento, idEvento: idEvento };

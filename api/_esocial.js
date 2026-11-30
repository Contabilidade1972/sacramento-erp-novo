// eSocial - montagem e assinatura de eventos (layout S-1.3).
// Primeiro evento: S-1000 (informacoes do empregador).
var SignedXml = require('xml-crypto').SignedXml;
var nfse = require('./_nfse_nacional.js');

var NS_S1000 = 'http://www.esocial.gov.br/schema/evt/evtInfoEmpregador/v_S_01_03_00';
var NS_S1010 = 'http://www.esocial.gov.br/schema/evt/evtTabRubrica/v_S_01_03_00';
var NS_S2200 = 'http://www.esocial.gov.br/schema/evt/evtAdmissao/v_S_01_03_00';
var NS_S2300 = 'http://www.esocial.gov.br/schema/evt/evtTSVInicio/v_S_01_03_00';
var NS_S1200 = 'http://www.esocial.gov.br/schema/evt/evtRemun/v_S_01_03_00';
var NS_S1005 = 'http://www.esocial.gov.br/schema/evt/evtTabEstab/v_S_01_03_00';
var NS_S1020 = 'http://www.esocial.gov.br/schema/evt/evtTabLotacao/v_S_01_03_00';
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
  if (dados.indOptRegEletron != null) x += tag('indOptRegEletron', dados.indOptRegEletron);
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


// ---- Trabalhador (comum ao S-2200 e S-2300) ----
function blocoTrabalhador(t) {
  var x = '<trabalhador>';
  x += tag('cpfTrab', so(t.cpf)) + tag('nmTrab', t.nome) + tag('sexo', t.sexo) + tag('racaCor', t.racaCor);
  if (t.estCiv) x += tag('estCiv', t.estCiv);
  x += tag('grauInstr', t.grauInstr);
  x += '<nascimento>' + tag('dtNascto', t.dtNascto) + tag('paisNascto', '105') + tag('paisNac', '105') + '</nascimento>';
  var e = t.endereco;
  x += '<endereco><brasil>';
  if (e.tpLograd) x += tag('tpLograd', e.tpLograd);
  x += tag('dscLograd', e.logradouro) + tag('nrLograd', e.numero);
  if (e.complemento) x += tag('complemento', e.complemento);
  if (e.bairro) x += tag('bairro', e.bairro);
  x += tag('cep', so(e.cep)) + tag('codMunic', e.codMunic) + tag('uf', e.uf) + '</brasil></endereco>';
  if (t.fone || t.email) {
    x += '<contato>' + (t.fone ? tag('fonePrinc', so(t.fone)) : '') + (t.email ? tag('emailPrinc', t.email) : '') + '</contato>';
  }
  x += '</trabalhador>';
  return x;
}
function cabecalhoEvento(nome, ns, cnpj, dados) {
  var id = idEvento(1, cnpj, dados.quando, dados.seq);
  var amb = Number(dados.ambiente) === 1 ? 1 : 2;
  var x = '<?xml version="1.0" encoding="UTF-8"?><eSocial xmlns="' + ns + '"><' + nome + ' Id="' + id + '">';
  x += '<ideEvento>' + tag('indRetif', 1) + tag('tpAmb', amb) + tag('procEmi', 1) + tag('verProc', 'SacramentoERP-1.0') + '</ideEvento>';
  x += '<ideEmpregador>' + tag('tpInsc', 1) + tag('nrInsc', cnpj.slice(0, 8)) + '</ideEmpregador>';
  return { id: id, x: x };
}

// S-2200 - cadastramento inicial do vinculo e admissao (CLT). d.trabalhador + d.vinculo
function montarS2200(dados) {
  var cnpj = so(dados.cnpj);
  if (cnpj.length !== 14) throw new Error('CNPJ invalido para o S-2200.');
  var c = cabecalhoEvento('evtAdmissao', NS_S2200, cnpj, dados);
  var v = dados.vinculo, x = c.x;
  x += blocoTrabalhador(dados.trabalhador);
  x += '<vinculo>' + tag('matricula', v.matricula) + tag('tpRegTrab', 1) + tag('tpRegPrev', 1) + tag('cadIni', 'S');
  x += '<infoRegimeTrab><infoCeletista>' + tag('dtAdm', v.dtAdm) + tag('tpAdmissao', 1) + tag('indAdmissao', 1);
  x += tag('tpRegJor', 1) + tag('natAtividade', 1) + tag('cnpjSindCategProf', so(v.cnpjSindicato));
  x += '<FGTS>' + tag('dtOpcFGTS', v.dtAdm) + '</FGTS>';
  x += '</infoCeletista></infoRegimeTrab>';
  x += '<infoContrato>' + tag('nmCargo', v.cargo) + tag('CBOCargo', v.cbo) + tag('codCateg', v.codCateg || '101');
  x += '<remuneracao>' + tag('vrSalFx', Number(v.salario).toFixed(2)) + tag('undSalFixo', 5) + '</remuneracao>';
  x += '<duracao>' + tag('tpContr', 1) + '</duracao>';
  x += '<localTrabalho><localTrabGeral>' + tag('tpInsc', 1) + tag('nrInsc', cnpj) + '</localTrabGeral></localTrabalho>';
  x += '<horContratual>' + tag('qtdHrsSem', (v.horasSemana || jornadaVigente(v.dtAdm).horasSemana)) + tag('tpJornada', 2) + tag('tmpParc', 0) + tag('dscJorn', v.jornada || ('Segunda a sexta, ' + (v.horasSemana || jornadaVigente(v.dtAdm).horasSemana) + ' horas semanais')) + '</horContratual>';
  x += '</infoContrato></vinculo>';
  x += '</evtAdmissao></eSocial>';
  return { id: c.id, xml: x };
}

// S-2300 - trabalhador sem vinculo de emprego/estatutario (autonomo etc.)
function montarS2300(dados) {
  var cnpj = so(dados.cnpj);
  if (cnpj.length !== 14) throw new Error('CNPJ invalido para o S-2300.');
  var c = cabecalhoEvento('evtTSVInicio', NS_S2300, cnpj, dados);
  var v = dados.vinculo, x = c.x;
  x += blocoTrabalhador(dados.trabalhador);
  x += '<infoTSVInicio>' + tag('cadIni', 'S') + tag('codCateg', v.codCateg || '701') + tag('dtInicio', v.dtInicio) + '</infoTSVInicio>';
  x += '</evtTSVInicio></eSocial>';
  return { id: c.id, xml: x };
}

// Dados FICTICIOS para teste (ambiente de producao restrita). Nada disto e pessoa real.
var TESTE_TRABALHADOR = {
  cpf: '52998224725', nome: 'MARIA TESTE DA SILVA', sexo: 'F', racaCor: 6, estCiv: 1, grauInstr: '09',
  dtNascto: '1990-05-15',
  endereco: { tpLograd: 'R', logradouro: 'RUA DE TESTE', numero: '100', bairro: 'CENTRO', cep: '30110000', codMunic: '3106200', uf: 'MG' },
  fone: '31999990000', email: 'teste@exemplo.com.br'
};


// Jornada semanal maxima vigente em uma data (EC 141/2026): 44h ate 15/12/2026, 42h ate 15/12/2027, depois 40h.
// divisor do salario-hora = horas semanais x 5 (220, 210, 200).
function jornadaVigente(dataISO) {
  var d = String(dataISO || '').slice(0, 10);
  var h = d < '2026-12-16' ? 44 : (d < '2027-12-16' ? 42 : 40);
  return { horasSemana: h, divisor: h * 5 };
}

// S-1200 - remuneracao do trabalhador vinculado ao RGPS (apuracao mensal).
// dados: { cnpj, ambiente, perApur 'AAAA-MM', seq, quando, cpf, codCateg, matricula, codLotacao, itens: [{cod, valor}] }
function montarS1200(dados) {
  var cnpj = so(dados.cnpj);
  if (cnpj.length !== 14) throw new Error('CNPJ invalido para o S-1200.');
  if (!/^\d{4}-\d{2}$/.test(dados.perApur || '')) throw new Error('Periodo de apuracao deve ser AAAA-MM.');
  var id = idEvento(1, cnpj, dados.quando, dados.seq);
  var amb = Number(dados.ambiente) === 1 ? 1 : 2;
  var x = '<?xml version="1.0" encoding="UTF-8"?><eSocial xmlns="' + NS_S1200 + '"><evtRemun Id="' + id + '">';
  x += '<ideEvento>' + tag('indRetif', 1) + tag('indApuracao', 1) + tag('perApur', dados.perApur) + tag('tpAmb', amb) + tag('procEmi', 1) + tag('verProc', 'SacramentoERP-1.0') + '</ideEvento>';
  x += '<ideEmpregador>' + tag('tpInsc', 1) + tag('nrInsc', cnpj.slice(0, 8)) + '</ideEmpregador>';
  x += '<ideTrabalhador>' + tag('cpfTrab', so(dados.cpf)) + '</ideTrabalhador>';
  x += '<dmDev>' + tag('ideDmDev', dados.ideDmDev || 'DM001') + tag('codCateg', dados.codCateg || '101');
  x += '<infoPerApur><ideEstabLot>' + tag('tpInsc', 1) + tag('nrInsc', cnpj) + tag('codLotacao', dados.codLotacao || 'LOT01');
  x += '<remunPerApur>' + tag('matricula', dados.matricula);
  (dados.itens || []).forEach(function (it) {
    x += '<itensRemun>' + tag('codRubr', it.cod) + tag('ideTabRubr', 'TAB01') + tag('vrRubr', Number(it.valor).toFixed(2)) + '</itensRemun>';
  });
  x += '</remunPerApur></ideEstabLot></infoPerApur></dmDev>';
  x += '</evtRemun></eSocial>';
  return { id: id, xml: x };
}

// Assina o evento (RSA-SHA256, enveloped, c14n) e devolve o XML assinado.
// cred = retorno de abrirPfx: { keyPem, certPem }
// S-1005: tabela de estabelecimentos. dados: { cnpj, ambiente, iniValid 'AAAA-MM', cnaePrep (7 digitos), seq, quando }
function montarS1005(dados) {
  var cnpj = so(dados.cnpj);
  if (cnpj.length !== 14) throw new Error('CNPJ invalido para o S-1005.');
  if (!/^\d{4}-\d{2}$/.test(dados.iniValid || '')) throw new Error('Inicio de validade deve ser AAAA-MM.');
  var cnae = so(dados.cnaePrep);
  if (cnae.length !== 7) throw new Error('CNAE preponderante deve ter 7 digitos.');
  var amb = Number(dados.ambiente) === 1 ? 1 : 2;
  var id = idEvento(1, cnpj, dados.quando, dados.seq);
  var x = '<?xml version="1.0" encoding="UTF-8"?>';
  x += '<eSocial xmlns="' + NS_S1005 + '">';
  x += '<evtTabEstab Id="' + id + '">';
  x += '<ideEvento>' + tag('tpAmb', amb) + tag('procEmi', 1) + tag('verProc', 'SacramentoERP-1.0') + '</ideEvento>';
  x += '<ideEmpregador>' + tag('tpInsc', 1) + tag('nrInsc', cnpj.slice(0, 8)) + '</ideEmpregador>';
  x += '<infoEstab><inclusao>';
  x += '<ideEstab>' + tag('tpInsc', 1) + tag('nrInsc', cnpj) + tag('iniValid', dados.iniValid) + '</ideEstab>';
  x += '<dadosEstab>' + tag('cnaePrep', cnae) + '</dadosEstab>';
  x += '</inclusao></infoEstab>';
  x += '</evtTabEstab></eSocial>';
  return { id: id, xml: x };
}

// S-1020: tabela de lotacoes tributarias. dados: { cnpj, ambiente, iniValid, codLotacao, tpLotacao '01', fpas '515', codTercs '0000', seq, quando }
function montarS1020(dados) {
  var cnpj = so(dados.cnpj);
  if (cnpj.length !== 14) throw new Error('CNPJ invalido para o S-1020.');
  if (!/^\d{4}-\d{2}$/.test(dados.iniValid || '')) throw new Error('Inicio de validade deve ser AAAA-MM.');
  var amb = Number(dados.ambiente) === 1 ? 1 : 2;
  var id = idEvento(1, cnpj, dados.quando, dados.seq);
  var x = '<?xml version="1.0" encoding="UTF-8"?>';
  x += '<eSocial xmlns="' + NS_S1020 + '">';
  x += '<evtTabLotacao Id="' + id + '">';
  x += '<ideEvento>' + tag('tpAmb', amb) + tag('procEmi', 1) + tag('verProc', 'SacramentoERP-1.0') + '</ideEvento>';
  x += '<ideEmpregador>' + tag('tpInsc', 1) + tag('nrInsc', cnpj.slice(0, 8)) + '</ideEmpregador>';
  x += '<infoLotacao><inclusao>';
  x += '<ideLotacao>' + tag('codLotacao', dados.codLotacao || 'LOT01') + tag('iniValid', dados.iniValid) + '</ideLotacao>';
  x += '<dadosLotacao>' + tag('tpLotacao', dados.tpLotacao || '01');
  x += '<fpasLotacao>' + tag('fpas', dados.fpas || '515') + tag('codTercs', dados.codTercs || '0000') + '</fpasLotacao>';
  x += '</dadosLotacao></inclusao></infoLotacao>';
  x += '</evtTabLotacao></eSocial>';
  return { id: id, xml: x };
}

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
  sig.computeSignature(xml, { location: { reference: "//*[local-name()='" + (xml.indexOf('<evtTabRubrica') > -1 ? 'evtTabRubrica' : xml.indexOf('<evtTabEstab') > -1 ? 'evtTabEstab' : xml.indexOf('<evtTabLotacao') > -1 ? 'evtTabLotacao' : xml.indexOf('<evtAdmissao') > -1 ? 'evtAdmissao' : xml.indexOf('<evtTSVInicio') > -1 ? 'evtTSVInicio' : xml.indexOf('<evtRemun') > -1 ? 'evtRemun' : 'evtInfoEmpregador') + "']", action: 'after' } });
  return sig.getSignedXml();
}

module.exports = { montarS1005: montarS1005, montarS1020: montarS1020, montarS1000: montarS1000, montarS1010: montarS1010, montarS2200: montarS2200, montarS2300: montarS2300, montarS1200: montarS1200, jornadaVigente: jornadaVigente, TESTE_TRABALHADOR: TESTE_TRABALHADOR, RUBRICAS_BASE: RUBRICAS_BASE, assinarEvento: assinarEvento, idEvento: idEvento };

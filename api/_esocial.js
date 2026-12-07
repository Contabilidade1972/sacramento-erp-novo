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
var NS_S1210 = 'http://www.esocial.gov.br/schema/evt/evtPgtos/v_S_01_03_00';
var NS_S1299 = 'http://www.esocial.gov.br/schema/evt/evtFechaEvPer/v_S_01_03_00';
var NS_S2299 = 'http://www.esocial.gov.br/schema/evt/evtDeslig/v_S_01_03_00';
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
  var id = idEvento(1, String(cnpj).slice(0, 8), dados.quando, dados.seq); // ID usa a raiz do CNPJ (igual ao ideEmpregador), completada com zeros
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
  // indOptRegEletron: não vai para empregador pessoa jurídica (o ambiente de testes recusou com a ocorrência 2, 07/12/2026).
  x += '</infoCadastro></inclusao></infoEmpregador>';
  x += '</evtInfoEmpregador></eSocial>';
  return { id: id, xml: x };
}


// Rubricas basicas. natRubr = Tabela 03; tpRubr 1 provento, 2 desconto.
// Incidencias pela lei e pelas tabelas do eSocial (codIncCP: 00 nao e base, 11 mensal, 12 13o;
// codIncIRRF: 11 mensal, 12 13o, 79 outras isencoes; codIncFGTS: 00 nao e base, 11 mensal, 12 13o, 21 aviso previo indenizado):
//  - saldo de salario e 13o: INSS, IRRF e FGTS (Lei 8.212/91 art. 28; Lei 8.036/90 art. 15);
//  - aviso previo indenizado: sem INSS (STJ Tema 478, REsp 1.230.957), IRRF isento (indenizacao, Lei 7.713/88 art. 6o V),
//    FGTS devido (Sumula 305 do TST); o 13o sobre o aviso (natureza 6001) tem INSS (STJ Tema 1170) e FGTS como o aviso (21);
//  - descontos: INSS (9201) codIncCP 31/32 e IRRF 41/42 (deducao PSO); IRRF retido (9203) codIncIRRF 31/32;
//  - salario-familia (1409): codIncCP 51, IR isento (Lei 8.213/91 art. 70: nao e salario nem se incorpora);
//  - ferias indenizadas com 1/3: sem INSS (Lei 8.212/91 art. 28, par. 9o, 'd'), IRRF isento (Sumula 386 do STJ), sem FGTS.
// As de rescisao (RES...) usam as naturezas da Tabela 03 S-1.3: 6000 saldo de salario, 6002 13o proporcional,
// 6003 aviso previo indenizado, 6006 ferias proporcionais e 6007 ferias vencidas (com o terco constitucional).
var RUBRICAS_BASE = [
  { cod: 'SAL001', dsc: 'Salario mensal', nat: '1000', tp: 1, cp: '11', irrf: '11', fgts: '11', pis: '11' },
  // Tabela 03, natureza 3508: retiradas (pro-labore) de proprietarios ou socios. Contribuinte individual (categoria 723): INSS e IRRF mensais, sem FGTS.
  { cod: 'PROLAB', dsc: 'Pro-labore de socio', nat: '3508', tp: 1, cp: '11', irrf: '11', fgts: '00', pis: '00' },
  { cod: 'RESSAL', dsc: 'Saldo de salario na rescisao', nat: '6000', tp: 1, cp: '11', irrf: '11', fgts: '11', pis: '11' },
  { cod: 'RESAVI', dsc: 'Aviso previo indenizado', nat: '6003', tp: 1, cp: '00', irrf: '79', fgts: '21', pis: '00' },
  { cod: 'RES13P', dsc: '13o salario proporcional na rescisao', nat: '6002', tp: 1, cp: '12', irrf: '12', fgts: '12', pis: '12' },
  { cod: 'RES13A', dsc: '13o salario sobre o aviso previo indenizado', nat: '6001', tp: 1, cp: '12', irrf: '12', fgts: '21', pis: '12' },
  { cod: 'RESFVE', dsc: 'Ferias vencidas na rescisao', nat: '6007', tp: 1, cp: '00', irrf: '79', fgts: '00', pis: '00' },
  { cod: 'RESFVT', dsc: 'Terco constitucional das ferias vencidas', nat: '6007', tp: 1, cp: '00', irrf: '79', fgts: '00', pis: '00' },
  { cod: 'RESFPR', dsc: 'Ferias proporcionais na rescisao', nat: '6006', tp: 1, cp: '00', irrf: '79', fgts: '00', pis: '00' },
  { cod: 'RESFPT', dsc: 'Terco constitucional das ferias proporcionais', nat: '6006', tp: 1, cp: '00', irrf: '79', fgts: '00', pis: '00' },
  { cod: 'INSS01', dsc: 'Desconto INSS do empregado', nat: '9201', tp: 2, cp: '31', irrf: '41', fgts: '00', pis: '00' },
  { cod: 'INSS13', dsc: 'Desconto INSS do empregado sobre o 13o', nat: '9201', tp: 2, cp: '32', irrf: '42', fgts: '00', pis: '00' },
  { cod: 'IRRF01', dsc: 'Desconto IRRF', nat: '9203', tp: 2, cp: '00', irrf: '31', fgts: '00', pis: '00' },
  { cod: 'IRRF13', dsc: 'Desconto IRRF sobre o 13o', nat: '9203', tp: 2, cp: '00', irrf: '32', fgts: '00', pis: '00' },
  { cod: 'SALFAM', dsc: 'Salario-familia', nat: '1409', tp: 1, cp: '51', irrf: '79', fgts: '00', pis: '00' },
  { cod: 'DSR001', dsc: 'DSR sobre horas extras, adicional noturno e comissoes', nat: '1012', tp: 1, cp: '11', irrf: '11', fgts: '11', pis: '11' },
  { cod: 'PENS01', dsc: 'Desconto de pensao alimenticia', nat: '9213', tp: 2, cp: '00', irrf: '51', fgts: '00', pis: '00' },
  // Eventos da folha mensal (naturezas vigentes da Tabela 03 S-1.3)
  { cod: 'HE0050', dsc: 'Horas extras 50%', nat: '1003', tp: 1, cp: '11', irrf: '11', fgts: '11', pis: '11' },
  { cod: 'HE0100', dsc: 'Horas extras 100%', nat: '1003', tp: 1, cp: '11', irrf: '11', fgts: '11', pis: '11' },
  { cod: 'ADN001', dsc: 'Adicional noturno', nat: '1205', tp: 1, cp: '11', irrf: '11', fgts: '11', pis: '11' },
  { cod: 'PER001', dsc: 'Adicional de periculosidade', nat: '1203', tp: 1, cp: '11', irrf: '11', fgts: '11', pis: '11' },
  { cod: 'INS001', dsc: 'Adicional de insalubridade', nat: '1202', tp: 1, cp: '11', irrf: '11', fgts: '11', pis: '11' },
  { cod: 'COM001', dsc: 'Comissoes', nat: '1207', tp: 1, cp: '11', irrf: '11', fgts: '11', pis: '11' },
  { cod: 'GRA001', dsc: 'Gratificacoes', nat: '1211', tp: 1, cp: '11', irrf: '11', fgts: '11', pis: '11' },
  { cod: 'AJC001', dsc: 'Ajuda de custo e outros proventos sem incidencia', nat: '1603', tp: 1, cp: '00', irrf: '79', fgts: '00', pis: '00' },
  { cod: 'FAL001', dsc: 'Faltas', nat: '9207', tp: 2, cp: '11', irrf: '11', fgts: '11', pis: '11' },
  { cod: 'ATR001', dsc: 'Atrasos', nat: '9208', tp: 2, cp: '11', irrf: '11', fgts: '11', pis: '11' },
  { cod: 'VTR001', dsc: 'Desconto de vale-transporte', nat: '9216', tp: 2, cp: '00', irrf: '09', fgts: '00', pis: '00' },
  { cod: 'SAU001', dsc: 'Desconto de plano de saude', nat: '9219', tp: 2, cp: '00', irrf: '67', fgts: '00', pis: '00' },
  { cod: 'ADT001', dsc: 'Desconto de adiantamento salarial', nat: '9200', tp: 2, cp: '00', irrf: '09', fgts: '00', pis: '00' },
  { cod: 'OUD001', dsc: 'Outros descontos', nat: '9299', tp: 2, cp: '00', irrf: '09', fgts: '00', pis: '00' },
  // Tabela 03, natureza 6901: valor descontado de quem pediu demissao e nao cumpriu o aviso previo (CLT art. 487, par. 2).
  { cod: 'AVD001', dsc: 'Desconto do aviso previo nao cumprido', nat: '6901', tp: 2, cp: '00', irrf: '09', fgts: '00', pis: '00' }
];

function montarS1010(dados, r) {
  var cnpj = so(dados.cnpj);
  if (cnpj.length !== 14) throw new Error('CNPJ invalido para o S-1010.');
  if (!/^\d{4}-\d{2}$/.test(dados.iniValid || '')) throw new Error('Inicio de validade deve ser AAAA-MM.');
  var amb = Number(dados.ambiente) === 1 ? 1 : 2;
  var id = idEvento(1, String(cnpj).slice(0, 8), dados.quando, dados.seq); // ID usa a raiz do CNPJ (igual ao ideEmpregador), completada com zeros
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
  var id = idEvento(1, String(cnpj).slice(0, 8), dados.quando, dados.seq); // ID usa a raiz do CNPJ (igual ao ideEmpregador), completada com zeros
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


// Jornada semanal maxima vigente em uma data (EC 141/2026, publicada em 16/10/2026, art. 6o):
// 44h ate 16/12/2026, 42h a partir de 17/12/2026 e 40h a partir de 17/12/2027.
// divisor do salario-hora = horas semanais x 5 (220, 210, 200).
function jornadaVigente(dataISO) {
  var d = String(dataISO || '').slice(0, 10);
  var h = d < '2026-12-17' ? 44 : (d < '2027-12-17' ? 42 : 40);
  return { horasSemana: h, divisor: h * 5 };
}

// S-1200 - remuneracao do trabalhador vinculado ao RGPS (apuracao mensal).
// dados: { cnpj, ambiente, perApur 'AAAA-MM', seq, quando, cpf, codCateg, matricula, codLotacao, itens: [{cod, valor}] }
function montarS1200(dados) {
  var cnpj = so(dados.cnpj);
  if (cnpj.length !== 14) throw new Error('CNPJ invalido para o S-1200.');
  if (!/^\d{4}-\d{2}$/.test(dados.perApur || '')) throw new Error('Periodo de apuracao deve ser AAAA-MM.');
  var id = idEvento(1, String(cnpj).slice(0, 8), dados.quando, dados.seq); // ID usa a raiz do CNPJ (igual ao ideEmpregador), completada com zeros
  var amb = Number(dados.ambiente) === 1 ? 1 : 2;
  var x = '<?xml version="1.0" encoding="UTF-8"?><eSocial xmlns="' + NS_S1200 + '"><evtRemun Id="' + id + '">';
  x += '<ideEvento>' + tag('indRetif', 1) + tag('indApuracao', 1) + tag('perApur', dados.perApur) + tag('tpAmb', amb) + tag('procEmi', 1) + tag('verProc', 'SacramentoERP-1.0') + '</ideEvento>';
  x += '<ideEmpregador>' + tag('tpInsc', 1) + tag('nrInsc', cnpj.slice(0, 8)) + '</ideEmpregador>';
  x += '<ideTrabalhador>' + tag('cpfTrab', so(dados.cpf));
  // infoComplem: obrigatório quando o trabalhador não tem S-2200/S-2300 (ex.: sócio com pró-labore, categoria 723)
  if (dados.infoComplem) {
    if (!dados.infoComplem.nome || !/^\d{4}-\d{2}-\d{2}$/.test(dados.infoComplem.dtNascto || '')) throw new Error('Nome e data de nascimento sao obrigatorios para ' + so(dados.cpf) + ' (sem cadastro no eSocial).');
    x += '<infoComplem>' + tag('nmTrab', String(dados.infoComplem.nome).slice(0, 70)) + tag('dtNascto', dados.infoComplem.dtNascto) + '</infoComplem>';
  }
  x += '</ideTrabalhador>';
  x += '<dmDev>' + tag('ideDmDev', dados.ideDmDev || 'DM001') + tag('codCateg', dados.codCateg || '101');
  x += '<infoPerApur><ideEstabLot>' + tag('tpInsc', 1) + tag('nrInsc', cnpj) + tag('codLotacao', dados.codLotacao || 'LOT01');
  x += '<remunPerApur>' + (dados.matricula ? tag('matricula', dados.matricula) : '');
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
  var id = idEvento(1, String(cnpj).slice(0, 8), dados.quando, dados.seq); // ID usa a raiz do CNPJ (igual ao ideEmpregador), completada com zeros
  var x = '<?xml version="1.0" encoding="UTF-8"?>';
  x += '<eSocial xmlns="' + NS_S1005 + '">';
  x += '<evtTabEstab Id="' + id + '">';
  x += '<ideEvento>' + tag('tpAmb', amb) + tag('procEmi', 1) + tag('verProc', 'SacramentoERP-1.0') + '</ideEvento>';
  x += '<ideEmpregador>' + tag('tpInsc', 1) + tag('nrInsc', cnpj.slice(0, 8)) + '</ideEmpregador>';
  x += '<infoEstab><inclusao>';
  x += '<ideEstab>' + tag('tpInsc', 1) + tag('nrInsc', cnpj) + tag('iniValid', dados.iniValid) + '</ideEstab>';
  // FAP do estabelecimento (Fator Acidentário de Prevenção, publicado no FAPWeb; 1.0000 quando a Previdência não calculou).
  var fap = dados.fap == null || dados.fap === '' ? null : Number(String(dados.fap).replace(',', '.'));
  if (fap != null && !(fap >= 0.5 && fap <= 2)) throw new Error('FAP deve estar entre 0,5000 e 2,0000.');
  x += '<dadosEstab>' + tag('cnaePrep', cnae) + (fap != null ? '<aliqGilrat>' + tag('fap', fap.toFixed(4)) + '</aliqGilrat>' : '') + '</dadosEstab>';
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
  var id = idEvento(1, String(cnpj).slice(0, 8), dados.quando, dados.seq); // ID usa a raiz do CNPJ (igual ao ideEmpregador), completada com zeros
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

// ---- Eventos periodicos de pagamento e fechamento; desligamento ----

// S-1210 - pagamentos de rendimentos do trabalho.
// dados: { cnpj, ambiente, perApur 'AAAA-MM', seq, quando, cpf,
//          pagamentos: [{ dtPgto 'AAAA-MM-DD', tpPgto (1 folha/S-1200, 2 rescisao/S-2299 ...), perRef 'AAAA-MM', ideDmDev, vrLiq }] }
function montarS1210(dados) {
  var cnpj = so(dados.cnpj);
  if (cnpj.length !== 14) throw new Error('CNPJ invalido para o S-1210.');
  if (!/^\d{4}-\d{2}$/.test(dados.perApur || '')) throw new Error('Periodo de apuracao deve ser AAAA-MM.');
  if (so(dados.cpf).length !== 11) throw new Error('CPF invalido para o S-1210.');
  var pg = dados.pagamentos || [];
  if (!pg.length) throw new Error('Informe ao menos um pagamento no S-1210.');
  var id = idEvento(1, String(cnpj).slice(0, 8), dados.quando, dados.seq); // ID usa a raiz do CNPJ (igual ao ideEmpregador), completada com zeros
  var amb = Number(dados.ambiente) === 1 ? 1 : 2;
  var x = '<?xml version="1.0" encoding="UTF-8"?><eSocial xmlns="' + NS_S1210 + '"><evtPgtos Id="' + id + '">';
  x += '<ideEvento>' + tag('indRetif', 1) + tag('perApur', dados.perApur) + tag('tpAmb', amb) + tag('procEmi', 1) + tag('verProc', 'SacramentoERP-1.0') + '</ideEvento>';
  x += '<ideEmpregador>' + tag('tpInsc', 1) + tag('nrInsc', cnpj.slice(0, 8)) + '</ideEmpregador>';
  x += '<ideBenef>' + tag('cpfBenef', so(dados.cpf));
  pg.forEach(function (p) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.dtPgto || '')) throw new Error('Data de pagamento invalida no S-1210.');
    if (String(p.dtPgto).slice(0, 7) !== dados.perApur) throw new Error('No S-1210 a data de pagamento tem de cair no periodo de apuracao ' + dados.perApur + '.');
    x += '<infoPgto>' + tag('dtPgto', p.dtPgto) + tag('tpPgto', p.tpPgto || 1) + tag('perRef', p.perRef) + tag('ideDmDev', p.ideDmDev) + tag('vrLiq', Number(p.vrLiq).toFixed(2)) + '</infoPgto>';
  });
  x += '</ideBenef></evtPgtos></eSocial>';
  return { id: id, xml: x };
}

// S-1299 - fechamento dos eventos periodicos do mes. dados: { cnpj, ambiente, perApur, seq, quando,
//          temRemun (houve S-1200), temPgtos (houve S-1210) }
function montarS1299(dados) {
  var cnpj = so(dados.cnpj);
  if (cnpj.length !== 14) throw new Error('CNPJ invalido para o S-1299.');
  if (!/^\d{4}-\d{2}$/.test(dados.perApur || '')) throw new Error('Periodo de apuracao deve ser AAAA-MM.');
  var id = idEvento(1, String(cnpj).slice(0, 8), dados.quando, dados.seq); // ID usa a raiz do CNPJ (igual ao ideEmpregador), completada com zeros
  var amb = Number(dados.ambiente) === 1 ? 1 : 2;
  var sn = function (v) { return v ? 'S' : 'N'; };
  var x = '<?xml version="1.0" encoding="UTF-8"?><eSocial xmlns="' + NS_S1299 + '"><evtFechaEvPer Id="' + id + '">';
  x += '<ideEvento>' + tag('indApuracao', 1) + tag('perApur', dados.perApur) + tag('tpAmb', amb) + tag('procEmi', 1) + tag('verProc', 'SacramentoERP-1.0') + '</ideEvento>';
  x += '<ideEmpregador>' + tag('tpInsc', 1) + tag('nrInsc', cnpj.slice(0, 8)) + '</ideEmpregador>';
  x += '<infoFech>' + tag('evtRemun', sn(dados.temRemun)) + tag('evtPgtos', sn(dados.temPgtos)) + tag('evtComProd', 'N') + tag('evtContratAvNP', 'N') + tag('evtInfoComplPer', 'N') + '</infoFech>';
  x += '</evtFechaEvPer></eSocial>';
  return { id: id, xml: x };
}

// Motivo de desligamento do ERP -> Tabela 19 do eSocial.
var MOTIVO_DESLIG = { justa: '01', sem_justa: '02', termino: '06', pedido: '07', acordo: '33' };
// Codigo da linha do termo de rescisao do ERP -> rubrica do S-1010 (descontos usam as rubricas de INSS/IRRF).
var RUBRICA_RESC = { SAL: 'RESSAL', AVI: 'RESAVI', '13P': 'RES13P', '13A': 'RES13A', FVE: 'RESFVE', FVT: 'RESFVT', FPR: 'RESFPR', FPT: 'RESFPT', INS: 'INSS01', IN13: 'INSS13', IRS: 'IRRF01', IR13: 'IRRF13', VT: 'VTR001', AVD: 'AVD001', OUT: 'OUD001' };

// S-2299 - desligamento. dados: { cnpj, ambiente, seq, quando, cpf, matricula, motivo (do ERP) ou mtvDeslig (Tabela 19),
//          dtDeslig, dtProjFimAPI (fim projetado do aviso indenizado, se houver), codLotacao, indSimples (1, 2 ou 3, se Simples),
//          verbas: [{ cod (codigo do ERP ou rubrica), valor }] }
function montarS2299(dados) {
  var cnpj = so(dados.cnpj);
  if (cnpj.length !== 14) throw new Error('CNPJ invalido para o S-2299.');
  if (so(dados.cpf).length !== 11) throw new Error('CPF invalido para o S-2299.');
  if (!dados.matricula) throw new Error('Matricula obrigatoria no S-2299.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dados.dtDeslig || '')) throw new Error('Data de desligamento invalida.');
  var mtv = dados.mtvDeslig || MOTIVO_DESLIG[dados.motivo];
  if (!/^\d{2}$/.test(mtv || '')) throw new Error('Motivo de desligamento sem correspondencia na Tabela 19.');
  var c = cabecalhoEvento('evtDeslig', NS_S2299, cnpj, dados), x = c.x;
  x += '<ideVinculo>' + tag('cpfTrab', so(dados.cpf)) + tag('matricula', dados.matricula) + '</ideVinculo>';
  x += '<infoDeslig>' + tag('mtvDeslig', mtv) + tag('dtDeslig', dados.dtDeslig);
  var api = !!dados.dtProjFimAPI;
  x += tag('indPagtoAPI', api ? 'S' : 'N');
  if (api) x += tag('dtProjFimAPI', dados.dtProjFimAPI);
  x += tag('pensAlim', 0);
  var verbas = (dados.verbas || []).filter(function (v) { return Number(v.valor) > 0; });
  if (verbas.length) {
    x += '<verbasResc><dmDev>' + tag('ideDmDev', dados.ideDmDev || 'RESC001');
    x += '<infoPerApur><ideEstabLot>' + tag('tpInsc', 1) + tag('nrInsc', cnpj) + tag('codLotacao', dados.codLotacao || 'LOT01');
    verbas.forEach(function (v) {
      var cod = RUBRICA_RESC[v.cod] || v.cod;
      x += '<detVerbas>' + tag('codRubr', cod) + tag('ideTabRubr', 'TAB01') + tag('vrRubr', Number(v.valor).toFixed(2)) + '</detVerbas>';
    });
    if (dados.indSimples) x += '<infoSimples>' + tag('indSimples', dados.indSimples) + '</infoSimples>';
    x += '</ideEstabLot></infoPerApur></dmDev></verbasResc>';
  }
  x += '</infoDeslig></evtDeslig></eSocial>';
  return { id: c.id, xml: x };
}

// Codigo da linha do holerite do ERP (folha_itens.detalhe) -> rubrica do S-1010.
var RUBRICA_FOLHA = { '001': 'SAL001', HE50: 'HE0050', HE100: 'HE0100', ADN: 'ADN001', PERIC: 'PER001', INSAL: 'INS001', COMIS: 'COM001', GRAT: 'GRA001',
  DSR: 'DSR001', OUTP: 'AJC001', SF: 'SALFAM', FALTA: 'FAL001', ATRASO: 'ATR001', VT: 'VTR001', SAUDE: 'SAU001', ADIANT: 'ADT001', OUTD: 'OUD001',
  INSS: 'INSS01', IRRF: 'IRRF01', PENSAO: 'PENS01' };

// Monta S-1200 (um por trabalhador), S-1210 (pagamento) e S-1299 (fechamentos) a partir da folha gravada.
// folha: { cnpj, ambiente, competencia 'AAAA-MM', dataPagamento 'AAAA-MM-DD', codLotacao, itens: [{ cpf, matricula, codCateg, nome, liquido, detalhe: [{cod, prov, desc_v}] }] }
function eventosDaFolha(folha) {
  var comp = folha.competencia, dtPg = folha.dataPagamento, perPg = String(dtPg || '').slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(comp || '')) throw new Error('Competencia invalida.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dtPg || '')) throw new Error('Informe a data do pagamento.');
  if (perPg < comp) throw new Error('O pagamento nao pode ser antes da competencia.');
  var eventos = [], avisos = [], seq = 1;
  (folha.itens || []).forEach(function (it, i) {
    var cpf = so(it.cpf);
    if (cpf.length !== 11) { avisos.push((it.nome || 'Funcionario ' + (i + 1)) + ': sem CPF valido, fica fora do eSocial.'); return; }
    var dm = 'DM' + comp.replace('-', '') + String(i + 1).padStart(3, '0');
    var itens = [], semRubrica = [];
    (it.detalhe || []).forEach(function (l) {
      var v = Number(l.prov || 0) > 0 ? Number(l.prov) : Number(l.desc_v || 0);
      if (!(v > 0)) return;
      var cod = RUBRICA_FOLHA[l.cod];
      if (!cod) { semRubrica.push(l.cod); return; }
      itens.push({ cod: cod, valor: v });
    });
    if (semRubrica.length) avisos.push((it.nome || cpf) + ': linhas sem rubrica no eSocial (' + semRubrica.join(', ') + ').');
    var r = montarS1200({ cnpj: folha.cnpj, ambiente: folha.ambiente, perApur: comp, seq: seq++, cpf: cpf, codCateg: it.codCateg || '101',
      matricula: it.matricula || ('MAT' + so(it.colaborador_id || i + 1)), codLotacao: folha.codLotacao || 'LOT01', ideDmDev: dm, itens: itens });
    eventos.push({ rubrica: 'S-1200', descricao: 'Remuneracao ' + comp + ' - ' + (it.nome || cpf), id: r.id, xml: r.xml });
    if (Number(it.liquido) > 0) {
      var p = montarS1210({ cnpj: folha.cnpj, ambiente: folha.ambiente, perApur: perPg, seq: seq++, cpf: cpf,
        pagamentos: [{ dtPgto: dtPg, tpPgto: 1, perRef: comp, ideDmDev: dm, vrLiq: Number(it.liquido) }] });
      eventos.push({ rubrica: 'S-1210', descricao: 'Pagamento em ' + dtPg + ' - ' + (it.nome || cpf), id: p.id, xml: p.xml });
    }
  });
  var temRemun = eventos.some(function (e) { return e.rubrica === 'S-1200'; }), temPg = eventos.some(function (e) { return e.rubrica === 'S-1210'; });
  if (temRemun) {
    var f1 = montarS1299({ cnpj: folha.cnpj, ambiente: folha.ambiente, perApur: comp, seq: seq++, temRemun: true, temPgtos: perPg === comp && temPg });
    eventos.push({ rubrica: 'S-1299', descricao: 'Fechamento de ' + comp, id: f1.id, xml: f1.xml });
  }
  if (temPg && perPg !== comp) {
    var f2 = montarS1299({ cnpj: folha.cnpj, ambiente: folha.ambiente, perApur: perPg, seq: seq++, temRemun: false, temPgtos: true });
    eventos.push({ rubrica: 'S-1299', descricao: 'Fechamento de ' + perPg + ' (pagamentos)', id: f2.id, xml: f2.xml });
  }
  return { eventos: eventos, avisos: avisos };
}

// Pró-labore dos sócios (categoria 723, sem S-2300): S-1200 + S-1210 por sócio. O S-1299 vai em lote separado (depois de processados).
// p = { cnpj, ambiente, competencia 'AAAA-MM', dataPagamento 'AAAA-MM-DD', itens: [{ cpf, nome, dtNascto, bruto, inss, irrf, liquido }] }
function eventosProLabore(p) {
  var comp = p.competencia, dtPg = p.dataPagamento, perPg = String(dtPg || '').slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(comp || '')) throw new Error('Competencia invalida.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dtPg || '')) throw new Error('Informe a data do pagamento do pro-labore.');
  if (perPg < comp) throw new Error('O pagamento nao pode ser antes da competencia.');
  var eventos = [], avisos = [], seq = p.seqInicial || 1;
  (p.itens || []).forEach(function (it, i) {
    var cpf = so(it.cpf);
    if (cpf.length !== 11) { avisos.push((it.nome || 'Socio') + ': sem CPF valido, fica fora do eSocial.'); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(it.dtNascto || '')) { avisos.push((it.nome || cpf) + ': cadastre a data de nascimento em Socios (o eSocial exige).'); return; }
    var dm = 'PL' + comp.replace('-', '') + String(i + 1).padStart(3, '0');
    var itens = [{ cod: 'PROLAB', valor: Number(it.bruto) }];
    if (Number(it.inss) > 0) itens.push({ cod: 'INSS01', valor: Number(it.inss) });
    if (Number(it.irrf) > 0) itens.push({ cod: 'IRRF01', valor: Number(it.irrf) });
    var r = montarS1200({ cnpj: p.cnpj, ambiente: p.ambiente, quando: p.quando, perApur: comp, seq: seq++, cpf: cpf, codCateg: '723', codLotacao: p.codLotacao || 'LOT01',
      ideDmDev: dm, itens: itens, infoComplem: { nome: it.nome, dtNascto: it.dtNascto } });
    eventos.push({ rubrica: 'S-1200', descricao: 'Pro-labore ' + comp + ' - ' + (it.nome || cpf), id: r.id, xml: r.xml });
    if (Number(it.liquido) > 0) {
      var pg = montarS1210({ cnpj: p.cnpj, ambiente: p.ambiente, quando: p.quando, perApur: perPg, seq: seq++, cpf: cpf,
        pagamentos: [{ dtPgto: dtPg, tpPgto: 1, perRef: comp, ideDmDev: dm, vrLiq: Number(it.liquido) }] });
      eventos.push({ rubrica: 'S-1210', descricao: 'Pagamento do pro-labore em ' + dtPg + ' - ' + (it.nome || cpf), id: pg.id, xml: pg.xml });
    }
  });
  return { eventos: eventos, avisos: avisos };
}

function certBase64(certPem) { return String(certPem || '').replace(/-----(BEGIN|END) CERTIFICATE-----/g, '').replace(/\s+/g, ''); }
function assinarEvento(xml, id, cred) {
  var sig = new SignedXml({
    privateKey: cred.keyPem,
    publicCert: cred.certPem,
    signatureAlgorithm: 'http://www.w3.org/2001/04/xmldsig-more#rsa-sha256',
    canonicalizationAlgorithm: C14N,
    getKeyInfoContent: function () {
      return '<X509Data><X509Certificate>' + certBase64(cred.certPem) + '</X509Certificate></X509Data>';
    }
  });
  // O eSocial exige a assinatura sobre o documento inteiro: Reference com URI vazio (erro 142 se vier "#Id").
  sig.addReference({
    xpath: '/*',
    isEmptyUri: true,
    transforms: ['http://www.w3.org/2000/09/xmldsig#enveloped-signature', C14N],
    digestAlgorithm: 'http://www.w3.org/2001/04/xmlenc#sha256'
  });
  var m = /<(evt[A-Za-z]+) Id=/.exec(xml);
  if (!m) throw new Error('Evento do eSocial nao reconhecido para assinatura.');
  sig.computeSignature(xml, { location: { reference: "//*[local-name()='" + m[1] + "']", action: 'after' } });
  return sig.getSignedXml();
}

// S-2299 a partir de uma rescisao efetivada no ERP (tabela folha_rescisoes).
// resc: { id, cpf, nome, data_desligamento, motivo, aviso, dados: { res: { linhas, projecao } } }, colab: { matricula }
function eventoDaRescisao(resc, colab, opc) {
  opc = opc || {};
  var res = (resc.dados && resc.dados.res) || {}, avisos = [];
  var verbas = (res.linhas || []).map(function (l) {
    var v = Number(l.prov) > 0 ? Number(l.prov) : Number(l.desc_v);
    return { cod: l.cod, valor: Math.round(v * 100) / 100 };
  }).filter(function (v) { return v.valor > 0; });
  verbas.forEach(function (v) { if (!RUBRICA_RESC[v.cod]) avisos.push('Verba ' + v.cod + ' sem rubrica no eSocial: confira o S-1010.'); });
  var dtProj = null, temAvi = verbas.some(function (v) { return v.cod === 'AVI'; });
  if (temAvi && res.projecao) {
    var m = String(res.projecao).match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    dtProj = m ? m[3] + '-' + m[2] + '-' + m[1] : (/^\d{4}-\d{2}-\d{2}$/.test(res.projecao) ? res.projecao : null);
  }
  var mat = colab && colab.matricula;
  if (!mat) avisos.push('Funcionario ' + (resc.nome || '') + ' sem matricula no cadastro: o S-2299 precisa da mesma matricula do S-2200.');
  var ev = montarS2299({ cnpj: opc.cnpj, ambiente: opc.ambiente || 2, seq: opc.seq || 1, cpf: resc.cpf, matricula: mat || 'SEM-MATRICULA',
    motivo: resc.motivo, dtDeslig: String(resc.data_desligamento).slice(0, 10), dtProjFimAPI: dtProj,
    codLotacao: opc.codLotacao || 'LOT01', indSimples: opc.indSimples, verbas: verbas });
  return { evento: ev, avisos: avisos };
}

// ===================== Comunicação com o eSocial (lote de eventos) =====================
// WSDL v1_1_0 (nfephp-org/sped-esocial, schemes/comunicacao/v1_5_0). Por ora só o ambiente de testes (producao restrita).
var WS = {
  producao_restrita: {
    envio: 'https://webservices.producaorestrita.esocial.gov.br/servicos/empregador/enviarloteeventos/WsEnviarLoteEventos.svc',
    consulta: 'https://webservices.producaorestrita.esocial.gov.br/servicos/empregador/consultarloteeventos/WsConsultarLoteEventos.svc'
  }
};
var NS_ENVIO_WS = 'http://www.esocial.gov.br/servicos/empregador/lote/eventos/envio/v1_1_0';
var NS_CONS_WS = 'http://www.esocial.gov.br/servicos/empregador/lote/eventos/envio/consulta/retornoProcessamento/v1_1_0';
var ACAO_ENVIO = NS_ENVIO_WS + '/ServicoEnviarLoteEventos/EnviarLoteEventos';
var ACAO_CONS = NS_CONS_WS + '/ServicoConsultarLoteEventos/ConsultarLoteEventos';
var NS_LOTE = 'http://www.esocial.gov.br/schema/lote/eventos/envio/v1_1_1';
var NS_CONSULTA = 'http://www.esocial.gov.br/schema/lote/eventos/envio/consulta/retornoProcessamento/v1_0_0';
// Grupo do lote: 1 = eventos de tabela, 2 = não periódicos, 3 = periódicos.
var GRUPO_EVENTO = { evtInfoEmpregador: 1, evtTabEstab: 1, evtTabRubrica: 1, evtTabLotacao: 1, evtAdmissao: 2, evtTSVInicio: 2, evtDeslig: 2,
  evtRemun: 3, evtPgtos: 3, evtFechaEvPer: 3 };

function semDeclaracao(xml) { return String(xml).replace(/^\s*<\?xml[^>]*\?>\s*/, ''); }
function grupoDoEvento(xml) { var m = /<(evt[A-Za-z]+) Id=/.exec(xml); return m ? GRUPO_EVENTO[m[1]] : null; }

// Lote dentro do envelope SOAP. eventos: [{ id, xml (já assinado) }], no máximo 50, todos do mesmo grupo.
function montarLoteEnvio(p) {
  var cnpjE = so(p.cnpjEmpregador), cnpjT = so(p.cnpjTransmissor || p.cnpjEmpregador);
  if (cnpjE.length !== 14) throw new Error('CNPJ do empregador invalido.');
  if (cnpjT.length !== 14 && cnpjT.length !== 11) throw new Error('CNPJ/CPF do transmissor invalido.');
  var evs = p.eventos || [];
  if (!evs.length || evs.length > 50) throw new Error('O lote deve ter de 1 a 50 eventos.');
  var g = Number(p.grupo);
  evs.forEach(function (e) { var ge = grupoDoEvento(e.xml); if (ge !== g) throw new Error('Evento ' + e.id + ' nao pertence ao grupo ' + g + ' do lote.'); });
  var lote = '<eSocial xmlns="' + NS_LOTE + '"><envioLoteEventos grupo="' + g + '">' +
    '<ideEmpregador>' + tag('tpInsc', 1) + tag('nrInsc', cnpjE.slice(0, 8)) + '</ideEmpregador>' +
    '<ideTransmissor>' + tag('tpInsc', cnpjT.length === 14 ? 1 : 2) + tag('nrInsc', cnpjT) + '</ideTransmissor><eventos>' +
    evs.map(function (e) { return '<evento Id="' + e.id + '">' + semDeclaracao(e.xml) + '</evento>'; }).join('') +
    '</eventos></envioLoteEventos></eSocial>';
  return { lote: lote, soap: envelope('<v1:EnviarLoteEventos xmlns:v1="' + NS_ENVIO_WS + '"><v1:loteEventos>' + lote + '</v1:loteEventos></v1:EnviarLoteEventos>') };
}
function montarConsultaLote(protocolo) {
  var pr = String(protocolo || '').trim();
  if (!/^[\d.]{10,40}$/.test(pr)) throw new Error('Protocolo de envio invalido.');
  var x = '<eSocial xmlns="' + NS_CONSULTA + '"><consultaLoteEventos>' + tag('protocoloEnvio', pr) + '</consultaLoteEventos></eSocial>';
  return { consulta: x, soap: envelope('<v1:ConsultarLoteEventos xmlns:v1="' + NS_CONS_WS + '"><v1:consulta>' + x + '</v1:consulta></v1:ConsultarLoteEventos>') };
}
function envelope(corpo) {
  return '<?xml version="1.0" encoding="UTF-8"?><soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"><soapenv:Header/><soapenv:Body>' + corpo + '</soapenv:Body></soapenv:Envelope>';
}

// ---- leitura das respostas (sem dependências: busca por nome local das tags) ----
function desesc(t) { return String(t || '').replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(Number(n)); }).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'); }
function pegar(xml, nome) { var m = new RegExp('<(?:[\\w-]+:)?' + nome + '(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w-]+:)?' + nome + '>').exec(xml); return m ? m[1] : null; }
function todos(xml, nome) { var r = [], re = new RegExp('<(?:[\\w-]+:)?' + nome + '(\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w-]+:)?' + nome + '>', 'g'), m; while ((m = re.exec(xml))) r.push({ attrs: m[1] || '', corpo: m[2] }); return r; }
function txt(xml, nome) { var v = pegar(xml, nome); return v == null ? null : desesc(v.replace(/<[^>]+>/g, '')).trim(); }
function ocorrencias(xml) {
  return todos(xml, 'ocorrencia').map(function (o) { return { codigo: txt(o.corpo, 'codigo'), descricao: txt(o.corpo, 'descricao'), tipo: txt(o.corpo, 'tipo'), localizacao: txt(o.corpo, 'localizacao') }; });
}
function soapFault(xml) { var f = pegar(xml, 'Fault'); return f ? (txt(f, 'faultstring') || 'Erro SOAP') : null; }
function lerRetornoEnvio(xml) {
  var fault = soapFault(xml); if (fault) return { ok: false, cdResposta: null, descResposta: fault, protocolo: null, ocorrencias: [] };
  var st = pegar(xml, 'status') || '';
  var cd = txt(st, 'cdResposta');
  return { ok: cd === '201', cdResposta: cd, descResposta: txt(st, 'descResposta'), protocolo: txt(xml, 'protocoloEnvio'), ocorrencias: ocorrencias(st) };
}
// cdResposta do lote: 101 = em processamento (consultar de novo depois); 201 = processado com sucesso; outros = erro.
function lerRetornoConsulta(xml) {
  var fault = soapFault(xml); if (fault) return { ok: false, emProcessamento: false, cdResposta: null, descResposta: fault, eventos: [] };
  var st = pegar(xml, 'status') || '';
  var cd = txt(st, 'cdResposta');
  var eventos = todos(xml, 'evento').map(function (e) {
    var idm = /Id="([^"]+)"/.exec(e.attrs), proc = pegar(e.corpo, 'processamento') || '';
    return { id: idm ? idm[1] : null, cdResposta: txt(proc, 'cdResposta'), descResposta: txt(proc, 'descResposta'), nrRecibo: txt(e.corpo, 'nrRecibo'), ocorrencias: ocorrencias(proc) };
  }).filter(function (e) { return e.id; });
  return { ok: cd === '201', emProcessamento: cd === '101', cdResposta: cd, descResposta: txt(st, 'descResposta'), ocorrencias: ocorrencias(st), eventos: eventos };
}

// Raízes da ICP-Brasil (servidores do eSocial usam essa cadeia, que o Node não traz). Arquivo público, sem segredo.
function caIcp() {
  var tls = require('tls'), fs = require('fs'), path = require('path'), extra = [];
  try { extra = [fs.readFileSync(path.join(__dirname, 'certs', 'icp-brasil.pem'), 'utf8')]; } catch (e) { extra = []; }
  return tls.rootCertificates.concat(extra);
}
// POST SOAP com o certificado A1 da empresa (mTLS). cred = { keyPem, certPem }.
function postSoap(url, acao, soap, cred) {
  var https = require('https'), u = new URL(url), corpo = Buffer.from(soap, 'utf8');
  return new Promise(function (resolve, reject) {
    var req = https.request({
      method: 'POST', hostname: u.hostname, path: u.pathname, port: 443, key: cred.keyPem, cert: cred.certPem, ca: caIcp(),
      headers: { 'Content-Type': 'text/xml; charset=utf-8', SOAPAction: '"' + acao + '"', 'Content-Length': corpo.length }, timeout: 50000
    }, function (res) {
      var b = ''; res.setEncoding('utf8');
      res.on('data', function (c) { b += c; if (b.length > 5e6) req.destroy(new Error('Resposta grande demais.')); });
      res.on('end', function () { resolve({ status: res.statusCode, texto: b }); });
    });
    req.on('timeout', function () { req.destroy(new Error('Tempo esgotado ao falar com o eSocial.')); });
    req.on('error', reject);
    req.write(corpo); req.end();
  });
}

module.exports = { eventosProLabore: eventosProLabore, WS: WS, montarLoteEnvio: montarLoteEnvio, montarConsultaLote: montarConsultaLote, lerRetornoEnvio: lerRetornoEnvio, lerRetornoConsulta: lerRetornoConsulta, postSoap: postSoap, grupoDoEvento: grupoDoEvento, ACAO_ENVIO: ACAO_ENVIO, ACAO_CONS: ACAO_CONS, eventoDaRescisao: eventoDaRescisao, eventosDaFolha: eventosDaFolha, RUBRICA_FOLHA: RUBRICA_FOLHA, montarS1210: montarS1210, montarS1299: montarS1299, montarS2299: montarS2299, MOTIVO_DESLIG: MOTIVO_DESLIG, RUBRICA_RESC: RUBRICA_RESC, montarS1005: montarS1005, montarS1020: montarS1020, montarS1000: montarS1000, montarS1010: montarS1010, montarS2200: montarS2200, montarS2300: montarS2300, montarS1200: montarS1200, jornadaVigente: jornadaVigente, TESTE_TRABALHADOR: TESTE_TRABALHADOR, RUBRICAS_BASE: RUBRICAS_BASE, assinarEvento: assinarEvento, idEvento: idEvento };

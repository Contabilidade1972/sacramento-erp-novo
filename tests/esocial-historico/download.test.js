const test = require('node:test');
const assert = require('node:assert');
const forge = require('node-forge');
const { SignedXml } = require('xml-crypto');
const D = require('../../api/_esocial_download');

function certTeste() {
  const keys = forge.pki.rsa.generateKeyPair(2048);
  const c = forge.pki.createCertificate(); c.publicKey = keys.publicKey; c.serialNumber = '01';
  c.validity.notBefore = new Date(); c.validity.notAfter = new Date(Date.now() + 864e5);
  const at = [{ name: 'commonName', value: 'TESTE:00000000000' }]; c.setSubject(at); c.setIssuer(at); c.sign(keys.privateKey, forge.md.sha256.create());
  return { keyPem: forge.pki.privateKeyToPem(keys.privateKey), certPem: forge.pki.certificateToPem(c) };
}
const CNPJ = '12345678000195';

test('consulta por empregador: raiz assinada, CNPJ base e período', function () {
  const c = certTeste();
  const soap = D.soapEmpregador({ cnpj: CNPJ, tpEvt: 'S-1200', perApur: '2025-11' }, c);
  assert.match(soap, /<v1:ConsultarIdentificadoresEventosEmpregador><v1:consultaEventosEmpregador><eSocial xmlns="http:\/\/www.esocial.gov.br\/schema\/consulta\/identificadores-eventos\/empregador\/v1_0_0"/);
  assert.match(soap, /<nrInsc>12345678<\/nrInsc>/);
  assert.match(soap, /<tpEvt>S-1200<\/tpEvt><perApur>2025-11<\/perApur>/);
  const xml = /<eSocial[\s\S]*<\/eSocial>/.exec(soap)[0];
  assert.match(xml, /<Reference URI="">/);
  assert.match(xml, /<\/consultaIdentificadoresEvts><Signature/);
  const v = new SignedXml({ publicCert: c.certPem }); v.loadSignature(/<Signature[\s\S]*<\/Signature>/.exec(xml)[0]);
  assert.ok(v.checkSignature(xml));
});

test('download por id valida os identificadores', function () {
  const c = certTeste();
  const id = 'ID1123456780000002025112010000000001';
  assert.strictEqual(id.length, 36);
  assert.match(D.soapDownload({ cnpj: CNPJ, ids: [id] }, c), /<solicDownloadEvtsPorId><id>ID1123456780000002025112010000000001<\/id>/);
  assert.throws(function () { D.downloadPorId({ cnpj: CNPJ, ids: ['ID123'] }); });
  assert.throws(function () { D.consultaEmpregador({ cnpj: CNPJ, tpEvt: '1200', perApur: '2025-11' }); });
});

test('lê identificadores (inclusive com XML escapado) e o download', function () {
  const ret = '<s:Envelope><s:Body><ConsultarIdentificadoresEventosEmpregadorResponse><ConsultarIdentificadoresEventosEmpregadorResult>' +
    '&lt;eSocial&gt;&lt;retornoConsultaIdentificadoresEvts&gt;&lt;status&gt;&lt;cdResposta&gt;200&lt;/cdResposta&gt;&lt;descResposta&gt;Sucesso.&lt;/descResposta&gt;&lt;/status&gt;' +
    '&lt;retornoIdentificadoresEvts&gt;&lt;qtdeTotEvtsConsulta&gt;2&lt;/qtdeTotEvtsConsulta&gt;&lt;identificadoresEvts&gt;' +
    '&lt;identificadorEvt&gt;&lt;id&gt;ID1&lt;/id&gt;&lt;nrRec&gt;1.1.1&lt;/nrRec&gt;&lt;/identificadorEvt&gt;&lt;identificadorEvt&gt;&lt;id&gt;ID2&lt;/id&gt;&lt;nrRec&gt;1.1.2&lt;/nrRec&gt;&lt;/identificadorEvt&gt;' +
    '&lt;/identificadoresEvts&gt;&lt;/retornoIdentificadoresEvts&gt;&lt;/retornoConsultaIdentificadoresEvts&gt;&lt;/eSocial&gt;</ConsultarIdentificadoresEventosEmpregadorResult></ConsultarIdentificadoresEventosEmpregadorResponse></s:Body></s:Envelope>';
  const l = D.lerIdentificadores(ret);
  assert.strictEqual(l.ok, true); assert.strictEqual(l.total, 2);
  assert.deepStrictEqual(l.ids, [{ id: 'ID1', nrRec: '1.1.1' }, { id: 'ID2', nrRec: '1.1.2' }]);
  const evt = '<eSocial xmlns="http://www.esocial.gov.br/schema/evt/evtRemun/v_S_01_03_00"><evtRemun Id="ID1123456780000002025112010000000001"><ideEvento><indRetif>1</indRetif><perApur>2025-11</perApur></ideEvento>' +
    '<ideTrabalhador><cpfTrab>12345678909</cpfTrab></ideTrabalhador><dmDev><ideDmDev>1</ideDmDev><codCateg>101</codCateg><infoPerApur><ideEstabLot><itensRemun><codRubr>1000</codRubr><ideTabRubr>SAC</ideTabRubr><vrRubr>2500.00</vrRubr></itensRemun>' +
    '<itensRemun><codRubr>9201</codRubr><ideTabRubr>SAC</ideTabRubr><vrRubr>200.00</vrRubr></itensRemun></ideEstabLot></infoPerApur></dmDev></evtRemun></eSocial>';
  const dw = '<x><download><status><cdResposta>200</cdResposta><descResposta>ok</descResposta></status><retornoSolicDownloadEvts><arquivos><arquivo><status><cdResposta>200</cdResposta></status><evt>' + evt + '</evt><rec><nrRec>1.1.1</nrRec></rec></arquivo></arquivos></retornoSolicDownloadEvts></download></x>';
  const d = D.lerDownload(dw);
  assert.strictEqual(d.ok, true); assert.strictEqual(d.arquivos.length, 1);
  assert.strictEqual(d.arquivos[0].id, 'ID1123456780000002025112010000000001');
  const s = D.resumoEvento(d.arquivos[0].xml);
  assert.strictEqual(s.evento, 'evtRemun'); assert.strictEqual(s.cpf, '12345678909'); assert.strictEqual(s.perApur, '2025-11');
  assert.strictEqual(s.total, 2700); assert.deepStrictEqual(s.categorias, ['101']);
});

test('resumo da admissão', function () {
  const x = '<eSocial><evtAdmissao Id="ID1"><ideEvento><indRetif>1</indRetif></ideEvento><trabalhador><cpfTrab>12345678909</cpfTrab><nmTrab>FULANO DE TAL</nmTrab><nascimento><dtNascto>1990-01-01</dtNascto></nascimento></trabalhador>' +
    '<vinculo><matricula>0001</matricula><infoContrato><nmCargo>AUXILIAR</nmCargo><CBOCargo>411005</CBOCargo><codCateg>101</codCateg><remuneracao><vrSalFx>2500.00</vrSalFx><undSalFixo>5</undSalFixo></remuneracao></infoContrato><infoRegimeTrab><infoCeletista><dtAdm>2024-03-01</dtAdm></infoCeletista></infoRegimeTrab></vinculo></evtAdmissao></eSocial>';
  const s = D.resumoEvento(x);
  assert.deepStrictEqual([s.nome, s.matricula, s.admissao, s.cargo, s.salario, s.categoria], ['FULANO DE TAL', '0001', '2024-03-01', 'AUXILIAR', 2500, '101']);
});

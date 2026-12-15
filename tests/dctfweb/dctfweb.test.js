const test = require('node:test');
const assert = require('node:assert');
const forge = require('node-forge');
const { SignedXml } = require('xml-crypto');
const D = require('../../api/_dctfweb');

function certTeste() {
  const keys = forge.pki.rsa.generateKeyPair(2048);
  const c = forge.pki.createCertificate(); c.publicKey = keys.publicKey; c.serialNumber = '01';
  c.validity.notBefore = new Date(); c.validity.notAfter = new Date(Date.now() + 864e5);
  const at = [{ name: 'commonName', value: 'TESTE:00000000000' }]; c.setSubject(at); c.setIssuer(at); c.sign(keys.privateKey, forge.md.sha256.create());
  return { keyPem: forge.pki.privateKeyToPem(keys.privateKey), certPem: forge.pki.certificateToPem(c) };
}
const XML = '<?xml version="1.0" encoding="utf-8"?><ProcDctf xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns="http://www.serpro.gov.br/dctf/v1"><ConteudoDeclaracao id="id_16436"><tns1:DctfXml xsi:type="DctfXml_v3" versao="3.0" xmlns:tns1="http://www.serpro.gov.br/dctf/v1" xmlns="http://www.serpro.gov.br/dctf/v1" type="DctfXml_v3"><A000-DadosIdentificadoresContribuinte><nomeContribuinte>EMPRESA TESTE</nomeContribuinte><tipoInscContrib>1</tipoInscContrib><inscContrib>00000000</inscContrib><perApuracao>112026</perApuracao><valor b="2"  a="1">1.234,56 &amp; x</valor><vazio/></A000-DadosIdentificadoresContribuinte></tns1:DctfXml></ConteudoDeclaracao></ProcDctf>';

test('dados do pedido', function () {
  assert.deepStrictEqual(D.dadosDe(40, '2026-11'), { categoria: 40, anoPA: '2026', mesPA: '11' });
  assert.deepStrictEqual(D.dadosDe(41, '2026-12'), { categoria: 41, anoPA: '2026' });
  assert.deepStrictEqual(D.dadosDe(40, '2026-11', { numeroReciboEntrega: '12.345' }).numeroReciboEntrega, 12345);
  assert.throws(function () { D.dadosDe(44, '2026-11'); });
  assert.throws(function () { D.dadosDe(40, '11/2026'); });
});

test('assinatura: XML original intacto e assinatura valida', function () {
  const c = certTeste();
  const ass = D.assinarDeclaracao(XML, c.keyPem, c.certPem);
  const semSig = ass.replace(/<Signature[\s\S]*<\/Signature>/, '');
  assert.strictEqual(semSig, XML, 'o XML fora da assinatura mudou');
  assert.match(ass, /<Reference URI="#id_16436">/);
  assert.match(ass, /rsa-sha256/); assert.match(ass, /xmlenc#sha256/); assert.match(ass, /enveloped-signature/);
  assert.match(ass, /<\/ConteudoDeclaracao><Signature/);
  const v = new SignedXml({ publicCert: c.certPem, idAttributes: ['id'] });
  const sigNode = /<Signature[\s\S]*<\/Signature>/.exec(ass)[0];
  v.loadSignature(sigNode);
  assert.ok(v.checkSignature(ass), 'assinatura não confere');
  assert.deepStrictEqual(D.resumoXml(XML), { contribuinte: 'EMPRESA TESTE', periodo: '112026' });
});

test('assinatura recusa XML sem ConteudoDeclaracao', function () {
  const c = certTeste();
  assert.throws(function () { D.assinarDeclaracao('<a/>', c.keyPem, c.certPem); });
});

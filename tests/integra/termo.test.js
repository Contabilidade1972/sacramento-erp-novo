// Termo de Autorização do procurador (Integra Contador / AUTENTICAPROCURADOR): estrutura e assinatura.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const forge = require('node-forge');
const { SignedXml } = require('xml-crypto');
const { DOMParser } = require('@xmldom/xmldom');
const xpath = require('xpath');
const I = require('../../api/_integra.js');

function certFalso(cn) {
    const k = forge.pki.rsa.generateKeyPair(2048), c = forge.pki.createCertificate();
    c.publicKey = k.publicKey; c.serialNumber = '01'; c.validity.notBefore = new Date(); c.validity.notAfter = new Date(Date.now() + 864e5);
    c.setSubject([{ name: 'commonName', value: cn }]); c.setIssuer([{ name: 'commonName', value: 'AC TESTE' }]); c.sign(k.privateKey, forge.md.sha256.create());
    return { keyPem: forge.pki.privateKeyToPem(k.privateKey), certPem: forge.pki.certificateToPem(c) };
}

test('termo tem as tags exigidas, PF para CPF e vigência a partir de hoje', () => {
    const x = I.montarTermo({ contratante: '12345678000195', contratanteNome: 'ESCRITÓRIO & CIA', autor: '12345678909', autorNome: 'Fulana', hoje: '20261208' });
    ['sistema', 'termo', 'avisoLegal', 'finalidade', 'dataAssinatura', 'vigencia', 'destinatario', 'assinadoPor'].forEach((t) => assert.ok(x.includes('<' + t + ' '), t));
    assert.ok(x.startsWith('<?xml version="1.0" encoding="UTF-8"?><termoDeAutorizacao>'));
    assert.ok(x.includes('tipo="PF" papel="autor pedido de dados"'));
    assert.ok(x.includes('<dataAssinatura data="20261208"/><vigencia data="20271208"/>'));
    assert.ok(x.includes('ESCRITÓRIO &amp; CIA'));
});

test('assinatura RSA-SHA256, Enveloped + C14N, URI vazia e válida', () => {
    const c = certFalso('FULANA:12345678909');
    const xml = I.assinarTermo(I.montarTermo({ contratante: '12345678000195', contratanteNome: 'X', autor: '12345678909', autorNome: 'F' }), c.keyPem, c.certPem);
    assert.ok(xml.includes('Algorithm="http://www.w3.org/2001/04/xmldsig-more#rsa-sha256"'));
    assert.ok(xml.includes('<Reference URI="">'));
    assert.ok(xml.includes('http://www.w3.org/2000/09/xmldsig#enveloped-signature') && xml.includes('http://www.w3.org/TR/2001/REC-xml-c14n-20010315'));
    assert.ok(/<\/dados><Signature [^>]*><SignedInfo>/.test(xml) && xml.endsWith('</Signature></termoDeAutorizacao>'));
    const v = new SignedXml({ publicCert: c.certPem });
    v.loadSignature(xpath.select("//*[local-name()='Signature']", new DOMParser().parseFromString(xml))[0]);
    assert.equal(v.checkSignature(xml), true);
});

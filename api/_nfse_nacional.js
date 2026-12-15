// NFS-e Nacional (Emissor Publico Nacional / Sefin Nacional) - montagem da DPS, assinatura e envio.
// Codigo proprio do Sacramento ERP. Leiaute e enderecos conforme a documentacao oficial (gov.br/nfse).
// IMPORTANTE: validar sempre no ambiente de producao restrita antes de qualquer emissao real.
const zlib = require('zlib');
const https = require('https');
const forge = require('node-forge');
const { SignedXml } = require('xml-crypto');

const NS = 'http://www.sped.fazenda.gov.br/nfse';
// Leiaute 1.02 (NT 009). Na produção o governo mantém dois endereços em paralelo: /SefinNacional (leiaute 1.01) e /v2 (leiaute 1.02).
// A produção restrita (testes) já está no leiaute 1.02. Os endereços podem ser trocados pelas variáveis do servidor, sem mexer no código.
const URLS = {
  homologacao: process.env.NFSE_BASE_HOMOLOGACAO || 'https://sefin.producaorestrita.nfse.gov.br/SefinNacional',
  producao: process.env.NFSE_BASE_PRODUCAO || 'https://sefin.nfse.gov.br/v2'
};
const VERSAO_DPS = '1.02';

function so(s) { return String(s == null ? '' : s).replace(/\D/g, ''); }
function zpad(s, n) { return so(s).padStart(n, '0').slice(-n); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]; }); }
function dec2(v) { var n = Number(v); if (!isFinite(n)) throw new Error('Valor numerico invalido.'); return n.toFixed(2); }
function tag(nome, valor) { return valor === undefined || valor === null || valor === '' ? '' : '<' + nome + '>' + esc(valor) + '</' + nome + '>'; }

// Id da DPS: "DPS" + cLocEmi(7) + tpInsc(1) + CNPJ(14) + serie(5) + nDPS(15)
function idDps(d) {
  return 'DPS' + zpad(d.prestador.codigoMunicipio, 7) + '2' + zpad(d.prestador.cnpj, 14) + zpad(d.serie, 5) + zpad(d.numero, 15);
}

// d = { ambiente, serie, numero, dataEmissao(Date), optanteSimples(bool), aliquotaSimples,
//       prestador{cnpj, inscricaoMunicipal, telefone, email, codigoMunicipio},
//       tomador{cpf|cnpj, nome, codigoMunicipio, cep, logradouro, numero, complemento, bairro, telefone, email},
//       servico{codigoTribNac, codigoTribMun, descricao, valor, issRetido, cnbs},
//       ibscbs{cIndOp, CST, cClassTrib, indFinal} (opcional: grupo da reforma tributária, facultativo em 2026) }
function validar(d) {
  var erros = [];
  if (!d || !d.prestador || !d.tomador || !d.servico) return ['Dados incompletos.'];
  if (so(d.prestador.cnpj).length !== 14) erros.push('CNPJ do prestador invalido.');
  if (so(d.prestador.codigoMunicipio).length !== 7) erros.push('Codigo IBGE do municipio do prestador deve ter 7 digitos.');
  if (!(so(d.tomador.cpf).length === 11 || so(d.tomador.cnpj).length === 14)) erros.push('CPF/CNPJ do tomador invalido.');
  if (!String(d.tomador.nome || '').trim()) erros.push('Nome do tomador obrigatorio.');
  if (so(d.servico.codigoTribNac).length < 4) erros.push('Codigo de tributacao nacional do servico obrigatorio.');
  if (!String(d.servico.descricao || '').trim()) erros.push('Descricao do servico obrigatoria.');
  if (!(Number(d.servico.valor) > 0)) erros.push('Valor do servico deve ser maior que zero.');
  if (!(Number(d.numero) > 0)) erros.push('Numero da DPS obrigatorio.');
  if (d.optanteSimples && !(Number(d.aliquotaSimples) > 0)) erros.push('Informe a aliquota total do Simples (percentual).');
  if (d.tribFed && d.tribFed.erros && d.tribFed.erros.length) erros = erros.concat(d.tribFed.erros);
  var R = d.ibscbs;
  if (R && (R.CST || R.cClassTrib || R.cIndOp)) {
    if (so(R.CST).length !== 3) erros.push('IBS/CBS: o CST deve ter 3 digitos.');
    if (so(R.cClassTrib).length !== 6) erros.push('IBS/CBS: a classificacao tributaria (cClassTrib) deve ter 6 digitos.');
    if (R.cIndOp && so(R.cIndOp).length !== 6) erros.push('IBS/CBS: o indicador da operacao (cIndOp) deve ter 6 digitos.');
  }
  return erros;
}

// ---------------- Tributos federais da nota (grupo tribFed) ----------------
// Regras: IRRF 1,5% (RIR/2018, art. 714; 1% em limpeza, conservação, segurança e locação de mão de obra, art. 716),
// PIS 0,65% + Cofins 3% + CSLL 1% (Lei 10.833/2003, art. 30), INSS retido 11% (Lei 8.212/91, art. 31).
// IR e PIS/Cofins/CSLL: só quando o tomador é pessoa jurídica e o prestador NÃO é do Simples Nacional
// (IN SRF 459/2004, art. 3º; IN SRF 765/2007). Dispensa de valor igual ou inferior a R$ 10,00
// (Lei 9.430/96, art. 67, para o IR; Lei 10.833/2003, art. 31, § 3º, para PIS/Cofins/CSLL).
// NT 007/2026: vPis/vCofins = apuração própria; vRetCSLL = SOMA das retenções de PIS, Cofins e CSLL;
// tpRetPisCofins diz quais das três foram retidas.
var RET_PADRAO = { irrf: 1.5, pis: 0.65, cofins: 3, csll: 1, cp: 11 };
var PISCOFINS_REGIME = { presumido: { pis: 0.65, cofins: 3 }, real: { pis: 1.65, cofins: 7.6 } };
function r2(n) { return Math.round((Number(n) + 1e-9) * 100) / 100; }
function regimeDe(txt) {
  var t = String(txt || '').toLowerCase();
  if (/simples|mei\b|microempreendedor/.test(t)) return 'simples';
  if (/real/.test(t)) return 'real';
  if (/presumido/.test(t)) return 'presumido';
  return '';
}
// Código tpRetPisCofins pelos tributos retidos (P = PIS, C = Cofins, L = CSLL)
function codigoRetPisCofins(p, c, l) {
  var k = (p ? 'P' : '') + (c ? 'C' : '') + (l ? 'L' : '');
  return { '': '0', PCL: '3', PC: '4', P: '5', C: '6', CL: '7', L: '8', PL: '9' }[k];
}
// valor: valor do serviço; regime: 'simples'|'presumido'|'real'|''; tomadorPJ: bool
// ret: { irrf:{aplicar,aliquota}, pis:{...}, cofins:{...}, csll:{...}, cp:{...} }; propria: false para não informar o PIS/Cofins próprio
function calcularTribFed(valor, regime, tomadorPJ, ret, propria) {
  ret = ret || {}; valor = Number(valor) || 0;
  var out = { erros: [], avisos: [], regime: regime, piscofins: null, vRetCP: 0, vRetIRRF: 0, vRetCSLL: 0, ret: { irrf: 0, pis: 0, cofins: 0, csll: 0, cp: 0 }, aliq: {}, totalRetido: 0 };
  var on = function (k) { return !!(ret[k] && ret[k].aplicar); };
  var aliq = function (k) {
    var a = ret[k] && ret[k].aliquota !== undefined && ret[k].aliquota !== null && ret[k].aliquota !== '' ? Number(String(ret[k].aliquota).replace(',', '.')) : RET_PADRAO[k];
    if (!isFinite(a) || a <= 0 || a > 30) { out.erros.push('Alíquota de retenção inválida (' + k.toUpperCase() + ').'); return 0; }
    return a;
  };
  var federais = on('irrf') || on('pis') || on('cofins') || on('csll');
  if (federais && regime === 'simples') out.erros.push('Empresa do Simples Nacional não sofre retenção de IR, PIS, Cofins e CSLL (IN SRF 459/2004, art. 3º, e IN SRF 765/2007). Desmarque essas retenções.');
  if (federais && !tomadorPJ) out.erros.push('Retenção de IR, PIS, Cofins e CSLL só existe quando o tomador é pessoa jurídica (CNPJ).');
  if (federais && regime !== 'simples' && !regime) out.erros.push('Informe o regime tributário da empresa (Lucro Presumido ou Lucro Real) em Parâmetros Fiscais antes de emitir com retenções.');
  if (out.erros.length) return out;
  ['irrf', 'pis', 'cofins', 'csll', 'cp'].forEach(function (k) { if (on(k)) { out.aliq[k] = aliq(k); out.ret[k] = r2(valor * out.aliq[k] / 100); } });
  if (out.erros.length) return out;
  if (on('irrf') && out.ret.irrf <= 10) { out.avisos.push('IR de R$ ' + out.ret.irrf.toFixed(2).replace('.', ',') + ' não é retido: valor igual ou inferior a R$ 10,00 (Lei 9.430/96, art. 67).'); out.ret.irrf = 0; }
  var csrf = r2(out.ret.pis + out.ret.cofins + out.ret.csll);
  if (csrf > 0 && csrf <= 10) { out.avisos.push('PIS/Cofins/CSLL de R$ ' + csrf.toFixed(2).replace('.', ',') + ' não são retidos: valor igual ou inferior a R$ 10,00 (Lei 10.833/2003, art. 31, § 3º).'); out.ret.pis = 0; out.ret.cofins = 0; out.ret.csll = 0; csrf = 0; }
  out.vRetIRRF = out.ret.irrf; out.vRetCP = out.ret.cp; out.vRetCSLL = csrf;
  out.totalRetido = r2(out.vRetIRRF + out.vRetCP + out.vRetCSLL);
  // PIS/Cofins: apuração própria (presumido = cumulativo; real = não cumulativo) e quais foram retidos
  if (regime === 'presumido' || regime === 'real') {
    var pc = { CST: '01', tpRet: codigoRetPisCofins(out.ret.pis > 0, out.ret.cofins > 0, out.ret.csll > 0) };
    if (propria !== false) { var a = PISCOFINS_REGIME[regime]; pc.vBC = r2(valor); pc.pPis = a.pis; pc.pCofins = a.cofins; pc.vPis = r2(valor * a.pis / 100); pc.vCofins = r2(valor * a.cofins / 100); }
    out.piscofins = pc;
  }
  return out;
}
function xmlTribFed(tf) {
  if (!tf || (!tf.piscofins && !tf.vRetCP && !tf.vRetIRRF && !tf.vRetCSLL)) return '';
  var x = '<tribFed>';
  var p = tf.piscofins;
  if (p) {
    x += '<piscofins>' + tag('CST', p.CST);
    if (p.vBC !== undefined) x += tag('vBCPisCofins', dec2(p.vBC)) + tag('pAliqPis', dec2(p.pPis)) + tag('pAliqCofins', dec2(p.pCofins)) + tag('vPis', dec2(p.vPis)) + tag('vCofins', dec2(p.vCofins));
    x += tag('tpRetPisCofins', p.tpRet) + '</piscofins>';
  }
  if (tf.vRetCP > 0) x += tag('vRetCP', dec2(tf.vRetCP));
  if (tf.vRetIRRF > 0) x += tag('vRetIRRF', dec2(tf.vRetIRRF));
  if (tf.vRetCSLL > 0) x += tag('vRetCSLL', dec2(tf.vRetCSLL));
  return x + '</tribFed>';
}

function montarDpsXml(d) {
  var er = validar(d); if (er.length) throw new Error(er.join(' '));
  var dt = d.dataEmissao instanceof Date ? d.dataEmissao : new Date(d.dataEmissao);
  // horario de Brasilia (UTC-3)
  var br = new Date(dt.getTime() - 3 * 3600 * 1000);
  var iso = br.toISOString().slice(0, 19);
  var id = idDps(d);
  var P = d.prestador, T = d.tomador, S = d.servico;
  var tpAmb = d.ambiente === 'producao' ? '1' : '2';
  var x = '<DPS xmlns="' + NS + '" versao="' + VERSAO_DPS + '"><infDPS Id="' + id + '">';
  x += tag('tpAmb', tpAmb) + tag('dhEmi', iso + '-03:00') + tag('verAplic', 'sacramento-1.0') + tag('serie', String(Number(d.serie))) + tag('nDPS', String(Number(d.numero)));
  x += tag('dCompet', iso.slice(0, 10)) + tag('tpEmit', '1') + tag('finNFSe', '0') + tag('cLocEmi', zpad(P.codigoMunicipio, 7));
  x += '<prest>' + tag('CNPJ', zpad(P.cnpj, 14)) + tag('IM', so(P.inscricaoMunicipal)) + tag('fone', so(P.telefone)) + tag('email', P.email);
  x += '<regTrib>' + tag('opSimpNac', d.optanteSimples ? '3' : '1') + (d.optanteSimples ? tag('regApTribSN', '1') : '') + tag('regEspTrib', '0') + '</regTrib></prest>';
  x += '<toma>' + (so(T.cpf).length === 11 ? tag('CPF', so(T.cpf)) : tag('CNPJ', zpad(T.cnpj, 14))) + tag('xNome', T.nome);
  if (T.logradouro) {
    x += '<end><endNac>' + tag('cMun', zpad(T.codigoMunicipio, 7)) + tag('CEP', zpad(T.cep, 8)) + '</endNac>' + tag('xLgr', T.logradouro) + tag('nro', T.numero || 'S/N') + tag('xCpl', T.complemento) + tag('xBairro', T.bairro) + '</end>';
  }
  x += tag('fone', so(T.telefone)) + tag('email', T.email) + '</toma>';
  // indDest (obrigatorio no leiaute 1.02): 0 = o tomador (adquirente) e tambem o destinatario do servico
  x += tag('indDest', '0');
  x += '<serv><locPrest>' + tag('cLocPrestacao', zpad(P.codigoMunicipio, 7)) + '</locPrest>';
  x += '<cServ>' + tag('cTribNac', zpad(S.codigoTribNac, 6)) + tag('cTribMun', S.codigoTribMun) + (S.cnbs ? tag('cNBS', S.cnbs) : '') + tag('xDescServ', S.descricao) + '</cServ></serv>';
  x += '<valores><vServPrest>' + tag('vServ', dec2(S.valor)) + '</vServPrest>';
  x += '<trib><tribMun>' + tag('tribISSQN', '1') + tag('tpRetISSQN', S.issRetido ? '2' : '1') + '</tribMun>';
  x += xmlTribFed(d.tribFed);
  x += '<totTrib>' + (d.optanteSimples ? tag('pTotTribSN', dec2(d.aliquotaSimples)) : '<pTotTrib>' + tag('pTotTribFed', '0.00') + tag('pTotTribEst', '0.00') + tag('pTotTribMun', '0.00') + '</pTotTrib>') + '</totTrib></trib></valores>';
  // Grupo IBSCBS (reforma tributária). Facultativo em 2026; enviado quando a empresa informa CST e cClassTrib.
  var R = d.ibscbs;
  if (R && so(R.CST).length === 3 && so(R.cClassTrib).length === 6) {
    x += '<IBSCBS>' + (R.indFinal === '1' || R.indFinal === 1 || R.indFinal === true ? tag('indFinal', '1') : '') + (so(R.cIndOp).length === 6 ? tag('cIndOp', so(R.cIndOp)) : '');
    x += '<valores><trib>' + tag('CST', so(R.CST)) + tag('cClassTrib', so(R.cClassTrib)) + '</trib></valores></IBSCBS>';
  }
  x += '</infDPS></DPS>';
  return { xml: x, id: id };
}

// Extrai chave privada e certificado de um .pfx (Buffer). Nunca registre a senha em log.
function abrirPfx(pfxBuf, senha) {
  var der = forge.util.createBuffer(pfxBuf.toString('binary'));
  var p12 = forge.pkcs12.pkcs12FromAsn1(forge.asn1.fromDer(der), false, String(senha));
  var keyBags = p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag })[forge.pki.oids.pkcs8ShroudedKeyBag] || [];
  var keyBags2 = p12.getBags({ bagType: forge.pki.oids.keyBag })[forge.pki.oids.keyBag] || [];
  var certBags = p12.getBags({ bagType: forge.pki.oids.certBag })[forge.pki.oids.certBag] || [];
  var kb = (keyBags[0] || keyBags2[0]);
  if (!kb || !certBags.length) throw new Error('Certificado sem chave privada ou sem certificado.');
  // escolhe o certificado cuja chave publica casa com a chave privada
  var pub = forge.pki.setRsaPublicKey(kb.key.n, kb.key.e);
  var pubPem = forge.pki.publicKeyToPem(pub);
  var cert = certBags.map(function (b) { return b.cert; }).find(function (c) { return forge.pki.publicKeyToPem(c.publicKey) === pubPem; }) || certBags[0].cert;
  return { keyPem: forge.pki.privateKeyToPem(kb.key), certPem: forge.pki.certificateToPem(cert), cert: cert };
}

function certBase64(certPem) { return certPem.replace(/-----(BEGIN|END) CERTIFICATE-----/g, '').replace(/\s+/g, ''); }

// Assina o infDPS (assinatura "irma" dentro de <DPS>), RSA-SHA256, c14n exclusiva.
function assinarDps(xml, id, cred) {
  var sig = new SignedXml({
    privateKey: cred.keyPem,
    publicCert: cred.certPem,
    signatureAlgorithm: 'http://www.w3.org/2001/04/xmldsig-more#rsa-sha256',
    canonicalizationAlgorithm: 'http://www.w3.org/2001/10/xml-exc-c14n#WithComments',
    getKeyInfoContent: function () { return '<X509Data><X509Certificate>' + certBase64(cred.certPem) + '</X509Certificate></X509Data>'; }
  });
  sig.addReference({
    xpath: "//*[local-name(.)='infDPS']",
    transforms: ['http://www.w3.org/2000/09/xmldsig#enveloped-signature', 'http://www.w3.org/2001/10/xml-exc-c14n#WithComments'],
    digestAlgorithm: 'http://www.w3.org/2001/04/xmlenc#sha256'
  });
  sig.computeSignature(xml, { prefix: '', location: { reference: "//*[local-name(.)='infDPS']", action: 'after' } });
  return sig.getSignedXml();
}

function compactar(xml) { return zlib.gzipSync(Buffer.from(xml, 'utf8')).toString('base64'); }
function descompactar(b64) { return zlib.gunzipSync(Buffer.from(b64, 'base64')).toString('utf8'); }

// Chamada com mTLS. cred.pfx = Buffer, cred.senha = string
function chamar(ambiente, metodo, caminho, corpo, cred) {
  var base = URLS[ambiente === 'producao' ? 'producao' : 'homologacao'];
  var u = new URL(base + caminho);
  var dados = corpo ? Buffer.from(JSON.stringify(corpo), 'utf8') : null;
  // Nao passamos o .pfx direto ao Node: o OpenSSL 3 recusa os .pfx antigos (RC2/3DES) com "Unsupported PKCS12 PFX data".
  // Abrimos com node-forge (que le esses formatos) e entregamos chave + certificado em PEM.
  var c = cred._abertura || (cred._abertura = abrirPfx(cred.pfx, cred.senha));
  return new Promise(function (resolve, reject) {
    var req = https.request({
      method: metodo, hostname: u.hostname, path: u.pathname + u.search, port: 443, key: c.keyPem, cert: c.certPem,
      headers: Object.assign({ Accept: 'application/json' }, dados ? { 'Content-Type': 'application/json', 'Content-Length': dados.length } : {}),
      timeout: 40000
    }, function (res) {
      var b = ''; res.on('data', function (c) { b += c; if (b.length > 5e6) req.destroy(new Error('Resposta grande demais.')); });
      res.on('end', function () { var j = null; try { j = b ? JSON.parse(b) : null; } catch (e) { } resolve({ status: res.statusCode, json: j, texto: j ? null : b.slice(0, 500) }); });
    });
    req.on('timeout', function () { req.destroy(new Error('Tempo esgotado ao falar com o Emissor Nacional.')); });
    req.on('error', reject);
    if (dados) req.write(dados);
    req.end();
  });
}

// ---- Cancelamento (evento e101101) ----
// p = { ambiente, cnpjAutor, chave, codMotivo (1,2 ou 9), motivo (15 a 255 caracteres), data }
function montarCancelamentoXml(p) {
  var chave = so(p.chave);
  if (chave.length !== 50) throw new Error('Chave de acesso invalida.');
  var mot = String(p.motivo == null ? '' : p.motivo).trim();
  if (mot.length < 15 || mot.length > 255) throw new Error('Explique o motivo do cancelamento (de 15 a 255 caracteres).');
  var cod = String(p.codMotivo || '9');
  if (['1', '2', '9'].indexOf(cod) < 0) throw new Error('Codigo de motivo invalido.');
  var dt = p.data instanceof Date ? p.data : new Date();
  var iso = new Date(dt.getTime() - 3 * 3600 * 1000 - 60000).toISOString().slice(0, 19);
  var id = 'PRE' + chave + '101101';
  var x = '<pedRegEvento xmlns="' + NS + '" versao="' + VERSAO_DPS + '"><infPedReg Id="' + id + '">';
  x += tag('tpAmb', p.ambiente === 'producao' ? '1' : '2') + tag('verAplic', 'sacramento-1.0') + tag('dhEvento', iso + '-03:00');
  x += tag('CNPJAutor', zpad(p.cnpjAutor, 14)) + tag('chNFSe', chave);
  x += '<e101101>' + tag('xDesc', 'Cancelamento de NFS-e') + tag('cMotivo', cod) + tag('xMotivo', mot) + '</e101101>';
  x += '</infPedReg></pedRegEvento>';
  return { xml: x, id: id };
}

function assinarEvento(xml, cred) {
  var sig = new SignedXml({
    privateKey: cred.keyPem,
    publicCert: cred.certPem,
    signatureAlgorithm: 'http://www.w3.org/2001/04/xmldsig-more#rsa-sha256',
    canonicalizationAlgorithm: 'http://www.w3.org/2001/10/xml-exc-c14n#WithComments',
    getKeyInfoContent: function () { return '<X509Data><X509Certificate>' + certBase64(cred.certPem) + '</X509Certificate></X509Data>'; }
  });
  sig.addReference({
    xpath: "//*[local-name(.)='infPedReg']",
    transforms: ['http://www.w3.org/2000/09/xmldsig#enveloped-signature', 'http://www.w3.org/2001/10/xml-exc-c14n#WithComments'],
    digestAlgorithm: 'http://www.w3.org/2001/04/xmlenc#sha256'
  });
  sig.computeSignature(xml, { prefix: '', location: { reference: "//*[local-name(.)='infPedReg']", action: 'after' } });
  return sig.getSignedXml();
}

async function cancelar(ambiente, p, cred) {
  var m = montarCancelamentoXml(Object.assign({ ambiente: ambiente }, p));
  var c = cred._abertura || (cred._abertura = abrirPfx(cred.pfx, cred.senha));
  var assinado = assinarEvento(m.xml, c);
  if (!/^\s*<\?xml/.test(assinado)) assinado = '<?xml version="1.0" encoding="UTF-8"?>' + assinado;
  var r = await chamar(ambiente, 'POST', '/nfse/' + encodeURIComponent(so(p.chave)) + '/eventos', { pedidoRegistroEventoXmlGZipB64: compactar(assinado) }, cred);
  var j = r.json || {};
  var ok = r.status >= 200 && r.status < 300 && !j.erros && !j.erro;
  return { ok: ok, status: r.status, mensagem: j.mensagem || (j.erros ? JSON.stringify(j.erros).slice(0, 500) : null) || (j.erro ? JSON.stringify(j.erro).slice(0, 500) : null) || r.texto || null, bruto: JSON.stringify(j).slice(0, 1500) };
}

async function emitir(d, cred) {
  var m = montarDpsXml(d);
  var c = abrirPfx(cred.pfx, cred.senha);
  var assinado = assinarDps(m.xml, m.id, c);
  // O Emissor Nacional exige a declaracao UTF-8 no topo do XML (erro E1229).
  if (!/^\s*<\?xml/.test(assinado)) assinado = '<?xml version="1.0" encoding="UTF-8"?>' + assinado;
  var r = await chamar(d.ambiente, 'POST', '/nfse', { dpsXmlGZipB64: compactar(assinado) }, cred);
  var j = r.json || {};
  if (j.chaveAcesso) return { ok: true, chaveAcesso: j.chaveAcesso, nfseXml: j.nfseXmlGZipB64 ? descompactar(j.nfseXmlGZipB64) : null, idDps: m.id };
  return { ok: false, status: r.status, codigo: j.codigo || null, mensagem: j.mensagem || r.texto || 'Recusada pelo Emissor Nacional.', erros: j.erros || null, idDps: m.id };
}

async function consultar(ambiente, chave, cred) {
  var r = await chamar(ambiente, 'GET', '/nfse/' + encodeURIComponent(chave), null, cred);
  var j = r.json || {};
  return { ok: r.status === 200 && !!j.chaveAcesso, status: r.status, chaveAcesso: j.chaveAcesso || null, nfseXml: j.nfseXmlGZipB64 ? descompactar(j.nfseXmlGZipB64) : null, mensagem: j.mensagem || null };
}

module.exports = { URLS, NS, VERSAO_DPS, RET_PADRAO, regimeDe, calcularTribFed, xmlTribFed, codigoRetPisCofins, validar, idDps, montarDpsXml, abrirPfx, assinarDps, compactar, descompactar, emitir, consultar, cancelar, montarCancelamentoXml, assinarEvento };

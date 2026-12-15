// DCTFWeb pelo Integra Contador: funcoes puras (sem rede), testadas em tests/dctfweb.
// Fonte: documentacao oficial do Serpro, Integra-DCTFWeb (consultada em 10/12/2026).
const OPS = {
  recibo:         { metodo: 'Consultar', servico: 'CONSRECIBO32',          custo: 0.24, nome: 'Recibo de entrega' },
  completa:       { metodo: 'Consultar', servico: 'CONSDECCOMPLETA33',     custo: 0.24, nome: 'Declaração completa' },
  guia:           { metodo: 'Emitir',    servico: 'GERARGUIA31',           custo: 0.32, nome: 'DARF da declaração entregue' },
  guia_andamento: { metodo: 'Emitir',    servico: 'GERARGUIAANDAMENTO313', custo: 0.32, nome: 'DARF da declaração em andamento' },
  xml:            { metodo: 'Consultar', servico: 'CONSXMLDECLARACAO38',   custo: 0.24, nome: 'XML da declaração' },
  transmitir:     { metodo: 'Declarar',  servico: 'TRANSDECLARACAO310',    custo: 0.40, nome: 'Transmissão' }
};
// Categorias aceitas no Sacramento (as demais entram quando houver cliente que precise)
const CATEGORIAS = { 40: 'Geral mensal', 41: '13º salário' };

// Monta o objeto "dados" do pedido. comp = 'AAAA-MM' (no 13º, so o ano conta)
function dadosDe(categoria, comp, extra) {
  const cat = Number(categoria);
  if (!CATEGORIAS[cat]) throw new Error('Categoria da DCTFWeb não aceita.');
  if (!/^\d{4}-\d{2}$/.test(String(comp || ''))) throw new Error('Mês inválido.');
  const d = { categoria: cat, anoPA: comp.slice(0, 4) };
  if (cat !== 41) d.mesPA = comp.slice(5, 7);
  extra = extra || {};
  if (extra.numeroReciboEntrega) d.numeroReciboEntrega = Number(String(extra.numeroReciboEntrega).replace(/\D/g, ''));
  if (extra.xmlAssinadoBase64) d.xmlAssinadoBase64 = extra.xmlAssinadoBase64;
  if (extra.dataAcolhimento) { const s = String(extra.dataAcolhimento).replace(/\D/g, ''); if (s.length === 8) d.DataAcolhimentoProposta = Number(s); }
  return d;
}

// A Receita devolve "dados" como texto JSON; o PDF vem em PDFByteArrayBase64, o XML em XMLStringBase64
function lerDados(j) {
  if (!j || j.dados == null || j.dados === '') return {};
  if (typeof j.dados === 'object') return j.dados;
  try { return JSON.parse(j.dados); } catch (e) { return { texto: String(j.dados) }; }
}

/* Assinatura da DCTFWeb (padrao exigido pelo Serpro):
 * XMLDSig Enveloped, RSA-SHA256, digest SHA-256, C14N, so o certificado final, assinando a tag ConteudoDeclaracao
 * (Reference URI="#<id da tag>"). O XML assinado tem de ser IDENTICO, caractere a caractere, ao recebido (o Serpro
 * compara o hash sem a assinatura). Por isso o elemento Signature e calculado a parte e inserido por texto, sem
 * reescrever o documento. Fica como irmao logo depois de ConteudoDeclaracao (o transform enveloped o ignora). */
function assinarDeclaracao(xml, keyPem, certPem) {
  const SignedXml = require('xml-crypto').SignedXml;
  const C14N = 'http://www.w3.org/TR/2001/REC-xml-c14n-20010315';
  const ini = /<((?:[\w.-]+:)?ConteudoDeclaracao)\b[^>]*\bid="([^"]+)"/.exec(xml);
  if (!ini) throw new Error('O XML da declaração não tem a tag ConteudoDeclaracao com identificador.');
  const tag = ini[1];
  const fimTag = '</' + tag + '>';
  const posFim = xml.indexOf(fimTag, ini.index);
  if (posFim < 0) throw new Error('XML da declaração incompleto.');
  const b64 = String(certPem).replace(/-----(BEGIN|END) CERTIFICATE-----/g, '').replace(/\s+/g, '');
  const sig = new SignedXml({ privateKey: keyPem, publicCert: certPem, signatureAlgorithm: 'http://www.w3.org/2001/04/xmldsig-more#rsa-sha256', canonicalizationAlgorithm: C14N,
    idAttributes: ['id'],
    getKeyInfoContent: function () { return '<X509Data><X509Certificate>' + b64 + '</X509Certificate></X509Data>'; } });
  sig.addReference({ xpath: "//*[local-name()='ConteudoDeclaracao']", transforms: ['http://www.w3.org/2000/09/xmldsig#enveloped-signature', C14N], digestAlgorithm: 'http://www.w3.org/2001/04/xmlenc#sha256' });
  sig.computeSignature(xml, { location: { reference: "//*[local-name()='ConteudoDeclaracao']", action: 'after' } });
  const assinatura = sig.getSignatureXml();
  const corte = posFim + fimTag.length;
  return xml.slice(0, corte) + assinatura + xml.slice(corte);
}

// Resumo do XML para mostrar antes de transmitir (so leitura; tags podem variar entre versoes do leiaute)
function resumoXml(xml) {
  const pega = function (t) { const m = new RegExp('<(?:[\\w.-]+:)?' + t + '>([^<]*)<').exec(xml); return m ? m[1] : null; };
  return { contribuinte: pega('nomeContribuinte'), periodo: pega('perApuracao') };
}

module.exports = { OPS, CATEGORIAS, dadosDe, lerDados, assinarDeclaracao, resumoXml };

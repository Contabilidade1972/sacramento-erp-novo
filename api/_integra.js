// Biblioteca interna do Integra Contador (Serpro). Nao e uma rota: arquivos com _ no inicio nao viram endereco.
// Autenticacao + consultas do CATALOGO. O PGDAS-D (declarar/emitir) fica em /api/pgdasd, sempre com confirmacao de quem usa.
const https = require('https');
const { URL } = require('url');

function env(n) { return process.env[n]; }
function authUrl() { return env('INTEGRA_AUTH_URL') || 'https://autenticacao.sapi.serpro.gov.br/authenticate'; }
function gatewayUrl() { return env('INTEGRA_GATEWAY_URL') || 'https://gateway.apiserpro.serpro.gov.br/integra-contador/v1/'; }

// Servicos liberados no Sacramento. Cada servico novo entra aqui depois de conferido na documentacao oficial do Serpro.
// Formato: 'SISTEMA/SERVICO': { metodo: 'Consultar'|'Monitorar'|..., versao: '1.0', gratuito: true|false, custo: valor estimado em R$ }
const CATALOGO = {};

/* ---------- HTTPS com certificado de cliente .pfx (mTLS) ---------- */
function reqPfx(urlStr, o) {
  return new Promise(function (resolve, reject) {
    const u = new URL(urlStr);
    const opts = { hostname: u.hostname, port: u.port || 443, path: u.pathname + u.search, method: o.method || 'GET', headers: o.headers || {}, timeout: 25000 };
    if (o.pfx) { opts.pfx = o.pfx; opts.passphrase = o.passphrase; }
    if (env('INTEGRA_TEST_CA')) opts.ca = env('INTEGRA_TEST_CA'); // somente em testes locais
    const rq = https.request(opts, function (res) {
      let cert = null;
      try { const c = res.socket && res.socket.getCertificate ? res.socket.getCertificate() : null; if (c && c.valid_to) cert = { valid_to: c.valid_to, subject: c.subject || null }; } catch (e) {}
      const parts = []; res.on('data', function (d) { parts.push(d); });
      res.on('end', function () {
        const txt = Buffer.concat(parts).toString('utf8'); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { j = null; }
        resolve({ status: res.statusCode, json: j, text: txt, cert: cert, headers: res.headers || {} });
      });
    });
    rq.on('timeout', function () { rq.destroy(new Error('O Serpro demorou demais para responder.')); });
    rq.on('error', function (e) { reject(new Error('Falha na conexão segura com o Serpro: ' + e.message)); });
    if (o.body) rq.write(o.body);
    rq.end();
  });
}

function dataDoCert(validTo) {
  const d = new Date(validTo); if (isNaN(d)) return null; return d.toISOString().slice(0, 10);
}

// 1o passo do Serpro: troca Consumer Key/Secret + certificado e-CNPJ por access_token e jwt_token temporarios.
async function autenticar(cred) {
  const basic = Buffer.from(cred.consumer_key + ':' + cred.consumer_secret, 'utf8').toString('base64');
  const body = 'grant_type=client_credentials';
  const r = await reqPfx(authUrl(), { method: 'POST', pfx: cred.pfx, passphrase: cred.pfx_senha, body: body,
    headers: { Authorization: 'Basic ' + basic, 'Role-Type': 'TERCEIROS', 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(body) } });
  if (r.status !== 200 || !r.json || !r.json.access_token || !r.json.jwt_token) {
    let d = r.json && (r.json.error_description || r.json.message || r.json.error || r.json.mensagem) || ('resposta ' + r.status);
    if (r.status === 401 || r.status === 403) d += ' (confira Consumer Key, Consumer Secret e se o certificado é o MESMO e-CNPJ usado na contratação)';
    throw new Error('O Serpro não autorizou o acesso: ' + String(d).slice(0, 200));
  }
  return { access_token: r.json.access_token, jwt_token: r.json.jwt_token, expires_in: Number(r.json.expires_in) || 1800, cert: r.cert };
}

const cache = {}; // tokens temporarios em memoria do servidor (nunca em banco, nunca no navegador)
async function tokenDe(chave, cred, forcar) {
  const c = cache[chave];
  if (!forcar && c && c.ate > Date.now() + 60000) return c.tk;
  const tk = await autenticar(cred);
  cache[chave] = { tk: tk, ate: Date.now() + tk.expires_in * 1000 };
  return tk;
}
function esquecerToken(chave) { delete cache[chave]; }

// Chamada de servico (Consultar / Monitorar / Declarar / Emitir / Apoiar).
// pedido = { contratante, autor, autorTipo (1 CPF | 2 CNPJ), contribuinte, idSistema, idServico, versao, dados, procuradorToken }
async function chamar(tk, metodo, pedido) {
  const autor = pedido.autor || pedido.contratante;
  const corpo = JSON.stringify({
    contratante: { numero: pedido.contratante, tipo: 2 },
    autorPedidoDados: { numero: autor, tipo: pedido.autorTipo || (String(autor).length === 11 ? 1 : 2) },
    contribuinte: { numero: pedido.contribuinte, tipo: String(pedido.contribuinte).length === 11 ? 1 : 2 },
    pedidoDados: { idSistema: pedido.idSistema, idServico: pedido.idServico, versaoSistema: pedido.versao || '1.0', dados: typeof pedido.dados === 'string' ? pedido.dados : JSON.stringify(pedido.dados || {}) }
  });
  const headers = { Authorization: 'Bearer ' + tk.access_token, jwt_token: tk.jwt_token, 'Content-Type': 'application/json', Accept: 'application/json', 'Content-Length': Buffer.byteLength(corpo) };
  if (pedido.procuradorToken) headers.autenticar_procurador_token = pedido.procuradorToken;
  return reqPfx(gatewayUrl() + metodo, { method: 'POST', body: corpo, headers: headers });
}

/* ---------- Procurador (procuracoes no e-CAC dadas a um CPF, e nao ao CNPJ contratante) ----------
 * O procurador assina um Termo de Autorizacao (XMLDSig, RSA-SHA256, Enveloped + C14N, URI vazia) com o seu e-CPF;
 * o servico AUTENTICAPROCURADOR/ENVIOXMLASSINADO81 devolve um token valido ate a meia-noite do dia seguinte. */
const TERMO = 'Autorizo a empresa CONTRATANTE, identificada neste termo de autorização como DESTINATÁRIO, a executar as requisições dos serviços web disponibilizados pela API INTEGRA CONTADOR, onde terei o papel de AUTOR PEDIDO DE DADOS no corpo da mensagem enviada na requisição do serviço web. Esse termo de autorização está assinado digitalmente com o certificado digital do PROCURADOR ou OUTORGADO DO CONTRIBUINTE responsável, identificado como AUTOR DO PEDIDO DE DADOS.';
const AVISO = 'O acesso a estas informações foi autorizado pelo próprio PROCURADOR ou OUTORGADO DO CONTRIBUINTE, responsável pela informação, via assinatura digital. É dever do destinatário da autorização e consumidor deste acesso observar a adoção de base legal para o tratamento dos dados recebidos conforme artigos 7º ou 11º da LGPD (Lei n.º 13.709, de 14 de agosto de 2018), aos direitos do titular dos dados (art. 9º, 17 e 18, da LGPD) e aos princípios que norteiam todos os tratamentos de dados no Brasil (art. 6º, da LGPD).';
const FINAL = 'A finalidade única e exclusiva desse TERMO DE AUTORIZAÇÃO, é garantir que o CONTRATANTE apresente a API INTEGRA CONTADOR esse consentimento do PROCURADOR ou OUTORGADO DO CONTRIBUINTE assinado digitalmente, para que possa realizar as requisições dos serviços web da API INTEGRA CONTADOR em nome do AUTOR PEDIDO DE DADOS (PROCURADOR ou OUTORGADO DO CONTRIBUINTE).';
function escXml(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;'); }
function hojeBR() { return new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10).replace(/-/g, ''); }
function montarTermo(o) {
  const hoje = o.hoje || hojeBR();
  const vig = o.vigencia || (String(parseInt(hoje.slice(0, 4), 10) + 1) + hoje.slice(4));
  const tipo = String(o.autor).length === 11 ? 'PF' : 'PJ';
  return '<?xml version="1.0" encoding="UTF-8"?><termoDeAutorizacao><dados><sistema id="API Integra Contador"/>' +
    '<termo texto="' + escXml(TERMO) + '"/><avisoLegal texto="' + escXml(AVISO) + '"/><finalidade texto="' + escXml(FINAL) + '"/>' +
    '<dataAssinatura data="' + hoje + '"/><vigencia data="' + vig + '"/>' +
    '<destinatario numero="' + o.contratante + '" nome="' + escXml(o.contratanteNome) + '" tipo="PJ" papel="contratante"/>' +
    '<assinadoPor numero="' + o.autor + '" nome="' + escXml(o.autorNome) + '" tipo="' + tipo + '" papel="autor pedido de dados"/></dados></termoDeAutorizacao>';
}
function assinarTermo(xml, keyPem, certPem) {
  const SignedXml = require('xml-crypto').SignedXml;
  const C14N = 'http://www.w3.org/TR/2001/REC-xml-c14n-20010315';
  const b64 = String(certPem).replace(/-----(BEGIN|END) CERTIFICATE-----/g, '').replace(/\s+/g, '');
  const sig = new SignedXml({ privateKey: keyPem, publicCert: certPem, signatureAlgorithm: 'http://www.w3.org/2001/04/xmldsig-more#rsa-sha256', canonicalizationAlgorithm: C14N,
    getKeyInfoContent: function () { return '<X509Data><X509Certificate>' + b64 + '</X509Certificate></X509Data>'; } });
  sig.addReference({ xpath: '/*', isEmptyUri: true, transforms: ['http://www.w3.org/2000/09/xmldsig#enveloped-signature', C14N], digestAlgorithm: 'http://www.w3.org/2001/04/xmlenc#sha256' });
  sig.computeSignature(xml, { location: { reference: "//*[local-name()='termoDeAutorizacao']", action: 'append' } });
  return sig.getSignedXml();
}
const cacheProc = {};
// proc = { cpf, nome, keyPem, certPem }; contratante = { cnpj, nome }
async function tokenProcurador(chave, tk, contratante, proc, forcar) {
  const c = cacheProc[chave];
  if (!forcar && c && c.ate > Date.now() + 60000) return c.token;
  const xml = assinarTermo(montarTermo({ contratante: contratante.cnpj, contratanteNome: contratante.nome, autor: proc.cpf, autorNome: proc.nome }), proc.keyPem, proc.certPem);
  const r = await chamar(tk, 'Apoiar', { contratante: contratante.cnpj, autor: proc.cpf, autorTipo: 1, contribuinte: contratante.cnpj, idSistema: 'AUTENTICAPROCURADOR', idServico: 'ENVIOXMLASSINADO81', versao: '1.0',
    dados: { xml: Buffer.from(xml, 'utf8').toString('base64') } });
  let token = null, expira = null;
  if (r.status === 304) {   // termo ainda valido no cache do Serpro: o token vem no cabecalho etag
    const et = String((r.headers && r.headers.etag) || '').replace(/"/g, '');
    const m = /autenticar_procurador_token:([\w-]+)/.exec(et); if (m) token = m[1];
    if (r.headers && r.headers.expires) { const t = Date.parse(r.headers.expires); if (!isNaN(t)) expira = new Date(t - 3 * 3600 * 1000).toISOString().slice(0, 19); }
  }
  if (r.json && r.json.dados) { let d = r.json.dados; try { if (typeof d === 'string') d = JSON.parse(d); } catch (e) { d = {}; } token = d.autenticar_procurador_token || null; expira = d.data_hora_expiracao || null; }
  if (!token) {
    const msg = r.json && Array.isArray(r.json.mensagens) && r.json.mensagens[0] ? r.json.mensagens[0].texto : ('resposta ' + r.status);
    throw new Error('O Serpro não aceitou o Termo de Autorização do procurador: ' + msg);
  }
  const ate = expira ? new Date(expira + '-03:00').getTime() : Date.now() + 6 * 3600 * 1000;
  cacheProc[chave] = { token: token, ate: ate };
  return token;
}
function esquecerProcurador(chave) { delete cacheProc[chave]; }

module.exports = { CATALOGO, autenticar, tokenDe, esquecerToken, chamar, dataDoCert, montarTermo, assinarTermo, tokenProcurador, esquecerProcurador };

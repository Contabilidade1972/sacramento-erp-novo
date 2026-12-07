// Biblioteca interna das notificações (Web Push). Arquivos com _ no início não viram endereço.
// A chave VAPID é gerada aqui na primeira vez e guardada criptografada (AES-256-GCM, chave só no servidor).
const webpush = require('web-push');
const B = require('./_banco');

const CONTATO = 'mailto:lucianojorgesacramento@gmail.com';
const AAD = 'push-vapid:v1';
let cache = null;

async function chaves() {
  if (cache) return cache;
  const r = await B.sbFetch('/rest/v1/push_config?id=eq.1&select=vapid_publica,vapid_privada_cifrada', { service: true });
  let c = Array.isArray(r) ? r[0] : null;
  if (!c) {
    const k = webpush.generateVAPIDKeys();
    try {
      await B.sbFetch('/rest/v1/push_config', { method: 'POST', service: true, body: { id: 1, vapid_publica: k.publicKey, vapid_privada_cifrada: B.cifrar(k.privateKey, AAD) } });
    } catch (e) { /* outra chamada criou ao mesmo tempo: lê de novo abaixo */ }
    const r2 = await B.sbFetch('/rest/v1/push_config?id=eq.1&select=vapid_publica,vapid_privada_cifrada', { service: true });
    c = Array.isArray(r2) ? r2[0] : null;
    if (!c) throw new Error('Não consegui preparar as chaves de notificação.');
  }
  cache = { publica: c.vapid_publica, privada: B.decifrar(c.vapid_privada_cifrada, AAD) };
  return cache;
}

// Envia para uma inscrição. Devolve 'ok', 'expirada' (apagar) ou 'falha'.
async function enviar(insc, aviso) {
  const k = await chaves();
  try {
    await webpush.sendNotification({ endpoint: insc.endpoint, keys: { p256dh: insc.p256dh, auth: insc.auth } },
      JSON.stringify({ titulo: aviso.titulo, texto: aviso.texto, url: aviso.url || '/index.html', tag: aviso.tag || undefined }),
      { vapidDetails: { subject: CONTATO, publicKey: k.publica, privateKey: k.privada }, TTL: 6 * 3600, urgency: 'normal' });
    return 'ok';
  } catch (e) {
    const st = e && e.statusCode;
    return (st === 404 || st === 410) ? 'expirada' : 'falha';
  }
}

async function enviarPara(lista, aviso) {
  let ok = 0, fora = 0;
  for (const i of lista) {
    const r = await enviar(i, aviso);
    if (r === 'ok') { ok++; await B.sbFetch('/rest/v1/push_inscricoes?id=eq.' + i.id, { method: 'PATCH', service: true, body: { ultimo_envio: new Date().toISOString(), falhas: 0 } }); }
    else if (r === 'expirada') { fora++; await B.sbFetch('/rest/v1/push_inscricoes?id=eq.' + i.id, { method: 'DELETE', service: true }); }
    else await B.sbFetch('/rest/v1/push_inscricoes?id=eq.' + i.id, { method: 'PATCH', service: true, body: { falhas: (i.falhas || 0) + 1 } });
  }
  return { ok: ok, removidas: fora };
}

module.exports = { chaves, enviar, enviarPara };

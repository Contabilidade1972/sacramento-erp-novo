// POST /api/push  { acao: 'chave' | 'inscrever' | 'cancelar' | 'testar' | 'status', cliente_id, inscricao?, endpoint? }
// Liga/desliga os avisos (notificações) do Sacramento ERP neste aparelho. Exige login.
const B = require('./_banco');
const P = require('./_push');

function resp(res, code, obj) { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(obj)); }
function lerCorpo(req) {
  return new Promise(function (resolve, reject) {
    if (req.body && typeof req.body === 'object') return resolve(req.body);
    let s = '';
    req.on('data', function (d) { s += d; if (s.length > 20000) { reject(new Error('Corpo grande demais.')); req.destroy(); } });
    req.on('end', function () { try { resolve(s ? JSON.parse(s) : {}); } catch (e) { reject(new Error('Pedido inválido.')); } });
    req.on('error', reject);
  });
}

module.exports = async function (req, res) {
  try {
    if (req.method !== 'POST') return resp(res, 405, { ok: false, erro: 'Use POST.' });
    const auth = String(req.headers.authorization || '');
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    if (!token) return resp(res, 401, { ok: false, erro: 'Faça login novamente.' });
    let u;
    try { u = await B.sbFetch('/auth/v1/user', { token: token }); } catch (e) { u = null; }
    if (!u || !u.id) return resp(res, 401, { ok: false, erro: 'Sessão expirada. Entre novamente.' });
    const b = await lerCorpo(req);
    const acao = String(b.acao || '');

    if (acao === 'chave') return resp(res, 200, { ok: true, chave: (await P.chaves()).publica });

    // empresa do aviso: a do usuário (o master pode escolher qualquer uma)
    const ue = await B.sbFetch('/rest/v1/usuario_empresa?user_id=eq.' + u.id + '&select=cliente_id,is_master', { service: true });
    const vinc = Array.isArray(ue) ? ue[0] : null;
    if (!vinc) return resp(res, 403, { ok: false, erro: 'Usuário sem empresa vinculada.' });
    const cid = vinc.is_master ? (parseInt(b.cliente_id, 10) || vinc.cliente_id) : vinc.cliente_id;

    if (acao === 'inscrever') {
      const s = b.inscricao || {}, k = s.keys || {};
      if (!/^https:\/\//.test(String(s.endpoint || '')) || !k.p256dh || !k.auth) return resp(res, 400, { ok: false, erro: 'Inscrição inválida.' });
      await B.sbFetch('/rest/v1/push_inscricoes?on_conflict=endpoint', { method: 'POST', service: true, prefer: 'resolution=merge-duplicates',
        body: { user_id: u.id, email: u.email || null, cliente_id: cid, endpoint: s.endpoint, p256dh: k.p256dh, auth: k.auth, aparelho: String(b.aparelho || '').slice(0, 120), falhas: 0 } });
      return resp(res, 200, { ok: true });
    }
    if (acao === 'cancelar') {
      await B.sbFetch('/rest/v1/push_inscricoes?user_id=eq.' + u.id + '&endpoint=eq.' + encodeURIComponent(String(b.endpoint || '')), { method: 'DELETE', service: true });
      return resp(res, 200, { ok: true });
    }
    if (acao === 'status') {
      const l = await B.sbFetch('/rest/v1/push_inscricoes?user_id=eq.' + u.id + '&endpoint=eq.' + encodeURIComponent(String(b.endpoint || '')) + '&select=id', { service: true });
      return resp(res, 200, { ok: true, ativo: Array.isArray(l) && l.length > 0 });
    }
    if (acao === 'testar') {
      const l = await B.sbFetch('/rest/v1/push_inscricoes?user_id=eq.' + u.id + '&select=*', { service: true });
      if (!Array.isArray(l) || !l.length) return resp(res, 400, { ok: false, erro: 'Nenhum aparelho com avisos ligados.' });
      const r = await P.enviarPara(l, { titulo: 'Sacramento ERP', texto: 'Avisos ligados neste aparelho. Você vai receber os vencimentos e alertas da empresa.', url: '/index.html', tag: 'teste' });
      return resp(res, 200, { ok: r.ok > 0, enviados: r.ok, erro: r.ok ? null : 'Não consegui entregar o aviso de teste.' });
    }
    return resp(res, 400, { ok: false, erro: 'Ação desconhecida.' });
  } catch (e) {
    return resp(res, 500, { ok: false, erro: B.msgSegura(e) });
  }
};

// Credenciais e consumo do Integra Contador de um escritorio (uso interno das rotas /api).
// Segredos ficam cifrados no banco e nunca voltam para o navegador.
const B = require('./_banco');

const aadDe = function (cid) { return 'integra:' + cid; };

async function carregarConfig(cid) {
  const rows = await B.sbFetch('/rest/v1/integra_contador_config?cliente_id=eq.' + cid + '&select=*', { service: true });
  return Array.isArray(rows) ? rows[0] : null;
}
function abrirCred(c) {
  const aad = aadDe(c.cliente_id);
  return { consumer_key: B.decifrar(c.consumer_key_enc, aad), consumer_secret: B.decifrar(c.consumer_secret_enc, aad),
    pfx: Buffer.from(B.decifrar(c.pfx_enc, aad), 'base64'), pfx_senha: B.decifrar(c.pfx_senha_enc, aad) };
}
async function registrarUso(cid, o) {
  try {
    await B.sbFetch('/rest/v1/integra_contador_uso', { method: 'POST', service: true, prefer: 'return=minimal', body: {
      cliente_id: cid, contribuinte_cnpj: o.contribuinte || null, id_sistema: o.sistema, id_servico: o.servico, gratuito: !!o.gratuito,
      custo_estimado: o.custo || 0, ok: !!o.ok, http_status: o.status || null, mensagem: o.mensagem ? String(o.mensagem).slice(0, 300) : null, criado_por: o.por || null } });
  } catch (e) { /* o registro de consumo nunca derruba a operacao */ }
}

module.exports = { aadDe, carregarConfig, abrirCred, registrarUso };

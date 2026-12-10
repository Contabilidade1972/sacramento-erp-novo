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

// Procurador (e-CPF A1): devolve { cpf, nome, keyPem, certPem } ou null se nao houver procurador cadastrado.
function abrirProcurador(c) {
  if (!c || !c.procurador_cpf || !c.procurador_pfx_enc) return null;
  const N = require('./_nfse_nacional');
  const aad = aadDe(c.cliente_id) + ':procurador';
  const pfx = Buffer.from(B.decifrar(c.procurador_pfx_enc, aad), 'base64');
  const o = N.abrirPfx(pfx, B.decifrar(c.procurador_senha_enc, aad));
  return { cpf: c.procurador_cpf, nome: c.procurador_nome || '', keyPem: o.keyPem, certPem: o.certPem };
}
// Razao social do escritorio contratante (vai no Termo de Autorizacao)
async function nomeContratante(cid) {
  const r = await B.sbFetch('/rest/v1/clientes_contratantes?id=eq.' + cid + '&select=razao_social,nome_fantasia', { service: true });
  return (r && r[0] && (r[0].razao_social || r[0].nome_fantasia)) || '';
}

// Escritorio cujas credenciais atendem a empresa (usado quando quem pede e o Master):
// a propria empresa, se ela tiver credenciais; senao a contabilidade vinculada (ativa, com permissao de lancar) que tiver.
async function escritorioDaEmpresa(empresa) {
  const proprio = await B.sbFetch('/rest/v1/integra_contador_config?cliente_id=eq.' + empresa + '&select=cliente_id', { service: true });
  if (Array.isArray(proprio) && proprio.length) return empresa;
  const v = await B.sbFetch('/rest/v1/vinculos_contador?empresa_cliente_id=eq.' + empresa + '&pode_contabilizar=eq.true&select=contador_cliente_id,status', { service: true });
  const ids = (Array.isArray(v) ? v : []).filter(function (x) { return String(x.status || '').toLowerCase() === 'ativo'; }).map(function (x) { return x.contador_cliente_id; });
  if (!ids.length) return null;
  const cf = await B.sbFetch('/rest/v1/integra_contador_config?cliente_id=in.(' + ids.join(',') + ')&select=cliente_id', { service: true });
  return Array.isArray(cf) && cf.length ? cf[0].cliente_id : null;
}

module.exports = { escritorioDaEmpresa, aadDe, carregarConfig, abrirCred, registrarUso, abrirProcurador, nomeContratante };

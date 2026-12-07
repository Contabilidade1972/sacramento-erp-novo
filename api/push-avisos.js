// Avisos diários (notificações) de cada empresa: contas vencidas e a vencer, certificados perto do vencimento
// e obrigações do calendário fiscal. Chamado pelo agendador do Vercel com Authorization: Bearer <CRON_SECRET>.
// Um aviso por empresa por dia (tabela push_enviados). Cada usuário só recebe da própria empresa; o master recebe de todas.
const crypto = require('crypto');
const B = require('./_banco');
const P = require('./_push');

function resp(res, code, obj) { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(obj)); }
function igual(a, b) { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); }
function diaBR(off) { return new Date(Date.now() - 3 * 3600 * 1000 + (off || 0) * 86400000).toISOString().slice(0, 10); }
function brl(v) { return 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function diasAte(iso, hoje) { return Math.round((Date.parse(String(iso).slice(0, 10) + 'T12:00:00Z') - Date.parse(hoje + 'T12:00:00Z')) / 86400000); }

// Monta as linhas de aviso de uma empresa (sem enviar). Exportada para teste.
function montarAvisos(d, hoje) {
  const amanha = new Date(Date.parse(hoje + 'T12:00:00Z') + 86400000).toISOString().slice(0, 10);
  const L = [];
  const pag = (d.pagar || []).filter(function (x) { return x.vencimento; });
  const venc = pag.filter(function (x) { return x.vencimento < hoje; }), hj = pag.filter(function (x) { return x.vencimento === hoje; }), am = pag.filter(function (x) { return x.vencimento === amanha; });
  const soma = function (a) { return a.reduce(function (t, x) { return t + Number(x.valor || 0); }, 0); };
  if (venc.length) L.push(venc.length + ' conta(s) a pagar vencida(s): ' + brl(soma(venc)));
  if (hj.length) L.push(hj.length + ' conta(s) a pagar vencem hoje: ' + brl(soma(hj)));
  if (am.length) L.push(am.length + ' conta(s) a pagar vencem amanhã: ' + brl(soma(am)));
  const rec = (d.receber || []).filter(function (x) { return x.vencimento === hoje; });
  if (rec.length) L.push(rec.length + ' recebimento(s) previsto(s) para hoje: ' + brl(soma(rec)));
  (d.certificados || []).forEach(function (c) {
    const n = diasAte(c.validade_fim, hoje);
    if ([30, 15, 7, 3, 1].indexOf(n) > -1) L.push('Certificado digital ' + (c.tipo || '') + ' vence em ' + n + ' dia(s) (' + String(c.validade_fim).split('-').reverse().join('/') + ').');
    else if (n === 0) L.push('Certificado digital ' + (c.tipo || '') + ' vence HOJE.');
  });
  (d.obrigacoes || []).forEach(function (o) {
    if (/conclu|entreg|transmit|pag|dispens/i.test(o.status || '')) return;
    if (o.data_vencimento === hoje) L.push('Obrigação vence hoje: ' + (o.nome || 'obrigação fiscal') + (o.competencia ? ' (' + o.competencia + ')' : '') + '.');
    else if (o.data_vencimento === amanha) L.push('Obrigação vence amanhã: ' + (o.nome || 'obrigação fiscal') + (o.competencia ? ' (' + o.competencia + ')' : '') + '.');
  });
  return L;
}

async function rodar() {
  const hoje = diaBR(0), amanha = diaBR(1);
  const insc = await B.sbFetch('/rest/v1/push_inscricoes?select=*', { service: true }) || [];
  if (!insc.length) return { empresas: 0, avisos: 0 };
  const masters = {};
  (await B.sbFetch('/rest/v1/usuario_empresa?is_master=eq.true&select=user_id', { service: true }) || []).forEach(function (m) { masters[m.user_id] = true; });
  const emps = await B.sbFetch('/rest/v1/clientes_contratantes?select=id,razao_social,nome_fantasia&order=id', { service: true }) || [];
  const out = [];
  for (const e of emps) {
    const destino = insc.filter(function (i) { return i.cliente_id === e.id || masters[i.user_id]; });
    if (!destino.length) continue;
    const ja = await B.sbFetch('/rest/v1/push_enviados?cliente_id=eq.' + e.id + '&chave=eq.diario&dia=eq.' + hoje + '&select=id', { service: true });
    if (Array.isArray(ja) && ja.length) continue;
    const q = function (p) { return B.sbFetch(p, { service: true }).then(function (r) { return r || []; }).catch(function () { return []; }); };
    const d = {
      pagar: await q('/rest/v1/contas_pagar?cliente_id=eq.' + e.id + '&status=eq.Pendente&vencimento=lte.' + amanha + '&select=valor,vencimento'),
      receber: await q('/rest/v1/contas_receber?cliente_id=eq.' + e.id + '&status=eq.Pendente&vencimento=eq.' + hoje + '&select=valor,vencimento'),
      certificados: await q('/rest/v1/certificados_digitais?cliente_id=eq.' + e.id + '&status=eq.ativo&validade_fim=gte.' + hoje + '&select=tipo,validade_fim'),
      obrigacoes: (await q('/rest/v1/calendario_fiscal?cliente_id=eq.' + e.id + '&data_vencimento=gte.' + hoje + '&data_vencimento=lte.' + amanha + '&select=competencia,data_vencimento,status,obrigacao_id,obrigacoes_fiscais(obrigacao,descricao)'))
        .map(function (o) { const of = o.obrigacoes_fiscais || {}; return { competencia: o.competencia, data_vencimento: o.data_vencimento, status: o.status, nome: of.obrigacao || of.descricao }; })
    };
    const linhas = montarAvisos(d, hoje);
    if (!linhas.length) continue;
    const nome = e.nome_fantasia || e.razao_social || ('Empresa ' + e.id);
    const r = await P.enviarPara(destino, { titulo: nome + ' — avisos de hoje', texto: linhas.join('\n'), url: '/index.html', tag: 'diario-' + e.id });
    try { await B.sbFetch('/rest/v1/push_enviados', { method: 'POST', service: true, body: { cliente_id: e.id, chave: 'diario', dia: hoje } }); } catch (x) {}
    out.push({ empresa: e.id, linhas: linhas.length, entregues: r.ok });
  }
  return { empresas: out.length, detalhe: out };
}

module.exports = async function (req, res) {
  try {
    const segredo = process.env.CRON_SECRET || '';
    if (segredo.length < 16) return resp(res, 503, { ok: false, erro: 'CRON_SECRET não configurado no servidor.' });
    if (!igual(String(req.headers.authorization || ''), 'Bearer ' + segredo)) return resp(res, 401, { ok: false, erro: 'Não autorizado.' });
    return resp(res, 200, Object.assign({ ok: true }, await rodar()));
  } catch (e) {
    return resp(res, 500, { ok: false, erro: B.msgSegura(e) });
  }
};
module.exports.montarAvisos = montarAvisos;

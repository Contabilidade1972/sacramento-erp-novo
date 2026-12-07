// POST /api/esocial  { acao: 'previa_s1000' | 'previa_s1010' | 'previa_s2200', cliente_id, class_trib? }
// Monta o XML do S-1000 (informacoes do empregador) para CONFERENCIA. Nada e enviado ao governo.
// O envio ao ambiente de testes (producao restrita) sera uma etapa separada, com a senha do certificado.
const B = require('./_banco');
const E = require('./_esocial');

function resp(res, code, obj) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}
function lerCorpo(req) {
  return new Promise(function (resolve, reject) {
    if (req.body && typeof req.body === 'object') return resolve(req.body);
    let s = '';
    req.on('data', function (d) { s += d; if (s.length > 100000) { reject(new Error('Corpo grande demais.')); req.destroy(); } });
    req.on('end', function () { try { resolve(s ? JSON.parse(s) : {}); } catch (e) { reject(new Error('Pedido inválido.')); } });
    req.on('error', reject);
  });
}
const limpa = function (s) { return String(s == null ? '' : s).trim(); };

module.exports = async function (req, res) {
  try {
    if (req.method !== 'POST') return resp(res, 405, { ok: false, erro: 'Use POST.' });
    const auth = String(req.headers.authorization || '');
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    if (!token) return resp(res, 401, { ok: false, erro: 'Faça login novamente.' });
    const b = await lerCorpo(req);
    const acao = limpa(b.acao);
    const cid = parseInt(b.cliente_id, 10);
    if (!cid) return resp(res, 400, { ok: false, erro: 'Empresa não informada.' });
    if (!(await B.podeGerir(token, cid))) return resp(res, 403, { ok: false, erro: 'Somente o administrador da empresa pode gerar eventos do eSocial.' });

    if (acao === 'previa_s1000') {
      const rows = await B.sbFetch('/rest/v1/clientes_contratantes?id=eq.' + cid + '&select=id,razao_social,cnpj,data_abertura', { service: true });
      const emp = Array.isArray(rows) ? rows[0] : null;
      if (!emp || !emp.cnpj) return resp(res, 404, { ok: false, erro: 'Empresa sem CNPJ cadastrado.' });
      const ab = limpa(emp.data_abertura).slice(0, 7);
      const ini = /^\d{4}-\d{2}$/.test(ab) ? ab : '';
      if (!ini) return resp(res, 400, { ok: false, erro: 'Cadastre a data de abertura da empresa.' });
      const r = E.montarS1000({
        cnpj: emp.cnpj,
        ambiente: 2, // sempre producao restrita (testes) nesta etapa
        iniValid: ini,
        classTrib: limpa(b.class_trib) || '01',
        indPorte: false, indOptRegEletron: 0
      });
      return resp(res, 200, { ok: true, ambiente: 'producao_restrita', evento: 'S-1000', id: r.id, razao_social: emp.razao_social, xml: r.xml });
    }
    if (acao === 'previa_s1010') {
      const rows = await B.sbFetch('/rest/v1/clientes_contratantes?id=eq.' + cid + '&select=id,razao_social,cnpj,data_abertura', { service: true });
      const emp = Array.isArray(rows) ? rows[0] : null;
      if (!emp || !emp.cnpj) return resp(res, 404, { ok: false, erro: 'Empresa sem CNPJ cadastrado.' });
      const ab = limpa(emp.data_abertura).slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(ab)) return resp(res, 400, { ok: false, erro: 'Cadastre a data de abertura da empresa.' });
      const eventos = E.RUBRICAS_BASE.map(function (r, i) {
        const x = E.montarS1010({ cnpj: emp.cnpj, ambiente: 2, iniValid: ab, seq: i + 1 }, r);
        return { rubrica: r.cod, descricao: r.dsc, id: x.id, xml: x.xml };
      });
      return resp(res, 200, { ok: true, ambiente: 'producao_restrita', evento: 'S-1010', razao_social: emp.razao_social, eventos: eventos });
    }
    if (acao === 'previa_s2200') {
      // Pre-visualizacao com dados FICTICIOS de teste (nenhuma pessoa real, nada e enviado).
      const rows = await B.sbFetch('/rest/v1/clientes_contratantes?id=eq.' + cid + '&select=id,razao_social,cnpj', { service: true });
      const emp = Array.isArray(rows) ? rows[0] : null;
      if (!emp || !emp.cnpj) return resp(res, 404, { ok: false, erro: 'Empresa sem CNPJ cadastrado.' });
      const a = E.montarS2200({ cnpj: emp.cnpj, ambiente: 2, seq: 1, trabalhador: E.TESTE_TRABALHADOR,
        vinculo: { matricula: 'TESTE001', dtAdm: '2026-12-16', cnpjSindicato: '00000000000191', cargo: 'ANALISTA DE TESTE', cbo: '252105', salario: 3000 } });
      const t = E.montarS2300({ cnpj: emp.cnpj, ambiente: 2, seq: 2, trabalhador: E.TESTE_TRABALHADOR, vinculo: { dtInicio: '2026-12-01', codCateg: '701' } });
      const e5 = E.montarS1005({ cnpj: emp.cnpj, ambiente: 2, seq: 4, iniValid: '2025-07', cnaePrep: '7210000' });
      const l0 = E.montarS1020({ cnpj: emp.cnpj, ambiente: 2, seq: 5, iniValid: '2025-07', codLotacao: 'LOT01', tpLotacao: '01', fpas: '515', codTercs: '0000' });
      const r = E.montarS1200({ cnpj: emp.cnpj, ambiente: 2, seq: 3, perApur: '2026-12', cpf: E.TESTE_TRABALHADOR.cpf, matricula: 'TESTE001', itens: [{ cod: 'SAL001', valor: 3000 }] });
      const pg = E.montarS1210({ cnpj: emp.cnpj, ambiente: 2, seq: 6, perApur: '2027-01', cpf: E.TESTE_TRABALHADOR.cpf,
        pagamentos: [{ dtPgto: '2027-01-07', tpPgto: 1, perRef: '2026-12', ideDmDev: 'DM001', vrLiq: 2765.40 }] });
      const fe = E.montarS1299({ cnpj: emp.cnpj, ambiente: 2, seq: 7, perApur: '2026-12', temRemun: true, temPgtos: false });
      const dl = E.montarS2299({ cnpj: emp.cnpj, ambiente: 2, seq: 8, cpf: E.TESTE_TRABALHADOR.cpf, matricula: 'TESTE001', motivo: 'sem_justa',
        dtDeslig: '2026-12-20', dtProjFimAPI: '2027-01-19', indSimples: 1,
        verbas: [{ cod: 'SAL', valor: 2000 }, { cod: 'AVI', valor: 3000 }, { cod: '13P', valor: 3000 }, { cod: 'FPR', valor: 3000 }, { cod: 'FPT', valor: 1000 }, { cod: 'INS', valor: 180 }] });
      return resp(res, 200, { ok: true, ambiente: 'producao_restrita', razao_social: emp.razao_social, eventos: [
        { rubrica: 'S-2200', descricao: 'Admissao (CLT) - dados ficticios de teste', id: a.id, xml: a.xml },
        { rubrica: 'S-2300', descricao: 'Trabalhador sem vinculo (autonomo) - dados ficticios de teste', id: t.id, xml: t.xml },
        { rubrica: 'S-1200', descricao: 'Remuneracao de 12/2026 (so salario) - dados ficticios de teste', id: r.id, xml: r.xml },
        { rubrica: 'S-1005', descricao: 'Estabelecimento (matriz) - CNAE 7210000 de teste, confirmar com a contabilidade', id: e5.id, xml: e5.xml },
        { rubrica: 'S-1020', descricao: 'Lotacao tributaria LOT01 - FPAS 515, terceiros 0000 (Simples), confirmar', id: l0.id, xml: l0.xml },
        { rubrica: 'S-1210', descricao: 'Pagamento em 07/01/2027 da folha de 12/2026 - dados ficticios de teste', id: pg.id, xml: pg.xml },
        { rubrica: 'S-1299', descricao: 'Fechamento da folha de 12/2026 - dados ficticios de teste', id: fe.id, xml: fe.xml },
        { rubrica: 'S-2299', descricao: 'Desligamento sem justa causa com aviso indenizado - dados ficticios de teste (incidencias das rubricas conforme a lei)', id: dl.id, xml: dl.xml } ] });
    }
    if (acao === 'previa_folha') {
      // Eventos S-1200, S-1210 e S-1299 com os dados REAIS da folha gravada (so previa: nada e enviado).
      const comp = limpa(b.competencia), dtPg = limpa(b.data_pagamento);
      if (!/^\d{4}-\d{2}$/.test(comp)) return resp(res, 400, { ok: false, erro: 'Informe a competência (mês da folha).' });
      const rows = await B.sbFetch('/rest/v1/clientes_contratantes?id=eq.' + cid + '&select=id,razao_social,cnpj', { service: true });
      const emp = Array.isArray(rows) ? rows[0] : null;
      if (!emp || !emp.cnpj) return resp(res, 404, { ok: false, erro: 'Empresa sem CNPJ cadastrado.' });
      const cps = await B.sbFetch('/rest/v1/folha_competencias?cliente_id=eq.' + cid + '&competencia=eq.' + encodeURIComponent(comp) + '&select=id,status,calculada_em', { service: true });
      const cp = Array.isArray(cps) ? cps[0] : null;
      if (!cp || !cp.calculada_em) return resp(res, 404, { ok: false, erro: 'A folha de ' + comp + ' ainda não foi calculada.' });
      const itens = await B.sbFetch('/rest/v1/folha_itens?competencia_id=eq.' + cp.id + '&cliente_id=eq.' + cid + '&select=colaborador_id,nome,cpf,liquido,detalhe', { service: true });
      const ids = (itens || []).map(function (x) { return x.colaborador_id; }).filter(Boolean);
      const cols = ids.length ? await B.sbFetch('/rest/v1/colaboradores_rh?cliente_id=eq.' + cid + '&id=in.(' + ids.join(',') + ')&select=id,matricula,categoria_esocial', { service: true }) : [];
      const porId = {}; (cols || []).forEach(function (c) { porId[c.id] = c; });
      const r = E.eventosDaFolha({ cnpj: emp.cnpj, ambiente: 2, competencia: comp, dataPagamento: dtPg, codLotacao: 'LOT01',
        itens: (itens || []).map(function (x) { const c = porId[x.colaborador_id] || {}; return { colaborador_id: x.colaborador_id, nome: x.nome, cpf: x.cpf, liquido: x.liquido, detalhe: x.detalhe || [], matricula: c.matricula, codCateg: c.categoria_esocial }; }) });
      if (cp.status !== 'fechada') r.avisos.unshift('A competência ' + comp + ' ainda não está fechada: os valores podem mudar.');
      return resp(res, 200, { ok: true, ambiente: 'producao_restrita', razao_social: emp.razao_social, eventos: r.eventos, avisos: r.avisos });
    }
    if (acao === 'previa_rescisoes') {
      // S-2299 com os dados REAIS das rescisões efetivadas no mês (so previa: nada e enviado).
      const comp = limpa(b.competencia);
      if (!/^\d{4}-\d{2}$/.test(comp)) return resp(res, 400, { ok: false, erro: 'Informe o mês dos desligamentos.' });
      const rows = await B.sbFetch('/rest/v1/clientes_contratantes?id=eq.' + cid + '&select=id,razao_social,cnpj', { service: true });
      const emp = Array.isArray(rows) ? rows[0] : null;
      if (!emp || !emp.cnpj) return resp(res, 404, { ok: false, erro: 'Empresa sem CNPJ cadastrado.' });
      const ano = Number(comp.slice(0, 4)), mes = Number(comp.slice(5, 7)), ult = new Date(ano, mes, 0).getDate();
      const rs = await B.sbFetch('/rest/v1/folha_rescisoes?cliente_id=eq.' + cid + '&data_desligamento=gte.' + comp + '-01&data_desligamento=lte.' + comp + '-' + String(ult).padStart(2, '0') + '&select=id,colaborador_id,nome,cpf,data_desligamento,motivo,aviso,dados&order=data_desligamento', { service: true });
      const lista = Array.isArray(rs) ? rs : [];
      if (!lista.length) return resp(res, 404, { ok: false, erro: 'Nenhuma rescisão efetivada em ' + comp + '.' });
      const ids = lista.map(function (x) { return x.colaborador_id; }).filter(Boolean);
      const cols = ids.length ? await B.sbFetch('/rest/v1/colaboradores_rh?cliente_id=eq.' + cid + '&id=in.(' + ids.join(',') + ')&select=id,matricula', { service: true }) : [];
      const porId = {}; (cols || []).forEach(function (c) { porId[c.id] = c; });
      const eventos = [], avisos = ['Empresa do Simples Nacional: o evento sai com indSimples = 1 (contribuição substituída). Se a empresa for do Anexo IV, troque para 2 antes de enviar.'];
      lista.forEach(function (x, i) {
        try {
          const r = E.eventoDaRescisao(x, porId[x.colaborador_id], { cnpj: emp.cnpj, ambiente: 2, seq: i + 1, indSimples: 1 });
          r.avisos.forEach(function (a) { avisos.push(a); });
          eventos.push({ rubrica: 'S-2299', descricao: 'Desligamento de ' + (x.nome || '') + ' em ' + String(x.data_desligamento).slice(0, 10).split('-').reverse().join('/'), id: r.evento.id, xml: r.evento.xml });
        } catch (e) { avisos.push((x.nome || 'Rescisão') + ': ' + String((e && e.message) || e)); }
      });
      return resp(res, 200, { ok: true, ambiente: 'producao_restrita', razao_social: emp.razao_social, eventos: eventos, avisos: avisos });
    }
    return resp(res, 400, { ok: false, erro: 'Ação desconhecida.' });
  } catch (e) {
    return resp(res, 500, { ok: false, erro: String((e && e.message) || e).slice(0, 300) });
  }
};

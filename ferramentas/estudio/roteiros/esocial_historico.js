const { base, d } = require('../base');
// Dados fictícios: pessoas e eventos inventados para a vídeo-aula (nenhum CPF real)
function cpf(n9) { const b = n9.split('').map(Number); const dv = (a, p) => { const s = a.reduce((t, x, i) => t + x * (p - i), 0) % 11; return s < 2 ? 0 : 11 - s; }; const d1 = dv(b, 10); const d2 = dv(b.concat(d1), 11); return n9 + d1 + d2; }
const MARIA = cpf('529982247'), JOAO = cpf('714602380');
const dados = base();
dados.colaboradores_rh = [{ id: 1, cliente_id: 1, nome: 'Maria Oliveira', cpf: MARIA }];
dados.socios = [{ id: 1, cliente_id: 1, nome: 'João Pereira', cpf: JOAO }];
dados.esocial_historico = [];
const hoje = new Date(); const mesAnt = k => { const x = new Date(hoje.getFullYear(), hoje.getMonth() - k, 1); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0'); };
const MESES = [mesAnt(3), mesAnt(2), mesAnt(1)];
function eventos() {
  const l = [];
  l.push({ id: 'ID-ADM-1', tipo: 'S-2200', cpf: MARIA, resumo: { evento: 'evtAdmissao', cpf: MARIA, nome: 'Maria Oliveira', matricula: '0001', admissao: '2025-03-10', cargo: 'Auxiliar administrativo', salario: 2200 } });
  l.push({ id: 'ID-TSV-1', tipo: 'S-2300', cpf: JOAO, resumo: { evento: 'evtTSVInicio', cpf: JOAO, nome: 'João Pereira', matricula: 'S001', inicio: '2024-01-02', categoria: '721' } });
  MESES.forEach((m, i) => {
    l.push({ id: 'ID-REM-M-' + m, tipo: 'S-1200', cpf: MARIA, per_apur: m, resumo: { evento: 'evtRemun', cpf: MARIA, perApur: m, categorias: ['101'] } });
    l.push({ id: 'ID-REM-J-' + m, tipo: 'S-1200', cpf: JOAO, per_apur: m, resumo: { evento: 'evtRemun', cpf: JOAO, perApur: m, categorias: ['721'] } });
    l.push({ id: 'ID-PG-' + m, tipo: 'S-1210', per_apur: m, resumo: { evento: 'evtPgtos', perApur: m, pagamentos: [{ liquido: 2016.40 }, { liquido: 2560.00 }] } });
    l.push({ id: 'ID-FE-' + m, tipo: 'S-1299', per_apur: m, resumo: { evento: 'evtFechaEvPer', perApur: m, semMovimento: false } });
    l.push({ id: 'ID-CS-' + m, tipo: 'S-5011', per_apur: m, resumo: { evento: 'evtCS', perApur: m, totalDevido: 1144.00 } });
    l.push({ id: 'ID-FG-' + m, tipo: 'S-5013', per_apur: m, resumo: { evento: 'evtFGTS', perApur: m, fgts: 176.00 } });
  });
  return l;
}
const TODOS = eventos();
module.exports = {
  arquivo: 'fol_historico_esocial.mp4', titulo: 'Histórico do eSocial', dados,
  sessao: { usuario: { cliente_id: 2, empresa_nome: 'Contabilidade Modelo Ltda' }, email: 'paula.souza@contabilidademodelo.com.br', nome: 'Paula Contadora' },
  rpcs: { contab_pode: () => true },
  apis: { '/api/esocial-historico': (req, db) => {
    let b = {}; try { b = JSON.parse(req.postData() || '{}'); } catch (e) {}
    if (b.acao === 'listar') return { ok: true, ids: TODOS.filter(e => e.tipo === 'S-1299' && e.per_apur === b.perApur).map(e => ({ id: e.id })) };
    if (b.acao === 'trabalhador') return { ok: true, ids: TODOS.filter(e => e.cpf === b.cpf || (b.cpf === MARIA && /^ID-(PG|CS|FG)/.test(e.id))).map(e => ({ id: e.id })) };
    if (b.acao === 'baixar') {
      db.esocial_historico = db.esocial_historico || [];
      let n = 0;
      (b.itens || []).forEach(it => { const e = TODOS.find(x => x.id === it.id); if (e && !db.esocial_historico.some(x => x.id_evento === e.id)) { db.esocial_historico.push({ id: db.esocial_historico.length + 1, cliente_id: 1, id_evento: e.id, tipo: e.tipo, per_apur: e.per_apur || null, cpf: e.cpf || null, resumo: e.resumo }); n++; } });
      return { ok: true, baixados: n, falhas: [] };
    }
    return { ok: true };
  } },
  passos: [
    { antes: async c => { await c.ir('esocial_historico.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Histórico do eSocial', 'Trabalhadores e folha mês a mês, trazidos do próprio eSocial'); },
      fala: 'Nesta aula, você vai trazer do próprio eSocial o histórico da empresa: quem trabalha nela e a folha de cada mês.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.escolher('#selEmpresa', '1'); await c.esperar(1200); },
      fala: 'Escolha a empresa. É preciso ter o certificado do escritório, ou do contador como procurador, já cadastrado.' },
    { acao: async c => { await c.digitar('#hiIni', ''); await c.page.locator('#hiIni').fill(MESES[0]); await c.page.locator('#hiFim').fill(MESES[2]); await c.mover('#hiFim'); await c.esperar(900); },
      fala: 'Informe o período, do mês até o mês.' },
    { acao: async c => { await c.destacar('#hiCpfs', 1800); await c.esperar(1500); },
      fala: 'O sistema já usa os CPFs dos funcionários e sócios cadastrados. Se faltar alguém, digite o CPF aqui.' },
    { acao: async c => { await c.clicar('#btnTrazer'); await c.esperar(3000); },
      fala: 'Clique em Trazer do eSocial. Nada é enviado nem alterado no governo: o sistema só baixa e guarda os eventos.' },
    { acao: async c => { await c.page.locator('#tbTrab').scrollIntoViewIfNeeded(); await c.destacar('#tbTrab', 2000); await c.esperar(1500); },
      fala: 'Aqui ficam os trabalhadores: empregados, sócios com pró-labore e autônomos, com admissão, cargo e salário.' },
    { acao: async c => { await c.page.locator('#tbMes').scrollIntoViewIfNeeded(); await c.destacar('#tbMes', 2000); await c.esperar(1500); },
      fala: 'E aqui, a folha mês a mês: quantas pessoas, o líquido pago, o INSS, o FGTS e se o mês foi fechado.' },
    { acao: async c => { await c.esperar(1800); },
      fala: 'Cada quadro tem o botão Imprimir, no padrão de relatórios do sistema.' },
    { acao: async c => { await c.cartao('Dica', 'Histórico do eSocial', 'O eSocial permite poucos downloads por dia. Se chegar ao limite, clique de novo amanhã: o que já veio fica guardado.'); },
      fala: 'Dica. O eSocial permite poucos downloads por dia. Se chegar ao limite, clique de novo no dia seguinte. O que já veio fica guardado e não é pedido outra vez.', legenda: '' }
  ]
};

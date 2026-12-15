// Contabilidade fictícia: plano de contas padrão, lançamentos de 2 meses e as funções do banco (mesma regra do SQL real)
const fs = require('fs'), path = require('path');
const { d } = require('./base');
function plano() {
  return fs.readFileSync(path.join(__dirname, 'dados/plano.txt'), 'utf8').trim().split('\n').map((l, i) => {
    const [codigo, descricao, nivel, analitica, grupo, natureza] = l.split('|');
    const partes = codigo.split('.');
    return { id: i + 1, cliente_id: 1, codigo, reduzido: i + 1, descricao, nivel: +nivel, analitica: analitica === '1', grupo, natureza, pai_codigo: partes.length > 1 ? partes.slice(0, -1).join('.') : null, ativa: true };
  });
}
function escrituracao() {
  const contas = plano(); const id = cod => contas.find(c => c.codigo === cod).id;
  const L = [
    [-55, 'Integralização do capital social pelo sócio', [['D', '1.1.1.02', 10000], ['C', '2.3.1.01', 10000]]],
    [-50, 'Recebimento de serviços - Loja Bom Preço', [['D', '1.1.1.02', 4800], ['C', '3.1.1.01', 4800]]],
    [-48, 'Pagamento do aluguel do escritório', [['D', '5.1.1.05', 2500], ['C', '1.1.1.02', 2500]]],
    [-40, 'Compra de material de escritório', [['D', '5.1.1.08', 380], ['C', '1.1.1.02', 380]]],
    [-35, 'Recebimento de consultoria - Distribuidora Horizonte', [['D', '1.1.1.02', 6200], ['C', '3.1.1.01', 6200]]],
    [-31, 'Simples Nacional apurado do mês', [['D', '3.2.1.01', 660], ['C', '2.1.3.01', 660]]],
    [-30, 'Pagamento de internet e telefone', [['D', '5.1.1.06', 290], ['C', '1.1.1.02', 290]]],
    [-20, 'Recebimento de serviços - Loja Bom Preço', [['D', '1.1.1.02', 4800], ['C', '3.1.1.01', 4800]]],
    [-18, 'Pagamento do aluguel do escritório', [['D', '5.1.1.05', 2500], ['C', '1.1.1.02', 2500]]],
    [-12, 'Combustível das visitas a clientes', [['D', '5.1.1.99', 640], ['C', '1.1.1.02', 640]]],
    [-10, 'Pagamento do DAS', [['D', '2.1.3.01', 660], ['C', '1.1.1.02', 660]]],
    [-5, 'Recebimento de consultoria - Distribuidora Horizonte', [['D', '1.1.1.02', 6200], ['C', '3.1.1.01', 6200]]],
    [-2, 'Pagamento de internet e telefone', [['D', '5.1.1.06', 290], ['C', '1.1.1.02', 290]]]
  ];
  const lotes = [], partidas = []; let pid = 1;
  L.forEach((l, i) => {
    lotes.push({ id: i + 1, cliente_id: 1, numero: i + 1, data: d(l[0]), historico: l[1], origem: 'manual', criado_por: 'mariana@contabilidademodelo.com.br' });
    l[2].forEach(p => partidas.push({ id: pid++, lote_id: i + 1, cliente_id: 1, conta_id: id(p[1]), tipo: p[0], valor: p[2], complemento: null, centro_custo: null }));
  });
  return { contab_contas: contas, contab_lotes: lotes, contab_partidas: partidas, contab_periodos: [], contab_depara: [] };
}
function rpcs() {
  const mov = (db, conta, ini, fim) => {
    const alvo = db.contab_contas.filter(a => a.analitica && (a.codigo === conta.codigo || a.codigo.startsWith(conta.codigo + '.'))).map(a => a.id);
    const lote = id => db.contab_lotes.find(l => l.id === id);
    let s0 = 0, de = 0, cr = 0;
    db.contab_partidas.forEach(p => { if (!alvo.includes(p.conta_id)) return; const l = lote(p.lote_id); if (!l) return; const v = +p.valor;
      if (l.data < ini) s0 += p.tipo === 'D' ? v : -v; else if (l.data <= fim) { if (p.tipo === 'D') de += v; else cr += v; } });
    return { s0, de, cr, alvo };
  };
  const ordem = (a, b) => { const x = a.codigo.split('.').map(Number), y = b.codigo.split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { if (x[i] === undefined) return -1; if (y[i] === undefined) return 1; if (x[i] !== y[i]) return x[i] - y[i]; } return 0; };
  return {
    contab_pode: true,
    contab_modo: { empresa_eh_contabilidade: false, contabil_propria: false, contabilidades_que_lancam: 'Contabilidade Modelo', pode_alterar: true, voce_pode_lancar: true },
    contab_balancete: (a, db) => db.contab_contas.slice().sort(ordem).map(c => { const m = mov(db, c, a.p_ini, a.p_fim); return { conta_id: c.id, codigo: c.codigo, descricao: c.descricao, nivel: c.nivel, analitica: c.analitica, grupo: c.grupo, natureza: c.natureza, saldo_inicial: m.s0, debitos: m.de, creditos: m.cr, saldo_final: m.s0 + m.de - m.cr }; }),
    contab_razao: (a, db) => {
      const c = db.contab_contas.find(x => x.id === a.p_conta); const m = mov(db, c, a.p_ini, a.p_fim);
      const linhas = []; let s = m.s0;
      db.contab_partidas.filter(p => m.alvo.includes(p.conta_id)).map(p => ({ p, l: db.contab_lotes.find(l => l.id === p.lote_id) })).filter(x => x.l && x.l.data >= a.p_ini && x.l.data <= a.p_fim)
        .sort((x, y) => x.l.data < y.l.data ? -1 : x.l.data > y.l.data ? 1 : x.l.numero - y.l.numero)
        .forEach((x, i) => { const dv = x.p.tipo === 'D' ? +x.p.valor : 0, cv = x.p.tipo === 'C' ? +x.p.valor : 0; s += dv - cv; linhas.push({ ordem: i + 1, data: x.l.data, numero: x.l.numero, historico: x.l.historico, complemento: x.p.complemento, debito: dv, credito: cv, saldo: s }); });
      return [{ ordem: 0, data: a.p_ini, numero: null, historico: 'SALDO ANTERIOR', complemento: null, debito: null, credito: null, saldo: m.s0 }].concat(linhas);
    },
    contab_lancar: (a, db) => {
      const id = Math.max(0, ...db.contab_lotes.map(l => l.id)) + 1; const num = Math.max(0, ...db.contab_lotes.map(l => l.numero)) + 1;
      db.contab_lotes.push({ id, cliente_id: a.p_cliente, numero: num, data: a.p_data, historico: a.p_historico, origem: a.p_origem || 'manual', criado_por: 'mariana@contabilidademodelo.com.br' });
      let pid = Math.max(0, ...db.contab_partidas.map(p => p.id));
      (a.p_partidas || []).forEach(p => db.contab_partidas.push({ id: ++pid, lote_id: id, cliente_id: a.p_cliente, conta_id: +p.conta_id, tipo: p.tipo, valor: +p.valor, complemento: p.complemento || null }));
      return id;
    },
    contab_excluir_lote: (a, db) => { db.contab_lotes = db.contab_lotes.filter(l => l.id !== a.p_lote); db.contab_partidas = db.contab_partidas.filter(p => p.lote_id !== a.p_lote); return null; },
    contab_fechar_periodo: (a, db) => { db.contab_periodos.push({ id: db.contab_periodos.length + 1, cliente_id: a.p_cliente, competencia: a.p_competencia }); return null; },
    contab_reabrir_periodo: (a, db) => { db.contab_periodos = db.contab_periodos.filter(p => p.competencia !== a.p_competencia); return null; },
    contab_salvar_conta: (a, db) => { const id = Math.max(...db.contab_contas.map(c => c.id)) + 1; const partes = a.p_codigo.split('.'); db.contab_contas.push({ id, cliente_id: 1, codigo: a.p_codigo, reduzido: id, descricao: a.p_descricao, nivel: partes.length, analitica: a.p_analitica, grupo: (db.contab_contas.find(c => c.codigo === partes[0]) || {}).grupo, natureza: a.p_natureza, pai_codigo: partes.slice(0, -1).join('.'), ativa: true }); return id; }
  };
}
module.exports = { plano, escrituracao, rpcs };

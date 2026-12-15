// Notas fiscais fictícias já importadas e funções do banco do módulo fiscal
const { d, cnpj } = require('./base');
function notas() {
  const m = new Date(); m.setDate(0); const mes = m.toISOString().slice(0, 7);
  const N = (id, dir, modelo, num, dia, outroDoc, outroNome, valor, nat) => ({ id, cliente_id: 1, modelo, direcao: dir, dedup: modelo + ':' + num, chave: '', numero: String(num), serie: '1', data_emissao: mes + '-' + String(dia).padStart(2, '0'), competencia: mes,
    emitente_cnpj: dir === 'saida' ? '12345678000195' : outroDoc, emitente_nome: dir === 'saida' ? 'EMPRESA EXEMPLO COMERCIO E SERVICOS LTDA' : outroNome, parceiro_cnpj: outroDoc, parceiro_nome: outroNome, natureza: nat, cfop: modelo === 'nfe' ? '5102' : '',
    valor_total: valor, valor_produtos: modelo === 'nfe' ? valor : 0, valor_servicos: modelo === 'nfse' ? valor : 0, valor_icms: 0, valor_ipi: 0, valor_pis: 0, valor_cofins: 0, valor_iss: modelo === 'nfse' ? Math.round(valor * 2) / 100 : 0, valor_ibs: 0, valor_cbs: 0, iss_retido: false, situacao: 'autorizada', arquivo: 'nota-' + num + '.xml' });
  const fs = require('fs'), path = require('path');
  const xml = f => fs.readFileSync(path.join(__dirname, 'arquivos', f), 'utf8');
  const L = [
    N(1, 'saida', 'nfse', 98, 5, '11222333000181', 'LOJA BOM PRECO LTDA', 4800, 'Manutenção mensal do sistema de vendas'),
    N(2, 'saida', 'nfse', 99, 18, '33444555000181', 'DISTRIBUIDORA HORIZONTE S.A.', 6200, 'Consultoria em processos administrativos'),
    N(3, 'entrada', 'nfe', 4100, 10, '22333444000181', 'PAPELARIA CENTRAL LTDA', 380, 'VENDA DE MERCADORIA')
  ];
  L[0].xml = xml('NFSe 101 - Loja Bom Preco.xml'); L[1].xml = xml('NFSe 102 - Distribuidora Horizonte.xml'); L[2].xml = xml('NFe 4321 - Papelaria Central.xml');
  return L;
}
function rpcs() {
  return {
    contab_pode: true,
    fiscal_importar_notas: (a, db) => { db.fiscal_notas = db.fiscal_notas || []; let ins = 0, dup = 0; (a.p_notas || []).forEach(n => { if (db.fiscal_notas.some(x => x.dedup === n.dedup)) { dup++; return; } ins++; db.fiscal_notas.push(Object.assign({ id: db.fiscal_notas.length + 100, cliente_id: a.p_cliente, competencia: String(n.data_emissao || '').slice(0, 7), situacao: n.situacao || 'autorizada' }, n)); }); return { importadas: ins, repetidas: dup }; },
    fiscal_excluir_nota: (a, db) => { db.fiscal_notas = db.fiscal_notas.filter(n => n.id !== a.p_id); return null; },
    fiscal_salvar_config: (a, db) => { db.fiscal_config = [{ cliente_id: a.p_cliente, anexo_mercadorias: a.p_merc, anexo_servicos: a.p_serv, inicio_atividade: a.p_inicio }]; return null; },
    fiscal_salvar_apuracao: (a, db) => { db.fiscal_apuracoes = (db.fiscal_apuracoes || []).filter(x => x.competencia !== a.p_comp); db.fiscal_apuracoes.push(Object.assign({ id: db.fiscal_apuracoes.length + 1, cliente_id: a.p_cliente, competencia: a.p_comp, fechada: false, criado_em: new Date().toISOString() }, a.p_dados || {})); return null; },
    fiscal_fechar_apuracao: (a, db) => { (db.fiscal_apuracoes || []).forEach(x => { if (x.competencia === a.p_comp) x.fechada = a.p_fechar; }); return null; }
  };
}
module.exports = { notas, rpcs };

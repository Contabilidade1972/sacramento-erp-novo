const { base, financeiro, d } = require('../base');
const dados = Object.assign(base(), financeiro());
const formas = ['Cartão de Crédito', 'PIX', 'Cartão de Crédito', 'Boleto Bancário', 'Cartão de Débito', 'PIX'];
dados.contas_receber.forEach((t, i) => { t.forma_recebimento = formas[i % formas.length]; });
[['Venda balcão - cartão', 'Consumidor final', 1250, -8, 'Recebido', 'Cartão de Crédito'], ['Venda balcão - débito', 'Consumidor final', 430, -3, 'Recebido', 'Cartão de Débito'], ['Venda loja virtual', 'Consumidor final', 890, 5, 'Pendente', 'Cartão de Crédito'], ['Venda à vista', 'Consumidor final', 300, -1, 'Recebido', 'Dinheiro']]
  .forEach((r, i) => dados.contas_receber.push({ id: 300 + i, cliente_id: 1, descricao: r[0], cliente: r[1], cliente_nome: r[1], valor: r[2], vencimento: d(r[3]), data_recebimento: r[4] === 'Recebido' ? d(r[3]) : null, status: r[4], centro_custo: '2 - Comercial', forma_recebimento: r[5] }));
dados.taxas_gateway_config = [
  { id: 1, cliente_id: 1, canal_gateway: 'Cartão de Crédito', taxa_percentual_mdr: 3.19, tarifa_fixa_reais: 0 },
  { id: 2, cliente_id: 1, canal_gateway: 'Cartão de Débito', taxa_percentual_mdr: 1.39, tarifa_fixa_reais: 0 },
  { id: 3, cliente_id: 1, canal_gateway: 'PIX', taxa_percentual_mdr: 0.99, tarifa_fixa_reais: 0 },
  { id: 4, cliente_id: 1, canal_gateway: 'Boleto Bancário', taxa_percentual_mdr: 0, tarifa_fixa_reais: 2.5 }
];
module.exports = {
  arquivo: 'fin_conciliacao_cartoes.mp4', titulo: 'Conciliação de Cartões, PIX e Boletos', dados,
  passos: [
    { antes: async c => { await c.ir('conciliacao_cartoes.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Conciliação de Cartões e PIX', 'Quanto as maquininhas e os bancos descontam de cada recebimento'); },
      fala: 'Nesta aula, você vai conferir quanto as maquininhas, o PIX e os boletos descontam dos seus recebimentos.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(500); await c.destacar('.kpi-grid', 2600); },
      fala: 'No topo, você vê o total bruto, quanto foi de taxa, o valor líquido e o que já caiu na conta.' },
    { acao: async c => { await c.mover('a[href="parametros_taxas.html"]'); await c.destacar('a[href="parametros_taxas.html"]', 1600); },
      fala: 'As taxas de cada canal você cadastra uma vez, em Configurar Taxas. Use as do contrato com a sua maquininha ou banco.' },
    { acao: async c => { await c.rolar(420); await c.esperar(1800); },
      fala: 'Na lista, cada recebimento mostra o canal, o valor bruto, a taxa e o líquido.' },
    { acao: async c => { await c.rolar(-200); await c.escolher('#filtroCanal', 'Cartão de Crédito'); await c.esperar(1600); },
      fala: 'Filtre por canal para conferir com o extrato da maquininha. Por exemplo, só cartão de crédito.' },
    { acao: async c => { await c.escolher('#filtroSit', 'aberto'); await c.esperar(1500); },
      fala: 'E em situação, escolha em aberto para ver o que ainda vai cair.' },
    { acao: async c => { await c.cartao('Importante', 'Conciliação de Cartões e PIX', 'O canal vem do campo "Forma de recebimento", no Contas a Receber.'); },
      fala: 'Importante. O canal vem do campo Forma de recebimento, que você escolhe ao lançar a conta no Contas a Receber.', legenda: '' }
  ]
};

const { base, financeiro } = require('../base');
const { d } = require('../base');
const dados = Object.assign(base(), financeiro());
dados.contas_receber.push({ id: 90, cliente_id: 1, descricao: 'Venda de serviços - Mercado Central', cliente: 'Mercado Central Ltda', cliente_nome: 'Mercado Central Ltda', valor: 2750, vencimento: d(-12), status: 'Pendente', centro_custo: '2 - Comercial' });
module.exports = {
  arquivo: 'fin_posicao_parceiros.mp4', titulo: 'Posição por cliente e fornecedor', dados,
  passos: [
    { antes: async c => { await c.ir('relatorio_parceiros_financeiro.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Posição por parceiro', 'Quanto você deve a cada fornecedor e quanto cada cliente deve a você'); },
      fala: 'Nesta aula, você vai ver quanto deve a cada fornecedor, e quanto cada cliente deve à empresa.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(500); await c.rolar(300); await c.esperar(2000); },
      fala: 'No resumo por parceiro, cada fornecedor aparece com o total em aberto, o atrasado e o a vencer.' },
    { acao: async c => { await c.rolar(-300); await c.escolher('#filtroTipo', 'receber'); await c.esperar(1700); },
      fala: 'Troque para a receber, para ver a posição dos clientes.' },
    { acao: async c => { await c.clicar('#abaAnalitico'); await c.esperar(1700); },
      fala: 'Na aba Títulos, aparecem as contas uma a uma.' },
    { acao: async c => { await c.escolher('#filtroStatus', 'atrasado'); await c.esperar(1300); await c.mover('[onclick="executarImpressao()"]'); await c.destacar('[onclick="executarImpressao()"]', 1300); },
      fala: 'Filtre os atrasados para fazer a cobrança, e imprima a posição.' },
    { acao: async c => { await c.cartao('Dica', 'Posição por parceiro', 'Use antes de negociar com um fornecedor ou de cobrar um cliente.'); },
      fala: 'Dica. Use este relatório antes de negociar com um fornecedor, ou de cobrar um cliente.', legenda: '' }
  ]
};

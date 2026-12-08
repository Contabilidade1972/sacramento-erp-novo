const { base, financeiro } = require('../base');
const dados = Object.assign(base(), financeiro());
module.exports = {
  arquivo: 'fin_extrato_analitico.mp4', titulo: 'Extrato Analítico', dados,
  passos: [
    { antes: async c => { await c.ir('extrato_analitico.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Extrato Analítico', 'Todas as contas a receber e a pagar numa lista só'); },
      fala: 'Nesta aula, você vai usar o extrato analítico, que junta contas a receber e a pagar numa lista só.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(500); await c.rolar(300); await c.esperar(1800); },
      fala: 'Cada linha é um lançamento, com vencimento, favorecido, histórico, centro de custo, situação e valor.' },
    { acao: async c => { await c.rolar(-300); await c.escolher('#filtroTipo', 'pagar'); await c.esperar(1500); },
      fala: 'Em tipo de lançamento, escolha só as contas a pagar, ou só as a receber.' },
    { acao: async c => { await c.escolher('#filtroSituacao', 'aberto'); await c.esperar(1500); },
      fala: 'Em situação, separe o que já foi realizado do que está em aberto.' },
    { acao: async c => { await c.digitar('#filtroTexto', 'aluguel'); await c.esperar(1500); },
      fala: 'E pesquise pelo histórico ou pelo favorecido.' },
    { acao: async c => { await c.clicar('[onclick="limparFiltros()"]'); await c.esperar(900); await c.mover('[onclick="executarImpressao()"]'); await c.destacar('[onclick="executarImpressao()"]', 1500); },
      fala: 'Limpar filtros volta tudo. E Imprimir gera o extrato no padrão do sistema, com os filtros aplicados.' },
    { acao: async c => { await c.cartao('Dica', 'Extrato Analítico', 'Para conferir o saldo do banco, use o Extrato Bancário.'); },
      fala: 'Dica. Para conferir o saldo do banco, use o Extrato Bancário.', legenda: '' }
  ]
};

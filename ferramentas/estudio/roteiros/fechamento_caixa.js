const { base, financeiro } = require('../base');
const dados = Object.assign(base(), financeiro());
module.exports = {
  arquivo: 'fin_fechamento_caixa.mp4', titulo: 'Fechamento de Caixa', dados,
  passos: [
    { antes: async c => { await c.ir('fechamento_caixa.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Fechamento de Caixa', 'O que entrou e saiu de verdade, dia a dia'); },
      fala: 'Nesta aula, você vai aprender a fazer o fechamento de caixa.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(500); await c.destacar('.kpi-grid', 2600); },
      fala: 'O fechamento mostra só o que foi realmente recebido e pago. Saldo inicial, entradas, saídas e saldo final.' },
    { acao: async c => { await c.clicar('[data-p="mes"]'); await c.esperar(1300); },
      fala: 'Escolha o período nos atalhos. Por exemplo, mês atual.' },
    { acao: async c => { await c.clicar('[data-p="mesant"]'); await c.esperar(1300); },
      fala: 'Ou mês anterior, para fechar o mês que passou.' },
    { acao: async c => { await c.rolar(420); await c.esperar(1800); },
      fala: 'Na tabela dia a dia, cada linha mostra o saldo do começo do dia, o que entrou, o que saiu e o saldo do fim do dia.' },
    { acao: async c => { await c.rolar(-200); await c.escolher('#filtroTipo', 'saida'); await c.esperar(1300); },
      fala: 'Você também pode filtrar só as entradas ou só as saídas, por centro de custo, ou buscar um favorecido.' },
    { acao: async c => { await c.escolher('#filtroTipo', 'todos'); await c.rolar(500); await c.esperar(1600); },
      fala: 'Mais abaixo, ficam os movimentos um a um, para conferência.' },
    { acao: async c => { await c.rolar(-1200); await c.mover('[onclick="executarImpressao()"]'); await c.destacar('[onclick="executarImpressao()"]', 1500); },
      fala: 'Para guardar ou assinar, clique em Imprimir Fechamento.' },
    { acao: async c => { await c.cartao('Atenção', 'Fechamento de Caixa', 'Contas em aberto não entram no caixa. Para previsões, use o Fluxo de Caixa.'); },
      fala: 'Atenção. Contas em aberto não entram no fechamento. Para ver previsões, use o Fluxo de Caixa.', legenda: '' }
  ]
};

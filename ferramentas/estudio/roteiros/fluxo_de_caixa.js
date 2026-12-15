const { base, financeiro } = require('../base');
const dados = Object.assign(base(), financeiro());
module.exports = {
  arquivo: 'fin_fluxo_de_caixa.mp4', titulo: 'Fluxo de Caixa', dados,
  passos: [
    { antes: async c => { await c.ir('fluxo_de_caixa.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Fluxo de Caixa', 'Tudo o que entrou e saiu, dia a dia, com o saldo'); },
      fala: 'Nesta aula, você vai aprender a ler o fluxo de caixa da empresa.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(700); },
      fala: 'O fluxo de caixa junta, sozinho, os recebimentos, os pagamentos e os aportes já baixados. Você não lança nada aqui.' },
    { acao: async c => { await c.rolar(300); await c.esperar(800); },
      fala: 'Os quadros mostram o total de entradas, de saídas e o saldo do período.' },
    { acao: async c => { await c.rolar(400); await c.esperar(1200); },
      fala: 'Na tabela, cada linha é um movimento, com a data, a descrição, o centro de custo, o valor e o saldo acumulado.' },
    { acao: async c => { await c.rolar(-1000); await c.mover('#filtroDataInicio'); await c.destacar('#filtroDataInicio', 1500); await c.destacar('#filtroDataFim', 1500); },
      fala: 'Para ver outro período, troque a data de início e a data de fim.' },
    { acao: async c => { await c.escolher('#filtroTipo', 'saida'); await c.esperar(900); },
      fala: 'Em tipo de lançamento, você pode ver só as entradas ou só as saídas.' },
    { acao: async c => { await c.escolher('#filtroTipo', 'todos'); await c.digitar('#filtroTexto', 'Aluguel'); await c.esperar(900); },
      fala: 'A busca filtra pela descrição. Aqui, por exemplo, aparecem só os aluguéis.' },
    { acao: async c => { await c.clicar('[onclick="limparFiltros()"]'); await c.esperar(600); },
      fala: 'O botão Limpar volta a mostrar tudo.' },
    { acao: async c => { await c.mover('[onclick="executarImpressao()"]'); await c.destacar('[onclick="executarImpressao()"]', 2000); },
      fala: 'E Imprimir Relatório gera o fluxo de caixa com os filtros que estiverem aplicados.' },
    { acao: async c => { await c.cartao('Dica', 'Fluxo de Caixa', 'Se um valor não aparece, confira se a conta foi baixada como paga ou recebida.'); },
      fala: 'Dica importante. Se um pagamento ou recebimento não aparece aqui, confira se ele foi baixado como pago ou recebido na sua tela.', legenda: '' }
  ]
};

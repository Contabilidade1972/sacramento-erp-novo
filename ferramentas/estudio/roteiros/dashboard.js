const { base, financeiro } = require('../base');
const dados = Object.assign(base(), financeiro());
module.exports = {
  arquivo: 'fin_dashboard.mp4', titulo: 'Dashboard', dados,
  passos: [
    { antes: async c => { await c.ir('dashboard.html'); await c.esperar(1500); await c.cartao('Sacramento ERP · Vídeo-aula', 'Dashboard', 'A saúde financeira da empresa num só painel'); },
      fala: 'Nesta aula, você vai aprender a ler o painel de indicadores, o dashboard.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(800); },
      fala: 'No alto ficam os números principais. Saldo consolidado, contas a pagar, contas a receber e resultado do período.' },
    { acao: async c => { await c.clicar("[onclick=\"setPeriodo(90)\"]"); await c.esperar(1200); },
      fala: 'Escolha o período nos botões de sete dias, trinta, noventa, seis meses ou um ano.' },
    { acao: async c => { await c.rolar(450); await c.esperar(1800); },
      fala: 'Os gráficos mostram as entradas e saídas, o saldo acumulado e os gastos por centro de custo.' },
    { acao: async c => { await c.rolar(450); await c.esperar(1800); },
      fala: 'Mais abaixo, os maiores clientes e os maiores fornecedores do período.' },
    { acao: async c => { await c.rolar(450); await c.esperar(1200); },
      fala: 'Nas abas, você vê as despesas pendentes, os recebimentos futuros e os títulos em atraso.' },
    { acao: async c => { await c.rolar(-2000); await c.escolher('#filtroProjetoGlobal', { index: 1 }); await c.esperar(1300); },
      fala: 'Para olhar uma área só, filtre o painel por centro de custo.' },
    { acao: async c => { await c.escolher('#filtroProjetoGlobal', 'todos'); await c.mover('[onclick="exportarCSV()"]'); await c.destacar('[onclick="exportarCSV()"]', 1800); },
      fala: 'E Exportar C S V leva os números para a planilha.' },
    { acao: async c => { await c.cartao('Dica', 'Dashboard', 'Os números vêm das contas lançadas e baixadas. Mantenha as baixas em dia.'); },
      fala: 'Dica. O painel é tão bom quanto os lançamentos. Mantenha as baixas de pagamentos e recebimentos em dia.', legenda: '' }
  ]
};

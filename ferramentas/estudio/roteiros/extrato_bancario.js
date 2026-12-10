const { base, financeiro } = require('../base');
const dados = Object.assign(base(), financeiro());
module.exports = {
  arquivo: 'fin_extrato_bancario.mp4', titulo: 'Extrato de Conta', dados,
  passos: [
    { antes: async c => { await c.ir('extrato_bancario.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Extrato de Conta', 'O movimento de cada conta bancária ou caixa'); },
      fala: 'Nesta aula, você vai aprender a ver o extrato de uma conta pelo sistema.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(600); },
      fala: 'O extrato mostra, conta por conta, tudo o que entrou e saiu, com o saldo de cada dia.' },
    { acao: async c => { await c.escolher('#filtroConta', { index: 1 }); await c.esperar(1200); },
      fala: 'Escolha a conta bancária ou o caixa.' },
    { acao: async c => { await c.destacar('#filtroInicio', 1500); await c.destacar('#filtroFim', 1500); await c.mover('#filtroFim'); },
      fala: 'Ajuste o período com a data de início e a data de fim.' },
    { acao: async c => { await c.rolar(350); await c.esperar(1500); },
      fala: 'Cada linha mostra a data, a descrição, o valor e o saldo. Compare com o extrato do banco: os saldos devem bater.' },
    { acao: async c => { await c.rolar(-800); await c.escolher('#filtroTipo', 'entrada'); await c.esperar(900); },
      fala: 'Em tipo, você pode ver só as entradas ou só as saídas.' },
    { acao: async c => { await c.clicar('[onclick="limparFiltros()"]'); await c.mover('[onclick="executarImpressao()"]'); await c.destacar('[onclick="executarImpressao()"]', 1800); },
      fala: 'Limpar volta ao início, e Imprimir Extrato gera o documento com o período escolhido.' },
    { acao: async c => { await c.cartao('Dica', 'Extrato de Conta', 'Saldo diferente do banco? Faça a conciliação bancária para achar o que falta.'); },
      fala: 'Dica. Se o saldo não bater com o do banco, use a conciliação bancária para achar o que falta lançar.', legenda: '' }
  ]
};

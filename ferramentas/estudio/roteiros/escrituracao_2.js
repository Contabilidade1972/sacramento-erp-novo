const { base, d } = require('../base');
const C = require('../contabil');
const dados = Object.assign(base(), C.escrituracao());
module.exports = {
  arquivo: 'cont_escrituracao_2_razao_balancete.mp4', titulo: 'Escrituração: razão e balancete', dados, rpcs: C.rpcs(),
  passos: [
    { antes: async c => { await c.ir('contabilidade.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Escrituração Contábil (2)', 'Razão e balancete'); },
      fala: 'Nesta aula, você vai aprender a conferir as contas pelo razão e pelo balancete.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.clicar("[onclick=\"mudarAba('razao')\"]"); await c.esperar(800); },
      fala: 'O razão mostra todos os movimentos de uma conta. Abra a aba Razão.' },
    { acao: async c => { await c.digitar('#rConta', '1.1.1.02 Bancos Conta Movimento'); },
      fala: 'Escolha a conta. Por exemplo, o banco.' },
    { acao: async c => { await c.mover('#rIni'); await c.page.locator('#rIni').fill(d(-60)); await c.page.locator('#rFim').fill(d(0)); await c.destacar('#rIni', 1000); await c.destacar('#rFim', 1000); },
      fala: 'Defina o período.' },
    { acao: async c => { await c.clicar("[onclick=\"gerarRazao()\"]"); await c.esperar(1200); await c.rolar(300); await c.esperar(1200); },
      fala: 'Clique em Gerar razão. Aparecem o saldo anterior, cada débito e crédito, e o saldo depois de cada movimento.' },
    { acao: async c => { await c.esperar(1000); },
      fala: 'O saldo final do banco no razão deve ser igual ao saldo do extrato bancário. Se não for, falta algum lançamento.' },
    { acao: async c => { await c.rolar(-800); await c.clicar("[onclick=\"mudarAba('bal')\"]"); await c.esperar(800); },
      fala: 'O balancete mostra todas as contas de uma vez. Abra a aba Balancete.' },
    { acao: async c => { await c.mover('#bIni'); await c.page.locator('#bIni').fill(d(-60)); await c.page.locator('#bFim').fill(d(0)); await c.escolher('#bNivel', { index: 3 }).catch(() => {}); },
      fala: 'Escolha o período e até que nível de detalhe quer ver.' },
    { acao: async c => { await c.clicar("[onclick=\"gerarBalancete()\"]"); await c.esperar(1300); await c.rolar(350); await c.esperar(1500); },
      fala: 'Clique em Gerar balancete. Cada conta mostra o saldo inicial, os débitos, os créditos e o saldo final.' },
    { acao: async c => { await c.esperar(1200); },
      fala: 'No fim, o total de débitos deve ser igual ao de créditos. Quando bate, a escrituração está equilibrada.' },
    { acao: async c => { await c.rolar(-800); await c.mover("[onclick=\"imprimirBalancete()\"]"); await c.destacar("[onclick=\"imprimirBalancete()\"]", 1600); },
      fala: 'Os dois relatórios podem ser impressos, com o cabeçalho da empresa.' },
    { acao: async c => { await c.cartao('Próxima aula', 'Escrituração Contábil (3)', 'D R E e Balanço Patrimonial.'); },
      fala: 'Na próxima aula, você vai ver a D R E e o balanço patrimonial.', legenda: '' }
  ]
};

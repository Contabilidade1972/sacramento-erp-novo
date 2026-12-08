const { base, d } = require('../base');
const C = require('../contabil');
const dados = Object.assign(base(), C.escrituracao());
module.exports = {
  arquivo: 'cont_escrituracao_1_lancamentos.mp4', titulo: 'Escrituração: plano de contas e lançamentos', dados, rpcs: C.rpcs(),
  passos: [
    { antes: async c => { await c.ir('contabilidade.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Escrituração Contábil (1)', 'Plano de contas e lançamentos'); },
      fala: 'Nesta aula, você vai conhecer a escrituração contábil, começando pelo plano de contas e pelos lançamentos.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(700); },
      fala: 'A escrituração é feita pela contabilidade da empresa. Quem não lança, vê tudo em modo de consulta.' },
    { acao: async c => { await c.rolar(300); await c.esperar(1200); },
      fala: 'Na aba Plano de Contas está a lista de contas da empresa, organizada em grupos. Ativo, passivo, receitas, custos e despesas.' },
    { acao: async c => { await c.mover("[onclick=\"abrirDicionario()\"]"); await c.destacar("[onclick=\"abrirDicionario()\"]", 1800); },
      fala: 'Se algum termo parecer difícil, o Dicionário contábil explica cada palavra em português simples.' },
    { acao: async c => { await c.rolar(-600); await c.clicar("[onclick=\"mudarAba('lanc')\"]"); await c.esperar(900); },
      fala: 'Para lançar, abra a aba Lançamentos.' },
    { acao: async c => { await c.mover('#lData'); await c.page.locator('#lData').fill(d(-1)); await c.destacar('#lData', 1200); },
      fala: 'Informe a data do fato.' },
    { acao: async c => { await c.digitar('#lHist', 'Honorários contábeis do mês'); },
      fala: 'Escreva o histórico, que explica o que aconteceu.' },
    { acao: async c => { await c.digitar('.lp-conta >> nth=0', '5.1.1.07 Serviços Contábeis e Profissionais'); await c.digitar('.lp-valor >> nth=0', '450'); },
      fala: 'Na primeira linha, escolha a conta de débito e o valor. Aqui, a despesa com serviços contábeis.' },
    { acao: async c => { await c.digitar('.lp-conta >> nth=1', '1.1.1.02 Bancos Conta Movimento'); await c.digitar('.lp-valor >> nth=1', '450'); },
      fala: 'Na segunda linha, a conta de crédito, que é o banco de onde saiu o dinheiro.' },
    { acao: async c => { await c.destacar('#resumoDiario, .totais, #totais', 1500).catch(() => {}); await c.esperar(1200); },
      fala: 'O sistema confere se o total de débitos é igual ao de créditos. Se faltar centavos, o botão Equilibrar ajusta a última linha.' },
    { acao: async c => { await c.clicar('#btnLancar'); await c.esperar(1500); },
      fala: 'Clique em Lançar. O lançamento recebe um número e entra no diário.' },
    { acao: async c => { await c.rolar(450); await c.esperar(1300); },
      fala: 'No diário, abaixo, ficam todos os lançamentos do período, com as contas e os valores.' },
    { acao: async c => { await c.cartao('Próxima aula', 'Escrituração Contábil (2)', 'Razão e balancete: como conferir as contas.'); },
      fala: 'Na próxima aula, você vai ver como conferir as contas pelo razão e pelo balancete.', legenda: '' }
  ]
};

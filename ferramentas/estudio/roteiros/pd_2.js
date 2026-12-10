const { d } = require('../base');
const dados = require('./pd_comum')();
module.exports = {
  arquivo: 'pd_2_contratos.mp4', titulo: 'P&D — 2. Contratos de fomento', dados,
  passos: [
    { antes: async c => { await c.ir('contratos_fomento.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Tecnologia & P&D · 2', 'Contratos e convênios de fomento'); },
      fala: 'Nesta aula, você vai cadastrar o contrato que financia o projeto. O sistema define sozinho o tratamento contábil.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.escolher('#projetoId', { index: 1 }); await c.digitar('#numContrato', 'CONV-002/2026'); await c.digitar('#origemDetalhe', 'Fundação de Amparo à Pesquisa (exemplo)'); },
      fala: 'Escolha o projeto, e informe o número do contrato e o financiador.' },
    { acao: async c => { await c.digitar('#valorTotal', '250000'); await c.mover('#dataAssinatura'); await c.page.locator('#dataAssinatura').fill(d(-2)); await c.page.locator('#dataVigencia').fill(d(728)); },
      fala: 'Informe o valor total, a data de assinatura e a vigência.' },
    { acao: async c => { await c.clicar('[onclick="window.selecionarDevolucao(\'nao\', this)"]'); await c.esperar(800); },
      fala: 'Responda: o dinheiro precisa ser devolvido? Se é a fundo perdido, escolha Não.' },
    { acao: async c => { await c.clicar('[onclick="window.selecionarFinalidade(\'custeio\', this)"]'); await c.esperar(1400); },
      fala: 'E para que serve: gastos do dia a dia, ou comprar algo durável. Com isso, o sistema mostra o tratamento contábil correto.' },
    { acao: async c => { await c.clicar('#btnSalvar'); await c.esperar(1800); await c.rolar(500); await c.esperar(1500); },
      fala: 'Clique em Salvar contrato. Ele aparece na lista, com o tratamento contábil.' },
    { acao: async c => { await c.cartao('Próximo passo', 'Tecnologia & P&D · 2', 'Registre cada parcela recebida em Aportes.'); },
      fala: 'Próximo passo: registre cada parcela recebida, na tela Aportes.', legenda: '' }
  ]
};

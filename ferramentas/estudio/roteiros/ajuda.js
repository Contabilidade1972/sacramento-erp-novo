const { base, financeiro } = require('../base');
const { planoDRE } = require('../rotdados_fin');
const dados = Object.assign(base(), financeiro(), { plano_contas: planoDRE(), parceiros: [] });
module.exports = {
  arquivo: 'sis_ajuda_videoaulas.mp4', titulo: 'Como pedir ajuda: assistente, busca e vídeo-aulas', dados,
  funcoes: { 'assistente_index-ts': () => ({ resposta: 'Para dar baixa, abra **Contas a Pagar**, ache a conta na lista e clique em **Pagar**. Confira a data, escolha a conta de onde saiu o dinheiro e clique em **Confirmar Pagamento**.' }) },
  passos: [
    { antes: async c => { await c.ir('contas_pagar.html'); await c.esperar(1500); await c.cartao('Sacramento ERP · Vídeo-aula', 'Como pedir ajuda', 'Assistente, busca e vídeo-aulas em qualquer tela'); },
      fala: 'Nesta aula, você vai ver onde achar ajuda, em qualquer tela do sistema.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.clicar('button[title="Central de Ajuda"], #assistenteIaBotao'); await c.esperar(1500); },
      fala: 'Clique no botão azul de interrogação, no canto da tela.' },
    { acao: async c => { await c.destacar('.ai-tela', 2400); },
      fala: 'No topo, aparece a ajuda desta tela: a vídeo-aula e os passos a passo.' },
    { acao: async c => { await c.digitar('#aiEntrada', 'Como dou baixa num pagamento?'); await c.clicar('#aiEnviar'); await c.esperar(3200); },
      fala: 'Você também pode escrever a sua dúvida para o assistente. Não escreva C P F, valores ou senhas.' },
    { acao: async c => { await c.clicar('#aiFechar'); await c.esperar(400); await c.page.evaluate(() => window.ERP_BUSCA.abrir('')); await c.esperar(800); await c.page.keyboard.type('calcular rescisão', { delay: 90 }); await c.esperar(1800); },
      fala: 'Em qualquer tela, aperte Control e K para abrir a busca. Digite o que você quer fazer.' },
    { acao: async c => { await c.clicar('#ebCorpo a.eb-item[data-acao="artigo"]'); await c.esperar(2600); },
      fala: 'Abra o resultado. O passo a passo aparece na hora, com o botão da tela e da vídeo-aula.' },
    { acao: async c => { await c.page.keyboard.press('Escape'); await c.ir('tutoriais.html'); await c.esperar(1800); },
      fala: 'E todas as vídeo-aulas ficam na tela Vídeo-aulas, separadas por módulo.' },
    { acao: async c => { await c.rolar(300); await c.esperar(1800); },
      fala: 'Escolha o módulo e assista. As aulas em sequência mostram o caminho completo.' },
    { acao: async c => { await c.cartao('Dica', 'Como pedir ajuda', 'Não achou? Mande a dúvida pelo Canal com a contabilidade.'); },
      fala: 'Dica. Se não achar o que precisa, mande a dúvida pelo Canal com a contabilidade.', legenda: '' }
  ]
};

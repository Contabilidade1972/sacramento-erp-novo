const { base } = require('../base');
const dados = base();
module.exports = {
  arquivo: 'sis_portal_busca.mp4', titulo: 'Primeiros passos: Portal e busca', dados,
  passos: [
    { antes: async c => { await c.ir('index.html'); await c.esperar(800); await c.cartao('Sacramento ERP · Vídeo-aula', 'Primeiros passos', 'O Portal, os módulos e a busca que acha qualquer coisa'); },
      fala: 'Nesta aula, você vai conhecer a tela inicial do sistema e aprender a achar qualquer tela ou explicação.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(800); },
      fala: 'Esta é a tela inicial, o Portal. Cada cartão abre um módulo do sistema.' },
    { acao: async c => { await c.mover("[onclick*=\"modulo_financeiro.html\"]"); await c.destacar("[onclick*=\"modulo_financeiro.html\"]", 1800); },
      fala: 'No financeiro ficam as contas a pagar e a receber, os bancos e o fluxo de caixa.' },
    { acao: async c => { await c.mover("[onclick*=\"modulo_contabil.html\"]"); await c.destacar("[onclick*=\"modulo_contabil.html\"]", 1800); },
      fala: 'Em contabilidade e fiscal ficam a escrituração, as notas e os impostos.' },
    { acao: async c => { await c.mover("[onclick*=\"documentos_contabeis.html\"]"); await c.destacar("[onclick*=\"documentos_contabeis.html\"]", 1500); await c.mover("[onclick*=\"canal_contabil.html\"]"); await c.destacar("[onclick*=\"canal_contabil.html\"]", 1500); },
      fala: 'Aqui você envia documentos e conversa com a sua contabilidade.' },
    { acao: async c => { await c.rolar(-600); await c.mover('#inputBuscaGlobal'); await c.destacar('#inputBuscaGlobal', 1500); await c.esperar(600); await c.page.keyboard.press('Control+k'); await c.esperar(800); },
      fala: 'O jeito mais rápido de achar qualquer coisa é a busca, no alto de todas as telas. Aperte control e cá para abrir a busca completa.' },
    { acao: async c => { await c.page.keyboard.type('conciliação', { delay: 90 }); await c.esperar(1200); },
      fala: 'Digite o que você procura, com as suas palavras. Por exemplo, conciliação.' },
    { acao: async c => { await c.esperar(1500); },
      fala: 'Aparecem as telas, as abas e os artigos de ajuda com o passo a passo.' },
    { acao: async c => { await c.page.keyboard.press('ArrowDown'); await c.esperar(500); await c.page.keyboard.press('Enter'); await c.esperar(1500); },
      fala: 'Use as setas e aperte enter. O sistema leva você direto para a tela certa.' },
    { acao: async c => { await c.esperar(800); await c.clicar('text=Início'); await c.esperar(1500); },
      fala: 'Para voltar à tela inicial, clique em Início, no alto de qualquer tela.' },
    { acao: async c => { await c.mover('#btnAvisosPush'); await c.destacar('#btnAvisosPush', 1800); },
      fala: 'E aqui você liga os avisos no computador ou no celular, para saber de contas vencendo e mensagens da contabilidade.' },
    { acao: async c => { await c.cartao('Dica', 'Primeiros passos', 'Na dúvida, digite na busca. Todas as telas têm explicação e vídeo-aula.'); },
      fala: 'Dica. Na dúvida, digite na busca. Todas as telas têm explicação, e muitas têm vídeo-aula como esta.', legenda: '' }
  ]
};

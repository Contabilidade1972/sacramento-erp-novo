const { base } = require('../base');
const dados = base();
module.exports = {
  arquivo: 'cont_importar_ecd.mp4', titulo: 'Importar contabilidade pelo arquivo ECD', dados,
  rpcs: {
    contab_pode: true,
    contab_importar_ecd_contas: (a) => ({ novas: (a.p_contas || []).length, existentes: 0 }),
    contab_importar_ecd_lotes: (a) => ({ importados: (a.p_lotes || []).length, ja_existiam: 0 })
  },
  passos: [
    { antes: async c => { await c.ir('importar_dados.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Importar pela ECD', 'Traga o plano de contas e os lançamentos de outro sistema'); },
      fala: 'Nesta aula, você vai aprender a trazer a contabilidade de outro sistema pelo arquivo da E C D.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(700); },
      fala: 'Quando a empresa chega de outro programa, a contabilidade importa o arquivo da E C D entregue à Receita. Vêm o plano de contas, os saldos e todos os lançamentos.' },
    { acao: async c => { await c.mover('#arquivo'); await c.page.locator('#arquivo').setInputFiles('arquivos/ECD Empresa Exemplo.txt'); await c.esperar(2000); },
      fala: 'Escolha o arquivo da E C D, no formato texto.' },
    { acao: async c => { await c.rolar(300); await c.esperar(1800); },
      fala: 'O sistema lê o arquivo e mostra o resumo: a empresa, o período, quantas contas e quantos lançamentos vão entrar.' },
    { acao: async c => { await c.rolar(300); await c.destacar('#opcoes', 2000); },
      fala: 'Confira as opções. Lançamentos que já existem são ignorados, para não duplicar.' },
    { acao: async c => { await c.clicarJS('#btnImportar'); await c.esperar(3000); },
      fala: 'Clique em importar e aguarde a barra de progresso.' },
    { acao: async c => { await c.rolar(300); await c.esperar(1500); },
      fala: 'No final, aparece a conferência, que pode ser impressa. Depois, confira o balancete na escrituração contábil.' },
    { acao: async c => { await c.cartao('Dica', 'Importar pela ECD', 'Importe o ano mais recente entregue. Os anos seguintes passam a ser feitos aqui.'); },
      fala: 'Dica. Importe a E C D do último ano entregue. Daí em diante, a escrituração passa a ser feita aqui.', legenda: '' }
  ]
};

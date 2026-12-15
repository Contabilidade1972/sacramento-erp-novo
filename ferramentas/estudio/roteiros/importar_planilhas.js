const { base } = require('../base');
const dados = base();
module.exports = {
  arquivo: 'cont_importar_planilhas.mp4', titulo: 'Importar planilhas contábeis', dados,
  rpcs: { contab_pode: true, contab_importar_ecd_contas: (a) => ({ novas: (a.p_contas || []).length, existentes: 0 }), contab_importar_ecd_lotes: (a) => ({ importados: (a.p_lotes || []).length, ja_existiam: 0 }) },
  passos: [
    { antes: async c => { await c.ir('importar_planilhas.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Importar planilhas', 'Plano de contas, saldos e lançamentos por planilha, sem a ECD'); },
      fala: 'Nesta aula, você vai aprender a importar a contabilidade por planilha, quando não existe o arquivo da E C D.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(600); await c.destacar('#tabPlano', 1200); await c.destacar('#tabSaldos', 1200); await c.destacar('#tabDiario', 1200); },
      fala: 'São três etapas, nesta ordem. Primeiro o plano de contas, depois os saldos, e por fim os lançamentos.' },
    { acao: async c => { await c.clicar('#tabPlano'); await c.mover('[onclick="baixarModelo()"]'); await c.destacar('[onclick="baixarModelo()"]', 1800); },
      fala: 'Em cada etapa, baixe o modelo de planilha e preencha no Excel, com as colunas na mesma ordem.' },
    { acao: async c => { await c.mover('#arquivo'); await c.page.locator('#arquivo').setInputFiles('arquivos/Plano de contas - Empresa Exemplo.csv'); await c.esperar(1800); },
      fala: 'Depois, escolha a planilha preenchida. Pode ser no formato C S V.' },
    { acao: async c => { await c.rolar(350); await c.esperar(1800); },
      fala: 'O sistema mostra a prévia e confere cada linha: códigos repetidos, contas sem grupo e erros de digitação.' },
    { acao: async c => { await c.rolar(400); await c.esperar(800); await c.clicarJS('#btnImportar'); await c.esperar(2500); },
      fala: 'Estando tudo certo, clique em importar.' },
    { acao: async c => { await c.rolar(300); await c.esperar(1300); },
      fala: 'Pronto. Repita com a planilha de saldos e com a de lançamentos.' },
    { acao: async c => { await c.cartao('Dica', 'Importar planilhas', 'Se tiver o arquivo da ECD, prefira importar por ele: vem tudo de uma vez.'); },
      fala: 'Dica. Se existir o arquivo da E C D, prefira importar por ele. Vem tudo de uma vez.', legenda: '' }
  ]
};

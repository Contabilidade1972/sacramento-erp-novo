const { base, financeiro } = require('../base');
const dados = Object.assign(base(), financeiro(), { parceiros: [] });
module.exports = {
  arquivo: 'cad_importar_cadastros.mp4', titulo: 'Importar clientes e fornecedores', dados,
  passos: [
    { antes: async c => { await c.ir('importar_cadastros.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Importar cadastros', 'Clientes e fornecedores de uma vez, por planilha'); },
      fala: 'Nesta aula, você vai trazer os clientes e fornecedores de uma vez, por planilha.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.mover('[onclick="baixarModelo()"]'); await c.destacar('[onclick="baixarModelo()"]', 1500); },
      fala: 'Baixe o modelo e preencha no Excel. A planilha exportada do sistema antigo também serve, salva como C S V.' },
    { acao: async c => { await c.escolher('#centroCusto', { index: 1 }); },
      fala: 'Escolha o centro de custo que os cadastros vão receber.' },
    { acao: async c => { await c.mover('#arquivo'); await c.page.locator('#arquivo').setInputFiles('arquivos/Clientes e fornecedores - Empresa Exemplo.csv'); await c.esperar(1800); await c.rolar(300); await c.esperar(1800); },
      fala: 'Escolha o arquivo. O sistema confere cada linha: C N P J ou C P F válido, repetidos e já cadastrados.' },
    { acao: async c => { await c.rolar(300); await c.clicarJS('#btnImportar'); await c.esperar(2400); },
      fala: 'Clique em Importar agora. Quem já existe não é duplicado.' },
    { acao: async c => { await c.cartao('Dica', 'Importar cadastros', 'Depois, complete endereço e contato na tela Clientes e Fornecedores.'); },
      fala: 'Dica. Depois, complete o que faltar na tela Clientes e Fornecedores.', legenda: '' }
  ]
};

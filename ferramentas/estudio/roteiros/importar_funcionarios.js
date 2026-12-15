const { base } = require('../base');
const { colaboradores } = require('../rh');
const dados = Object.assign(base(), { colaboradores_rh: colaboradores() });
module.exports = {
  arquivo: 'rh_importar_funcionarios.mp4', titulo: 'Importar funcionários por planilha', dados,
  passos: [
    { antes: async c => { await c.ir('importar_funcionarios.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Importar funcionários', 'Todos os funcionários de uma vez, por planilha'); },
      fala: 'Nesta aula, você vai trazer todos os funcionários de uma vez, por planilha.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.mover('[onclick="baixarModelo()"]'); await c.destacar('[onclick="baixarModelo()"]', 1600); },
      fala: 'Baixe o modelo e preencha no Excel. A planilha exportada do sistema antigo também serve, salva como C S V.' },
    { acao: async c => { await c.mover('#arquivo'); await c.page.locator('#arquivo').setInputFiles('arquivos/Funcionarios - Empresa Exemplo.csv'); await c.esperar(1800); },
      fala: 'Escolha o arquivo.' },
    { acao: async c => { await c.rolar(330); await c.esperar(2200); },
      fala: 'O sistema confere cada linha: C P F válido, funcionário já cadastrado, datas e salário. Os que já existem não são duplicados.' },
    { acao: async c => { await c.rolar(400); await c.esperar(500); await c.clicarJS('#btnImportar'); await c.esperar(2500); },
      fala: 'Estando tudo certo, clique em Importar agora.' },
    { acao: async c => { await c.rolar(300); await c.esperar(1500); },
      fala: 'Pronto. Os funcionários já aparecem na tela Folha e R H. Complete depois os dados que faltarem para o eSocial.' },
    { acao: async c => { await c.cartao('Dica', 'Importar funcionários', 'Linhas com aviso amarelo são importadas, mas o cadastro fica incompleto.'); },
      fala: 'Dica. Linhas com aviso amarelo entram, mas o cadastro fica incompleto. Complete pelo lápis na Folha e R H.', legenda: '' }
  ]
};

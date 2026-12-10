const { base, socios, cpf } = require('../base');
const dados = Object.assign(base(), { socios: socios().slice(0, 1) });
module.exports = {
  arquivo: 'cad_socios.mp4', titulo: 'Sócios', dados,
  passos: [
    { antes: async c => { await c.ir('socios.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Sócios', 'O quadro societário da empresa'); },
      fala: 'Nesta aula, você vai aprender a cadastrar os sócios da empresa.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(700); },
      fala: 'O quadro de sócios é usado na distribuição de lucros, no pró-labore e nas obrigações oficiais, como a E C D.' },
    { acao: async c => { await c.clicar('[onclick="novoSocio()"]'); await c.esperar(700); },
      fala: 'Para incluir um sócio, clique em Novo Sócio.' },
    { acao: async c => { await c.digitar('#nome', 'Beatriz Almeida'); await c.digitar('#cpf', '98765432100'); },
      fala: 'Digite o nome completo e o C P F.' },
    { acao: async c => { await c.escolher('#qualificacao', 'Sócio'); await c.digitar('#funcao', 'Sócia'); },
      fala: 'Escolha a qualificação, como sócio ou sócio-administrador, e a função.' },
    { acao: async c => { await c.digitar('#participacao', '40'); await c.digitar('#quotas', '40000'); await c.digitar('#capital_integralizado', '40000'); },
      fala: 'Informe a participação, as quotas e o capital já integralizado, como estão no contrato social.' },
    { acao: async c => { await c.mover('#data_entrada'); await c.page.locator('#data_entrada').fill('2018-05-02'); await c.destacar('#responsavel_legal', 1800); },
      fala: 'Informe a data de entrada. Marque responsável legal só para quem assina pela empresa.' },
    { acao: async c => { await c.clicar('#btnSalvar'); await c.esperar(1400); },
      fala: 'Clique em Salvar Sócio.' },
    { acao: async c => { await c.esperar(900); },
      fala: 'Confira o total de participação. A soma de todos os sócios deve dar cem por cento.' },
    { acao: async c => { await c.mover('[onclick="executarImpressao()"]'); await c.destacar('[onclick="executarImpressao()"]', 1600); },
      fala: 'Imprimir Quadro Societário gera o documento com todos os sócios.' },
    { acao: async c => { await c.cartao('Dica', 'Sócios', 'Mantenha o quadro igual ao contrato social registrado na Junta.'); },
      fala: 'Dica. Mantenha o quadro sempre igual ao contrato social registrado na Junta Comercial.', legenda: '' }
  ]
};

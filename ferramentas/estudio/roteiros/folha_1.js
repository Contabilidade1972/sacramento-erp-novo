const { base, cpf, d, socios } = require('../base');
const { colaboradores } = require('../rh');
const dados = Object.assign(base(), { colaboradores_rh: colaboradores(), colaboradores_dependentes: [], socios: socios(), folha_competencias: [], folha_itens: [], folha_eventos: [], folha_rescisoes: [], folha_encargos_empresa: [], pro_labore: [] });
module.exports = {
  arquivo: 'rh_1_funcionarios.mp4', titulo: 'Folha e RH — 1. Cadastro de funcionários', dados,
  passos: [
    { antes: async c => { await c.ir('folha_rh.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Folha e RH · 1', 'Cadastro de funcionários'); },
      fala: 'Nesta aula, você vai cadastrar um funcionário. Ele passa a valer para a folha, as férias, o décimo terceiro e o eSocial.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(500); await c.digitar('#c_nome', 'Pedro Henrique Alves'); },
      fala: 'Comece pelo nome completo.' },
    { acao: async c => { await c.digitar('#c_cpf', cpf('147258369').fmt); await c.mover('#c_nasc'); await c.page.locator('#c_nasc').fill('1995-09-12'); },
      fala: 'Digite o C P F e a data de nascimento. O sistema confere os dígitos do C P F.' },
    { acao: async c => { await c.escolher('#c_sexo', 'Masculino'); await c.escolher('#c_raca', 'Parda'); await c.escolher('#c_ecivil', 'Solteiro(a)'); },
      fala: 'Preencha sexo, raça ou cor e estado civil. São exigidos pelo eSocial.' },
    { acao: async c => { await c.escolher('#c_instrucao', { index: 7 }); await c.digitar('#c_mae', 'Lúcia Alves'); },
      fala: 'Grau de instrução e o nome da mãe também são obrigatórios.' },
    { acao: async c => { await c.mover('#c_vinculo'); await c.page.locator('#c_vinculo').scrollIntoViewIfNeeded(); await c.esperar(400); await c.escolher('#c_vinculo', 'CLT'); await c.digitar('#c_cargo', 'Auxiliar Administrativo'); },
      fala: 'Mais abaixo, escolha o tipo de vínculo, C L T, e informe o cargo.' },
    { acao: async c => { await c.mover('#c_adm'); await c.page.locator('#c_adm').fill(d(-3)); await c.digitar('#c_salario', '2300'); },
      fala: 'Informe a data de admissão e o salário mensal.' },
    { acao: async c => { await c.digitar('#c_jornada', '44'); await c.destacar('#c_jornada', 900); },
      fala: 'E a jornada semanal. O sistema avisa se passar do limite legal.' },
    { acao: async c => { await c.mover('#btnGravar'); await c.page.locator('#btnGravar').scrollIntoViewIfNeeded(); await c.clicar('#btnGravar'); await c.esperar(1800); },
      fala: 'Clique em Gravar Colaborador.' },
    { acao: async c => { await c.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await c.esperar(1800); },
      fala: 'Ele aparece na lista de funcionários, junto com os demais. Pelo lápis, você corrige o cadastro quando precisar.' },
    { acao: async c => { await c.cartao('Dica', 'Folha e RH · 1', 'Já tem os funcionários numa planilha? Use a tela Importar Funcionários.'); },
      fala: 'Dica. Se você já tem os funcionários numa planilha, use a tela Importar Funcionários.', legenda: '' }
  ]
};

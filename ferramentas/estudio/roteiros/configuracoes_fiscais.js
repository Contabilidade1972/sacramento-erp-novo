const { base } = require('../base');
const dados = base();
Object.assign(dados.clientes_contratantes[0], { cep: '30130000', logradouro: 'Avenida Afonso Pena', numero: '1500', bairro: 'Centro', email: 'fiscal@empresaexemplo.com.br' });
module.exports = {
  arquivo: 'fis_configuracoes_fiscais.mp4', titulo: 'Configurações Fiscais', dados, rpcs: { contab_pode: true },
  passos: [
    { antes: async c => { await c.ir('configuracoes_fiscais.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Configurações Fiscais', 'Regime tributário, inscrições, registro, contador e eSocial'); },
      fala: 'Nesta aula, você vai conhecer as configurações fiscais da empresa.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(700); },
      fala: 'Estes dados são preenchidos pela contabilidade. Para a empresa, os campos fiscais aparecem travados, só para consulta.' },
    { acao: async c => { await c.escolher('#emp_regime', 'Simples Nacional'); await c.esperar(500); },
      fala: 'Escolha o regime tributário.' },
    { acao: async c => { await c.mover('#emp_simples_ibs_cbs'); await c.destacar('#emp_simples_ibs_cbs', 2000); },
      fala: 'Para o Simples, informe como a empresa vai recolher o I B S e a C B S a partir de 2027: dentro do D A S, ou pelo regime regular.' },
    { acao: async c => { await c.digitar('#emp_im', '0123456001'); await c.digitar('#emp_ie', 'ISENTO'); },
      fala: 'Preencha as inscrições municipal e estadual.' },
    { acao: async c => { await c.rolar(450); await c.digitar('#emp_nire', '31212345678'); },
      fala: 'No registro, informe o NIRE e a data de registro na Junta Comercial. Eles são usados na E C D.' },
    { acao: async c => { await c.rolar(300); await c.digitar('#emp_cont_nome', 'Mariana Costa'); await c.digitar('#emp_cont_crc', 'MG-123456'); },
      fala: 'Em contador responsável, informe o nome, o C P F e o C R C de quem assina a contabilidade.' },
    { acao: async c => { await c.rolar(300); await c.escolher('#emp_class_trib', '01'); await c.destacar('#emp_fpas', 1500); },
      fala: 'Nos parâmetros do eSocial, ficam a classificação tributária, o F P A S e o código de terceiros.' },
    { acao: async c => { await c.clicar('[onclick="salvarParametrosFiscais()"]'); await c.esperar(1500); },
      fala: 'Clique em Salvar Parâmetros Fiscais.' },
    { acao: async c => { await c.cartao('Segurança', 'Configurações Fiscais', 'Só a contabilidade altera os campos fiscais. A empresa atualiza endereço e e-mail.'); },
      fala: 'Por segurança, só a contabilidade altera os campos fiscais. A empresa pode atualizar o endereço e o e-mail.', legenda: '' }
  ]
};

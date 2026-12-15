const { base } = require('../base');
const dados = base();
dados.clientes_contratantes[0] = Object.assign(dados.clientes_contratantes[0], { razao_social: '', nome_fantasia: '', cnpj: '', cnae_principal: '', email: '', telefone: '' });
module.exports = {
  arquivo: 'cad_dados_empresa.mp4', titulo: 'Dados da Empresa', dados,
  cnpjs: { '12345678000195': { razao_social: 'EMPRESA EXEMPLO COMERCIO E SERVICOS LTDA', nome_fantasia: 'EMPRESA EXEMPLO', cnae_fiscal: 7020400, cnae_fiscal_descricao: 'Atividades de consultoria em gestão empresarial', cnaes_secundarios: [{ codigo: 6201501, descricao: 'Desenvolvimento de programas de computador sob encomenda' }], descricao_situacao_cadastral: 'ATIVA', data_inicio_atividade: '2018-05-02', cep: '30130000', logradouro: 'AVENIDA AFONSO PENA', numero: '1500', bairro: 'CENTRO', municipio: 'BELO HORIZONTE', uf: 'MG', porte: 'MICRO EMPRESA', natureza_juridica: 'Sociedade Empresária Limitada', capital_social: 100000, qsa: [{ nome_socio: 'CARLOS PEREIRA', qualificacao_socio: 'Sócio-Administrador' }] } },
  passos: [
    { antes: async c => { await c.ir('dados_empresa.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Dados da Empresa', 'Razão social, CNPJ, atividades e logotipo'); },
      fala: 'Nesta aula, você vai aprender a preencher os dados da sua empresa.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(500); },
      fala: 'Esses dados aparecem no cabeçalho de todos os relatórios e impressões do sistema.' },
    { acao: async c => { await c.digitar('#inputCnpjBusca', '12345678000195'); },
      fala: 'Digite o C N P J da empresa.' },
    { acao: async c => { await c.clicar('#btnConsultar'); await c.esperar(1800); },
      fala: 'Clique em Consultar C N P J na Receita. O sistema traz a razão social, o nome fantasia, a situação e as atividades.' },
    { acao: async c => { await c.rolar(300); await c.esperar(800); },
      fala: 'Confira os dados que vieram da Receita.' },
    { acao: async c => { await c.digitar('#email', 'financeiro@empresaexemplo.com.br'); await c.digitar('#telefone', '(31) 3333-4444'); },
      fala: 'Complete o e-mail e o telefone da empresa.' },
    { acao: async c => { await c.mover('#inputFileLogo'); await c.destacar('#inputFileLogo', 2000); },
      fala: 'Aqui você envia o logotipo. Ele passa a aparecer nas impressões.' },
    { acao: async c => { await c.clicar('#btnSalvar'); await c.esperar(1300); },
      fala: 'Clique em Salvar Dados da Empresa.' },
    { acao: async c => { await c.mover('[onclick="executarImpressao()"]'); await c.destacar('[onclick="executarImpressao()"]', 1800); },
      fala: 'Imprimir Ficha gera a ficha cadastral da empresa.' },
    { acao: async c => { await c.cartao('Próximo passo', 'Dados da Empresa', 'Regime tributário e inscrições ficam em Configurações Fiscais, preenchidas pela contabilidade.'); },
      fala: 'O regime tributário e as inscrições ficam nas configurações fiscais, que são preenchidas pela sua contabilidade.', legenda: '' }
  ]
};

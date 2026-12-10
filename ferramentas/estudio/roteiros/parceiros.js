const { base } = require('../base');
const dados = base();
dados.centros_custo = [{ id: 1, cliente_id: 1, codigo: '1', nome: 'Administrativo', status: 'Ativo' }, { id: 2, cliente_id: 1, codigo: '2', nome: 'Comercial', status: 'Ativo' }];
dados.parceiros = [
  { id: 1, cliente_id: 1, tipo_cadastro: 'Cliente', cnpj_cpf: '11.222.333/0001-81', nome: 'Loja Bom Preço Ltda', nome_fantasia: 'Bom Preço', telefone: '(31) 98888-1111', email: 'financeiro@bompreco.com.br', cidade_uf: 'Belo Horizonte - MG', centro_custo: '2 - Comercial' },
  { id: 2, cliente_id: 1, tipo_cadastro: 'Fornecedor', cnpj_cpf: '22.333.444/0001-81', nome: 'Papelaria Central Ltda', nome_fantasia: 'Papelaria Central', telefone: '(31) 3222-5555', email: 'vendas@papelariacentral.com.br', cidade_uf: 'Contagem - MG', centro_custo: '1 - Administrativo' },
  { id: 3, cliente_id: 1, tipo_cadastro: 'Cliente & Fornecedor', cnpj_cpf: '33.444.555/0001-81', nome: 'Distribuidora Horizonte S.A.', nome_fantasia: 'Horizonte', telefone: '(31) 3444-7777', email: 'contato@horizonte.com.br', cidade_uf: 'Betim - MG', centro_custo: '2 - Comercial' }
];
module.exports = {
  arquivo: 'cad_parceiros.mp4', titulo: 'Parceiros (clientes e fornecedores)', dados,
  passos: [
    { antes: async c => { await c.ir('parceiros.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Parceiros', 'Cadastro de clientes e fornecedores'); },
      fala: 'Nesta aula, você vai aprender a cadastrar clientes e fornecedores, que no sistema se chamam parceiros.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(500); await c.destacar('#filtroBusca', 2200); await c.mover('#filtroTipo'); },
      fala: 'Na lista, você filtra por tipo e busca por nome, documento, cidade ou centro de custo.' },
    { acao: async c => { await c.clicar('[onclick="alternarPainel(\'cardFormulario\')"]'); await c.esperar(600); },
      fala: 'Para cadastrar, clique em Novo cadastro de parceiro.' },
    { acao: async c => { await c.escolher('#tipo_cadastro', 'Fornecedor'); },
      fala: 'Escolha se ele é cliente, fornecedor ou os dois.' },
    { acao: async c => { await c.digitar('#cnpj_cpf', '45678912000155'); await c.page.locator('#cnpj_cpf').blur(); await c.esperar(1800); },
      fala: 'Digite o C N P J e saia do campo. O sistema consulta a Receita e preenche nome, atividade e endereço sozinho.' },
    { acao: async c => { await c.rolar(250); await c.digitar('#telefone', '(31) 99999-0000'); },
      fala: 'Confira os dados e complete o telefone, se faltar.' },
    { acao: async c => { await c.escolher('#centro_custo', '1 - Administrativo'); },
      fala: 'Escolha o centro de custo padrão. Ele já vem marcado quando você lançar uma conta desse parceiro.' },
    { acao: async c => { await c.clicar('#btnSalvar'); await c.esperar(1200); },
      fala: 'Clique em Salvar parceiro. Ele entra na lista e já pode ser usado em contas a pagar e a receber.' },
    { acao: async c => { await c.rolar(-1200); await c.digitar('#filtroBusca', 'Papelaria'); await c.esperar(700); },
      fala: 'Para achar um parceiro, digite parte do nome na busca.' },
    { acao: async c => { await c.mover('button[title="Ver ficha"]'); },
      fala: 'O olho abre a ficha completa, que também pode ser impressa.' },
    { acao: async c => { await c.mover('button[title="Editar"]'); },
      fala: 'O lápis abre o cadastro para corrigir algum dado.' },
    { acao: async c => { await c.mover('button[title="Excluir"]'); },
      fala: 'E a lixeira exclui. Parceiros com contas lançadas devem ser mantidos, para não perder o histórico.' },
    { acao: async c => { await c.digitar('#filtroBusca', ''); await c.mover('[onclick="imprimirRelatorio()"]'); await c.destacar('[onclick="imprimirRelatorio()"]', 2000); },
      fala: 'Para ter a lista no papel ou em P D F, clique em Imprimir relatório.' },
    { acao: async c => { await c.cartao('Pronto', 'Parceiros', 'Cadastre uma vez e use em todas as contas, notas e relatórios.'); },
      fala: 'Pronto. Com o parceiro cadastrado, as contas, as notas e os relatórios já mostram o nome dele certinho.', legenda: '' }
  ]
};

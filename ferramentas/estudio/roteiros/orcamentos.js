const { base, financeiro, d, cnpj } = require('../base');
const dados = Object.assign(base(), financeiro());
dados.faturas = [{ id: 1, cliente_id: 1, orcamento_id: 1, cliente_nome: 'Loja Bom Preço Ltda', descricao: 'Instalação de rede e cabeamento', valor: 3800, vencimento: d(-10), status: 'Pendente' }];
dados.orcamentos = [
  { id: 1, cliente_id: 1, cliente_nome: 'Loja Bom Preço Ltda', cliente_cnpj: cnpj('11222333').fmt, descricao: 'Instalação de rede e cabeamento', valor_total: 3800, vencimento: d(-10), status: 'Convertido', created_at: d(-25) + 'T10:00:00', updated_at: d(-12) + 'T10:00:00' },
  { id: 2, cliente_id: 1, cliente_nome: 'Distribuidora Horizonte S.A.', cliente_cnpj: cnpj('44555666').fmt, descricao: 'Treinamento da equipe de vendas (2 turmas)', valor_total: 5200, vencimento: d(20), status: 'Pendente', created_at: d(-6) + 'T09:00:00', updated_at: d(-6) + 'T09:00:00' }
];
module.exports = {
  arquivo: 'fin_orcamentos.mp4', titulo: 'Orçamentos', dados,
  passos: [
    { antes: async c => { await c.ir('orcamentos.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Orçamentos', 'Proposta comercial, impressão para o cliente e conversão em fatura'); },
      fala: 'Nesta aula, você vai aprender a fazer um orçamento e transformá-lo em fatura.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(500); await c.digitar('#orc_cliente_doc', cnpj('77888999').fmt); },
      fala: 'Digite o C P F ou o C N P J do cliente.' },
    { acao: async c => { await c.digitar('#orc_cliente_nome', 'Mercado Central Ltda'); },
      fala: 'Depois, o nome ou a razão social.' },
    { acao: async c => { await c.digitar('#orc_valor', '2750'); await c.mover('#orc_vencimento'); await c.page.locator('#orc_vencimento').fill(d(15)); },
      fala: 'Informe o valor total e o vencimento previsto.' },
    { acao: async c => { await c.digitar('#orc_descricao', 'Manutenção dos computadores da loja'); },
      fala: 'Descreva os itens ou serviços.' },
    { acao: async c => { await c.clicar('#btnSalvarOrc'); await c.esperar(1500); },
      fala: 'Clique em Salvar. O orçamento entra na lista como pendente.' },
    { acao: async c => { await c.rolar(380); await c.mover('button[title="Imprimir orçamento para o cliente"]'); await c.destacar('button[title="Imprimir orçamento para o cliente"]', 1500); },
      fala: 'Com a impressora, você gera o orçamento em P D F para mandar ao cliente, com espaço para o de acordo dele.' },
    { acao: async c => { await c.mover('button[title="Editar"]'); await c.destacar('button[title="Editar"]', 1200); },
      fala: 'O lápis corrige o orçamento enquanto ele estiver pendente.' },
    { acao: async c => { await c.clicar('tbody button.btn-acao'); await c.esperar(2000); },
      fala: 'Quando o cliente aprovar, clique em Gerar Fatura. A fatura é criada e o orçamento fica como convertido.' },
    { acao: async c => { await c.cartao('Próximo passo', 'Orçamentos', 'Na tela Faturas você emite a pré-nota e lança o valor no Contas a Receber.'); },
      fala: 'Depois, na tela Faturas, você emite a pré-nota e lança o valor no Contas a Receber.', legenda: '' }
  ]
};

const { base, financeiro, d, cnpj } = require('../base');
const dados = Object.assign(base(), financeiro());
dados.plano_contas = [{ id: 1, cliente_id: 1, codigo_reduzido: '3101', descricao: 'Receita de prestação de serviços' }, { id: 2, cliente_id: 1, codigo_reduzido: '3102', descricao: 'Receita de vendas de mercadorias' }];
dados.faturas = [
  { id: 1, cliente_id: 1, cliente_nome: 'Loja Bom Preço Ltda', cliente_cnpj: cnpj('11222333').fmt, descricao: 'Manutenção mensal do sistema de vendas', valor: 4800, centro_custo: '2 - Comercial', tipo_operacao: 'Serviço', status: 'Pendente', created_at: d(-1) + 'T10:00:00' },
  { id: 2, cliente_id: 1, cliente_nome: 'Distribuidora Horizonte S.A.', cliente_cnpj: cnpj('33444555').fmt, descricao: 'Consultoria em processos - dezembro', valor: 6200, centro_custo: '2 - Comercial', tipo_operacao: 'Serviço', status: 'Pendente', created_at: d(-2) + 'T10:00:00' }
];
module.exports = {
  arquivo: 'fin_faturas.mp4', titulo: 'Faturas e Pré-nota', dados,
  passos: [
    { antes: async c => { await c.ir('faturas.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Faturas e Pré-nota', 'Da venda aprovada ao título no Contas a Receber'); },
      fala: 'Nesta aula, você vai aprender a usar as faturas e a pré-nota.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(600); },
      fala: 'As faturas nascem nos orçamentos. Quando o cliente aprova um orçamento e você clica em gerar fatura, ela aparece aqui.' },
    { acao: async c => { await c.mover('button[title="Imprimir Fatura Comercial"]'); },
      fala: 'Este botão imprime a fatura comercial, para mandar ao cliente.' },
    { acao: async c => { await c.clicar('button[onclick^="abrirComplementoFiscal(1"]'); await c.esperar(800); },
      fala: 'Para cobrar, clique em Gerar Pré-nota.' },
    { acao: async c => { await c.escolher('#modal_conta_contabil', '3101 - Receita de prestação de serviços'); },
      fala: 'Escolha a conta de receita. Ela leva o valor certo para a contabilidade e para a D R E.' },
    { acao: async c => { await c.mover('#modal_vencimento_receber'); await c.page.locator('#modal_vencimento_receber').fill(d(15)); await c.destacar('#modal_vencimento_receber', 1200); },
      fala: 'Informe o vencimento da cobrança.' },
    { acao: async c => { await c.mover('#nat_op'); await c.destacar('#nat_op', 1500); await c.destacar('#aliq_imp', 1500); },
      fala: 'Confira a descrição do serviço e a alíquota do imposto. Na dúvida, pergunte à contabilidade pelo Canal.' },
    { acao: async c => { await c.clicar('#btnGerarPreNota'); await c.esperar(1500); },
      fala: 'Clique em Gerar e lançar no Contas a Receber. O título de cobrança é criado sozinho.' },
    { acao: async c => { await c.esperar(800); },
      fala: 'A fatura muda de situação, e a cobrança já aparece em Contas a Receber, com o vencimento escolhido.' },
    { acao: async c => { await c.cartao('Importante', 'Faturas e Pré-nota', 'A pré-nota não tem valor fiscal. A nota oficial é emitida em Emitir NFS-e.'); },
      fala: 'Importante. A pré-nota não tem valor fiscal. A nota oficial é emitida na tela Emitir N F S e, do módulo contábil.', legenda: '' }
  ]
};

const { base, financeiro, d, cnpj } = require('../base');
const { planoDRE } = require('../rotdados_fin');
const dados = Object.assign(base(), financeiro(), { plano_contas: planoDRE(), parceiros: [] });
const F = cnpj('61222333');
module.exports = {
  arquivo: 'fin_contas_pagar.mp4', titulo: 'Contas a Pagar', dados,
  cnpjs: { [F.num]: { razao_social: 'ENERGIA E LUZ DISTRIBUIDORA S.A.', nome_fantasia: 'ENERGIA E LUZ' } },
  passos: [
    { antes: async c => { await c.ir('contas_pagar.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Contas a Pagar', 'Lançar, pagar e acompanhar as despesas'); },
      fala: 'Nesta aula, você vai lançar uma conta a pagar, registrar o pagamento e acompanhar as despesas.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.destacar('.dash-cards, .dash-card', 1600); },
      fala: 'No topo, você vê quanto está em aberto, quanto está atrasado e quanto já foi pago.' },
    { acao: async c => { await c.digitar('#cpf_cnpj_fornecedor', F.num); await c.esperar(1800); },
      fala: 'Para lançar, digite o C N P J do fornecedor. Se ele não estiver cadastrado, o nome vem da Receita Federal.' },
    { acao: async c => { await c.digitar('#valor', '486.90'); await c.mover('#vencimento'); await c.page.locator('#vencimento').fill(d(10)); },
      fala: 'Informe o valor e o vencimento.' },
    { acao: async c => { await c.digitar('#descricao', 'Conta de energia - novembro'); await c.escolher('#centro_custo', { index: 1 }); await c.escolher('#conta_contabil', '4.1.02 - Energia e Telefonia'); },
      fala: 'Escreva a descrição, e escolha o centro de custo e a conta contábil. Eles organizam os relatórios e a D R E.' },
    { acao: async c => { await c.destacar('#recorrente', 1500); },
      fala: 'Se a despesa se repete todo mês, marque Custo recorrente, e o sistema cria as parcelas.' },
    { acao: async c => { await c.clicar('#btnSalvar'); await c.esperar(1800); },
      fala: 'Clique em Adicionar Conta a Pagar.' },
    { acao: async c => { await c.page.locator('#tabelaContas, table').first().scrollIntoViewIfNeeded().catch(() => {}); await c.rolar(300); await c.esperar(1500); },
      fala: 'A conta entra na lista, com o código, o vencimento e a situação.' },
    { acao: async c => { await c.clicar('button[onclick^="abrirModalPagamento"]'); await c.esperar(1200); },
      fala: 'No dia do pagamento, clique em Pagar.' },
    { acao: async c => { await c.escolher('#conta_origem_baixa', { index: 1 }); await c.destacar('#juros_baixa', 1200); },
      fala: 'Confira a data, escolha a conta de onde saiu o dinheiro e informe juros ou desconto, se houver.' },
    { acao: async c => { await c.clicar('#btnConfirmarPagamento'); await c.esperar(2000); },
      fala: 'Clique em Confirmar Pagamento. O valor entra no fluxo de caixa e no extrato.' },
    { acao: async c => { await c.mover('[onclick="imprimirRelatorio(\'rel\')"]'); await c.page.locator('[onclick="imprimirRelatorio(\'rel\')"]').scrollIntoViewIfNeeded(); await c.destacar('[onclick="imprimirRelatorio(\'rel\')"]', 1500); },
      fala: 'No relatório, filtre por vencimento, situação ou fornecedor, e imprima.' },
    { acao: async c => { await c.cartao('Dica', 'Contas a Pagar', 'Pagou errado? O botão Desfazer volta a conta para Pendente.'); },
      fala: 'Dica. Se registrou um pagamento errado, use Desfazer. A conta volta para pendente.', legenda: '' }
  ]
};

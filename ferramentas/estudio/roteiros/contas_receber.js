const { base, financeiro, d, cnpj } = require('../base');
const { planoDRE } = require('../rotdados_fin');
const dados = Object.assign(base(), financeiro(), { plano_contas: planoDRE(), parceiros: [] });
const C = cnpj('83444555');
module.exports = {
  arquivo: 'fin_contas_receber.mp4', titulo: 'Contas a Receber', dados,
  cnpjs: { [C.num]: { razao_social: 'MERCADO CENTRAL LTDA', nome_fantasia: 'MERCADO CENTRAL' } },
  passos: [
    { antes: async c => { await c.ir('contas_receber.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Contas a Receber', 'Lançar, receber e acompanhar as receitas'); },
      fala: 'Nesta aula, você vai lançar uma conta a receber, registrar o recebimento e acompanhar as receitas.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.destacar('#kpiValorAberto', 900); await c.destacar('#kpiValorAtrasado', 900); await c.destacar('#kpiValorRecebido', 900); },
      fala: 'No topo, você vê o total em aberto, o atrasado e o já recebido.' },
    { acao: async c => { await c.digitar('#cpf_cnpj_cliente', C.num); await c.page.locator('#cpf_cnpj_cliente').blur(); await c.esperar(1800); },
      fala: 'Digite o C N P J do cliente. Se ele não estiver cadastrado, o nome vem da Receita Federal.' },
    { acao: async c => { await c.digitar('#valor', '3200'); await c.mover('#vencimento'); await c.page.locator('#vencimento').fill(d(15)); },
      fala: 'Informe o valor e o vencimento.' },
    { acao: async c => { await c.digitar('#descricao', 'Instalação de rede - Mercado Central'); await c.escolher('#centro_custo', { index: 2 }); await c.escolher('#conta_contabil', '3.1.01 - Receita de Serviços'); },
      fala: 'Escreva a descrição, e escolha o centro de custo e a conta contábil.' },
    { acao: async c => { await c.escolher('#forma_recebimento', 'PIX'); await c.esperar(700); },
      fala: 'Em forma de recebimento, escolha como o cliente vai pagar. É ela que calcula as taxas na conciliação de cartões.' },
    { acao: async c => { await c.clicar('#btnSalvar'); await c.esperar(1800); },
      fala: 'Clique em Adicionar Conta a Receber.' },
    { acao: async c => { await c.rolar(600); await c.esperar(1500); },
      fala: 'A conta aparece na lista, com o vencimento e a situação.' },
    { acao: async c => { await c.clicar('button[onclick^="abrirModalRecebimento"]'); await c.esperar(1200); },
      fala: 'Quando o dinheiro entrar, clique em Receber.' },
    { acao: async c => { await c.destacar('#data_recebimento', 900); await c.destacar('#conta_destino_baixa', 900); await c.destacar('#juros_baixa', 900); },
      fala: 'Confira a data, a conta onde o dinheiro caiu, e informe juros ou desconto, se houver.' },
    { acao: async c => { await c.clicar('#btnConfirmarRecebimento'); await c.esperar(2000); },
      fala: 'Clique em Confirmar Entrada. O valor vai para o fluxo de caixa.' },
    { acao: async c => { await c.cartao('Dica', 'Contas a Receber', 'Mensalidade de cliente? Marque Receita recorrente e veja tudo em Contratos & Recorrências.'); },
      fala: 'Dica. Para mensalidades, marque Receita recorrente. Os contratos aparecem na tela Contratos e Recorrências.', legenda: '' }
  ]
};

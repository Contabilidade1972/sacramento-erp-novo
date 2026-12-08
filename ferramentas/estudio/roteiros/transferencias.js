const { base, financeiro, d } = require('../base');
const dados = Object.assign(base(), financeiro());
module.exports = {
  arquivo: 'fin_transferencias.mp4', titulo: 'Transferências', dados,
  passos: [
    { antes: async c => { await c.ir('transferencias.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Transferências', 'Dinheiro entre contas da empresa, aportes e pagamentos a terceiros'); },
      fala: 'Nesta aula, você vai aprender a registrar transferências.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(600); },
      fala: 'Use esta tela quando o dinheiro passa de uma conta da empresa para outra, quando um sócio coloca dinheiro, ou para um pagamento avulso a terceiros.' },
    { acao: async c => { await c.digitar('#conta_origem', 'Banco do Brasil - Conta Corrente'); },
      fala: 'Em conta de origem, escolha de onde sai o dinheiro.' },
    { acao: async c => { await c.digitar('#conta_destino', 'Caixa da Empresa'); },
      fala: 'Em conta de destino, escolha para onde ele vai, quando for uma conta da própria empresa.' },
    { acao: async c => { await c.digitar('#valor', '1.000,00'); await c.page.locator('#valor').blur(); },
      fala: 'Digite o valor.' },
    { acao: async c => { await c.mover('#data'); await c.page.locator('#data').fill(d(0)); await c.destacar('#data', 1200); },
      fala: 'Confira a data.' },
    { acao: async c => { await c.rolar(250); await c.digitar('#observacao', 'Troco para o caixa da loja'); },
      fala: 'Explique o motivo em observação. Isso ajuda a contabilidade a classificar.' },
    { acao: async c => { await c.escolher('#centro_custo', '1 - Administrativo'); },
      fala: 'Escolha o centro de custo.' },
    { acao: async c => { await c.clicar('#btnSalvar'); await c.esperar(1300); },
      fala: 'Clique em Efetuar Lançamento. A transferência aparece no relatório logo abaixo.' },
    { acao: async c => { await c.rolar(700); await c.esperar(800); },
      fala: 'No relatório, você filtra por período e busca por conta, favorecido ou observação.' },
    { acao: async c => { await c.mover('button[title="Imprimir Comprovante"]'); },
      fala: 'Em cada linha, este botão imprime o comprovante.' },
    { acao: async c => { await c.mover('button[title="Editar"]'); },
      fala: 'O lápis corrige o lançamento, e a lixeira exclui.' },
    { acao: async c => { await c.cartao('Atenção', 'Transferências', 'Aporte de sócio: escreva "aporte" na observação para entrar no fluxo de caixa.'); },
      fala: 'Atenção. Quando for dinheiro colocado por um sócio, escreva a palavra aporte na observação. Assim ele entra no fluxo de caixa.', legenda: '' }
  ]
};

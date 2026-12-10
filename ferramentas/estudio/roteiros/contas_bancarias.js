const { base, financeiro } = require('../base');
const dados = Object.assign(base(), financeiro());
module.exports = {
  arquivo: 'fin_contas_bancarias.mp4', titulo: 'Contas bancárias e cartões', dados,
  passos: [
    { antes: async c => { await c.ir('contas_bancarias.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Contas bancárias', 'Bancos, caixa e cartões da empresa'); },
      fala: 'Nesta aula, você vai cadastrar as contas bancárias, o caixa e os cartões da empresa.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.escolher('#categoria', 'Conta Bancaria'); await c.digitar('#nome', 'Banco Inter - Conta PJ'); },
      fala: 'Escolha a categoria, conta bancária ou cartão, e dê um nome fácil de reconhecer.' },
    { acao: async c => { await c.escolher('#tipo', 'Conta Corrente PJ'); await c.digitar('#banco', '077 - BANCO INTER S.A.'); await c.digitar('#agencia', '0001'); await c.digitar('#conta', '1234567-8'); },
      fala: 'Escolha o tipo e o banco, e informe agência e conta.' },
    { acao: async c => { await c.digitar('#saldo_inicial', '8500'); await c.destacar('#classificacao_saldo', 1500); await c.destacar('#titularidade', 1200); },
      fala: 'Informe o saldo atual. Em classificação, diga se o dinheiro entra no saldo disponível da empresa, e se a conta é da empresa ou particular.' },
    { acao: async c => { await c.clicar('#btnSalvar'); await c.esperar(1800); await c.rolar(450); await c.esperar(1500); },
      fala: 'Clique em Salvar Cadastro. A conta aparece no relatório, junto com as demais.' },
    { acao: async c => { await c.rolar(-450); await c.mover('a[href="bancos_conexoes.html"]'); await c.destacar('a[href="bancos_conexoes.html"]', 1500); },
      fala: 'Conta no Banco Inter? Em Conexões bancárias, o extrato passa a chegar sozinho.' },
    { acao: async c => { await c.cartao('Dica', 'Contas bancárias', 'Cadastre também o caixa físico e os cartões de crédito da empresa.'); },
      fala: 'Dica. Cadastre também o caixa físico e os cartões de crédito da empresa. Assim o fluxo de caixa fica completo.', legenda: '' }
  ]
};

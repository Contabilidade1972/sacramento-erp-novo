const { d } = require('../base');
const dados = require('./pd_comum')();
module.exports = {
  arquivo: 'pd_4_gastos.mp4', titulo: 'P&D — 4. Gastos do projeto', dados,
  passos: [
    { antes: async c => { await c.ir('custos_pd.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Tecnologia & P&D · 4', 'Gastos do projeto: a tela do dia a dia'); },
      fala: 'Nesta aula, você vai lançar os gastos do projeto. É a tela que você mais vai usar.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.escolher('#projeto_id', { index: 1 }); await c.esperar(600); await c.escolher('#contrato_id', { index: 1 }); },
      fala: 'Escolha o projeto e o contrato que paga o gasto.' },
    { acao: async c => { await c.escolher('#categoria', 'material_consumo'); await c.esperar(500); await c.escolher('#rubrica_id', { index: 1 }); },
      fala: 'Escolha a categoria e a rubrica do plano de trabalho. As rubricas você cadastra uma vez por projeto, no botão nova ou gerenciar.' },
    { acao: async c => { await c.digitar('#valor', '1890'); await c.mover('#data_gasto'); await c.page.locator('#data_gasto').fill(d(-1)); await c.digitar('#documento_fiscal', 'NF 3321'); },
      fala: 'Informe o valor, a data e o número da nota fiscal ou do recibo.' },
    { acao: async c => { await c.digitar('#prestador_nome', 'Química Analítica Ltda'); await c.digitar('#descricao', 'Soluções padrão para calibração do sensor'); },
      fala: 'Diga quem forneceu e descreva o gasto.' },
    { acao: async c => { await c.mover('[onclick="document.getElementById(\'inputArquivo\').click()"]'); await c.destacar('[onclick="document.getElementById(\'inputArquivo\').click()"]', 1500); },
      fala: 'Anexe o comprovante. Ele fica guardado para a prestação de contas.' },
    { acao: async c => { await c.mover('#manterCampos'); await c.page.locator('#manterCampos').scrollIntoViewIfNeeded(); await c.destacar('#manterCampos', 1500); },
      fala: 'Vai lançar vários gastos seguidos? Marque Lançar outro em seguida. O projeto e o contrato ficam preenchidos.' },
    { acao: async c => { await c.clicar('#btnSalvar'); await c.esperar(1800); await c.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await c.esperar(1600); },
      fala: 'Clique em Registrar gasto. Ele entra na lista e no saldo do projeto.' },
    { acao: async c => { await c.cartao('Dica', 'Tecnologia & P&D · 4', 'Pagamento a pessoa física? Use Gerar Recibo (RPA): o sistema calcula INSS e IRRF.'); },
      fala: 'Dica. Para pagar uma pessoa física, use Gerar Recibo R P A. O sistema calcula o INSS e o imposto de renda.', legenda: '' }
  ]
};

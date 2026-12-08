const { d } = require('../base');
const dados = require('./pd_comum')();
module.exports = {
  arquivo: 'pd_3_aportes.mp4', titulo: 'P&D — 3. Aportes recebidos', dados,
  passos: [
    { antes: async c => { await c.ir('aportes_pd.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Tecnologia & P&D · 3', 'Aportes recebidos do financiador'); },
      fala: 'Nesta aula, você vai registrar o dinheiro recebido do financiador.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.escolher('#contrato_id', { index: 1 }); await c.esperar(700); await c.destacar('#projeto_exib', 900); },
      fala: 'Escolha o contrato. O projeto aparece sozinho.' },
    { acao: async c => { await c.digitar('#valor', '160000'); await c.mover('#data_recebimento'); await c.page.locator('#data_recebimento').fill(d(0)); await c.digitar('#observacoes', '3ª parcela'); },
      fala: 'Informe o valor recebido, a data e uma observação, como o número da parcela.' },
    { acao: async c => { await c.clicar('#btnSalvar'); await c.esperar(1800); await c.rolar(500); await c.esperar(1600); },
      fala: 'Clique em Registrar aporte. O sistema mostra quanto já entrou do contrato e quanto falta.' },
    { acao: async c => { await c.cartao('Próximo passo', 'Tecnologia & P&D · 3', 'Lance cada gasto do projeto na tela Gastos de P&D.'); },
      fala: 'Próximo passo: lance cada gasto do projeto, na tela Gastos de P e D.', legenda: '' }
  ]
};

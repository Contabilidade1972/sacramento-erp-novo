const { base, d } = require('../base');
const C = require('../contabil');
const dados = Object.assign(base(), C.escrituracao());
module.exports = {
  arquivo: 'cont_escrituracao_4_fechamento.mp4', titulo: 'Escrituração: fechamento do mês', dados, rpcs: C.rpcs(),
  passos: [
    { antes: async c => { await c.ir('contabilidade.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Escrituração Contábil (4)', 'Fechamento do mês'); },
      fala: 'Nesta aula, você vai ver como fechar um mês na contabilidade.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.clicar("[onclick=\"mudarAba('per')\"]"); await c.esperar(900); },
      fala: 'Depois de conferir o mês, a contabilidade fecha o período. Abra a aba Períodos.' },
    { acao: async c => { await c.rolar(250); await c.esperar(1000); },
      fala: 'Aparecem os meses que têm lançamentos, com a quantidade e a situação de cada um.' },
    { acao: async c => { const mes = new Date(); mes.setDate(1); mes.setMonth(mes.getMonth() - 1); const m = mes.getFullYear() + '-' + String(mes.getMonth() + 1).padStart(2, '0'); await c.clicar("[onclick=\"fecharMes('" + m + "')\"]"); await c.esperar(1500); },
      fala: 'Clique em Fechar mês no mês que já foi conferido, e confirme.' },
    { acao: async c => { await c.esperar(1000); },
      fala: 'Com o mês fechado, ninguém consegue lançar, alterar ou excluir nada nele. Isso protege os números já entregues.' },
    { acao: async c => { await c.mover("[onclick^=\"reabrirMes(\"]"); await c.destacar("[onclick^=\"reabrirMes(\"]", 1800); },
      fala: 'Se for preciso corrigir, a contabilidade reabre o mês. A reabertura fica registrada no histórico.' },
    { acao: async c => { await c.cartao('Boas práticas', 'Escrituração Contábil', 'Concilie o banco, confira o balancete e só então feche o mês.'); },
      fala: 'Boas práticas. Concilie o banco, confira o balancete e só depois feche o mês.', legenda: '' }
  ]
};

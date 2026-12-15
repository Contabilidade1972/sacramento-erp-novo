const { base, financeiro } = require('../base');
const dados = Object.assign(base(), financeiro());
const cc = { 'Venda de serviços - Loja Bom Preço': '3.1.01 - Receita de Serviços', 'Consultoria mensal - Distribuidora Horizonte': '3.1.01 - Receita de Serviços', 'Aluguel do escritório': '4.1.01 - Aluguel', 'Material de escritório': '4.1.03 - Material de Escritório', 'Internet e telefone': '4.1.02 - Energia e Telefonia', 'Combustível das visitas': '4.1.04 - Combustível', 'Anúncios na internet': '4.1.05 - Marketing e Publicidade' };
dados.contas_receber.concat(dados.contas_pagar).forEach(t => { t.conta_contabil = cc[t.descricao] || ''; });
module.exports = {
  arquivo: 'fin_dre.mp4', titulo: 'DRE gerencial', dados,
  passos: [
    { antes: async c => { await c.ir('dre.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'DRE gerencial', 'O resultado da empresa: receitas, despesas e lucro'); },
      fala: 'Nesta aula, você vai ver o resultado da empresa na D R E gerencial: receitas, despesas e lucro.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(500); await c.rolar(250); await c.esperar(2200); },
      fala: 'As receitas e despesas aparecem agrupadas pela conta contábil escolhida em cada lançamento.' },
    { acao: async c => { await c.rolar(-250); await c.clicar('#tabAcumulado'); await c.esperar(1600); },
      fala: 'Veja o mês, o acumulado do ano até o mês, ou o ano inteiro.' },
    { acao: async c => { await c.clicar('#tabAnual'); await c.esperar(1200); await c.escolher('#filtroBase', 'liquidados'); await c.esperar(1600); },
      fala: 'Em base, escolha se quer tudo o que venceu, ou só o que foi pago e recebido.' },
    { acao: async c => { await c.mover('[onclick="executarImpressao()"]'); await c.destacar('[onclick="executarImpressao()"]', 1400); },
      fala: 'Imprima a D R E para levar à reunião ou à contabilidade.' },
    { acao: async c => { await c.cartao('Dica', 'DRE gerencial', 'Linha "Sem conta contábil"? Edite o lançamento e escolha a conta.'); },
      fala: 'Dica. Se aparecer a linha Sem conta contábil, edite aqueles lançamentos e escolha a conta. A D R E fica completa.', legenda: '' }
  ]
};

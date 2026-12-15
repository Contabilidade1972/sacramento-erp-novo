const dados = require('./pd_comum')();
module.exports = {
  arquivo: 'pd_relatorios_performance.mp4', titulo: 'P&D — Relatórios de Performance', dados,
  passos: [
    { antes: async c => { await c.ir('relatorios_performance.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Relatórios de Performance', 'Visão executiva dos projetos de P&D: fomento, gastos e resultado'); },
      fala: 'Nesta aula, você vai acompanhar o desempenho dos projetos de P e D numa tela só.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(500); await c.destacar('.kpi-grid, #kpiTotalProjetos', 1800); await c.esperar(1600); },
      fala: 'No alto, os totais: quantos projetos, quanto foi faturado, quanto foi gasto e o valor dos equipamentos.' },
    { acao: async c => { await c.escolher('#filtro_projeto', { index: 1 }); await c.esperar(1500); },
      fala: 'Use os filtros para ver um projeto só, um período ou uma situação.' },
    { acao: async c => { await c.page.locator('#tabelaFomento').scrollIntoViewIfNeeded(); await c.destacar('#tabelaFomento', 2000); await c.esperar(1800); },
      fala: 'Em Execução do Fomento, você compara o valor contratado, o que já foi recebido e o que já foi gasto, por financiador.' },
    { acao: async c => { await c.page.locator('#gastoRubricaBox').scrollIntoViewIfNeeded(); await c.esperar(1800); },
      fala: 'Logo abaixo, o gasto de cada rubrica do projeto, com botão para imprimir.' },
    { acao: async c => { await c.page.locator('#tabelaPerformance').scrollIntoViewIfNeeded(); await c.destacar('#tabelaPerformance', 1800); await c.esperar(1200); },
      fala: 'A matriz de performance mostra, projeto a projeto, o faturamento, os custos e a margem.' },
    { acao: async c => { await c.clicar('#tabelaPerformance button'); await c.esperar(2400); },
      fala: 'Clique em Detalhes para abrir o dossiê completo do projeto, que também pode ser impresso.' },
    { acao: async c => { await c.page.evaluate(() => { if (window.fecharModal) fecharModal(); window.scrollTo(0, 0); }); await c.esperar(500); await c.destacar('[onclick="imprimirExecutivo()"]', 1600); await c.esperar(1300); },
      fala: 'E use Imprimir Relatório Executivo para levar a visão geral para a reunião com os sócios ou o financiador.' },
    { acao: async c => { await c.cartao('Dica', 'Relatórios de Performance', 'Os números vêm dos lançamentos de P&D: quanto mais em dia, mais fiel o relatório.'); },
      fala: 'Dica. Os números vêm dos lançamentos de P e D. Quanto mais em dia, mais fiel fica o relatório.', legenda: '' }
  ]
};

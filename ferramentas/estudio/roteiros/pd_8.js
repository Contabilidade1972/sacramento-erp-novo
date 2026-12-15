const dados = require('./pd_comum')();
module.exports = {
  arquivo: 'pd_8_relatorios.mp4', titulo: 'P&D — 8. Relatórios e extrato', dados,
  passos: [
    { antes: async c => { await c.ir('relatorio_pd.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Tecnologia & P&D · 8', 'Extrato do projeto para a prestação de contas'); },
      fala: 'Nesta aula, você vai tirar o extrato do projeto para a prestação de contas.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(500); await c.rolar(300); await c.esperar(2000); },
      fala: 'O extrato junta, em ordem de data, os aportes recebidos e os gastos do projeto.' },
    { acao: async c => { await c.rolar(-300); await c.escolher('#filtroProjeto', { index: 1 }); await c.escolher('#filtroTipo', 'pagar'); await c.clicar('[onclick="renderRelatorioPD()"]'); await c.esperar(1600); },
      fala: 'Filtre por projeto, por tipo, só gastos ou só aportes, e pelo período.' },
    { acao: async c => { await c.digitar('#filtroTexto', 'reagentes'); await c.clicar('[onclick="renderRelatorioPD()"]'); await c.esperar(1500); },
      fala: 'E pesquise por descrição, fornecedor ou financiador.' },
    { acao: async c => { await c.mover('[onclick="executarImpressao()"]'); await c.destacar('[onclick="executarImpressao()"]', 1500); },
      fala: 'Clique em Imprimir Relatório para gerar o extrato com o cabeçalho da empresa.' },
    { acao: async c => { await c.cartao('Dica', 'Tecnologia & P&D · 8', 'Lance tudo no dia: a prestação de contas sai pronta, sem planilha paralela.'); },
      fala: 'Dica. Lançando os gastos no dia, a prestação de contas sai pronta, sem planilha paralela.', legenda: '' }
  ]
};

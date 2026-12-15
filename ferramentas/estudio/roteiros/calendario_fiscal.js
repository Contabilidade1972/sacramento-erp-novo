const { base, d } = require('../base');
const dados = base();
const m = new Date(); const comp = m.getFullYear() + '-' + String(m.getMonth() + 1).padStart(2, '0');
const O = [['DAS', 'Simples Nacional - DAS', 'Receita Federal', 20, 'pendente'], ['PGDAS-D', 'Declaração do Simples Nacional', 'Receita Federal', 20, 'pendente'], ['DCTFWEB', 'DCTFWeb - Previdenciária', 'Receita Federal', 15, 'transmitida'], ['FGTS', 'FGTS Digital', 'Ministério do Trabalho', 20, 'pendente'], ['ESOCIAL', 'eSocial - Folha do mês', 'Governo Federal', 15, 'transmitida'], ['ISS', 'ISS próprio', 'Prefeitura', 10, 'transmitida'], ['DESTDA', 'DeSTDA', 'Secretaria da Fazenda', 28, 'pendente']];
dados.calendario_fiscal = O.map((o, i) => ({ id: i + 1, cliente_id: 1, competencia: comp, data_vencimento: comp + '-' + String(o[3]).padStart(2, '0'), status: o[4], responsavel: 'Contabilidade Modelo', observacoes: o[4] === 'transmitida' ? 'Transmitido no prazo' : null, protocolo_numero: o[4] === 'transmitida' ? '2026' + (100000 + i) : null, data_transmissao: o[4] === 'transmitida' ? comp + '-0' + (i + 3) : null, obrigacoes_fiscais: { codigo: o[0], descricao: o[1], orgao: o[2] } }));
dados.obrigacoes_fiscais = O.map((o, i) => ({ id: i + 1, codigo: o[0], descricao: o[1], orgao: o[2] }));
module.exports = {
  arquivo: 'fis_calendario_fiscal.mp4', titulo: 'Calendário Fiscal', dados,
  passos: [
    { antes: async c => { await c.ir('calendario_fiscal.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Calendário Fiscal', 'O que vence, quando vence e o que já foi entregue'); },
      fala: 'Nesta aula, você vai aprender a acompanhar as obrigações fiscais da empresa.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(800); },
      fala: 'O calendário mostra todas as obrigações do mês: impostos, declarações e o eSocial, com o vencimento de cada uma.' },
    { acao: async c => { await c.mover('#kpiTotal'); await c.destacar('#kpiPendente', 1500); await c.destacar('#kpiConcluida', 1500); },
      fala: 'Os quadros mostram o total, quantas estão pendentes e quantas já foram transmitidas.' },
    { acao: async c => { await c.clicar('.kpi.pendente'); await c.esperar(1000); },
      fala: 'Clique em um quadro para ver só aquelas obrigações. Aqui, as pendentes.' },
    { acao: async c => { await c.rolar(300); await c.esperar(1400); },
      fala: 'Cada linha traz o órgão, o vencimento, a situação e o protocolo de entrega, quando já foi enviada.' },
    { acao: async c => { await c.rolar(-600); await c.escolher('#selectCompetencia', { index: 0 }); await c.mover('#selectTipo'); await c.destacar('#selectTipo', 1500); },
      fala: 'Use os filtros para escolher a competência e o tipo de documento.' },
    { acao: async c => { await c.cartao('Dica', 'Calendário Fiscal', 'Ligue os avisos no Portal para ser lembrado antes de cada vencimento.'); },
      fala: 'Dica. Ligue os avisos no Portal. O sistema lembra você antes de cada vencimento.', legenda: '' }
  ]
};

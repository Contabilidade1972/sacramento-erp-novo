const { base, socios } = require('../base');
const dados = Object.assign(base(), { socios: socios(), distribuicoes_lucros: [] });
module.exports = {
  arquivo: 'cont_distribuicao_lucros.mp4', titulo: 'Distribuição de Lucros', dados,
  passos: [
    { antes: async c => { await c.ir('distribuicao_lucros.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Distribuição de Lucros', 'Registro dos lucros pagos aos sócios e o controle do imposto'); },
      fala: 'Nesta aula, você vai aprender a registrar a distribuição de lucros aos sócios.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(700); await c.destacar('#p_limite', 1500); await c.destacar('#p_aliq', 1500); },
      fala: 'Desde 2026, lucro acima de cinquenta mil reais no mês, para o mesmo sócio, tem retenção de dez por cento de imposto de renda. O sistema controla esse limite.' },
    { acao: async c => { await c.clicar('[onclick="novaDistribuicao()"]'); await c.esperar(700); },
      fala: 'Para registrar, clique em Nova Distribuição.' },
    { acao: async c => { await c.escolher('#f_socio', { index: 1 }); },
      fala: 'Escolha o sócio.' },
    { acao: async c => { await c.mover('#f_data'); await c.page.locator('#f_data').fill(new Date().toISOString().slice(0, 10)); await c.digitar('#f_valor', '15000'); },
      fala: 'Informe a data em que o dinheiro foi pago e o valor.' },
    { acao: async c => { await c.escolher('#f_origem', 'ATE_2025'); await c.mover('#f_ata'); await c.page.locator('#f_ata').fill('2025-12-30'); },
      fala: 'Escolha a origem do lucro. Lucros de até 2025, aprovados em ata até o fim de 2025, continuam isentos. Informe a data da ata.' },
    { acao: async c => { await c.clicar('#btnSalvar'); await c.esperar(1400); },
      fala: 'Clique em Salvar. A lista mostra, por sócio e por mês, o total distribuído e se há imposto a reter.' },
    { acao: async c => { await c.mover('[onclick="executarImpressao()"]'); await c.destacar('[onclick="executarImpressao()"]', 1600); },
      fala: 'Imprimir Conferência gera o relatório para a contabilidade, e Exportar C S V leva os dados para a planilha.' },
    { acao: async c => { await c.cartao('Importante', 'Distribuição de Lucros', 'Converse com a contabilidade antes de distribuir: o lucro precisa estar apurado.'); },
      fala: 'Importante. Antes de distribuir, confirme com a contabilidade que o lucro está apurado na escrituração.', legenda: '' }
  ]
};

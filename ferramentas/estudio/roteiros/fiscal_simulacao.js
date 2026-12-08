const { base } = require('../base');
const P = (imposto, aliquota) => ({ cliente_id: 1, imposto, aliquota });
const dados = Object.assign(base(), {
  parametros_fiscais: [P('ISS', 5), P('PIS', 0.65), P('COFINS', 3), P('IRPJ', 4.8), P('CSLL', 2.88), P('CBS (Reforma)', 0.9), P('IBS (Reforma)', 0.1)],
  apuracoes_impostos: [],
  obrigacoes_acessorias: [
    { id: 1, cliente_id: 1, nome: 'DCTFWeb', periodicidade: 'Mensal', dia_vencimento: 15, status: 'Pendente' },
    { id: 2, cliente_id: 1, nome: 'EFD-Reinf', periodicidade: 'Mensal', dia_vencimento: 15, status: 'Pendente' }
  ]
});
module.exports = {
  arquivo: 'fis_simulacao_impostos.mp4', titulo: 'Simulação de impostos e reforma tributária', dados,
  passos: [
    { antes: async c => { await c.ir('fiscal_contabil.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Simulação de impostos', 'Lucro Presumido, reforma tributária e obrigações'); },
      fala: 'Nesta aula, você vai simular os impostos de um mês e acompanhar as obrigações.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.clicarJS('[onclick*="tab_parametros"]'); await c.esperar(1500); },
      fala: 'Primeiro, confira as alíquotas na aba Parâmetros. Quem define é a sua contabilidade.' },
    { acao: async c => { await c.clicarJS('[onclick*="tab_apuracao"]'); await c.esperar(500); await c.mover('#compApuracao'); await c.page.locator('#compApuracao').fill('2026-11'); await c.escolher('#regimeApuracao', 'Lucro Presumido'); await c.digitar('#receitaBruta', '48000'); },
      fala: 'Na Simulação, escolha a competência, o regime e digite a receita bruta do mês.' },
    { acao: async c => { await c.clicar('[onclick="calcularImpostos()"]'); await c.esperar(2200); },
      fala: 'Clique em Simular. O resultado é uma estimativa, não a guia oficial.' },
    { acao: async c => { await c.clicarJS('[onclick*="tab_reforma"]'); await c.esperar(500); await c.digitar('#baseReforma', '48000'); await c.clicar('[onclick="calcularReforma()"]'); await c.esperar(2000); },
      fala: 'Na aba Reforma Tributária, veja a C B S e o I B S. Em 2026 as alíquotas são de teste.' },
    { acao: async c => { await c.clicarJS('[onclick*="tab_obrigacoes"]'); await c.esperar(900); await c.clicar('[onclick="marcarEntregue(1)"]'); await c.esperar(1800); },
      fala: 'Em Obrigações Acessórias, marque cada entrega feita no mês.' },
    { acao: async c => { await c.cartao('Dica', 'Simulação de impostos', 'No Simples Nacional, o imposto sai do PGDAS-D: a simulação fica bloqueada.'); },
      fala: 'Dica. No Simples Nacional, o imposto é calculado no P G D A S, por isso a simulação fica bloqueada.', legenda: '' }
  ]
};

const { base, socios } = require('../base');
const { colaboradores } = require('../rh');
const dados = Object.assign(base(), { colaboradores_rh: colaboradores(), colaboradores_dependentes: [], socios: socios(), folha_competencias: [], folha_itens: [], folha_eventos: [], folha_rescisoes: [], folha_encargos_empresa: [], pro_labore: [], contas_pagar: [] });
module.exports = {
  arquivo: 'rh_4_pro_labore.mp4', titulo: 'Folha e RH — 4. Pró-labore dos sócios', dados,
  passos: [
    { antes: async c => { await c.ir('folha_rh.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Folha e RH · 4', 'Pró-labore dos sócios'); },
      fala: 'Nesta aula, você vai lançar o pró-labore dos sócios.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.clicar('button.aba-btn >> nth=4'); await c.esperar(1200); },
      fala: 'Abra a aba Pró-labore. Confira o mês e o ano da competência.' },
    { acao: async c => { await c.escolher('#pro_socio_select', { index: 1 }); await c.esperar(900); await c.destacar('#pro_nome', 800); await c.destacar('#pro_cpf', 800); },
      fala: 'Escolha o sócio. Nome e C P F vêm da página de Sócios.' },
    { acao: async c => { await c.page.locator('#pro_valor').fill(''); await c.digitar('#pro_valor', '5000'); await c.esperar(1200); },
      fala: 'Informe o valor bruto do mês. O sistema calcula o INSS de onze por cento e o imposto de renda.' },
    { acao: async c => { await c.clicar('[onclick="lancarProLabore()"]'); await c.esperar(1800); await c.rolar(350); await c.esperar(1500); },
      fala: 'Clique em Calcular e Registrar. O pró-labore aparece no histórico, com o INSS, o imposto e o líquido a pagar.' },
    { acao: async c => { await c.cartao('Atenção', 'Folha e RH · 4', 'Pró-labore tem INSS de 11% e não tem FGTS. Lucros distribuídos ficam na tela Distribuição de Lucros.'); },
      fala: 'Atenção. O pró-labore tem INSS de onze por cento e não tem F G T S. A divisão de lucros é feita na tela Distribuição de Lucros.', legenda: '' }
  ]
};

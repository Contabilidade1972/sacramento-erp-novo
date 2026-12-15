const { base, socios } = require('../base');
const { colaboradores } = require('../rh');
const dados = Object.assign(base(), { colaboradores_rh: colaboradores(), colaboradores_dependentes: [], socios: socios(), folha_competencias: [], folha_itens: [], folha_eventos: [], folha_rescisoes: [], folha_encargos_empresa: [], pro_labore: [], contas_pagar: [] });
module.exports = {
  arquivo: 'rh_2_folha_mensal.mp4', titulo: 'Folha e RH — 2. Folha mensal CLT', dados,
  passos: [
    { antes: async c => { await c.ir('folha_rh.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Folha e RH · 2', 'Folha de pagamento mensal (CLT)'); },
      fala: 'Nesta aula, você vai calcular a folha de pagamento do mês.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.clicar('button.aba-btn >> nth=1'); await c.esperar(1500); },
      fala: 'Abra a aba Folha C L T. A competência já vem no mês atual. Se precisar, troque o mês e o ano.' },
    { acao: async c => { await c.rolar(300); await c.esperar(800); await c.clicar('#resultadoFolhaClt button.btn-mini-fl'); await c.esperar(1000); },
      fala: 'Antes de calcular, lance os eventos do mês. Em cada funcionário, clique em Eventos.' },
    { acao: async c => { await c.escolher('#ev_tipo', 'HE50'); await c.esperar(400); await c.digitar('#ev_qtd', '6'); await c.esperar(600); },
      fala: 'Escolha o evento, por exemplo horas extras de cinquenta por cento, e informe as horas. O valor é calculado sozinho.' },
    { acao: async c => { await c.clicar('#modalEventos .btn-acao.sucesso'); await c.esperar(1200); await c.clicar('#modalEventos .topo .btn-acao'); await c.esperar(800); },
      fala: 'Clique em Adicionar e feche a janela. Faltas, adicionais e descontos são lançados do mesmo jeito.' },
    { acao: async c => { await c.rolar(-300); await c.clicar('#btnCalcFolha'); await c.esperar(2200); },
      fala: 'Agora clique em Calcular e gravar folha. O sistema aplica as tabelas de INSS, imposto de renda e F G T S de dois mil e vinte e seis.' },
    { acao: async c => { await c.rolar(380); await c.esperar(2200); },
      fala: 'Para cada funcionário, aparecem os proventos, os descontos e o líquido a pagar.' },
    { acao: async c => { await c.rolar(-380); await c.clicar('#btnFecharFolha'); await c.esperar(2200); },
      fala: 'Conferido, clique em Fechar competência. Depois de fechada, a folha não muda mais, só o administrador reabre.' },
    { acao: async c => { await c.mover('#painelGuias'); await c.page.locator('#painelGuias').scrollIntoViewIfNeeded(); await c.esperar(2000); },
      fala: 'Com a folha fechada, aparece o quadro de guias: F G T S, INSS e imposto de renda, com o vencimento de cada uma.' },
    { acao: async c => { await c.clicar('#btnGerarGuias'); await c.esperar(1800); },
      fala: 'Clique em Enviar guias ao Contas a Pagar, para não esquecer nenhum pagamento.' },
    { acao: async c => { await c.cartao('Dica', 'Folha e RH · 2', 'O botão Resumo da folha imprime a folha do mês para conferência e assinatura.'); },
      fala: 'Dica. O botão Resumo da folha imprime a folha do mês para conferência.', legenda: '' }
  ]
};

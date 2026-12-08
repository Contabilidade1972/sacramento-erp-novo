const { base, financeiro, d } = require('../base');
const dados = Object.assign(base(), financeiro());
const novos = [
  ['Manutenção do ar-condicionado', 'Clima Frio Serviços Ltda', 680, 3, '1 - Administrativo'],
  ['Compra de toner', 'Papelaria Central Ltda', 420, 5, '1 - Administrativo'],
  ['Frete das entregas', 'Transportes Rápido Ltda', 1350, 9, '3 - Operacional'],
  ['Consultoria jurídica', 'Advocacia Lima & Associados', 2200, 15, '1 - Administrativo'],
  ['Material de divulgação', 'Gráfica Expressa Ltda', 760, -2, '2 - Comercial']
];
novos.forEach((r, i) => dados.contas_pagar.push({ id: 200 + i, cliente_id: 1, descricao: r[0], fornecedor: r[1], fornecedor_nome: r[1], valor: r[2], vencimento: d(r[3]), status: 'Pendente', centro_custo: r[4], data_pagamento: null, aprovado_em: null, aprovado_por: null }));
dados.contas_pagar.forEach(t => { if (t.aprovado_em === undefined) { t.aprovado_em = null; t.aprovado_por = null; } });
module.exports = {
  arquivo: 'fin_aprovacao_pagamentos.mp4', titulo: 'Aprovação de Pagamentos', dados,
  passos: [
    { antes: async c => { await c.ir('aprovacao_pagamentos.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Aprovação de Pagamentos', 'Conferir e liberar as contas antes de pagar'); },
      fala: 'Nesta aula, você vai aprender a aprovar pagamentos antes de pagar.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(600); await c.destacar('.kpi-grid', 2200); },
      fala: 'No topo, você vê quanto está aguardando aprovação, quanto já foi aprovado, e o que vence nos próximos sete dias sem aprovação.' },
    { acao: async c => { await c.rolar(330); await c.esperar(1400); },
      fala: 'A lista mostra as contas a pagar em aberto. As vencidas aparecem em vermelho.' },
    { acao: async c => { await c.clicar('tbody .btn-aprovar'); await c.esperar(1600); },
      fala: 'Para aprovar uma conta, clique em Aprovar. Ela sai desta lista e passa para os aprovados.' },
    { acao: async c => { await c.page.locator('tbody input[type=checkbox]').nth(0).check(); await c.mover('tbody input[type=checkbox] >> nth=0'); await c.esperar(500); await c.page.locator('tbody input[type=checkbox]').nth(1).check(); await c.mover('tbody input[type=checkbox] >> nth=1'); await c.esperar(900); },
      fala: 'Para aprovar várias de uma vez, marque as caixinhas.' },
    { acao: async c => { await c.clicar('#btnAprovarSel'); await c.esperar(1600); },
      fala: 'E clique em Aprovar selecionados. A barra azul mostra quantas contas e o valor somado.' },
    { acao: async c => { await c.escolher('#filtroStatus', 'aprovado'); await c.esperar(1800); },
      fala: 'Em Situação, escolha Aprovados para ver quem aprovou e quando. O sistema registra isso sozinho.' },
    { acao: async c => { await c.mover('tbody .btn-desfazer'); await c.destacar('tbody .btn-desfazer', 1300); },
      fala: 'Se aprovou por engano, clique em Desfazer.' },
    { acao: async c => { await c.rolar(-400); await c.destacar('#filtroCentro', 1100); await c.destacar('#filtroDataInicio', 1100); },
      fala: 'Os filtros de vencimento, centro de custo e fornecedor ajudam a revisar por partes, e o botão Imprimir gera a lista para conferência.' },
    { acao: async c => { await c.cartao('Atenção', 'Aprovação de Pagamentos', 'Só o administrador da empresa aprova. Depois, pague pelo Contas a Pagar.'); },
      fala: 'Atenção. Só o administrador da empresa pode aprovar. Depois de aprovada, a conta é paga pelo Contas a Pagar.', legenda: '' }
  ]
};

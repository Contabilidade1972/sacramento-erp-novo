const { base, financeiro, d } = require('../base');
const dados = Object.assign(base(), financeiro());
// Contratos fictícios: parcelas mensais lançadas como recorrentes
function serie(tabela, ini, n, desc, quem, valor, cc, pagos, extra) {
  const hj = new Date();
  for (let i = 0; i < n; i++) {
    const x = new Date(hj.getFullYear(), hj.getMonth() + ini + i, 10); const v = x.toISOString().slice(0, 10);
    const q = i < pagos; const t = { id: dados[tabela].length + 100 + i, cliente_id: 1, descricao: desc + ' (' + (i + 1) + '/' + n + ')', valor, vencimento: v, status: q ? (tabela === 'contas_receber' ? 'Recebido' : 'Pago') : 'Pendente', centro_custo: cc, recorrente: 'Sim' };
    if (tabela === 'contas_receber') Object.assign(t, { cliente: quem, cliente_nome: quem, data_recebimento: q ? v : null }); else Object.assign(t, { fornecedor: quem, fornecedor_nome: quem, data_pagamento: q ? v : null });
    Object.assign(t, extra || {}); dados[tabela].push(t);
  }
}
serie('contas_receber', -5, 12, 'Manutenção mensal de sistemas', 'Loja Bom Preço Ltda', 1800, '2 - Comercial', 5);
serie('contas_receber', -3, 12, 'Suporte técnico mensal', 'Distribuidora Horizonte S.A.', 2400, '2 - Comercial', 2);
serie('contas_receber', -14, 12, 'Licença de software', 'Mercado Central Ltda', 950, '2 - Comercial', 12);
serie('contas_pagar', -4, 24, 'Aluguel da sala comercial', 'Imobiliária Central Ltda', 3200, '1 - Administrativo', 4);
serie('contas_pagar', -2, 12, 'Plano de internet empresarial', 'Telecom Brasil S.A.', 290, '1 - Administrativo', 2);
module.exports = {
  arquivo: 'fin_contratos_recorrentes.mp4', titulo: 'Contratos & Recorrências', dados,
  passos: [
    { antes: async c => { await c.ir('contratos_recorrentes.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Contratos & Recorrências', 'Mensalidades, assinaturas e despesas fixas num só lugar'); },
      fala: 'Nesta aula, você vai acompanhar os contratos recorrentes da empresa.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(600); await c.destacar('.kpi-grid', 2200); },
      fala: 'No topo, você vê quantos contratos estão em vigor, quanto entra e quanto sai todo mês, e o que está vencido.' },
    { acao: async c => { await c.destacar('.dica', 2400); },
      fala: 'Cada contrato nasce de um lançamento recorrente. No Contas a Receber ou a Pagar, marque Recorrente, Sim, e informe o número de meses.' },
    { acao: async c => { await c.rolar(330); await c.esperar(1500); },
      fala: 'Aqui estão os contratos de receita, com o dia do vencimento, a vigência, as parcelas recebidas e o valor mensal.' },
    { acao: async c => { await c.clicar('button.lnk'); await c.esperar(1800); },
      fala: 'Clique em Ver parcelas para conferir mês a mês o que já foi recebido e o que está em aberto.' },
    { acao: async c => { await c.escolher('#filtroStatus', 'encerrado'); await c.esperar(1300); await c.escolher('#filtroStatus', 'todos'); },
      fala: 'Use o filtro de situação para ver só os contratos em vigor, os com parcela vencida, ou os já encerrados.' },
    { acao: async c => { await c.clicar('[data-t="pagar"]'); await c.esperar(1500); },
      fala: 'Na aba Despesas recorrentes, ficam o aluguel, a internet e as outras contas fixas.' },
    { acao: async c => { await c.rolar(-400); await c.mover('#btnNovoReceita'); await c.destacar('#btnNovoReceita', 1200); await c.destacar('#btnNovoDespesa', 1200); },
      fala: 'Para criar um contrato novo, use estes botões. O lançamento já abre marcado como recorrente.' },
    { acao: async c => { await c.mover('#btnImprimir'); await c.destacar('#btnImprimir', 1200); },
      fala: 'E o botão Imprimir gera o relatório dos contratos no padrão do sistema.' },
    { acao: async c => { await c.cartao('Dica', 'Contratos & Recorrências', 'Para receber, pagar ou cancelar uma parcela, use o Contas a Receber ou a Pagar.'); },
      fala: 'Dica. Para receber, pagar ou cancelar uma parcela, use o Contas a Receber ou o Contas a Pagar.', legenda: '' }
  ]
};

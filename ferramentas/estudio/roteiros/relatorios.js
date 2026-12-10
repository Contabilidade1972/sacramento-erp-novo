const { base, financeiro } = require('../base');
const dados = Object.assign(base(), financeiro());
dados.parceiros = [{ id: 1, cliente_id: 1, tipo_cadastro: 'Cliente', nome: 'Loja Bom Preço Ltda', cnpj_cpf: '11.222.333/0001-81', cidade_uf: 'Belo Horizonte - MG' }];
module.exports = {
  arquivo: 'fin_relatorios.mp4', titulo: 'Central de Relatórios', dados,
  passos: [
    { antes: async c => { await c.ir('relatorios.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Central de Relatórios', 'Os relatórios oficiais do financeiro num só lugar'); },
      fala: 'Nesta aula, você vai aprender a tirar relatórios na Central de Relatórios.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(600); await c.escolher('#filtroTipo', 'pagar'); await c.esperar(700); },
      fala: 'Em relatório, escolha o que quer ver. Por exemplo, contas a pagar.' },
    { acao: async c => { await c.escolher('#filtroStatus', 'aberto'); await c.esperar(800); },
      fala: 'Em situação, escolha só as abertas, só as concluídas, ou todas.' },
    { acao: async c => { await c.destacar('#filtroDataInicio', 1500); await c.destacar('#filtroDataFim', 1500); await c.mover('#filtroDataFim'); },
      fala: 'Defina o período de vencimento.' },
    { acao: async c => { await c.rolar(350); await c.esperar(1300); },
      fala: 'A tabela mostra os títulos e o total no final.' },
    { acao: async c => { await c.rolar(-800); await c.escolher('#filtroTipo', 'receber'); await c.escolher('#filtroStatus', 'todos'); await c.esperar(900); },
      fala: 'Troque para contas a receber, transferências, extrato, parceiros ou sócios, conforme a necessidade.' },
    { acao: async c => { await c.digitar('#filtroBusca', 'Horizonte'); await c.esperar(900); },
      fala: 'A busca filtra por nome ou descrição.' },
    { acao: async c => { await c.mover('[onclick="executarImpressao()"]'); await c.destacar('[onclick="executarImpressao()"]', 1800); },
      fala: 'Clique em Imprimir Relatório Oficial. Ele sai com o cabeçalho da empresa, pronto para salvar em P D F ou imprimir.' },
    { acao: async c => { await c.cartao('Dica', 'Central de Relatórios', 'Os filtros escolhidos vão para o papel: confira antes de imprimir.'); },
      fala: 'Dica. O relatório impresso respeita os filtros escolhidos. Confira o período antes de imprimir.', legenda: '' }
  ]
};

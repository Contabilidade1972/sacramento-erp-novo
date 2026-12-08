const { base } = require('../base');
const dados = base();
dados.centros_custo = [
  { id: 1, cliente_id: 1, codigo: '1', nome: 'Administrativo', descricao: 'Despesas gerais do escritório', status: 'Ativo' },
  { id: 2, cliente_id: 1, codigo: '2', nome: 'Comercial', descricao: 'Vendas e atendimento a clientes', status: 'Ativo' },
  { id: 3, cliente_id: 1, codigo: '3', nome: 'Operacional', descricao: 'Prestação dos serviços', status: 'Ativo' }
];
dados.contas_pagar = [{ id: 1, cliente_id: 1, centro_custo: 'Administrativo', valor: 350, status: 'Pago' }];
module.exports = {
  arquivo: 'cad_centros_custo.mp4', titulo: 'Centros de Custo', dados,
  passos: [
    { antes: async c => { await c.ir('centros_custo.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Centros de Custo', 'Como organizar as despesas e receitas por área da empresa'); },
      fala: 'Nesta aula, você vai aprender a usar os centros de custo.', legenda: '' },
    { fala: 'Centro de custo é a área da empresa que gasta ou recebe, como administrativo, comercial ou operacional.', legenda: '', acao: async c => { await c.esperar(1500); } },
    { acao: async c => { await c.cartao(); await c.esperar(600); await c.destacar('.kpi-grid, .cards, .stats, .resumo', 2500).catch(()=>{}); },
      fala: 'No alto da tela, você vê quantos centros estão cadastrados, quantos estão ativos e quantos já foram usados em lançamentos.' },
    { acao: async c => { await c.destacar('#filtroBusca', 2000); await c.mover('#filtroBusca'); },
      fala: 'Abaixo fica a lista, com a busca por código ou nome e o filtro de situação.' },
    { acao: async c => { await c.clicar('button[onclick="novoCentro()"]'); },
      fala: 'Para criar um centro novo, clique em Novo Centro de Custo.' },
    { acao: async c => { await c.destacar('#codigo', 2200); },
      fala: 'O código é preenchido sozinho, na sequência dos que já existem. Você pode trocar, se quiser.' },
    { acao: async c => { await c.digitar('#nome', 'Pesquisa e Desenvolvimento'); },
      fala: 'Digite o nome do centro de custo.' },
    { acao: async c => { await c.digitar('#descricao', 'Gastos com projetos de inovação'); },
      fala: 'Se quiser, descreva para que ele serve. Isso ajuda quem for lançar depois.' },
    { acao: async c => { await c.clicar('#btnSalvar'); await c.esperar(900); },
      fala: 'Clique em Salvar Centro de Custo. Ele já aparece na lista e pode ser usado em contas a pagar e a receber.' },
    { acao: async c => { await c.digitar('#filtroBusca', 'Pesquisa'); await c.esperar(800); },
      fala: 'Para achar um centro, digite parte do nome na busca.' },
    { acao: async c => { await c.digitar('#filtroBusca', ''); await c.mover('button[title="Editar"]'); },
      fala: 'Em cada linha, o lápis serve para editar.' },
    { acao: async c => { await c.mover('button[title="Inativar"]'); },
      fala: 'Este botão inativa o centro. Ele some dos lançamentos novos, mas o histórico continua guardado.' },
    { acao: async c => { await c.mover('button[title="Excluir"]'); },
      fala: 'A lixeira exclui. Prefira inativar quando o centro já tiver lançamentos.' },
    { acao: async c => { await c.mover('button[onclick="executarImpressao()"]'); await c.destacar('button[onclick="executarImpressao()"]', 2000); },
      fala: 'Para ter a lista no papel ou em P D F, clique em Imprimir Relatório.' },
    { acao: async c => { await c.cartao('Pronto', 'Centros de Custo', 'Use os centros nas contas a pagar e a receber para ver os gastos por área nos relatórios.'); },
      fala: 'Pronto. Agora, ao lançar contas, escolha o centro de custo, e os relatórios mostram quanto cada área gastou e recebeu.', legenda: '' }
  ]
};

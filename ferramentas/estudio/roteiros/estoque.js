const { base, financeiro } = require('../base');
const dados = Object.assign(base(), financeiro());
dados.produtos = [
  ['PRD-001', 'Café torrado e moído 500 g', 'Produto para Revenda', 'UN', 14.9, 22.5, 120], ['PRD-002', 'Açúcar cristal 1 kg', 'Produto para Revenda', 'UN', 4.2, 6.9, 200],
  ['PRD-003', 'Embalagem plástica 5 L', 'Insumo / Matéria-Prima', 'UN', 1.85, 0, 1500], ['PRD-004', 'Instalação de rede (hora técnica)', 'Serviço Prestado', 'HR', 0, 180, 0]
].map((r, i) => ({ id: i + 1, cliente_id: 1, codigo: r[0], descricao: r[1], tipo: r[2], unidade: r[3], preco_custo: r[4], preco_venda: r[5], estoque: r[6], centro_custo: '2 - Comercial' }));
module.exports = {
  arquivo: 'cad_estoque.mp4', titulo: 'Inventário e estoque', dados,
  passos: [
    { antes: async c => { await c.ir('estoque.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Inventário e estoque', 'Saldo dos produtos e serviços'); },
      fala: 'Nesta aula, você vai conferir o saldo do estoque.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(500); await c.rolar(200); await c.esperar(1800); },
      fala: 'A lista mostra cada item, com custo, preço de venda e saldo em estoque.' },
    { acao: async c => { await c.rolar(-200); await c.escolher('#filtroTipo', 'fisico'); await c.esperar(1500); },
      fala: 'Filtre só os produtos físicos, ou só os serviços.' },
    { acao: async c => { await c.digitar('#filtroBusca', 'açúcar'); await c.esperar(1300); },
      fala: 'Busque pelo código ou pela descrição.' },
    { acao: async c => { await c.mover('[onclick="imprimirEstoque()"]'); await c.destacar('[onclick="imprimirEstoque()"]', 1500); },
      fala: 'Imprima a lista para a contagem física do inventário, com espaço para assinatura.' },
    { acao: async c => { await c.cartao('Dica', 'Inventário e estoque', 'Para cadastrar ou corrigir um item, use a tela Produtos e Serviços.'); },
      fala: 'Dica. Para cadastrar ou corrigir um item, use a tela Produtos e Serviços.', legenda: '' }
  ]
};

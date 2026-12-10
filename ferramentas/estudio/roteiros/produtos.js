const { base, financeiro } = require('../base');
const dados = Object.assign(base(), financeiro());
dados.produtos = [
  { id: 1, cliente_id: 1, codigo: 'PRD-001', codigo_barras: '7891000315507', descricao: 'Café torrado e moído 500 g', tipo: 'Produto para Revenda', unidade: 'UN', preco_custo: 14.9, preco_venda: 22.5, estoque: 120, centro_custo: '2 - Comercial', ncm: '09012100', origem_merc: '0' },
  { id: 2, cliente_id: 1, codigo: 'PRD-002', codigo_barras: null, descricao: 'Instalação de rede (hora técnica)', tipo: 'Serviço Prestado', unidade: 'HR', preco_custo: 0, preco_venda: 180, estoque: 0, centro_custo: '3 - Operacional', nbs: '115022000', item_lc116: '14.01' }
];
module.exports = {
  arquivo: 'cad_produtos.mp4', titulo: 'Produtos, insumos e serviços', dados,
  passos: [
    { antes: async c => { await c.ir('produtos.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Produtos e serviços', 'Cadastro com código de barras, preços, estoque e dados fiscais'); },
      fala: 'Nesta aula, você vai cadastrar um produto, com código de barras, preços, estoque e dados fiscais.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.destacar('#codigo', 1200); },
      fala: 'O código interno é criado sozinho, na sequência.' },
    { acao: async c => { await c.digitar('#codigo_barras', '7896005800010'); await c.page.locator('#codigo_barras').blur(); await c.esperar(800); },
      fala: 'Se o produto tem código de barras na embalagem, bipe com o leitor ou digite. O sistema confere se o número é válido.' },
    { acao: async c => { await c.mover('[onclick="gerarCodigoBarrasInterno()"]'); await c.destacar('[onclick="gerarCodigoBarrasInterno()"]', 1500); },
      fala: 'Se não tem, deixe vazio, ou use este botão para gerar um código interno, só para etiqueta. Ele não vale como código de barras na nota fiscal.' },
    { acao: async c => { await c.digitar('#descricao', 'Açúcar cristal 1 kg'); await c.escolher('#tipo', 'Produto para Revenda'); },
      fala: 'Escreva a descrição e escolha o tipo: revenda, insumo, produto fabricado ou serviço.' },
    { acao: async c => { await c.digitar('#preco_custo', '4.20'); await c.digitar('#preco_venda', '6.90'); await c.digitar('#estoque', '200'); },
      fala: 'Informe o preço de custo, o preço de venda e o estoque atual.' },
    { acao: async c => { await c.escolher('#centro_custo', { index: 2 }); await c.rolar(300); await c.digitar('#ncm', '17019900'); },
      fala: 'Escolha o centro de custo. Nos dados fiscais, informe o N C M, de oito dígitos. A contabilidade ajuda com esses códigos.' },
    { acao: async c => { await c.mover('#btnSalvar'); await c.page.locator('#btnSalvar').scrollIntoViewIfNeeded(); await c.clicar('#btnSalvar'); await c.esperar(1800); },
      fala: 'Clique em Salvar Item.' },
    { acao: async c => { await c.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await c.esperar(2000); },
      fala: 'Os itens aparecem na lista, com a etiqueta do código de barras pronta para imprimir.' },
    { acao: async c => { await c.cartao('Dica', 'Produtos e serviços', 'No relatório, filtre por tipo e imprima a lista com preços e estoque.'); },
      fala: 'Dica. No relatório, você filtra por tipo e imprime a lista com preços e estoque.', legenda: '' }
  ]
};

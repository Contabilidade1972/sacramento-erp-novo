const { base, d } = require('../base');
const C = require('../contabil');
const dados = Object.assign(base(), C.escrituracao());
module.exports = {
  arquivo: 'cont_escrituracao_3_dre_balanco.mp4', titulo: 'Escrituração: DRE e Balanço', dados, rpcs: C.rpcs(),
  passos: [
    { antes: async c => { await c.ir('contabilidade.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Escrituração Contábil (3)', 'DRE e Balanço Patrimonial'); },
      fala: 'Nesta aula, você vai aprender a ler a D R E e o balanço patrimonial da empresa.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.clicar("[onclick=\"mudarAba('dre')\"]"); await c.esperar(800); },
      fala: 'A D R E responde a pergunta: a empresa teve lucro ou prejuízo? Abra a aba D R E.' },
    { acao: async c => { await c.clicar("[onclick=\"periodoDre('ano')\"]"); await c.esperar(500); },
      fala: 'Escolha o período. Os atalhos trazem o mês ou o ano todo.' },
    { acao: async c => { await c.clicar("[onclick=\"gerarDre()\"]"); await c.esperar(1300); await c.rolar(350); await c.esperar(1500); },
      fala: 'Clique em Gerar D R E. Começa pela receita, tira os impostos, os custos e as despesas, e mostra o resultado.' },
    { acao: async c => { await c.esperar(1200); },
      fala: 'Resultado positivo é lucro. Negativo é prejuízo.' },
    { acao: async c => { await c.rolar(-900); await c.clicar("[onclick=\"mudarAba('bp')\"]"); await c.esperar(800); },
      fala: 'O balanço patrimonial mostra o que a empresa tem e o que ela deve numa data. Abra a aba Balanço.' },
    { acao: async c => { await c.clicar("[onclick=\"gerarBp()\"]"); await c.esperar(1300); await c.rolar(350); await c.esperar(1500); },
      fala: 'Clique em Gerar balanço. De um lado, o ativo: dinheiro, clientes, bens. Do outro, o passivo e o patrimônio líquido.' },
    { acao: async c => { await c.esperar(1200); },
      fala: 'Os dois lados sempre fecham com o mesmo valor. O lucro do período aparece dentro do patrimônio líquido.' },
    { acao: async c => { await c.rolar(-900); await c.mover("[onclick=\"imprimirBp()\"]"); await c.destacar("[onclick=\"imprimirBp()\"]", 1600); },
      fala: 'A D R E e o balanço podem ser impressos para bancos, sócios e licitações.' },
    { acao: async c => { await c.cartao('Próxima aula', 'Escrituração Contábil (4)', 'Fechamento do mês.'); },
      fala: 'Na próxima aula, você vai ver como a contabilidade fecha o mês.', legenda: '' }
  ]
};

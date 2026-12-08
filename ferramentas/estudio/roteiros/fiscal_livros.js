const { base } = require('../base');
const F = require('../fiscal');
const dados = Object.assign(base(), { fiscal_notas: F.notas() });
module.exports = {
  arquivo: 'fis_livros_fiscais.mp4', titulo: 'Livros Fiscais', dados, rpcs: F.rpcs(),
  passos: [
    { antes: async c => { await c.ir('fiscal_livros.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Livros Fiscais', 'Registro de saídas e entradas a partir das notas'); },
      fala: 'Nesta aula, você vai conhecer os livros fiscais.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(700); },
      fala: 'Os livros são montados sozinhos a partir das notas importadas. Não é preciso digitar nada.' },
    { acao: async c => { const m = new Date(); m.setDate(0); const mes = m.toISOString().slice(0, 7); await c.mover('#fDe'); await c.page.locator('#fDe').fill(mes); await c.page.locator('#fAte').fill(mes); await c.page.locator('#fAte').dispatchEvent('change'); await c.esperar(1200); },
      fala: 'Escolha o período, de um mês até outro.' },
    { acao: async c => { await c.clicar("[onclick=\"mudarAba('saidas')\"]"); await c.rolar(250); await c.esperar(1400); },
      fala: 'O registro de saídas lista as notas de venda e de serviços prestados, com os valores e os impostos.' },
    { acao: async c => { await c.rolar(-500); await c.clicar("[onclick=\"mudarAba('entradas')\"]"); await c.esperar(1200); },
      fala: 'O registro de entradas lista as compras.' },
    { acao: async c => { await c.clicar("[onclick=\"mudarAba('cfop')\"]"); await c.esperar(1200); },
      fala: 'O resumo por C F O P agrupa as operações pelo código fiscal.' },
    { acao: async c => { await c.clicar("[onclick=\"mudarAba('mensal')\"]"); await c.esperar(1200); },
      fala: 'E o resumo mensal mostra o total de cada mês.' },
    { acao: async c => { await c.mover('[onclick="imprimirAba()"]'); await c.destacar('[onclick="imprimirAba()"]', 1500); await c.destacar('[onclick="exportarCsv()"]', 1500); },
      fala: 'Imprima a aba aberta ou exporte para o Excel.' },
    { acao: async c => { await c.cartao('Dica', 'Livros Fiscais', 'Notas canceladas ficam fora; marque a opção para conferi-las.'); },
      fala: 'Dica. As notas canceladas ficam fora dos livros. Marque a opção de mostrar canceladas para conferir.', legenda: '' }
  ]
};

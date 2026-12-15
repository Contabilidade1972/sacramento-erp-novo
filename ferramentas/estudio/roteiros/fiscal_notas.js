const { base } = require('../base');
const F = require('../fiscal');
const dados = Object.assign(base(), { fiscal_notas: F.notas().slice(2) });
module.exports = {
  arquivo: 'fis_notas_xml.mp4', titulo: 'Notas Fiscais (XML)', dados, rpcs: F.rpcs(),
  passos: [
    { antes: async c => { await c.ir('fiscal_notas.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Notas Fiscais (XML)', 'Importe as notas de venda e de compra pelo arquivo XML'); },
      fala: 'Nesta aula, você vai aprender a importar as notas fiscais pelo arquivo X M L.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(700); },
      fala: 'O X M L é o arquivo oficial da nota. Com ele, o sistema lê tudo sozinho, sem digitar nada.' },
    { acao: async c => { await c.clicar("[onclick=\"mudarAba('imp')\"]"); await c.esperar(600); await c.mover('#arqXml'); await c.page.locator('#arqXml').setInputFiles(['arquivos/NFSe 101 - Loja Bom Preco.xml', 'arquivos/NFSe 102 - Distribuidora Horizonte.xml', 'arquivos/NFe 4321 - Papelaria Central.xml']); await c.esperar(1500); },
      fala: 'Na aba Importar X M L, escolha os arquivos. Pode selecionar vários de uma vez.' },
    { acao: async c => { await c.rolar(350); await c.esperar(1800); },
      fala: 'Aparece a prévia. O sistema compara o C N P J e separa sozinho o que é venda, a saída, e o que é compra, a entrada.' },
    { acao: async c => { await c.clicar('#btnImportar'); await c.esperar(1600); },
      fala: 'Confira e clique em Importar notas selecionadas. Notas repetidas são ignoradas, então não há risco de duplicar.' },
    { acao: async c => { await c.rolar(-800); await c.clicar("[onclick=\"mudarAba('notas')\"]"); await c.esperar(1200); },
      fala: 'Na aba Notas, ficam todas as notas importadas, com número, data, cliente ou fornecedor e valor.' },
    { acao: async c => { await c.clicar("[onclick=\"mudarAba('res')\"]"); await c.esperar(1300); },
      fala: 'O Resumo mensal soma as vendas e as compras de cada mês. É a base da apuração do imposto.' },
    { acao: async c => { await c.clicar("[onclick=\"mudarAba('ibs')\"]"); await c.esperar(1300); },
      fala: 'E a aba Apuração I B S e C B S já mostra os novos impostos da reforma tributária destacados nas notas.' },
    { acao: async c => { await c.cartao('Dica', 'Notas Fiscais (XML)', 'Peça os XML aos fornecedores e baixe os da prefeitura e da SEFAZ todo mês.'); },
      fala: 'Dica. Todo mês, baixe os X M L das notas de venda e peça os das compras aos fornecedores.', legenda: '' }
  ]
};

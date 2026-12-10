const { base, d } = require('../base');
const C = require('../contabil');
const F = require('../fiscal');
const dados = Object.assign(base(), C.escrituracao(), { fiscal_notas: F.notas(), exportacao_depara: [] });
module.exports = {
  arquivo: 'cont_exportacao_contabil.mp4', titulo: 'Exportação contábil', dados, rpcs: Object.assign({}, C.rpcs(), F.rpcs(), { contab_fin_itens: [] }),
  passos: [
    { antes: async c => { await c.ir('exportar_contabil.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Exportação contábil', 'Leve notas, baixas e lançamentos para outro sistema contábil'); },
      fala: 'Nesta aula, você vai aprender a exportar os dados para outro sistema de contabilidade.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(700); },
      fala: 'Quando a contabilidade usa outro programa, esta tela gera o arquivo de importação com tudo o que foi feito aqui.' },
    { acao: async c => { await c.mover('#fIni'); await c.page.locator('#fIni').fill(d(-60)); await c.page.locator('#fFim').fill(d(0)); await c.destacar('#fIni', 1000); await c.destacar('#fFim', 1000); },
      fala: 'Escolha o período.' },
    { acao: async c => { await c.destacar('#oNotas', 1300); await c.destacar('#oBaixas', 1300); await c.mover('#oLotes'); await c.page.locator('#oLotes').check(); await c.destacar('#oLotes', 1300); },
      fala: 'Marque o que vai no arquivo: as notas fiscais, as baixas de pagamentos e recebimentos, e os lançamentos contábeis.' },
    { acao: async c => { await c.clicar("[onclick=\"mudarAba('depara')\"]"); await c.esperar(1200); },
      fala: 'Na aba De-para, cada banco, cliente, fornecedor e categoria é ligado à conta do outro sistema. Isso é feito uma vez só.' },
    { acao: async c => { await c.clicar("[onclick=\"mudarAba('gerar')\"]"); await c.clicar('#btnMontar'); await c.esperar(2000); await c.rolar(350); await c.esperar(1500); },
      fala: 'Volte para Gerar arquivo e clique em Montar e conferir o arquivo. O sistema confere tudo antes e mostra o que falta ligar.' },
    { acao: async c => { await c.esperar(1200); },
      fala: 'Os erros mostram o que ainda falta ligar no de-para. Corrija, monte de novo e, sem pendências, baixe o arquivo para importar no outro sistema.' },
    { acao: async c => { await c.clicar("[onclick=\"mudarAba('ajuda')\"]"); await c.esperar(1300); },
      fala: 'A aba Como funciona explica o leiaute do arquivo e cada campo.' },
    { acao: async c => { await c.cartao('Dica', 'Exportação contábil', 'Faça o de-para completo uma vez: os próximos meses saem sem ajuste.'); },
      fala: 'Dica. Faça o de-para completo uma vez. Nos meses seguintes, o arquivo sai sem nenhum ajuste.', legenda: '' }
  ]
};

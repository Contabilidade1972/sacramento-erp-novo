const { base, d } = require('../base');
const dados = base();
const comp = d(-30).slice(0, 7), comp2 = d(-60).slice(0, 7);
dados.documentos_contabeis = [
  { id: 1, cliente_id: 1, origem_cliente_id: 1, sentido: 'cliente_para_contabilidade', competencia: comp2, tipo: 'Extrato bancário', descricao: 'Extrato Banco do Brasil', arquivo_nome: 'extrato-bb.pdf', arquivo_path: '1/x.pdf', status: 'contabilizado', enviado_por: 'ana.souza@empresaexemplo.com.br', criado_em: d(-50) + 'T09:00:00Z' },
  { id: 2, cliente_id: 1, origem_cliente_id: 1, sentido: 'cliente_para_contabilidade', competencia: comp, tipo: 'Notas fiscais de entrada (compras)', descricao: 'Notas de compra do mês', arquivo_nome: 'notas-compras.zip', arquivo_path: '1/y.zip', status: 'pendente_correcao', observacoes: 'Faltou a nota da papelaria do dia 12.', enviado_por: 'ana.souza@empresaexemplo.com.br', criado_em: d(-20) + 'T09:00:00Z' },
  { id: 3, cliente_id: 1, origem_cliente_id: 2, sentido: 'contabilidade_para_cliente', competencia: comp, tipo: 'Guia de imposto (DAS)', descricao: 'DAS do mês', arquivo_nome: 'das.pdf', arquivo_path: '1/z.pdf', status: 'enviado', enviado_por: 'contadora@contabilidademodelo.com.br', criado_em: d(-10) + 'T09:00:00Z' }
];
module.exports = {
  arquivo: 'cont_documentos_contabeis.mp4', titulo: 'Documentos Contábeis', dados,
  passos: [
    { antes: async c => { await c.ir('documentos_contabeis.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Documentos Contábeis', 'Envie extratos, notas e comprovantes à contabilidade'); },
      fala: 'Nesta aula, você vai aprender a trocar documentos com a sua contabilidade.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(600); },
      fala: 'Tudo o que a contabilidade precisa no mês, como extratos, notas e comprovantes, você envia por aqui. Nada de e-mail ou WhatsApp.' },
    { acao: async c => { await c.mover('#envCompetencia'); await c.destacar('#envCompetencia', 1500); },
      fala: 'Primeiro, confira a competência, que é o mês a que os documentos se referem.' },
    { acao: async c => { await c.escolher('#envTipo', 'Extrato bancário'); },
      fala: 'Escolha o tipo de documento.' },
    { acao: async c => { await c.digitar('#envDescricao', 'Extrato do Banco do Brasil'); },
      fala: 'Se quiser, escreva uma descrição.' },
    { acao: async c => { await c.mover('#envArquivos'); await c.page.locator('#envArquivos').setInputFiles('arquivos/Extrato Banco do Brasil - novembro.pdf'); await c.destacar('#envArquivos', 1500); },
      fala: 'Clique em escolher arquivos e selecione o documento no seu computador. Dá para enviar vários de uma vez.' },
    { acao: async c => { await c.clicar('#btnEnviar'); await c.esperar(1500); },
      fala: 'Clique em Enviar. O documento entra na lista como aguardando a contabilidade.' },
    { acao: async c => { await c.rolar(450); await c.esperar(1200); },
      fala: 'Na lista, cada documento mostra a situação. Recebido, contabilizado, ou pendente de correção.' },
    { acao: async c => { await c.clicar("[onclick=\"setChip('correcao')\"]"); await c.esperar(900); },
      fala: 'Quando a contabilidade devolve algo para correção, ele aparece aqui, com a explicação do que falta.' },
    { acao: async c => { await c.clicar("[onclick=\"setChip('todos')\"]"); await c.escolher('#fSentido', 'contabilidade_para_cliente'); await c.esperar(900); },
      fala: 'Em sentido, você vê também o que a contabilidade mandou para você, como as guias de imposto.' },
    { acao: async c => { await c.escolher('#fSentido', 'todos'); await c.mover('[onclick="executarImpressao()"]'); await c.destacar('[onclick="executarImpressao()"]', 1600); },
      fala: 'Imprimir Relação gera a lista de tudo o que foi enviado e recebido.' },
    { acao: async c => { await c.cartao('Dica', 'Documentos Contábeis', 'Envie os documentos do mês até o dia 5 do mês seguinte.'); },
      fala: 'Dica. Envie os documentos do mês até o dia cinco do mês seguinte, para a contabilidade fechar tudo no prazo.', legenda: '' }
  ]
};

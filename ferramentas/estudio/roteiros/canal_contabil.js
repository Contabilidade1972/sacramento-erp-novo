const { base, d } = require('../base');
const dados = base();
dados.canal_conversas = [
  { id: 1, empresa_cliente_id: 1, contador_cliente_id: 2, tipo: 'solicitacao', assunto: 'Enviar notas de compra de novembro', status: 'aberta', prazo: d(3), criado_por_lado: 'contabilidade', atualizado_em: d(-1) + 'T15:00:00Z', criado_em: d(-2) + 'T10:00:00Z' },
  { id: 2, empresa_cliente_id: 1, contador_cliente_id: 2, tipo: 'conversa', assunto: 'Dúvida sobre o pró-labore', status: 'encerrada', criado_por_lado: 'empresa', atualizado_em: d(-15) + 'T11:00:00Z', criado_em: d(-16) + 'T10:00:00Z' }
];
dados.canal_mensagens = [
  { id: 1, conversa_id: 1, remetente_lado: 'contabilidade', remetente_nome: 'Mariana (Contabilidade Modelo)', remetente_email: 'mariana@contabilidademodelo.com.br', texto: 'Olá, Ana! Faltam as notas de compra de novembro para fecharmos o mês. Pode enviar pela tela de Documentos?', criado_em: d(-2) + 'T10:00:00Z' },
  { id: 2, conversa_id: 2, remetente_lado: 'empresa', remetente_nome: 'Ana Souza', texto: 'Podemos começar a pagar pró-labore em janeiro?', criado_em: d(-16) + 'T10:00:00Z' },
  { id: 3, conversa_id: 2, remetente_lado: 'contabilidade', remetente_nome: 'Mariana (Contabilidade Modelo)', texto: 'Sim! Vamos preparar a folha de janeiro com o pró-labore.', criado_em: d(-15) + 'T11:00:00Z' }
];
module.exports = {
  arquivo: 'cont_canal_contabil.mp4', titulo: 'Canal com a Contabilidade', dados,
  passos: [
    { antes: async c => { await c.ir('canal_contabil.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Canal com a Contabilidade', 'Converse e resolva pendências num só lugar, com tudo registrado'); },
      fala: 'Nesta aula, você vai aprender a conversar com a sua contabilidade pelo sistema.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(700); },
      fala: 'O canal guarda todas as conversas e pedidos entre a empresa e a contabilidade. Nada se perde em e-mails ou mensagens.' },
    { acao: async c => { await c.clicar("[onclick=\"setChip('solic')\"]"); await c.esperar(700); },
      fala: 'Os filtros mostram as conversas não lidas, as abertas e as solicitações, que são pedidos com prazo.' },
    { acao: async c => { await c.clicar("[onclick=\"setChip('todas')\"]"); await c.clicar('.conv'); await c.esperar(1000); },
      fala: 'Clique numa conversa para abrir. Aqui, a contabilidade está pedindo as notas de compra do mês.' },
    { acao: async c => { await c.digitar('#txtResp', 'Oi, Mariana! Acabei de enviar as notas pela tela de Documentos.'); },
      fala: 'Para responder, escreva sua mensagem na caixa de texto.' },
    { acao: async c => { await c.clicar('#btnResp'); await c.esperar(1200); },
      fala: 'E clique em Enviar. A contabilidade recebe o aviso na hora.' },
    { acao: async c => { await c.clicar('#btnNova'); await c.esperar(700); },
      fala: 'Para começar um assunto novo, clique em Nova conversa.' },
    { acao: async c => { await c.digitar('#nvAssunto', 'Compra de um computador novo'); },
      fala: 'Escreva o assunto.' },
    { acao: async c => { await c.digitar('#nvTexto', 'Vamos comprar um computador de R$ 4.500. Como devemos lançar?'); },
      fala: 'Escreva a mensagem.' },
    { acao: async c => { await c.clicar('#btnCriar'); await c.esperar(1200); },
      fala: 'Clique em Enviar. A conversa fica registrada, com data e hora.' },
    { acao: async c => { await c.mover("[onclick=\"erpAtivarAvisosCanal()\"]"); await c.destacar("[onclick=\"erpAtivarAvisosCanal()\"]", 1800); },
      fala: 'Em Ativar avisos, o sistema avisa no computador e no celular quando chegar mensagem nova.' },
    { acao: async c => { await c.cartao('Dica', 'Canal com a Contabilidade', 'Documentos vão pela tela Documentos Contábeis; o canal é para conversar e combinar.'); },
      fala: 'Dica. Arquivos e documentos vão pela tela Documentos Contábeis. O canal é para conversar e combinar.', legenda: '' }
  ]
};

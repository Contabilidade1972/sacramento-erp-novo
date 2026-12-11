const { base, d, cnpj } = require('../base');
const fs = require('fs');
// Dados fictícios: escritório "Contabilidade Modelo" com dois clientes de exemplo
const c3 = cnpj('45678912');
const dados = base();
dados.clientes_contratantes.push({ id: 3, razao_social: 'Padaria Pão Dourado Ltda', nome_fantasia: 'Padaria Pão Dourado', cnpj: c3.fmt, status: 'Ativo' });
dados.vinculos_contador.push({ id: 2, contador_cliente_id: 2, empresa_cliente_id: 3, status: 'Ativo', pode_visualizar: true, pode_trocar_documentos: true, pode_contabilizar: true });
dados.receita_monitor = [];
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF').toString('base64');
const aaaammdd = n => d(n).replace(/-/g, '');
const MSGS = {
  1: [{ isn: '1001', envio: aaaammdd(-3), assunto: 'Intimação para apresentação de documentos', origem: 'Receita Federal', relevante: true, lida: false },
      { isn: '1002', envio: aaaammdd(-12), assunto: 'Aviso de envio de declaração', origem: 'Receita Federal', relevante: false, lida: false }],
  3: [{ isn: '2001', envio: aaaammdd(-20), assunto: 'Comunicado sobre o Simples Nacional', origem: 'Receita Federal', relevante: false, lida: false }]
};
function registrar(db, id, tipo, extra) { db.receita_monitor = db.receita_monitor || []; db.receita_monitor.unshift(Object.assign({ id: db.receita_monitor.length + 1, cliente_id: id, tipo, criado_em: new Date().toISOString() }, extra)); }
module.exports = {
  arquivo: 'fis_monitor_receita.mp4', titulo: 'Monitor da Receita (Caixa Postal e Situação Fiscal)', dados,
  sessao: { usuario: { cliente_id: 2, empresa_nome: 'Contabilidade Modelo Ltda' }, email: 'paula.souza@contabilidademodelo.com.br', nome: 'Paula Contadora' },
  apis: { '/api/receita': (req, db) => {
    let b = {}; try { b = JSON.parse(req.postData() || '{}'); } catch (e) {}
    const id = b.empresa_id;
    if (b.operacao === 'caixa_lista') {
      const l = (MSGS[id] || []).filter(m => b.status !== 2 || !m.lida);
      registrar(db, id, 'caixa', { dados: { resumo: { status: b.status, total: l.length, naoLidas: l.filter(m => !m.lida).length, relevantes: l.filter(m => m.relevante).length } } });
      return { ok: true, lista: l };
    }
    if (b.operacao === 'caixa_ler') {
      const m = (MSGS[id] || []).find(x => x.isn === b.isn); if (m) m.lida = true;
      return { ok: true, mensagem: { assunto: m.assunto, envio: m.envio, controle: '2026/' + m.isn, corpo: 'Prezado contribuinte,\n\nFica intimado a apresentar, no prazo de 20 (vinte) dias, os documentos indicados no termo anexo.\n\n(Mensagem de exemplo para a vídeo-aula.)' } };
    }
    if (b.operacao === 'sitfis') { registrar(db, id, 'sitfis', { dados: {}, pdf: PDF, tem_pdf: PDF }); return { ok: true, pdf: PDF }; }
    return { ok: true };
  } },
  passos: [
    { antes: async c => { await c.ir('receita_monitor.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Monitor da Receita', 'Caixa Postal do e-CAC e Situação Fiscal de todos os clientes'); },
      fala: 'Nesta aula, a contabilidade vai acompanhar a Caixa Postal do e-CAC e a Situação Fiscal de todos os clientes, numa tela só.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.destacar('#tbCli', 2000); await c.esperar(1500); },
      fala: 'Aqui aparecem os clientes do escritório que têm CNPJ. A consulta usa o Integra Contador e a autorização que cada cliente deu no e-CAC.' },
    { acao: async c => { await c.clicar('#btnTodos'); await c.esperar(2600); },
      fala: 'Clique em Verificar Caixa Postal de todos. O sistema confere as mensagens não lidas de cada cliente, sem dar ciência de nada.' },
    { acao: async c => { await c.destacar('#tbCli', 1800); await c.esperar(1400); },
      fala: 'Na coluna Caixa Postal, você vê quantas mensagens não lidas cada cliente tem. As relevantes aparecem em vermelho.' },
    { acao: async c => { await c.clicar('#tbCli tr:nth-child(2) button.cinza'); await c.esperar(2200); await c.page.locator('#boxMsgs').scrollIntoViewIfNeeded(); await c.esperar(800); },
      fala: 'Para ver as mensagens de um cliente, clique em Caixa Postal. Listar também não dá ciência.' },
    { acao: async c => { await c.clicar('#tbMsgs tr:first-child button'); await c.esperar(2400); await c.page.evaluate(() => { const e = document.getElementById('msgAberta'); if (e) e.scrollIntoView({ block: 'center', behavior: 'smooth' }); }); await c.esperar(1400); },
      fala: 'Atenção. Abrir uma mensagem não lida dá ciência em nome do cliente, e o prazo começa a contar. O sistema sempre pergunta antes.' },
    { acao: async c => { await c.page.evaluate(() => window.scrollTo(0, 0)); await c.esperar(500); await c.clicar('#tbCli tr:nth-child(2) button:not(.cinza)'); await c.esperar(2600); },
      fala: 'Em Situação Fiscal, o sistema pede à Receita o relatório do cliente e baixa o P D F. Ele fica guardado para abrir depois.' },
    { acao: async c => { await c.destacar('#tbCli', 1500); await c.esperar(1200); },
      fala: 'Use Imprimir para levar o resumo de todos os clientes para a sua conferência.' },
    { acao: async c => { await c.cartao('Dica', 'Monitor da Receita', 'Cada consulta é cobrada pelo Serpro do escritório. Verifique a Caixa Postal pelo menos uma vez por semana.'); },
      fala: 'Dica. Cada consulta é cobrada pelo Serpro do escritório, em centavos. Verifique a Caixa Postal pelo menos uma vez por semana.', legenda: '' }
  ]
};

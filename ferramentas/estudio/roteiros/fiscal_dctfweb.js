const { base } = require('../base');
// Dados fictícios: escritório "Contabilidade Modelo" e o cliente "Empresa Exemplo"; nada é enviado à Receita
const dados = base();
dados.dctfweb_registros = [];
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF').toString('base64');
const hoje = new Date(); const ant = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
const COMP = ant.getFullYear() + '-' + String(ant.getMonth() + 1).padStart(2, '0');
function reg(db, b, extra) { db.dctfweb_registros = db.dctfweb_registros || []; db.dctfweb_registros.unshift(Object.assign({ id: db.dctfweb_registros.length + 1, cliente_id: b.empresa_id, competencia: b.competencia, categoria: Number(b.categoria), operacao: b.operacao, ok: true, mensagens: [], criado_por: 'paula.souza@contabilidademodelo.com.br', criado_em: new Date().toISOString() }, extra || {})); }
module.exports = {
  arquivo: 'fis_dctfweb.mp4', titulo: 'DCTFWeb pelo Integra Contador', dados,
  sessao: { usuario: { cliente_id: 2, empresa_nome: 'Contabilidade Modelo Ltda' }, email: 'paula.souza@contabilidademodelo.com.br', nome: 'Paula Contadora' },
  rpcs: { contab_pode: () => true },
  apis: { '/api/dctfweb': (req, db) => {
    let b = {}; try { b = JSON.parse(req.postData() || '{}'); } catch (e) {}
    if (b.operacao === 'previa') { reg(db, b); return { ok: true, autor: 'procurador', resumo: { contribuinte: 'EMPRESA EXEMPLO COMERCIO E SERVICOS LTDA', periodo: COMP.slice(5) + COMP.slice(0, 4) }, mensagens: [] }; }
    if (b.operacao === 'guia_andamento' || b.operacao === 'guia') { reg(db, b, { pdf: PDF, tem_pdf: PDF }); return { ok: true, pdf: PDF, mensagens: [] }; }
    if (b.operacao === 'transmitir') { reg(db, b, { numero_recibo: '27.11.26.0012345-6', transmitida_em: new Date().toISOString(), pdf: PDF, tem_pdf: PDF }); return { ok: true, numero_recibo: '27.11.26.0012345-6', pdf: PDF, mensagens: [] }; }
    reg(db, b, { pdf: PDF, tem_pdf: PDF }); return { ok: true, pdf: PDF };
  } },
  passos: [
    { antes: async c => { await c.ir('fiscal_dctfweb.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'DCTFWeb', 'Conferir, transmitir e gerar o DARF sem abrir o portal da Receita'); },
      fala: 'Nesta aula, a contabilidade vai conferir, transmitir e gerar o DARF da DCTFWeb do cliente, sem abrir o portal da Receita.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.escolher('#selEmpresa', '1'); await c.page.locator('#dcMes').fill(COMP); await c.page.evaluate(() => mudouMes()); await c.mover('#dcMes'); await c.esperar(1000); },
      fala: 'Escolha a empresa, o mês e o tipo de declaração: a mensal, ou a anual do décimo terceiro.' },
    { acao: async c => { await c.clicar('#btnPrevia'); await c.esperar(2200); },
      fala: 'Primeiro, clique em Conferir declaração em andamento. A DCTFWeb é montada sozinha pela Receita, a partir do eSocial fechado.' },
    { acao: async c => { await c.clicar('#btnGuiaAnd'); await c.esperar(2200); },
      fala: 'Depois, baixe o DARF em andamento para conferir os valores antes de entregar.' },
    { acao: async c => { await c.clicar('#btnTransmitir'); await c.esperar(2400); },
      fala: 'Estando certo, clique em Transmitir. A declaração é assinada com o certificado do contador, e o recibo é baixado.' },
    { acao: async c => { await c.clicar('#btnGuia'); await c.esperar(2200); },
      fala: 'Por fim, gere o DARF da declaração entregue, para o pagamento. Ele vence no dia vinte do mês seguinte.' },
    { acao: async c => { await c.page.locator('#tbHist').scrollIntoViewIfNeeded(); await c.destacar('#tbHist', 2000); await c.esperar(1600); },
      fala: 'Tudo fica no histórico, com os P D Fs para baixar de novo: recibo, guias e a declaração completa.' },
    { acao: async c => { await c.cartao('Prazos', 'DCTFWeb', 'Mensal: último dia útil do mês seguinte. Anual do 13º: até 20 de dezembro. DARF: dia 20 do mês seguinte.'); },
      fala: 'Prazos. A mensal vai até o último dia útil do mês seguinte. A anual do décimo terceiro, até vinte de dezembro.', legenda: '' }
  ]
};

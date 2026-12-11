const { base, cnpj } = require('../base');
// Dados fictícios: escritório "Contabilidade Modelo" com um cliente de serviços no Lucro Presumido
const c3 = cnpj('56789123');
const dados = base();
dados.clientes_contratantes.push({ id: 3, razao_social: 'Estúdio Arquitetura Exemplo Ltda', nome_fantasia: 'Estúdio Arquitetura Exemplo', cnpj: c3.fmt, status: 'Ativo' });
dados.vinculos_contador.push({ id: 2, contador_cliente_id: 2, empresa_cliente_id: 3, status: 'Ativo', pode_visualizar: true, pode_trocar_documentos: true, pode_contabilizar: true });
const ent = (tri, v) => ({ ano: 2026, trimestre: tri, receitas: [{ atividade: 'servicos', valor: v }], demaisReceitas: 0, irrfRetido: 0, csllRetida: 0 });
dados.lucro_presumido_apuracoes = [1, 2, 3].map(t => ({ id: t, cliente_id: 3, periodo: '2026-T' + t, receita: 1500000, irpj: 0, csll: 0, pis: 0, cofins: 0, detalhe: { entrada: ent(t, 1500000) }, atualizado_por: 'paula.souza@contabilidademodelo.com.br', atualizado_em: '2026-0' + (t * 3 + 1 > 9 ? '9' : t * 3 + 1) + '-28T10:00:00Z' }));
dados.fiscal_notas = [];
let id = 1;
['2026-10', '2026-11', '2026-12'].forEach(m => { for (let k = 0; k < 4; k++) dados.fiscal_notas.push({ id: id++, cliente_id: 3, competencia: m, direcao: 'saida', situacao: 'autorizada', valor_total: 25000, valor_servicos: 25000, valor_produtos: 0, valor_icms: 0 }); });
module.exports = {
  arquivo: 'fis_lucro_presumido.mp4', titulo: 'Apuração do Lucro Presumido', dados,
  sessao: { usuario: { cliente_id: 2, empresa_nome: 'Contabilidade Modelo Ltda' }, email: 'paula.souza@contabilidademodelo.com.br', nome: 'Paula Contadora' },
  rpcs: { contab_pode: () => true },
  passos: [
    { antes: async c => { await c.ir('fiscal_presumido.html'); await c.escolher('#selEmpresa', '3'); await c.page.evaluate(() => trocarEmpresa()); await c.escolher('#lpAno', '2026'); await c.escolher('#lpTri', '4'); await c.page.evaluate(() => carregarPeriodo()); await c.esperar(1200); await c.cartao('Sacramento ERP · Vídeo-aula', 'Apuração do Lucro Presumido', 'IRPJ e CSLL do trimestre e PIS e Cofins de cada mês'); },
      fala: 'Nesta aula, vamos apurar o IRPJ, a CSLL, o PIS e a Cofins de uma empresa do Lucro Presumido.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(300); await c.destacar('#selEmpresa', 1600); await c.esperar(900); await c.destacar('#lpTri', 1600); await c.esperar(900); },
      fala: 'Escolha a empresa, o ano e o trimestre. Aqui, o quarto trimestre de dois mil e vinte e seis.' },
    { acao: async c => { await c.destacar('#tbRec', 2200); await c.esperar(2000); },
      fala: 'A receita vem sozinha das notas fiscais de saída. Confira a atividade de cada linha, porque ela define o percentual de presunção.' },
    { acao: async c => { await c.digitar('#lpDemais', '2.000,00'); await c.esperar(600); },
      fala: 'Informe as receitas financeiras e os ganhos de capital. Eles entram inteiros na base.' },
    { acao: async c => { await c.clicar('button[onclick="calcular()"]'); await c.esperar(1500); await c.page.locator('#memoria').scrollIntoViewIfNeeded(); await c.esperar(1200); },
      fala: 'Clique em Calcular. O sistema mostra a base de cada atividade, o imposto e o adicional do IRPJ.' },
    { acao: async c => { await c.page.evaluate(() => { const a = [...document.querySelectorAll('#memoria .aviso.azul')].pop(); if (a) a.scrollIntoView({ block: 'center', behavior: 'smooth' }); }); await c.esperar(2600); },
      fala: 'No quarto trimestre, o sistema confere o ano todo. Como a receita do ano ficou abaixo de cinco milhões, o acréscimo da lei complementar duzentos e vinte e quatro sai, e o que foi pago a mais antes é descontado.' },
    { acao: async c => { await c.page.evaluate(() => { const t = document.querySelector('#memoria table.tabela + div, #memoria .table-wrap:nth-of-type(2)'); }); await c.destacar('#memoria', 1800); await c.esperar(1600); },
      fala: 'Os DARFs saem com o código, o vencimento e a divisão em até três quotas.' },
    { acao: async c => { await c.page.locator('#boxPis').scrollIntoViewIfNeeded(); await c.esperar(400); await c.destacar('#tbPis', 2000); await c.esperar(1800); },
      fala: 'Logo abaixo, o PIS e a Cofins de cada mês, com o vencimento no dia vinte e cinco.' },
    { acao: async c => { await c.clicar('#btnSalvar'); await c.esperar(1600); },
      fala: 'Clique em Salvar apuração. Salve os trimestres em ordem, porque um trimestre usa o limite que sobrou dos anteriores.' },
    { acao: async c => { await c.cartao('Dica', 'Lucro Presumido', 'Em 2027 o PIS e a Cofins acabam e entra a CBS. O IRPJ e a CSLL continuam.'); },
      fala: 'Dica. Em dois mil e vinte e sete, o PIS e a Cofins acabam e entra a CBS. O IRPJ e a CSLL continuam iguais.', legenda: '' }
  ]
};

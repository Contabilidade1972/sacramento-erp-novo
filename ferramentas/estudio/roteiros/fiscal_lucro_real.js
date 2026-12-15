const { base, cnpj } = require('../base');
// Dados fictícios: escritório "Contabilidade Modelo" com uma indústria de exemplo no Lucro Real
const c3 = cnpj('67891234');
const dados = base();
dados.clientes_contratantes.push({ id: 3, razao_social: 'Indústria de Móveis Exemplo Ltda', nome_fantasia: 'Móveis Exemplo', cnpj: c3.fmt, status: 'Ativo' });
dados.vinculos_contador.push({ id: 2, contador_cliente_id: 2, empresa_cliente_id: 3, status: 'Ativo', pode_visualizar: true, pode_trocar_documentos: true, pode_contabilizar: true });
dados.lucro_real_apuracoes = [];
for (let m = 1; m <= 10; m++) dados.lucro_real_apuracoes.push({ id: m, cliente_id: 3, tipo: 'estimativa', periodo: '2026-' + String(m).padStart(2, '0'), irpj: 6000, csll: 3900, pis: 0, cofins: 0, detalhe: {}, atualizado_por: 'paula.souza@contabilidademodelo.com.br' });
dados.lucro_real_apuracoes.push({ id: 11, cliente_id: 3, tipo: 'trimestral', periodo: '2025-T4', irpj: 0, csll: 0, pis: 0, cofins: 0, detalhe: { resultado: { saldoPrejuizo: 180000, saldoBaseNegativa: 180000 } } });
dados.lucro_real_apuracoes.push({ id: 12, cliente_id: 3, tipo: 'piscofins', periodo: '2026-10', irpj: 0, csll: 0, pis: 0, cofins: 0, detalhe: { resultado: { saldoCredorPis: 1200, saldoCredorCofins: 5500 } } });
dados.fiscal_notas = [];
let id = 1;
for (let k = 0; k < 5; k++) dados.fiscal_notas.push({ id: id++, cliente_id: 3, competencia: '2026-11', direcao: 'saida', situacao: 'autorizada', valor_total: 100000, valor_produtos: 100000, valor_servicos: 0, valor_icms: 12000 });
for (let k = 0; k < 3; k++) dados.fiscal_notas.push({ id: id++, cliente_id: 3, competencia: '2026-11', direcao: 'entrada', situacao: 'autorizada', valor_total: 100000, valor_produtos: 100000, valor_servicos: 0, valor_icms: 12000 });
module.exports = {
  arquivo: 'fis_lucro_real.mp4', titulo: 'Apuração do Lucro Real', dados,
  sessao: { usuario: { cliente_id: 2, empresa_nome: 'Contabilidade Modelo Ltda' }, email: 'paula.souza@contabilidademodelo.com.br', nome: 'Paula Contadora' },
  rpcs: { contab_pode: () => true },
  passos: [
    { antes: async c => { await c.ir('fiscal_lucro_real.html'); await c.escolher('#selEmpresa', '3'); await c.page.evaluate(() => trocarEmpresa()); await c.escolher('#lrAno', '2026'); await c.escolher('#estMes', '11'); await c.page.evaluate(() => carregarAba()); await c.esperar(1200); await c.cartao('Sacramento ERP · Vídeo-aula', 'Apuração do Lucro Real', 'Estimativa mensal, lucro real e PIS/Cofins não cumulativos'); },
      fala: 'Nesta aula, vamos apurar os impostos de uma empresa do Lucro Real: a estimativa do mês, o lucro real e o PIS e a Cofins não cumulativos.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(300); await c.destacar('#lrObrig', 1800); await c.esperar(1500); },
      fala: 'Escolha a empresa, o ano, e diga se ela é optante ou obrigada ao Lucro Real. Isso muda o código do DARF.' },
    { acao: async c => { await c.destacar('#tbEst', 2000); await c.esperar(1600); },
      fala: 'Na aba Estimativa do mês, a receita vem das notas de saída. Aqui, a venda de móveis entra com oito por cento para o IRPJ e doze para a CSLL.' },
    { acao: async c => { await c.clicar('button[onclick="calcEst()"]'); await c.esperar(1400); await c.page.locator('#estMemoria').scrollIntoViewIfNeeded(); await c.esperar(1200); },
      fala: 'Clique em Calcular estimativa. O sistema mostra o IRPJ com o adicional, a CSLL e os DARFs.' },
    { acao: async c => { await c.page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await c.esperar(500); await c.clicar('#estUsarBal'); await c.esperar(400); await c.digitar('#balLucro', '150.000,00'); await c.clicar('button[onclick="calcEst()"]'); await c.esperar(1200); await c.page.locator('#estMemoria .aviso.amarelo').scrollIntoViewIfNeeded(); await c.esperar(1400); },
      fala: 'Se o lucro do ano até o mês estiver menor, marque Usar balancete e informe o lucro real acumulado. O sistema desconta as estimativas já pagas e suspende ou reduz a do mês.' },
    { acao: async c => { await c.page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await c.esperar(400); await c.clicar('.aba[data-aba="lr"]'); await c.esperar(1200); await c.escolher('#lrTri', '4'); await c.page.evaluate(() => carregarAba()); await c.esperar(900); await c.digitar('#lrLucro', '400.000,00'); },
      fala: 'Na aba Lucro real, escolha o trimestre e informe o resultado contábil antes dos impostos, que vem da DRE.' },
    { acao: async c => { await c.digitar('#tbAd tr:first-child .aj-d', 'Multas punitivas'); await c.digitar('#tbAd tr:first-child .aj-v', '15.000,00'); await c.digitar('#tbEx tr:first-child .aj-d', 'Dividendos recebidos'); await c.digitar('#tbEx tr:first-child .aj-v', '25.000,00'); await c.esperar(400); },
      fala: 'Lance as adições e as exclusões. O saldo de prejuízo fiscal vem da última apuração salva.' },
    { acao: async c => { await c.clicar('button[onclick="calcLr()"]'); await c.esperar(1400); await c.page.locator('#lrMemoria').scrollIntoViewIfNeeded(); await c.esperar(2000); },
      fala: 'Clique em Calcular. A compensação do prejuízo fica limitada a trinta por cento do lucro, e o novo saldo aparece para o próximo período.' },
    { acao: async c => { await c.page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await c.esperar(400); await c.clicar('.aba[data-aba="pc"]'); await c.escolher('#pcMes', '11'); await c.page.evaluate(() => carregarAba()); await c.esperar(1200); await c.destacar('#tbCred', 1800); await c.esperar(1200); },
      fala: 'Na aba PIS e Cofins, as vendas e as compras do mês vêm das notas. O ICMS sai da base, e o saldo credor do mês anterior entra sozinho.' },
    { acao: async c => { await c.clicar('button[onclick="calcPc()"]'); await c.esperar(1400); await c.page.locator('#pcMemoria').scrollIntoViewIfNeeded(); await c.esperar(1800); },
      fala: 'Clique em Calcular. Os créditos são descontados dos débitos, e o que sobrar fica de saldo credor para o mês seguinte.' },
    { acao: async c => { await c.clicar('#boxPcRes .btnSalvar'); await c.esperar(1400); },
      fala: 'Salve cada apuração. Assim, o ajuste anual soma as estimativas e o próximo mês já traz os saldos.' },
    { acao: async c => { await c.cartao('Dica', 'Lucro Real', 'O cálculo é de apoio. O LALUR e o LACS oficiais vão na ECF, e em 2027 o PIS e a Cofins viram CBS.'); },
      fala: 'Dica. O LALUR e o LACS oficiais são entregues na ECF. E em dois mil e vinte e sete, o PIS e a Cofins viram CBS.', legenda: '' }
  ]
};

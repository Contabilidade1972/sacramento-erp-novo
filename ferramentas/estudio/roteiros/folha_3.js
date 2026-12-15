const { base, socios, d } = require('../base');
const { colaboradores } = require('../rh');
const dados = Object.assign(base(), { colaboradores_rh: colaboradores(), colaboradores_dependentes: [], socios: socios(), folha_competencias: [], folha_itens: [], folha_eventos: [], folha_rescisoes: [], folha_encargos_empresa: [], pro_labore: [], contas_pagar: [] });
module.exports = {
  arquivo: 'rh_3_ferias_13_rescisao.mp4', titulo: 'Folha e RH — 3. Férias, 13º e rescisão', dados,
  passos: [
    { antes: async c => { await c.ir('folha_rh.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Folha e RH · 3', 'Férias, décimo terceiro e rescisão'); },
      fala: 'Nesta aula, você vai calcular férias, décimo terceiro e rescisão.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.clicar('button.aba-btn >> nth=2'); await c.esperar(1200); },
      fala: 'Abra a aba Férias e décimo terceiro.' },
    { acao: async c => { await c.escolher('#f13_func', { index: 2 }); await c.esperar(700); await c.destacar('#f13_sal', 900); await c.destacar('#f13_avos', 900); },
      fala: 'No décimo terceiro, escolha o funcionário. O salário e os meses trabalhados vêm do cadastro. Confira e ajuste a média de variáveis, se houver.' },
    { acao: async c => { await c.clicar('[onclick="calcular13()"]'); await c.esperar(1800); },
      fala: 'Clique em calcular. Aparecem a primeira e a segunda parcela, com INSS e imposto de renda.' },
    { acao: async c => { await c.mover('#fer_func'); await c.page.locator('#fer_func').scrollIntoViewIfNeeded(); await c.esperar(300); await c.escolher('#fer_func', { index: 1 }); await c.mover('#fer_inicio'); await c.page.locator('#fer_inicio').fill(d(20)); await c.digitar('#fer_dias', '30'); },
      fala: 'Nas férias, escolha o funcionário, a data de início e quantos dias ele vai tirar. Se vender dias, informe o abono.' },
    { acao: async c => { await c.clicar('[onclick="calcularFerias()"]'); await c.esperar(1800); },
      fala: 'Clique em calcular. O sistema soma o terço constitucional e mostra o valor a pagar até dois dias antes do início.' },
    { acao: async c => { await c.clicar('button.aba-btn >> nth=3'); await c.esperar(900); await c.escolher('#rs_func', { index: 1 }); await c.mover('#rs_data'); await c.page.locator('#rs_data').fill(d(5)); },
      fala: 'Na aba Rescisão, escolha o funcionário e a data do desligamento.' },
    { acao: async c => { await c.escolher('#rs_motivo', 'sem_justa'); await c.esperar(600); await c.escolher('#rs_aviso', { index: 1 }); await c.esperar(600); },
      fala: 'Escolha o motivo e o tipo de aviso prévio. O sistema conta os dias de aviso pelo tempo de casa.' },
    { acao: async c => { await c.clicar('[onclick="calcularRescisaoTela()"]'); await c.esperar(2000); await c.rolar(350); await c.esperar(1200); },
      fala: 'Clique em calcular. Aparecem saldo de salário, aviso, férias, décimo terceiro, a multa do F G T S e os descontos.' },
    { acao: async c => { await c.rolar(-350); await c.mover('#btnEfetivarResc'); await c.destacar('#btnEfetivarResc', 1500); },
      fala: 'Conferido com a contabilidade, clique em Efetivar. O funcionário fica desligado e sai das próximas folhas.' },
    { acao: async c => { await c.cartao('Atenção', 'Folha e RH · 3', 'São cálculos de conferência. O TRCT oficial e o eSocial são feitos pela contabilidade.'); },
      fala: 'Atenção. São cálculos de conferência. O termo oficial e o envio ao eSocial são feitos pela contabilidade.', legenda: '' }
  ]
};

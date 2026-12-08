const { base, cnpj, d } = require('../base');
const dados = Object.assign(base(), { juridico_auditorias: [], parceiros: [] });
const A = cnpj('12345678'), B = cnpj('55666777');
module.exports = {
  arquivo: 'sis_juridico.mp4', titulo: 'Jurídico — minutas de contrato e certidões', dados,
  cnpjs: {
    [A.num]: { razao_social: 'EMPRESA EXEMPLO COMERCIO E SERVICOS LTDA', cep: '30130000', logradouro: 'AVENIDA AFONSO PENA', numero: '1000', bairro: 'CENTRO', municipio: 'BELO HORIZONTE', uf: 'MG' },
    [B.num]: { razao_social: 'TRANSPORTES RAPIDO MINAS LTDA', cep: '32010000', logradouro: 'RUA DOS TRANSPORTES', numero: '250', bairro: 'INDUSTRIAL', municipio: 'CONTAGEM', uf: 'MG' }
  },
  passos: [
    { antes: async c => { await c.ir('juridico.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Jurídico', 'Minutas de contrato, certidões e controles internos'); },
      fala: 'Nesta aula, você vai gerar uma minuta de contrato e conhecer as outras abas do Jurídico.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.digitar('#cte_cnpj', A.fmt); await c.page.locator('#cte_cnpj').blur(); await c.esperar(1600); },
      fala: 'Em contratante, digite o C N P J. Os dados vêm do seu cadastro ou da Receita Federal.' },
    { acao: async c => { await c.digitar('#cda_cnpj', B.fmt); await c.page.locator('#cda_cnpj').blur(); await c.esperar(1600); },
      fala: 'Faça o mesmo com a contratada.' },
    { acao: async c => { await c.mover('#con_tipo'); await c.page.locator('#con_tipo').scrollIntoViewIfNeeded(); await c.escolher('#con_tipo', 'Prestação de Serviços de Logística'); await c.digitar('#con_objeto', 'Transporte rodoviário de cargas entre Belo Horizonte e São Paulo'); },
      fala: 'Escolha o tipo de contrato e descreva o objeto.' },
    { acao: async c => { await c.mover('#con_inicio'); await c.page.locator('#con_inicio').fill(d(5)); await c.page.locator('#con_fim').fill(d(370)); await c.digitar('#con_valor', '48000'); },
      fala: 'Informe a vigência e o valor total.' },
    { acao: async c => { await c.clicar('[onclick="gerarMinutaContrato()"]'); await c.esperar(1800); },
      fala: 'Clique em Gerar Minuta. O contrato sai com objeto, vigência, pagamento, obrigações, sigilo e L G P D, rescisão, foro e testemunhas.' },
    { acao: async c => { await c.page.locator('#conteudoMinutaImpressao').evaluate(e => e.scrollTop = e.scrollHeight); await c.esperar(1800); },
      fala: 'Você pode clicar no texto e ajustar o que quiser antes de imprimir.' },
    { acao: async c => { await c.mover('[onclick="baixarMinutaWord()"]'); await c.destacar('[onclick="baixarMinutaWord()"]', 1300); await c.destacar('[onclick="imprimirMinuta()"]', 1300); },
      fala: 'Depois, baixe para o Word ou imprima e salve em P D F.' },
    { acao: async c => { await c.clicar('#modalMinuta .btn-acao.cinza'); await c.clicar('button.aba-btn >> nth=1'); await c.esperar(1700); },
      fala: 'Na aba Compliance, estão os atalhos para emitir as certidões negativas nos sites oficiais, com a validade de cada uma.' },
    { acao: async c => { await c.cartao('Atenção', 'Jurídico', 'A minuta é um modelo de referência. Revise com o advogado antes de assinar.'); },
      fala: 'Atenção. A minuta é um modelo de referência. Revise com o advogado antes de assinar.', legenda: '' }
  ]
};

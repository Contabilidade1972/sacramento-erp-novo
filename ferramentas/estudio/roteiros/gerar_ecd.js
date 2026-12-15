const { base, socios } = require('../base');
const C = require('../contabil');
const dados = Object.assign(base(), C.escrituracao(), { socios: socios() });
Object.assign(dados.clientes_contratantes[0], { nire: '31212345678', data_registro_junta: '2018-05-02', contador_nome: 'Mariana Costa', contador_cpf: '45612378955', contador_crc: 'MG-123456', contador_crc_uf: 'MG', contador_email: 'mariana@contabilidademodelo.com.br', municipio_ibge: '3106200' });
module.exports = {
  arquivo: 'cont_ecd.mp4', titulo: 'ECD — SPED Contábil', dados, rpcs: C.rpcs(),
  passos: [
    { antes: async c => { await c.ir('gerar_ecd.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'ECD — SPED Contábil', 'O livro digital da contabilidade, pronto para o validador da Receita'); },
      fala: 'Nesta aula, você vai ver como gerar a E C D, a escrituração contábil digital.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(700); },
      fala: 'A E C D é o livro diário digital entregue à Receita Federal uma vez por ano, quando a empresa é obrigada.' },
    { acao: async c => { await c.esperar(1500); await c.mover('#fAno'); await c.page.locator('#fAno').fill(String(new Date().getFullYear())); await c.page.locator('#fAno').dispatchEvent('change'); await c.page.locator('#cNumOrd').fill('1'); await c.destacar('#fAno', 1200); },
      fala: 'Escolha o ano do exercício.' },
    { acao: async c => { await c.rolar(300); await c.esperar(1300); },
      fala: 'Os dados da empresa, do responsável legal e do contador já vêm do cadastro. Confira e complete o que faltar.' },
    { acao: async c => { await c.rolar(400); await c.page.locator('#kSeq').fill('MG/2026/001234'); await c.page.locator('#kVal').fill(new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10)); await c.esperar(1200); },
      fala: 'Informe a conta que recebe o resultado do ano e os dados da certidão de regularidade do contador.' },
    { acao: async c => { await c.clicarJS('#btnGerar'); await c.esperar(2200); await c.rolar(300); await c.esperar(1500); },
      fala: 'Clique em Montar e conferir a E C D. O sistema confere se os lançamentos fecham, se o balanço bate e se não falta nenhum registro obrigatório.' },
    { acao: async c => { await c.esperar(1300); },
      fala: 'Aparecem os avisos, com a explicação de como corrigir. Sem erros, baixe o arquivo e valide no programa da Receita.' },
    { acao: async c => { await c.cartao('Prazo', 'ECD — SPED Contábil', 'A ECD é entregue até o último dia útil de junho do ano seguinte.'); },
      fala: 'A E C D é entregue até o último dia útil de junho do ano seguinte.', legenda: '' }
  ]
};

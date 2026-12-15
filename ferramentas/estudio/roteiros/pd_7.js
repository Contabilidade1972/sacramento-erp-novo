const { d } = require('../base');
const dados = require('./pd_comum')();
module.exports = {
  arquivo: 'pd_7_saldos_fluxo.mp4', titulo: 'P&D — 7. Painel de saldos e fluxo de caixa', dados,
  passos: [
    { antes: async c => { await c.ir('painel_saldos.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Tecnologia & P&D · 7', 'Execução do fomento e fluxo de caixa do projeto'); },
      fala: 'Nesta aula, você vai acompanhar quanto o projeto recebeu, gastou e ainda tem para gastar.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(500); await c.rolar(200); await c.esperar(2600); },
      fala: 'O Painel de Saldos mostra, em gráficos, o recebido e o gasto de cada projeto, os gastos por categoria e a evolução do saldo.' },
    { acao: async c => { await c.page.locator('#tabelaPainel').scrollIntoViewIfNeeded(); await c.esperar(2200); },
      fala: 'Mais abaixo, a tabela mostra o saldo disponível e o percentual já utilizado.' },
    { acao: async c => { await c.page.evaluate(() => window.scrollTo(0, 0)); await c.esperar(400); await c.escolher('#filtro_categoria', 'material_consumo'); await c.esperar(1500); await c.escolher('#filtro_categoria', ''); },
      fala: 'Filtre por projeto, período ou categoria do gasto.' },
    { acao: async c => { await c.ir('fluxo_caixa_pd.html'); await c.esperar(1800); },
      fala: 'No Fluxo de Caixa de P e D, as entradas e saídas do projeto aparecem mês a mês.' },
    { acao: async c => { await c.mover('#p_projeto'); await c.page.locator('#p_projeto').scrollIntoViewIfNeeded(); await c.escolher('#p_projeto', { index: 1 }); await c.esperar(500); await c.escolher('#p_contrato', { index: 1 }); await c.page.locator('#p_data').fill(d(120)); await c.digitar('#p_valor', '160000'); },
      fala: 'Cadastre as próximas parcelas previstas do financiador, com data e valor.' },
    { acao: async c => { await c.clicar('#btnPrev'); await c.esperar(1800); },
      fala: 'Clique em Salvar parcela prevista. Ela entra no fluxo como previsão, e você vê se o dinheiro vai dar até lá.' },
    { acao: async c => { await c.cartao('Dica', 'Tecnologia & P&D · 7', 'Imprima o fluxo e o painel para a reunião com o financiador.'); },
      fala: 'Dica. Imprima o painel e o fluxo para as reuniões com o financiador.', legenda: '' }
  ]
};

const { d } = require('../base');
const dados = require('./pd_comum')();
module.exports = {
  arquivo: 'pd_1_projetos.mp4', titulo: 'P&D — 1. Projetos', dados,
  passos: [
    { antes: async c => { await c.ir('projetos_pd.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Tecnologia & P&D · 1', 'Cadastro dos projetos de pesquisa'); },
      fala: 'Nesta aula, você vai cadastrar um projeto de pesquisa e desenvolvimento. Ele é o ponto de partida de todo o módulo.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.digitar('#nome', 'Plataforma de monitoramento remoto'); await c.destacar('#codigo', 900); },
      fala: 'Digite o nome do projeto. O código é criado sozinho.' },
    { acao: async c => { await c.mover('#inicio'); await c.page.locator('#inicio').fill(d(5)); await c.page.locator('#fim').fill(d(735)); },
      fala: 'Informe o início e o fim previstos.' },
    { acao: async c => { await c.page.locator('#relParcial').fill(d(185)); await c.page.locator('#relFinal').fill(d(760)); await c.destacar('#relParcial', 800); },
      fala: 'Coloque as datas de entrega dos relatórios ao financiador. O sistema avisa quando estiverem chegando.' },
    { acao: async c => { await c.digitar('#cronograma', 'Mês 1 a 6: protótipo. Mês 7 a 18: testes. Mês 19 a 24: relatório final.'); await c.digitar('#descricao', 'Sensores ligados à internet para acompanhar a qualidade da água a distância.'); },
      fala: 'Escreva o cronograma e o objetivo do projeto.' },
    { acao: async c => { await c.clicar('#btnSalvar'); await c.esperar(1800); await c.rolar(500); await c.esperar(1500); },
      fala: 'Clique em Salvar projeto. Ele aparece na lista, com o que já foi recebido e gasto.' },
    { acao: async c => { await c.cartao('Próximo passo', 'Tecnologia & P&D · 1', 'Cadastre o contrato ou convênio que financia o projeto.'); },
      fala: 'Próximo passo: cadastre o contrato ou convênio que financia o projeto.', legenda: '' }
  ]
};

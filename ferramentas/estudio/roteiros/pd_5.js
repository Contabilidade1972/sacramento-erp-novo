const { d } = require('../base');
const dados = require('./pd_comum')();
module.exports = {
  arquivo: 'pd_5_ativos.mp4', titulo: 'P&D — 5. Ativos e equipamentos', dados,
  passos: [
    { antes: async c => { await c.ir('ativos_pd.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Tecnologia & P&D · 5', 'Equipamentos comprados para a pesquisa'); },
      fala: 'Nesta aula, você vai registrar os equipamentos comprados para a pesquisa.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.escolher('#centro_custo', { label: '4 - P&D e Inovação' }).catch(async () => { await c.escolher('#centro_custo', { index: 1 }); }); await c.digitar('#nome_ativo', 'Osciloscópio digital 4 canais'); },
      fala: 'Escolha o centro de custo de P e D e digite o nome do equipamento.' },
    { acao: async c => { await c.digitar('#patrimonio', 'PAT-0002'); await c.digitar('#valor_aquisicao', '9800'); await c.mover('#data_aquisicao'); await c.page.locator('#data_aquisicao').fill(d(-3)); },
      fala: 'Informe o número de patrimônio, o valor e a data da compra.' },
    { acao: async c => { await c.escolher('#projeto_id', { index: 1 }); await c.esperar(900); },
      fala: 'Se o equipamento foi comprado para um projeto, escolha o projeto. Assim ele aparece nos relatórios e no dossiê desse projeto.' },
    { acao: async c => { await c.digitar('#especificacoes', 'Laboratório de eletrônica – bancada 1'); await c.destacar('#status_ativo', 1000); },
      fala: 'Diga onde ele fica e a situação: em operação, em manutenção ou baixado.' },
    { acao: async c => { await c.clicar('#btnSalvar'); await c.esperar(1800); await c.rolar(500); await c.esperar(1500); },
      fala: 'Clique em Salvar ativo. Ele entra no controle patrimonial do projeto.' },
    { acao: async c => { await c.cartao('Dica', 'Tecnologia & P&D · 5', 'Equipamento durável é investimento: confira o tratamento com a contabilidade.'); },
      fala: 'Dica. Equipamento durável é investimento. Confira o tratamento contábil com a contabilidade.', legenda: '' }
  ]
};

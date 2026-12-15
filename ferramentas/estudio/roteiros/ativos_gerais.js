const { base, financeiro, d } = require('../base');
const dados = Object.assign(base(), financeiro(), { ativos_equipamentos: [{ id: 1, cliente_id: 1, centro_custo: '1 - Administrativo', nome_ativo: 'Notebook do financeiro', patrimonio: 'PAT-0010', valor_aquisicao: 5400, data_aquisicao: d(-300), status_ativo: 'operacional', especificacoes: 'Sala do financeiro' }] });
module.exports = {
  arquivo: 'cad_ativos.mp4', titulo: 'Ativos e equipamentos da empresa', dados,
  passos: [
    { antes: async c => { await c.ir('ativos_equipamentos.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Ativos e equipamentos', 'Controle patrimonial da empresa'); },
      fala: 'Nesta aula, você vai cadastrar os equipamentos e bens da empresa.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.escolher('#centro_custo', { index: 2 }); await c.digitar('#nome_ativo', 'Impressora multifuncional'); },
      fala: 'Escolha o setor, pelo centro de custo, e digite o nome do bem.' },
    { acao: async c => { await c.digitar('#patrimonio', 'PAT-0011'); await c.digitar('#valor_aquisicao', '2190'); await c.mover('#data_aquisicao'); await c.page.locator('#data_aquisicao').fill(d(-4)); },
      fala: 'Informe o número de patrimônio, o valor e a data da compra.' },
    { acao: async c => { await c.digitar('#especificacoes', 'Recepção – térreo'); await c.destacar('#status_ativo', 1000); },
      fala: 'Diga onde ele fica e a situação.' },
    { acao: async c => { await c.clicar('#btnSalvar'); await c.esperar(1800); await c.rolar(500); await c.esperar(1500); },
      fala: 'Clique em Salvar ativo. Ele entra no relatório patrimonial, com filtros por setor e situação.' },
    { acao: async c => { await c.cartao('Dica', 'Ativos e equipamentos', 'Equipamento quebrado ou vendido? Mude a situação para manutenção ou baixado.'); },
      fala: 'Dica. Quando um bem quebrar ou for vendido, mude a situação para manutenção ou baixado.', legenda: '' }
  ]
};

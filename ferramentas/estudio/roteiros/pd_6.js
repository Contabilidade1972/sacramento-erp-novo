const { d } = require('../base');
const dados = require('./pd_comum')();
module.exports = {
  arquivo: 'pd_6_faturamento.mp4', titulo: 'P&D — 6. Faturamento NFS-e do projeto', dados,
  passos: [
    { antes: async c => { await c.ir('faturamento_pd.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Tecnologia & P&D · 6', 'Notas de serviço emitidas pelo projeto'); },
      fala: 'Nesta aula, você vai registrar as notas de serviço que o projeto emitiu.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.escolher('#projeto_id', { index: 1 }); await c.escolher('#cliente_tomador', { index: 1 }); },
      fala: 'Escolha o projeto e o tomador, o cliente que recebeu o serviço.' },
    { acao: async c => { await c.digitar('#numero_nf', '91'); await c.digitar('#valor_nf', '12500'); await c.mover('#data_emissao'); await c.page.locator('#data_emissao').fill(d(0)); },
      fala: 'Informe o número da nota, o valor e a data de emissão.' },
    { acao: async c => { await c.escolher('#status_nf', 'emitida'); await c.digitar('#discriminacao', 'Análise de 40 amostras de água tratada'); },
      fala: 'Escolha a situação e descreva o serviço, como está na nota.' },
    { acao: async c => { await c.clicar('#btnSalvar'); await c.esperar(1800); await c.rolar(500); await c.esperar(1500); },
      fala: 'Clique em Registrar N F S e. A nota entra no faturamento do projeto, com filtros e relatório.' },
    { acao: async c => { await c.cartao('Dica', 'Tecnologia & P&D · 6', 'Para emitir a nota no padrão nacional, use Emitir NFS-e Nacional, no módulo Contábil.'); },
      fala: 'Dica. Para emitir a nota no padrão nacional, use a tela Emitir N F S e Nacional.', legenda: '' }
  ]
};

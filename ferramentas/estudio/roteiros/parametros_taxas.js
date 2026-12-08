const { base } = require('../base');
const dados = Object.assign(base(), { taxas_gateway_config: [{ id: 1, cliente_id: 1, canal_gateway: 'PIX', operadora_nome: 'Banco Exemplo', taxa_percentual_mdr: 0.99, tarifa_fixa_reais: 0 }] });
module.exports = {
  arquivo: 'fin_taxas_cartoes.mp4', titulo: 'Taxas de cartão, PIX e boleto', dados,
  passos: [
    { antes: async c => { await c.ir('parametros_taxas.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Taxas de cartão e PIX', 'Quanto a maquininha e o banco cobram'); },
      fala: 'Nesta aula, você vai cadastrar as taxas da maquininha e do banco.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.escolher('#canal_gateway', 'Cartão de Crédito'); await c.digitar('#operadora_nome', 'Maquininha Exemplo – crédito à vista'); },
      fala: 'Escolha o canal e identifique a operadora.' },
    { acao: async c => { await c.digitar('#taxa_percentual_mdr', '3.19'); await c.digitar('#tarifa_fixa_reais', '0'); },
      fala: 'Informe a taxa em percentual, a M D R, e a tarifa fixa, se houver. Use os valores do seu contrato.' },
    { acao: async c => { await c.clicar('[onclick="salvarTaxa()"]'); await c.esperar(1800); await c.rolar(300); await c.esperar(1300); },
      fala: 'Clique em Salvar. Repita para débito, PIX e boleto.' },
    { acao: async c => { await c.cartao('Dica', 'Taxas de cartão e PIX', 'Com as taxas cadastradas, a Conciliação de Cartões mostra o valor líquido de cada venda.'); },
      fala: 'Dica. Com as taxas cadastradas, a Conciliação de Cartões mostra o valor líquido de cada venda.', legenda: '' }
  ]
};

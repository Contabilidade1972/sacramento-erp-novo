// Plano de contas gerencial (DRE) fictício usado pelo Contas a Pagar / Receber
module.exports.planoDRE = () => [
  ['3.1.01', 'Receita de Serviços'], ['3.1.02', 'Receita de Vendas'], ['4.1.01', 'Aluguel'], ['4.1.02', 'Energia e Telefonia'],
  ['4.1.03', 'Material de Escritório'], ['4.1.04', 'Combustível'], ['4.1.05', 'Marketing e Publicidade'], ['4.1.06', 'Manutenção']
].map((r, i) => ({ id: i + 1, cliente_id: 1, codigo_reduzido: r[0], descricao: r[1] }));

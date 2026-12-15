const { base, financeiro, cnpj } = require('../base');
const { pd } = require('../pd');
module.exports = function dadosPD() {
  const b = Object.assign(base(), financeiro(), pd());
  b.centros_custo.push({ id: 4, cliente_id: 1, codigo: '4', nome: 'P&D e Inovação', status: 'Ativo' });
  b.parceiros = [{ id: 1, cliente_id: 1, nome: 'Saneamento Regional S.A.', razao_social: 'Saneamento Regional S.A.', cnpj_cpf: cnpj('31444777').fmt, tipo_cadastro: 'Cliente' },
                 { id: 2, cliente_id: 1, nome: 'Ana Paula Ribeiro', cnpj_cpf: '529.982.247-25', tipo_cadastro: 'Fornecedor' }];
  return b;
};

// Funcionários fictícios para as aulas de Folha
const { cpf, d } = require('./base');
function colaboradores() {
  const base = { cliente_id: 1, vinculo: 'CLT', categoria_esocial: '101', status: 'Ativo', unidade_salario: 'Mês', jornada_horas_semana: 42, fgts_optante: true, tipo_contrato: 'Prazo indeterminado', natureza_atividade: 'Trabalho urbano', tipo_admissao: 'Admissão', nacionalidade: 'Brasileira' };
  return [
    Object.assign({}, base, { id: 1, nome: 'Mariana Costa Ribeiro', cpf: cpf('321654987').fmt, data_nascimento: '1992-04-18', sexo: 'Feminino', cargo: 'Assistente Administrativo', cbo: '411010', admissao: '2024-03-04', salario: 2850, dependentes: 1, matricula: '0001', departamento: 'Administrativo', vale_transporte: true }),
    Object.assign({}, base, { id: 2, nome: 'Rafael Nunes Teixeira', cpf: cpf('456123789').fmt, data_nascimento: '1988-11-02', sexo: 'Masculino', cargo: 'Vendedor', cbo: '521110', admissao: '2023-08-14', salario: 3400, dependentes: 2, matricula: '0002', departamento: 'Comercial' }),
    Object.assign({}, base, { id: 3, nome: 'Juliana Prado Martins', cpf: cpf('789456123').fmt, data_nascimento: '1999-07-25', sexo: 'Feminino', cargo: 'Auxiliar de Logística', cbo: '414105', admissao: '2025-02-10', salario: 2200, dependentes: 0, matricula: '0003', departamento: 'Operacional', vale_transporte: true })
  ];
}
module.exports = { colaboradores };

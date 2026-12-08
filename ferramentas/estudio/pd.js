// Dados fictícios do módulo Tecnologia & P&D (nenhum dado real)
const { d, cnpj } = require('./base');
function pd() {
  const projetos = [
    { id: 1, cliente_id: 1, codigo: 'PD-001', nome: 'Sensor portátil de qualidade da água', status: 'Ativo', data_inicio: d(-200), data_fim: d(530), descricao: 'Protótipo de sensor de baixo custo para análise rápida em campo.', relatorio_parcial_data: d(40), relatorio_final_data: d(560), cronograma: 'Mês 1–6: protótipo\nMês 7–12: testes de campo\nMês 13–24: validação' }
  ];
  const contratos = [
    { id: 1, cliente_id: 1, projeto_id: 1, financiador: 'Agência Estadual de Fomento (exemplo)', numero_contrato: 'CONV-001/2026', valor_total: 480000, data_assinatura: d(-190), data_vigencia_fim: d(540), status: 'Ativo', natureza_contabil: 'subvencao_custeio', precisa_devolver: false, finalidade: 'custeio' }
  ];
  const aportes = [
    { id: 1, cliente_id: 1, contrato_id: 1, projeto_id: 1, valor: 160000, data_recebimento: d(-170), observacoes: '1ª parcela' },
    { id: 2, cliente_id: 1, contrato_id: 1, projeto_id: 1, valor: 160000, data_recebimento: d(-20), observacoes: '2ª parcela' }
  ];
  const rubricas = [
    { id: 1, cliente_id: 1, projeto_id: 1, codigo: '3.3.90.30', nome: 'Material de consumo' },
    { id: 2, cliente_id: 1, projeto_id: 1, codigo: '3.3.90.36', nome: 'Serviços de terceiros – pessoa física' },
    { id: 3, cliente_id: 1, projeto_id: 1, codigo: '3.3.90.39', nome: 'Serviços de terceiros – pessoa jurídica' },
    { id: 4, cliente_id: 1, projeto_id: 1, codigo: '4.4.90.52', nome: 'Equipamentos e material permanente' }
  ];
  const G = [
    [d(-160), 'material_consumo', 1, 'Reagentes para calibração', 'Química Analítica Ltda', 8450, 'NF 1203'],
    [d(-130), 'servicos_terceiros', 3, 'Usinagem das peças do protótipo', 'Usinagem Precisa Ltda', 12800, 'NF 455'],
    [d(-95), 'equipamentos', 4, 'Espectrofotômetro de bancada', 'Lab Instrumentos S.A.', 46900, 'NF 8801'],
    [d(-60), 'pessoal', 2, 'Bolsista técnico – setembro', 'Ana Paula Ribeiro', 3200, 'RPA 12'],
    [d(-30), 'material_consumo', 1, 'Placas e componentes eletrônicos', 'Eletrônica Central Ltda', 5320, 'NF 7710']
  ];
  const custos = G.map((g, i) => ({ id: i + 1, cliente_id: 1, projeto_id: 1, contrato_id: 1, data_gasto: g[0], categoria: g[1], rubrica_id: g[2], descricao: g[3], prestador_nome: g[4], valor: g[5], documento_fiscal: g[6], empresa_pagadora: 'Empresa Exemplo Comércio e Serviços Ltda' }));
  const ativos = [{ id: 1, cliente_id: 1, centro_custo: '4 - P&D e Inovação', nome_ativo: 'Espectrofotômetro de bancada', patrimonio: 'PAT-0001', valor_aquisicao: 46900, data_aquisicao: d(-95), status_ativo: 'operacional', especificacoes: 'Laboratório – bancada 2' }];
  const fat = [{ id: 1, cliente_id: 1, projeto_id: 1, cliente_tomador: 1, numero_nf: '88', valor_nf: 18000, data_emissao: d(-15), status_nf: 'emitida', discriminacao: 'Ensaio laboratorial de amostras de água' }];
  return { projetos_pd: projetos, contratos_fomento: contratos, aportes_pd: aportes, rubricas_pd: rubricas, custos_pd: custos, ativos_equipamentos: ativos, faturamento_pd: fat, aportes_previstos_pd: [] };
}
module.exports = { pd };

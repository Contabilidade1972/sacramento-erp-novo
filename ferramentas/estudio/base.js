// Dados fictícios comuns a todas as aulas (empresa de exemplo; nenhum dado real)
const hoje = new Date();
const d = (dias) => { const x = new Date(hoje); x.setDate(x.getDate() + dias); return x.toISOString().slice(0, 10); };
function base() {
  return {
    clientes_contratantes: [{ id: 1, razao_social: 'Empresa Exemplo Comércio e Serviços Ltda', nome_fantasia: 'Empresa Exemplo', cnpj: '12.345.678/0001-95', cnpj_cpf: '12345678000195', email: 'contato@empresaexemplo.com.br', telefone: '(31) 3333-4444', cidade: 'Belo Horizonte', uf: 'MG', regime_tributario: 'Simples Nacional', status: 'Ativo', situacao: 'ATIVA' },
      { id: 2, razao_social: 'Contabilidade Modelo Ltda', nome_fantasia: 'Contabilidade Modelo', cnpj: '98.765.432/0001-98', cidade: 'Belo Horizonte', uf: 'MG', status: 'Ativo' }],
    configuracoes_sistema: [], certificados_digitais: [],
    vinculos_contador: [{ id: 1, contador_cliente_id: 2, empresa_cliente_id: 1, status: 'Ativo', pode_visualizar: true, pode_trocar_documentos: true, pode_emitir_nf: false, pode_usar_certificado: false, pode_contabilizar: true, concedido_por: 'ana.souza@empresaexemplo.com.br', concedido_em: '2026-11-10T10:00:00Z', criado_em: '2026-11-10T10:00:00Z' }]
  };
}
module.exports = { base, d };
// CNPJ fictício com dígitos verificadores válidos
function cnpj(raiz8, filial) {
  const b = (raiz8 + (filial || '0001')).split('').map(Number);
  const dv = (arr, pesos) => { const s = arr.reduce((t, n, i) => t + n * pesos[i], 0) % 11; return s < 2 ? 0 : 11 - s; };
  const d1 = dv(b, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]); const d2 = dv(b.concat(d1), [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const s = b.join('') + d1 + d2; return { num: s, fmt: s.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') };
}
module.exports.cnpj = cnpj;
// Movimento financeiro fictício dos últimos 2 meses
function financeiro() {
  const D = module.exports.d;
  const cc = [{ id: 1, cliente_id: 1, codigo: '1', nome: 'Administrativo', status: 'Ativo' }, { id: 2, cliente_id: 1, codigo: '2', nome: 'Comercial', status: 'Ativo' }, { id: 3, cliente_id: 1, codigo: '3', nome: 'Operacional', status: 'Ativo' }];
  const contas = [
    { id: 1, cliente_id: 1, nome: 'Banco do Brasil - Conta Corrente', banco: 'Banco do Brasil', tipo: 'Conta Corrente', saldo_inicial: 15000, titularidade: 'PJ', classificacao_saldo: 'Disponível' },
    { id: 2, cliente_id: 1, nome: 'Caixa da Empresa', banco: 'Caixa', tipo: 'Caixa', saldo_inicial: 800, titularidade: 'PJ', classificacao_saldo: 'Disponível' }
  ];
  const BB = contas[0].nome;
  const rec = [
    ['Venda de serviços - Loja Bom Preço', 'Loja Bom Preço Ltda', 4800, -50, 'Recebido', '2 - Comercial'],
    ['Consultoria mensal - Distribuidora Horizonte', 'Distribuidora Horizonte S.A.', 6200, -35, 'Recebido', '2 - Comercial'],
    ['Venda de serviços - Loja Bom Preço', 'Loja Bom Preço Ltda', 4800, -20, 'Recebido', '2 - Comercial'],
    ['Consultoria mensal - Distribuidora Horizonte', 'Distribuidora Horizonte S.A.', 6200, -5, 'Recebido', '2 - Comercial'],
    ['Venda de serviços - Loja Bom Preço', 'Loja Bom Preço Ltda', 4800, 10, 'Pendente', '2 - Comercial'],
    ['Consultoria mensal - Distribuidora Horizonte', 'Distribuidora Horizonte S.A.', 6200, 25, 'Pendente', '2 - Comercial']
  ].map((r, i) => ({ id: i + 1, cliente_id: 1, descricao: r[0], cliente: r[1], cliente_nome: r[1], valor: r[2], vencimento: D(r[3]), data_recebimento: r[4] === 'Recebido' ? D(r[3]) : null, status: r[4], centro_custo: r[5], conta_destino: r[4] === 'Recebido' ? BB : null }));
  const pag = [
    ['Aluguel do escritório', 'Imobiliária Central Ltda', 2500, -48, 'Pago', '1 - Administrativo'],
    ['Material de escritório', 'Papelaria Central Ltda', 380, -40, 'Pago', '1 - Administrativo'],
    ['Internet e telefone', 'Telecom Brasil S.A.', 290, -30, 'Pago', '1 - Administrativo'],
    ['Aluguel do escritório', 'Imobiliária Central Ltda', 2500, -18, 'Pago', '1 - Administrativo'],
    ['Combustível das visitas', 'Posto Avenida Ltda', 640, -12, 'Pago', '3 - Operacional'],
    ['Internet e telefone', 'Telecom Brasil S.A.', 290, -2, 'Pago', '1 - Administrativo'],
    ['Aluguel do escritório', 'Imobiliária Central Ltda', 2500, 12, 'Pendente', '1 - Administrativo'],
    ['Anúncios na internet', 'Agência Digital Ltda', 900, 18, 'Pendente', '2 - Comercial']
  ].map((r, i) => ({ id: i + 1, cliente_id: 1, descricao: r[0], fornecedor: r[1], fornecedor_nome: r[1], valor: r[2], vencimento: D(r[3]), data_pagamento: r[4] === 'Pago' ? D(r[3]) : null, status: r[4], centro_custo: r[5], conta_origem: r[4] === 'Pago' ? BB : null }));
  const transf = [
    { id: 1, cliente_id: 1, data: D(-55), conta_origem: 'Sócio Carlos Pereira', conta_destino: BB, valor: 10000, observacao: 'Aporte de capital do sócio', centro_custo: '1 - Administrativo' },
    { id: 2, cliente_id: 1, data: D(-25), conta_origem: BB, conta_destino: 'Caixa da Empresa', valor: 500, observacao: 'Reforço do caixa', centro_custo: '1 - Administrativo' }
  ];
  return { centros_custo: cc, contas_bancarias: contas, contas_receber: rec, contas_pagar: pag, transferencias: transf };
}
module.exports.financeiro = financeiro;
// respostas padrão das funções do banco usadas pelas telas
function rpcsBase() {
  return {
    app_minhas_contabilidades: [{ contador_cliente_id: 2, contador_nome: 'Contabilidade Modelo', status: 'Ativo', pode_visualizar: true, pode_trocar_documentos: true, pode_contabilizar: true, pode_emitir_nf: false, pode_usar_certificado: false }],
    canal_nomes: [{ id: 1, nome: 'Empresa Exemplo' }, { id: 2, nome: 'Contabilidade Modelo' }],
    canal_nao_lidas: 0, canal_marcar_lidas: null,
    app_meu_acesso: [{ acesso_total: true, modulos: [], is_admin: true, is_master: false }],
    app_admin_salvar_usuario: 'OK', app_admin_remover_usuario: 'OK',
    app_listar_usuarios: [{ email: 'ana.souza@empresaexemplo.com.br', perfil: 'Administrador', acesso_total: true, modulos: [], cliente_id: 1, is_master: false }, { email: 'joao.lima@empresaexemplo.com.br', perfil: 'Usuário', acesso_total: false, modulos: ['financeiro'], cliente_id: 1, is_master: false }],
    contab_pode: false,
    contab_modo: { empresa_eh_contabilidade: false, contabil_propria: false, contabilidades_que_lancam: 'Contabilidade Modelo', pode_alterar: false, voce_pode_lancar: false }
  };
}
module.exports.rpcsBase = rpcsBase;
// CPF fictício com dígitos verificadores válidos
function cpf(n9) {
  const b = String(n9).split('').map(Number);
  const dv = (arr, p0) => { const s = arr.reduce((t, n, i) => t + n * (p0 - i), 0) % 11; return s < 2 ? 0 : 11 - s; };
  const d1 = dv(b, 10), d2 = dv(b.concat(d1), 11); const s = b.join('') + d1 + d2;
  return { num: s, fmt: s.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4') };
}
module.exports.cpf = cpf;
function socios() {
  return [
    { id: 1, cliente_id: 1, nome: 'Carlos Pereira', cpf: cpf('123456789').fmt, funcao: 'Diretor', participacao: 60, situacao: 'ATIVO', qualificacao: 'Sócio-Administrador', quotas: 60000, capital_integralizado: 60000, capital_a_integralizar: 0, responsavel_legal: true, data_entrada: '2018-05-02' },
    { id: 2, cliente_id: 1, nome: 'Beatriz Almeida', cpf: cpf('987654321').fmt, funcao: 'Sócia', participacao: 40, situacao: 'ATIVO', qualificacao: 'Sócio', quotas: 40000, capital_integralizado: 40000, capital_a_integralizar: 0, responsavel_legal: false, data_entrada: '2018-05-02' }
  ];
}
module.exports.socios = socios;

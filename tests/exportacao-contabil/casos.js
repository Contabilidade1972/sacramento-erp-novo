// Casos de teste do exportação contábil: cada caso descreve, pelo NOME dos campos, um arquivo que o
// importador 10.6A-11 aceitou (docs/exportacao-contabil/exemplos). O teste gera o arquivo e compara byte a byte.
'use strict';
const D = require('../../erp-exportador-contabil.js');

const EMP = '11222333000181', EMP_REAL = '66777888000181';
const FORN = '33444555000181', CLI = '44555666000181', PREST = '55666777000181', BH = '3106200';
const CAD = '2026-11-01';

const comum = { numero: '', bairro: 'CENTRO', municipio: BH, uf: 'MG', ie: 'ISENTO', dataCadastro: CAD,
    agropecuario: 'N', naturezaJuridica: 7, regime: 'N', contribuinteIcms: 'S' };
const fornecedor = () => Object.assign({ reg: '0020', inscricao: FORN, razaoSocial: 'FORNECEDOR TESTE SACRAMENTO ERP LTDA', apelido: 'FORNECEDOR TESTE' },
    comum, { endereco: 'RUA DOS TESTES', numero: 100, cep: '30110000', interdependencia: 'N', cprb: 'N' });
const cliente = () => Object.assign({ reg: '0010', inscricao: CLI, razaoSocial: 'CLIENTE TESTE SACRAMENTO ERP LTDA', apelido: 'CLIENTE TESTE' },
    comum, { endereco: 'AVENIDA DOS TESTES', numero: 200, cep: '30120000', interdependencia: 'N' });
const clienteComoFornecedor = () => Object.assign(cliente(), { reg: '0020', cprb: 'N' });
const prestador = () => Object.assign({ reg: '0020', inscricao: PREST, razaoSocial: 'PRESTADOR TESTE SACRAMENTO ERP LTDA', apelido: 'PRESTADOR TESTE' },
    comum, { endereco: 'RUA DOS SERVICOS', numero: 300, cep: '30130000', interdependencia: 'N', cprb: 'N' });
const grupo = () => ({ reg: '0160', codigo: 1, descricao: 'MERCADORIAS PARA REVENDA' });
const produto = (filhos) => ({ reg: '0100', codigo: 'SACTESTE001', descricao: 'PRODUTO TESTE SACRAMENTO ERP', ncm: '8471.30.12', grupo: 1,
    unidade: 'UN', unidadeInventariadaDiferente: 'N', tipoProduto: 'O', servicoIssqn: 'N', valorUnitario: 100, cstIcms: '0', aliquotaIcms: 18,
    periodicidadeIpi: 'M', exportaDnf: 'N', spedTipoItem: 0, dataCadastro: CAD, filhos: filhos || [] });

// Chave de acesso da NF-e (mesma regra de gerar-teste-notas.ps1)
function chaveNfe(cuf, aamm, cnpj, serie, numero) {
    const b = cuf + aamm + cnpj + '55' + String(serie).padStart(3, '0') + String(numero).padStart(9, '0') + '1' + String(numero * 7 % 100000000).padStart(8, '0');
    let s = 0, p = 2;
    for (let i = b.length - 1; i >= 0; i--) { s += Number(b[i]) * p; p = p === 9 ? 2 : p + 1; }
    let dv = 11 - (s % 11); if (dv >= 10) dv = 0;
    return b + dv;
}

// ---- notas de mercadoria ----
function impEnt(cod, base, aliq, valor) { return { reg: '1020', imposto: cod, base, aliquota: aliq, valor, valorContabil: base }; }
function impSai(cod, base, aliq, valor) { return { reg: '2020', imposto: cod, base, aliquota: aliq, valor, valorContabil: base }; }
function itemEntrada(data, qtd, total, extra) {
    return Object.assign({ reg: '1030', produto: 'SACTESTE001', quantidade: qtd, valorTotal: total, base: total, tipoLancamento: 1, data,
        cstIcms: '0', valorBruto: total, baseIcms: total, aliquotaIcms: 18, valorIcms: D.arred(total * 0.18, 2), valorUnitario: total / qtd,
        cfop: 1102, movimentacaoFisica: 'S', unidade: 'UN', valorContabil: total }, extra || {});
}
function notaEntrada(numero, data, empresa, extra, filhos) {
    return Object.assign({ reg: '1000', especie: 36, inscricao: FORN, acumulador: 100, cfop: 1102, numero, serie: 1, dataEntrada: data,
        dataEmissao: data, valorContabil: 1000, modalidadeFrete: 'C', emitente: 'T', valorProdutos: 1000,
        chave: chaveNfe('31', '2611', FORN, 1, numero) }, extra || {}, { filhos });
}
function notaSaida(numero, data, empresa, pis, cofins, extra, filhos) {
    return Object.assign({ reg: '2000', especie: 36, inscricao: CLI, acumulador: 200, cfop: 5102, uf: 'MG', numero, serie: 1, dataSaida: data,
        dataEmissao: data, valorContabil: 1500, municipio: BH, modalidadeFrete: 'C', valorProdutos: 1500, chave: chaveNfe('31', '2611', empresa, 1, numero),
        cstPisCofins: '01', valorItensPisCofins: 1500, basePisCofins: 1500, aliquotaPis: pis, aliquotaCofins: cofins, emitente: 'P' }, extra || {}, { filhos });
}
function itemSaida(data, pis, cofins, extra) {
    return Object.assign({ reg: '2030', produto: 'SACTESTE001', quantidade: 4, valorTotal: 1500, base: 1500, tipoLancamento: 1, data, cstIcms: '0',
        valorBruto: 1500, baseIcms: 1500, aliquotaIcms: 18, valorIcms: 270, valorUnitario: 375,
        cstPis: '1', basePis: 1500, aliquotaPis: pis, valorPis: D.arred(1500 * pis / 100, 2),
        cstCofins: '1', baseCofins: 1500, aliquotaCofins: cofins, valorCofins: D.arred(1500 * cofins / 100, 2),
        movimentacaoFisica: 'S', unidade: 'UN', valorContabil: 1500 }, extra || {});
}
function saidaPresumida(numero, data, parcelas, extraItem) {
    return notaSaida(numero, data, EMP, 0.65, 3, {}, [impSai(1, 1500, 18, 270), impSai(4, 1500, 0.65, 9.75), impSai(5, 1500, 3, 45),
        itemSaida(data, 0.65, 3, extraItem)].concat(parcelas));
}

// ---- devolução de venda (entrada com o cliente como fornecedor) ----
function devolucao(numero, empresa, cst, pis, cofins, impPis, impCof) {
    const vp = D.arred(375 * pis / 100, 2), vc = D.arred(375 * cofins / 100, 2);
    return notaEntrada(numero, '2026-11-14', empresa, { inscricao: CLI, acumulador: 112, cfop: 1202, valorContabil: 375, valorProdutos: 375,
        chave: chaveNfe('31', '2611', CLI, 1, numero), cstPisCofins: cst, valorItensPisCofins: 375, basePisCofins: 375, aliquotaPis: pis, aliquotaCofins: cofins }, [
        impEnt(1, 375, 18, 67.5), impEnt(impPis, 375, pis, vp), impEnt(impCof, 375, cofins, vc),
        itemEntrada('2026-11-14', 1, 375, { cfop: 1202, aliquotaPis: pis, valorPis: vp, aliquotaCofins: cofins, valorCofins: vc, cstPis: cst, basePis: 375,
            cstCofins: cst, baseCofins: 375, baseCreditoPisCofins: '12', notaDevolvida: 2001, devolvidaCstPis: '01', devolvidaCstCofins: '01' }),
        { reg: '1081', operacao: 1, documento: 2001, participante: CLI, modelo: 31, dataEmissao: '2026-11-10', serie: 1, subserie: 0, emitente: 0,
            chave: chaveNfe('31', '2611', empresa, 1, 2001) }]);
}

// ---- serviços ----
function nfse(numero, data, valor, extra, filhos) {
    return Object.assign({ reg: '3000', especie: 39, inscricao: CLI, uf: 'MG', acumulador: 300, serie: 1, numero, segmento: 1, dataServico: data,
        dataEmissao: data, valorContabil: valor, fatoGeradorCrf: 'E', fatoGeradorIrrf: 'E', fatoGeradorCosirf: 'E', fatoGeradorIrrfp: 'E',
        municipio: BH, valorServicos: valor, desconto: 0 }, extra || {}, { filhos });
}
function imp3020(cod, base, aliq, valor) { return { reg: '3020', imposto: cod, base, aliquota: aliq, valor, valorContabil: base }; }
function tomada(numero, extra, ret) {
    const f = [Object.assign(impEnt(16, 5000, 1.5, 75), ret.irrf || {}), Object.assign(impEnt(25, 5000, 4.65, 232.5), ret.crf || {}), impEnt(18, 5000, 5, 250)];
    if (ret.inss) f.push(Object.assign(impEnt(26, 5000, 11, 550), ret.inss));
    return Object.assign({ reg: '1000', especie: 39, inscricao: PREST, acumulador: 179, cfop: 1933, numero, serie: 1, dataEntrada: '2026-11-17',
        dataEmissao: '2026-11-17', valorContabil: 5000, emitente: 'T', fatoGeradorCrf: 'E', fatoGeradorIrrf: 'E', valorProdutos: 5000, municipioOrigem: BH }, extra || {}, { filhos: f });
}

const CASOS = [
    {
        arquivo: 'teste-6000-6100.txt', empresa: EMP, registros: [
            ...[[1, '1', 'S', 'ATIVO'], [2, '1.1', 'S', 'ATIVO CIRCULANTE'], [3, '1.1.01', 'S', 'DISPONIVEL'], [4, '1.1.01.01', 'S', 'CAIXA E BANCOS'],
                [5, '1.1.01.01.001', 'A', 'CAIXA GERAL'], [6, '1.1.01.01.002', 'A', 'BANCO TESTE'], [20, '3', 'S', 'RECEITAS'],
                [21, '3.1', 'S', 'RECEITA OPERACIONAL'], [22, '3.1.01', 'S', 'RECEITA DE SERVICOS'], [23, '3.1.01.01', 'S', 'SERVICOS PRESTADOS'],
                [24, '3.1.01.01.001', 'A', 'RECEITA DE SERVICOS TESTE']]
                .map(([r, c, t, d]) => ({ reg: '0200', reduzido: r, classificacao: c, tipo: t, descricao: d, dataCadastro: '2026-01-01', situacao: 'A' })),
            { reg: '0220', codigo: 1, descricao: 'RECEBIMENTO TESTE SACRAMENTO ERP' },
            D.loteContabil({ data: '2026-11-03', historico: 1, partidas: [{ tipo: 'D', conta: 5, valor: 5571.24, complemento: 'LOTE X' }, { tipo: 'C', conta: 24, valor: 5571.24 }] }),
            D.loteContabil({ data: '2026-11-04', partidas: [{ tipo: 'D', conta: 6, valor: 300, complemento: 'TESTE SACRAMENTO ERP LOTE D DEBITO' },
                { tipo: 'C', conta: 5, valor: 100, complemento: 'TESTE SACRAMENTO ERP CREDITO 1' }, { tipo: 'C', conta: 24, valor: 200, complemento: 'TESTE SACRAMENTO ERP CREDITO 2' }] })
        ]
    },
    {
        arquivo: 'teste-passivo.txt', empresa: EMP, registros: [[10, '2', 'S', 'PASSIVO'], [11, '2.1', 'S', 'PASSIVO CIRCULANTE'], [12, '2.1.01', 'S', 'OBRIGACOES'],
            [13, '2.1.01.01', 'S', 'FORNECEDORES'], [14, '2.1.01.01.001', 'A', 'FORNECEDOR TESTE']]
            .map(([r, c, t, d]) => ({ reg: '0200', reduzido: r, classificacao: c, tipo: t, descricao: d, dataCadastro: '01/01/2026', situacao: 'A' }))
    },
    {
        arquivo: 'teste-notas.txt', empresa: EMP, registros: [fornecedor(), cliente(), grupo(), produto(),
            notaEntrada(1001, '2026-11-05', EMP, {}, [impEnt(1, 1000, 18, 180), itemEntrada('2026-11-05', 10, 1000), { reg: '1500', vencimento: '2026-12-05', valor: 1000, titulo: '1001-1' }]),
            saidaPresumida(2001, '2026-11-10', [{ reg: '2500', vencimento: '2026-12-10', valor: 1500, titulo: '2001-1' }])]
    },
    {
        arquivo: 'teste-notas-parcelas.txt', empresa: EMP, registros: [fornecedor(), cliente(), grupo(), produto(),
            notaEntrada(1002, '2026-11-05', EMP, {}, [impEnt(1, 1000, 18, 180), itemEntrada('2026-11-05', 10, 1000),
                { reg: '1500', vencimento: '2026-11-20', valor: 500, titulo: '1002-1' }, { reg: '1500', vencimento: '2026-12-20', valor: 500, titulo: '1002-2' }]),
            saidaPresumida(2002, '2026-11-10', [{ reg: '2500', vencimento: '2026-11-25', valor: 750, titulo: '2002-1' }, { reg: '2500', vencimento: '2026-12-25', valor: 750, titulo: '2002-2' }])]
    },
    {
        arquivo: 'teste-notas-real.txt', empresa: EMP_REAL, registros: [fornecedor(), cliente(), grupo(), produto([D.vigenciaPisCofins('real', CAD, 18)]),
            notaEntrada(1001, '2026-11-05', EMP_REAL, {}, [impEnt(1, 1000, 18, 180), impEnt(17, 1000, 1.65, 16.5), impEnt(19, 1000, 7.6, 76),
                itemEntrada('2026-11-05', 10, 1000, { aliquotaPis: 1.65, valorPis: 16.5, aliquotaCofins: 7.6, valorCofins: 76, cstPis: '50', basePis: 1000, cstCofins: '50', baseCofins: 1000, baseCreditoPisCofins: '01' }),
                { reg: '1500', vencimento: '2026-11-20', valor: 500, titulo: '1001-1' }, { reg: '1500', vencimento: '2026-12-20', valor: 500, titulo: '1001-2' }]),
            notaSaida(2001, '2026-11-10', EMP_REAL, 1.65, 7.6, {}, [impSai(1, 1500, 18, 270), impSai(17, 1500, 1.65, 24.75), impSai(19, 1500, 7.6, 114), itemSaida('2026-11-10', 1.65, 7.6),
                { reg: '2500', vencimento: '2026-11-25', valor: 750, titulo: '2001-1' }, { reg: '2500', vencimento: '2026-12-25', valor: 750, titulo: '2001-2' }])]
    },
    { arquivo: 'teste-produto-real.txt', empresa: EMP_REAL, registros: [produto([D.vigenciaPisCofins('real', CAD, 18)])] },
    { arquivo: 'teste-produto-9900.txt', empresa: EMP, registros: [grupo(), produto([D.vigenciaPisCofins('presumido', CAD, 18)])] },
    {
        arquivo: 'teste-baixas.txt', empresa: EMP, registros: [
            { reg: '5100', especie: 36, serie: 1, subserie: 0, numero: 1002, vencimento: '2026-11-20', dataPagamento: '2026-11-20', valor: 500,
                cnpjFornecedor: FORN, historico: 'PAGAMENTO NF 1002 PARCELA 1 TESTE SACRAMENTO ERP', titulo: '1002-1' },
            { reg: '5200', especie: 36, serie: 1, subserie: 0, numero: 2002, vencimento: '2026-11-25', dataPagamento: '2026-11-26', valor: 750, juros: 5,
                historico: 'RECEBIMENTO NF 2002 PARCELA 1 TESTE SACRAMENTO ERP', titulo: '2002-1' }]
    },
    {
        arquivo: 'teste-servicos.txt', empresa: EMP, registros: [cliente(),
            nfse(3001, '2026-11-15', 2000, {}, [imp3020(3, 2000, 5, 100)]),
            nfse(3002, '2026-11-20', 1000, { especie: 46, chave: '31062001211222333000181000000000300226110000210145' }, [imp3020(3, 1000, 5, 50)])]
    },
    {
        arquivo: 'teste-servicos-retencoes.txt', empresa: EMP, registros: [cliente(),
            nfse(3003, '2026-11-16', 10000, { acumulador: 303, reinfTipoServico: '100000001', reinfIndicativo: 0 }, [
                imp3020(18, 10000, 5, 500), imp3020(16, 10000, 1.5, 150), imp3020(25, 10000, 4.65, 465), imp3020(26, 10000, 11, 1100),
                { reg: '3500', vencimento: '2026-12-16', valor: 5000, titulo: '3003-1' }, { reg: '3500', vencimento: '2027-01-16', valor: 5000, titulo: '3003-2' }]),
            nfse(3004, '2026-11-18', 4000, { acumulador: 303, fatoGeradorCrf: 'P', fatoGeradorIrrf: 'P', reinfTipoServico: '100000001', reinfIndicativo: 0 }, [
                imp3020(18, 4000, 5, 200), imp3020(26, 4000, 11, 440), imp3020(25, 4000, 4.65, 186), imp3020(16, 4000, 1.5, 60),
                { reg: '3500', vencimento: '2026-12-18', valor: 1877, aliquotaCrf: 4.65, valorCrf: 93, irrf: 30, titulo: '3004-1' },
                { reg: '3500', vencimento: '2027-01-18', valor: 1877, aliquotaCrf: 4.65, valorCrf: 93, irrf: 30, titulo: '3004-2' }])]
    },
    {
        arquivo: 'teste-servicos-baixa.txt', empresa: EMP, registros: [{ reg: '5300', especie: 39, serie: 1, numero: 3004, vencimento: '2026-12-18',
            dataPagamento: '2026-11-25', valor: 1877, pis: 13, cofins: 60, csll: 20, irrf: 30, historico: 'RECEBIMENTO NFS-E 3004 PARCELA 1 TESTE SACRAMENTO ERP', titulo: '3004-1' }]
    },
    {
        arquivo: 'teste-tomados.txt', empresa: EMP, registros: [prestador(),
            // Sondagem da natureza de rendimento do 1020: campo 16 (documentado depois) e 17–19 (sem nome)
            tomada(701, {}, { irrf: { naturezaRendimento: 15003 }, crf: { naturezaRendimento: 15003 } }),
            tomada(702, {}, { irrf: { campos: { 17: '15003' } }, crf: { campos: { 17: '15003' } } }),
            tomada(703, {}, { irrf: { campos: { 18: '15003' } }, crf: { campos: { 18: '15003' } } }),
            tomada(704, {}, { irrf: { campos: { 19: '15003' } }, crf: { campos: { 19: '15003' } } }),
            cliente(),
            nfse(3005, '2026-11-19', 1000, { fatoGeradorCrf: 'E' }, [imp3020(3, 1000, 5, 50),
                { reg: '3300', data: '2026-11-19', debito: 5, credito: 24, valor: 1000, complemento: 'RECEITA NFS-E 3005 TESTE SACRAMENTO ERP' }])]
    },
    {
        arquivo: 'teste-inss-9900.txt', empresa: EMP, registros: [prestador(),
            ...[['702', '2631-01'], ['703', '2631-00'], ['704', '1162-01'], ['705', '1646-01'], ['706', '2631']].map(([n, rec]) =>
                tomada(Number(n), { reinfTipoServico: 100000001, reinfIndicativo: 0 }, { irrf: { naturezaRendimento: 15003 }, crf: { naturezaRendimento: 15003 }, inss: { recolhimento: rec } }))]
    },
    {
        arquivo: 'teste-entrada-cancelada.txt', empresa: EMP, registros: [notaEntrada(1010, '2026-11-21', EMP, { valorContabil: 800, valorProdutos: 800, situacao: '02' }, [])]
    },
    {
        arquivo: 'teste-devolucao.txt', empresa: EMP, registros: [clienteComoFornecedor(),
            notaSaida(2010, '2026-11-12', EMP, 0.65, 3, { valorContabil: 300, valorProdutos: 300, valorItensPisCofins: 300, basePisCofins: 300, situacao: '02' }, []),
            devolucao(501, EMP, '01', 0.65, 3, 4, 5)]
    },
    { arquivo: 'teste-devolucao2-9900.txt', empresa: EMP, registros: [clienteComoFornecedor(), devolucao(505, EMP, '01', 0.65, 3, 4, 5)] },
    {
        arquivo: 'teste-devolucao-real.txt', empresa: EMP_REAL, registros: [clienteComoFornecedor(),
            devolucao(501, EMP_REAL, '50', 1.65, 7.6, 17, 19), devolucao(502, EMP_REAL, '98', 1.65, 7.6, 17, 19),
            devolucao(503, EMP_REAL, '99', 1.65, 7.6, 17, 19), devolucao(504, EMP_REAL, '01', 1.65, 7.6, 17, 19)]
    },
    {
        arquivo: 'teste-ibscbs-9900.txt', empresa: EMP, registros: [grupo(),
            produto([Object.assign(D.vigenciaPisCofins('presumido', CAD, 18, '000001'), { descricao: 'PIS COFINS CUMULATIVO IBS CBS' })]),
            saidaPresumida(2101, '2026-11-12', [], { ibsClassTrib: '000001', ibsBase: 1175.25, ibsAliquota: 0.1, ibsValor: 1.18,
                cbsClassTrib: '000001', cbsBase: 1175.25, cbsAliquota: 0.9, cbsValor: 10.58 })]
    },
    {
        arquivo: 'teste-ibscbs2-9900.txt', empresa: EMP, registros: [
            notaEntrada(1101, '2026-11-08', EMP, {}, [impEnt(1, 1000, 18, 180), itemEntrada('2026-11-08', 10, 1000, {
                ibsClassTrib: '000001', ibsBase: 820, ibsAliquota: 0.1, ibsValor: 0.82, cbsClassTrib: '000001', cbsBase: 820, cbsAliquota: 0.9, cbsValor: 7.38 })]),
            nfse(3101, '2026-11-22', 2000, {}, [imp3020(3, 2000, 5, 100),
                { reg: '3100', classTrib: '000001', base: 1900, aliquota: 0.1, valor: 1.9 }, { reg: '3110', classTrib: '000001', base: 1900, aliquota: 0.9, valor: 17.1 }])]
    }
];

// Arquivos de sondagem (medição do número de campos): o validador deve apontar os tamanhos errados.
const SONDAGENS = ['teste-0200-campos.txt', 'teste-notas-campos.txt', 'teste-baixas-sonda.txt'];

module.exports = { CASOS, SONDAGENS, chaveNfe, EMP, EMP_REAL, FORN, CLI, PREST, BH };

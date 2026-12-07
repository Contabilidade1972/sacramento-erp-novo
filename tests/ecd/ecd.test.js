// ECD (Leiaute 9): monta com um plano e lançamentos fictícios e confere a estrutura do arquivo.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const ECD = require('../../erp-ecd.js');

const contas = [
    ['1', 'ATIVO', null, 1, false, 'ativo', 'D'], ['1.1', 'ATIVO CIRCULANTE', '1', 2, false, 'ativo', 'D'], ['1.1.1', 'DISPONIVEL', '1.1', 3, false, 'ativo', 'D'],
    ['1.1.1.01', 'Banco conta movimento', '1.1.1', 4, true, 'ativo', 'D'],
    ['2', 'PASSIVO', null, 1, false, 'passivo', 'C'], ['2.1', 'PASSIVO CIRCULANTE', '2', 2, false, 'passivo', 'C'], ['2.1.1', 'OBRIGACOES', '2.1', 3, false, 'passivo', 'C'],
    ['2.1.1.01', 'Fornecedores', '2.1.1', 4, true, 'passivo', 'C'],
    ['2.3', 'PATRIMONIO LIQUIDO', '2', 2, false, 'patrimonio_liquido', 'C'], ['2.3.1', 'CAPITAL E RESERVAS', '2.3', 3, false, 'patrimonio_liquido', 'C'],
    ['2.3.1.01', 'Capital social', '2.3.1', 4, true, 'patrimonio_liquido', 'C'], ['2.3.1.03', 'Lucros ou prejuizos acumulados', '2.3.1', 4, true, 'patrimonio_liquido', 'C'],
    ['3', 'RECEITAS', null, 1, false, 'receita', 'C'], ['3.1', 'RECEITA BRUTA', '3', 2, false, 'receita', 'C'], ['3.1.1', 'SERVICOS', '3.1', 3, false, 'receita', 'C'],
    ['3.1.1.01', 'Receita de servicos', '3.1.1', 4, true, 'receita', 'C'],
    ['5', 'DESPESAS', null, 1, false, 'despesa', 'D'], ['5.1', 'OPERACIONAIS', '5', 2, false, 'despesa', 'D'], ['5.1.1', 'ADMINISTRATIVAS', '5.1', 3, false, 'despesa', 'D'],
    ['5.1.1.01', 'Aluguel', '5.1.1', 4, true, 'despesa', 'D']
].map((c, i) => ({ id: i + 1, codigo: c[0], descricao: c[1], pai_codigo: c[2], nivel: c[3], analitica: c[4], grupo: c[5], natureza: c[6] }));
const id = (cod) => contas.find((c) => c.codigo === cod).id;
const L = (n, data, hist, ps) => ({ id: n, numero: n, data, historico: hist, partidas: ps.map(([cod, t, v]) => ({ conta_id: id(cod), tipo: t, valor: v })) });
const lotes = [
    L(1, '2025-03-01', 'Integralizacao de capital', [['1.1.1.01', 'D', 10000], ['2.3.1.01', 'C', 10000]]),
    L(2, '2025-06-10', 'Servico prestado', [['1.1.1.01', 'D', 1500], ['3.1.1.01', 'C', 1500]]),   // ano anterior, sem encerramento
    L(3, '2026-01-10', 'Servico prestado | NF 10', [['1.1.1.01', 'D', 5000], ['3.1.1.01', 'C', 5000]]),
    L(4, '2026-02-05', 'Aluguel de fevereiro', [['5.1.1.01', 'D', 1200.5], ['2.1.1.01', 'C', 1200.5]]),
    L(5, '2026-03-05', 'Pagamento de fornecedor', [['2.1.1.01', 'D', 1200.5], ['1.1.1.01', 'C', 1200.5]])
];
const cfg = { num_ord: 1, dt_arq: '2025-02-20', conta_encerramento: '2.3.1.03',
    responsavel: { nome: 'Socio Teste', cpf: '52998224725', cod_assin: '205' },
    contador: { nome: 'Contador Teste', cpf: '11144477735', crc: '1MG000001', uf_crc: 'MG', num_seq_crc: 'MG/2026/000001', dt_crc: '2027-03-31' } };
const empresa = { razao_social: 'Empresa Teste Ltda', cnpj: '11222333000181', uf: 'MG', municipio_ibge: '3106200', cidade: 'Belo Horizonte' };

test('ECD: arquivo completo, contagens e encerramento', () => {
    const r = ECD.gerar({ empresa, ano: 2026, contas, lotes, cfg });
    assert.deepEqual(r.erros, []);
    const ls = r.texto.trim().split('\r\n');
    assert.equal(ls.length, r.linhas);
    assert.match(ls[0], /^\|0000\|LECD\|01012026\|31122026\|EMPRESA TESTE LTDA\|11222333000181\|MG\|\|3106200\|\|\|0\|0\|0\|\|0\|0\|\|N\|N\|0\|0\|\|$/);
    assert.equal(ls[0].split('|').length - 2, 23);
    assert.ok(ls.includes('|I010|G|9.00|'));
    assert.ok(ls.some((x) => x.startsWith('|I030|TERMO DE ABERTURA|1|DIARIO GERAL|' + r.linhas + '|')));
    assert.ok(ls.some((x) => x.startsWith('|J900|TERMO DE ENCERRAMENTO|1|DIARIO GERAL|EMPRESA TESTE LTDA|' + r.linhas + '|')));
    assert.equal(ls[ls.length - 1], '|9999|' + r.linhas + '|');
    // o pipe dentro do histórico não quebra o campo
    assert.ok(ls.includes('|I250|3.1.1.01||5000,00|C|||Servico prestado NF 10||'));
    // contadores de bloco e 9900 batem com o arquivo
    const conta = (p) => ls.filter((x) => x.startsWith('|' + p)).length;
    assert.ok(ls.includes('|0990|' + conta('0') + '|'));
    assert.ok(ls.includes('|I990|' + conta('I') + '|'));
    assert.ok(ls.includes('|J990|' + conta('J') + '|'));
    assert.ok(ls.includes('|9990|' + conta('9') + '|'));
    ls.filter((x) => x.startsWith('|9900|')).forEach((x) => { const [, , t, q] = x.split('|'); assert.equal(Number(q), conta(t + '|'), 'contagem ' + t); });
    // saldo inicial: capital 10.000 + resultado de 2025 sem encerramento (1.500) somado em lucros acumulados
    assert.ok(ls.includes('|I155|1.1.1.01||11500,00|D|5000,00|0,00|16500,00|D|'));
    assert.ok(r.avisos.some((a) => /anos anteriores/.test(a)));
    // encerramento gerado: resultado 5000 - 1200,50 = 3799,50 credor
    assert.ok(ls.includes('|I200|ENC2026|31122026|5000,00|E||'));
    assert.ok(ls.includes('|I355|3.1.1.01||5000,00|C|'));
    assert.ok(ls.includes('|I355|5.1.1.01||1200,50|D|'));
    assert.equal(r.resumo.resultado, 379950);
    assert.equal(r.resumo.ativo, 1529950);
    // balanço: ativo 15.299,50 = PL 10.000 + 1.500 + 3.799,50
    assert.ok(ls.includes('|J100|1|T|1||A|ATIVO|11500,00|D|15299,50|D||'));
    assert.ok(ls.includes('|J100|2.3.1.03|D|4|2.3.1|P|Lucros ou prejuizos acumulados|1500,00|C|5299,50|C||'));
    // DRE com o ano anterior na coluna de comparação
    assert.ok(ls.includes('|J150|1|3|T|1||RECEITAS|1500,00|C|5000,00|C|R||'));
    assert.ok(ls.some((x) => /^\|J930\|.*\|900\|1MG000001\|.*\|N\|$/.test(x)));
    assert.ok(ls.some((x) => /^\|J930\|SOCIO TESTE\|52998224725\|Administrador\|205\|.*\|S\|$/.test(x)));
});

test('ECD: lançamento que não fecha e falta de configuração viram erro', () => {
    const ruim = lotes.concat([L(9, '2026-04-01', 'Errado', [['1.1.1.01', 'D', 10], ['3.1.1.01', 'C', 9]])]);
    const r = ECD.gerar({ empresa, ano: 2026, contas, lotes: ruim, cfg: Object.assign({}, cfg, { conta_encerramento: '' }) });
    assert.equal(r.ok, false);
    assert.ok(r.erros.some((x) => /não fecha/.test(x)));
    assert.ok(r.erros.some((x) => /Patrimônio Líquido que recebe/.test(x)));
});

test('ECD: encerramento feito pelo usuário em 31/12 vira lançamento tipo E (sem duplicar)', () => {
    const comEnc = lotes.concat([L(20, '2026-12-31', 'Apuração do resultado do exercício', [['3.1.1.01', 'D', 5000], ['5.1.1.01', 'C', 1200.5], ['2.3.1.03', 'C', 3799.5]])]);
    const r = ECD.gerar({ empresa, ano: 2026, contas, lotes: comEnc, cfg });
    assert.deepEqual(r.erros, []);
    assert.equal(r.resumo.encerramentoGerado, false);
    assert.ok(r.texto.includes('|I200|20|31122026|5000,00|E||'));
    assert.ok(!r.texto.includes('ENC2026'));
});

test('ECD: arquivo em ISO-8859-1', () => {
    const b = ECD.latin1('Ação€');
    assert.deepEqual(Array.from(b), [65, 0xe7, 0xe3, 111, 63]);
});

test('ECD: conta do PL dentro do grupo de receitas é apontada', () => {
    const errado = contas.map((c) => (c.codigo === '2.3.1.03' ? Object.assign({}, c, { pai_codigo: '3.1.1' }) : c));
    const r = ECD.gerar({ empresa, ano: 2026, contas: errado, lotes, cfg });
    assert.ok(r.erros.some((x) => /2\.3\.1\.03 .*dentro do grupo 3/.test(x)), r.erros.join(' | '));
});

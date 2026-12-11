// Lucro Real: estimativa mensal, balancete de suspensão/redução, apuração trimestral/anual e PIS/Cofins não cumulativos.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../../erp-lucroreal.js');

test('Estimativa pela receita: serviços R$ 200 mil no mês', () => {
    const r = R.estimativaMensal({ ano: 2026, mes: 5, receitas: [{ atividade: 'servicos', valor: 200000 }], demaisReceitas: 5000 });
    assert.equal(r.baseIrpj, 69000);                 // 32% × 200.000 + 5.000
    assert.equal(r.irpjNormal, 10350);
    assert.equal(r.adicionalIrpj, 4900);             // 10% × (69.000 − 20.000)
    assert.equal(r.csll, 6210);                      // 9% × 69.000
    assert.equal(r.darf[0].codigo, '2362'); assert.equal(r.darf[1].codigo, '2484');
    assert.equal(r.darf[0].vencimento, '2026-06-30');
});

test('Optante: código 5993; comércio sem adicional', () => {
    const r = R.estimativaMensal({ ano: 2026, mes: 1, obrigada: false, receitas: [{ atividade: 'comercio', valor: 100000 }] });
    assert.equal(r.baseIrpj, 8000); assert.equal(r.adicionalIrpj, 0); assert.equal(r.irpj, 1200);
    assert.equal(r.csll, 1080);                      // 12% × 100.000 × 9%
    assert.equal(r.darf[0].codigo, '5993');
});

test('Balancete: prejuízo acumulado suspende; lucro menor reduz', () => {
    const e = { ano: 2026, mes: 6, receitas: [{ atividade: 'servicos', valor: 200000 }] };
    const s = R.estimativaMensal(Object.assign({}, e, { balancete: { lucroAjustadoAcumulado: -10000 } }));
    assert.equal(s.forma, 'suspensao'); assert.equal(s.irpj, 0); assert.equal(s.csll, 0);
    const d = R.estimativaMensal(Object.assign({}, e, { balancete: { lucroAjustadoAcumulado: 100000, irpjPagoAno: 10000, csllPagaAno: 5000 } }));
    // pela receita: base 64.000 → IRPJ 14.000, CSLL 5.760; pelo balancete: IRPJ 15.000 (sem adicional até 120.000) − 10.000 = 5.000; CSLL 9.000 − 5.000 = 4.000
    assert.equal(d.porReceita.irpj, 14000);
    assert.equal(d.balancete.irpjDevidoBalancete, 5000);
    assert.equal(d.irpj, 5000);
    assert.equal(d.csll, 4000);
    assert.equal(d.forma, 'reducao');
});

test('Lucro real trimestral com adições, exclusões e compensação limitada a 30%', () => {
    const r = R.lucroReal({ tipo: 'trimestral', ano: 2026, trimestre: 2, lucroAntesIR: 300000,
        adicoes: [{ descricao: 'Multas indedutíveis', valor: 20000 }, { descricao: 'Brindes', valor: 5000, csll: true }],
        exclusoes: [{ descricao: 'Dividendos recebidos', valor: 25000 }], prejuizoAnterior: 500000, baseNegativaAnterior: 10000 });
    assert.equal(r.lucroAjustado, 300000);
    assert.equal(r.compensacaoPrejuizo, 90000);      // 30% × 300.000
    assert.equal(r.lucroReal, 210000);
    assert.equal(r.saldoPrejuizo, 410000);
    assert.equal(r.irpjDevido, 31500 + 15000);       // 15% × 210.000 + 10% × (210.000 − 60.000)
    assert.equal(r.compensacaoBaseNegativa, 10000);  // saldo menor que o limite
    assert.equal(r.csll, 26100);                     // 9% × 290.000
    assert.equal(r.darf[0].codigo, '0220'); assert.equal(r.darf[1].codigo, '6012');
    assert.equal(r.darf[0].vencimento, '2026-07-31');
});

test('Prejuízo no período vira saldo para os próximos', () => {
    const r = R.lucroReal({ tipo: 'trimestral', ano: 2026, trimestre: 1, lucroAntesIR: -40000, adicoes: [{ descricao: 'Multa', valor: 10000 }], prejuizoAnterior: 5000 });
    assert.equal(r.lucroReal, 0); assert.equal(r.prejuizoPeriodo, 30000); assert.equal(r.saldoPrejuizo, 35000); assert.equal(r.irpj, 0);
});

test('Ajuste anual: desconta estimativas; saldo negativo quando pagou a mais', () => {
    const r = R.lucroReal({ tipo: 'anual', ano: 2026, lucroAntesIR: 1000000, estimativasIrpj: 250000, estimativasCsll: 80000, irrfRetido: 3000 });
    assert.equal(r.irpjDevido, 150000 + 76000);      // 15% + 10% × (1.000.000 − 240.000)
    assert.equal(r.irpj, 0); assert.equal(r.saldoNegativoIrpj, 27000);
    assert.equal(r.csll, 10000);                     // 90.000 − 80.000
    assert.equal(r.darf[0].codigo, '2430'); assert.equal(r.darf[1].codigo, '6773');
    assert.equal(r.darf[0].vencimento, '2027-03-31');
});

test('PIS/Cofins não cumulativos: débitos, créditos, ICMS, receitas financeiras e saldo credor', () => {
    const r = R.pisCofinsNaoCumulativo({ competencia: '2026-10', receitaTributada: 500000, exclusoes: 10000, icmsDestacado: 40000, receitasFinanceiras: 10000,
        creditos: [{ tipo: 'revenda', base: 300000 }, { tipo: 'energia', base: 20000 }], icmsCreditos: 20000 });
    assert.equal(r.base, 450000);
    assert.equal(r.debitoPis, 7425 + 65); assert.equal(r.debitoCofins, 34200 + 400);
    assert.equal(r.baseCreditos, 300000);
    assert.equal(r.creditoPis, 4950); assert.equal(r.creditoCofins, 22800);
    assert.equal(r.pis, 2540); assert.equal(r.cofins, 11800);
    assert.equal(r.darf[0].codigo, '6912'); assert.equal(r.darf[1].codigo, '5856');
    assert.equal(r.darf[0].vencimento, '2026-11-25');
    const c = R.pisCofinsNaoCumulativo({ competencia: '2026-11', receitaTributada: 10000, creditos: [{ tipo: 'insumos', base: 50000 }] });
    assert.equal(c.pis, 0); assert.equal(c.saldoCredorPis, 660); assert.equal(c.saldoCredorCofins, 3040);
    assert.equal(R.pisCofinsNaoCumulativo({ competencia: '2027-01' }).extinto, true);
});

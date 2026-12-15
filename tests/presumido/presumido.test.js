// Lucro Presumido: confere o motor com exemplos da Receita Federal e regras da Lei 9.249/95, 9.430/96 e LC 224/2025.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../../erp-presumido.js');

test('FAQ RFB exemplo A: comércio R$ 1,5 milhão no trimestre -> base IRPJ R$ 122.000', () => {
    const r = P.irpjCsll({ ano: 2026, trimestre: 2, receitas: [{ atividade: 'comercio', valor: 1500000 }] });
    assert.equal(r.excedenteLC224, 250000);
    assert.equal(r.baseIrpj, 122000);            // 8% × 1.250.000 + 8,8% × 250.000
    assert.equal(r.baseCsll, 183000);            // 12% × 1.250.000 + 13,2% × 250.000
});

test('FAQ RFB exemplo B: comércio 1,44 mi + serviços 360 mil, limite repartido na proporção', () => {
    const r = P.irpjCsll({ ano: 2026, trimestre: 3, receitas: [{ atividade: 'comercio', valor: 1440000 }, { atividade: 'servicos', valor: 360000 }] });
    const c = r.linhas.find(l => l.atividade === 'comercio'), s = r.linhas.find(l => l.atividade === 'servicos');
    assert.equal(c.excedenteLC224, 440000);
    assert.equal(s.excedenteLC224, 110000);
    assert.equal(c.baseIrpj, 80000 + 38720);     // 8% × 1.000.000 + 8,8% × 440.000
    assert.equal(s.baseIrpj, 80000 + 38720);     // 32% × 250.000 + 35,2% × 110.000
});

test('CSLL sem acréscimo no 1º trimestre de 2026; IRPJ já com acréscimo', () => {
    const r = P.irpjCsll({ ano: 2026, trimestre: 1, receitas: [{ atividade: 'servicos', valor: 1500000 }] });
    assert.equal(r.csllComAcrescimo, false);
    assert.equal(r.baseCsll, 480000);            // 32% × 1.500.000
    assert.equal(r.baseIrpj, 400000 + 88000);    // 32% × 1.250.000 + 35,2% × 250.000
});

test('Empresa pequena: serviços R$ 90 mil no trimestre, adicional do IRPJ e quotas', () => {
    const r = P.irpjCsll({ ano: 2026, trimestre: 4, receitas: [{ atividade: 'servicos', valor: 90000 }], demaisReceitas: 1000, irrfRetido: 300 });
    assert.equal(r.excedenteLC224, 0);
    assert.equal(r.baseIrpj, 29800);             // 32% × 90.000 + 1.000 de receita financeira
    assert.equal(r.adicionalIrpj, 0);            // base abaixo de R$ 60.000 no trimestre
    assert.equal(r.irpjDevido, 4470);
    assert.equal(r.irpj, 4170);                  // menos IRRF retido
    assert.equal(r.csll, 2682);                  // 9% × 29.800
    assert.equal(r.darf[0].codigo, '2089'); assert.equal(r.darf[1].codigo, '2372');
    assert.equal(r.darf[0].vencimento, '2027-01-29');   // último dia útil de janeiro/2027
    assert.equal(r.darf[0].quotas.length, 3);
    assert.equal(r.darf[1].quotas.length, 2);    // R$ 2.682 permite só 2 quotas de no mínimo R$ 1.000
});

test('Adicional de 10% do IRPJ sobre a base acima de R$ 60.000 no trimestre', () => {
    const r = P.irpjCsll({ ano: 2025, trimestre: 1, receitas: [{ atividade: 'servicos', valor: 300000 }] });
    assert.equal(r.baseIrpj, 96000);
    assert.equal(r.adicionalIrpj, 3600);
    assert.equal(r.irpjDevido, 14400 + 3600);
});

test('PIS/Cofins cumulativos e extinção em 2027', () => {
    const r = P.pisCofins({ competencia: '2026-11', receitaBruta: 100000, exclusoes: 2000 });
    assert.equal(r.pis, 637); assert.equal(r.cofins, 2940);
    assert.equal(r.darf[0].codigo, '8109'); assert.equal(r.darf[1].codigo, '2172');
    assert.equal(r.darf[0].vencimento, '2026-12-24');   // 25/12 é feriado: antecipa para o dia útil anterior
    assert.equal(P.pisCofins({ competencia: '2027-01', receitaBruta: 1 }).extinto, true);
});

test('IN 2.306: sobra de limite de um trimestre passa para os seguintes', () => {
    const r = P.anoCalendario({ ano: 2027, trimestres: {
        1: { receitas: [{ atividade: 'servicos', valor: 1000000 }] },     // sobra 250 mil
        2: { receitas: [{ atividade: 'servicos', valor: 1400000 }] } } });
    assert.equal(r.trimestres[1].excedenteLC224, 0);
    assert.equal(r.trimestres[2].excedenteLC224, 0);                   // limite do 2º = 1,25 mi + 250 mil
    assert.equal(r.trimestres[2].excedenteCsll, 0);
});

test('IN 2.306: CSLL em 2026 só conta a partir do 2º trimestre', () => {
    const r = P.anoCalendario({ ano: 2026, trimestres: {
        1: { receitas: [{ atividade: 'comercio', valor: 1500000 }] },
        2: { receitas: [{ atividade: 'comercio', valor: 1500000 }] } } });
    assert.equal(r.trimestres[1].excedenteLC224, 250000);
    assert.equal(r.trimestres[1].excedenteCsll, 0);
    assert.equal(r.trimestres[2].excedenteLC224, 250000);
    assert.equal(r.trimestres[2].excedenteCsll, 250000);
});

test('IN 2.306: ano abaixo de R$ 5 mi -> sem acréscimo no 4º e diferença dos anteriores deduzida', () => {
    const t = v => ({ receitas: [{ atividade: 'comercio', valor: v }] });
    const r = P.anoCalendario({ ano: 2027, trimestres: { 1: t(1500000), 2: t(1500000), 3: t(1500000), 4: t(300000) } });
    assert.equal(r.trimestres[1].excedenteLC224, 250000);
    assert.equal(r.trimestres[4].excedenteLC224, 0);
    // cada trimestre anterior: base IRPJ cai 0,8% × 250 mil = 2.000 -> IRPJ 15% + adicional 10% = 500; CSLL 1,2% × 250 mil × 9% = 270
    assert.equal(r.recalculo.diferencaIrpj, 1500);
    assert.equal(r.recalculo.diferencaCsll, 810);
    assert.equal(r.trimestres[4].deducaoIrpj, 1500);
    // 4º: base 24.000 -> IRPJ 3.600 - 1.500 = 2.100; CSLL 36.000 × 9% = 3.240 - 810 = 2.430
    assert.equal(r.trimestres[4].irpj, 2100);
    assert.equal(r.trimestres[4].csll, 2430);
});

test('IN 2.306: excesso do ano maior que o já tributado -> 4º tributa só a diferença', () => {
    const t = v => ({ receitas: [{ atividade: 'comercio', valor: v }] });
    const r = P.anoCalendario({ ano: 2027, trimestres: { 1: t(1500000), 2: t(1250000), 3: t(1250000), 4: t(2000000) } });
    assert.equal(r.trimestres[4].excedenteLC224, 750000);   // ano 6 mi - 5 mi = 1 mi; já tributado 250 mil
    assert.equal(r.recalculo.diferencaIrpj, 0);
});

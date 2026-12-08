// Simples Nacional: confere tabelas, partilha e casos especiais contra a LC 123/2006 e a LC 214/2025.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../../erp-simples.js');

test('cada linha de partilha soma 100% (2018–2026 e 2027–2028)', () => {
    [['2018', S.T2018], ['2027', S.T2027]].forEach(([v, T]) => {
        Object.keys(T).forEach((an) => {
            T[an].part.forEach((linha, i) => {
                const soma = Object.values(linha).reduce((a, b) => a + b, 0);
                assert.ok(Math.abs(soma - 100) < 0.011, `${v} Anexo ${an} faixa ${i + 1} soma ${soma}`);
            });
            if (T[an].tetoIss) {
                const s = Object.values(T[an].tetoIss.part).reduce((a, b) => a + b, 0);
                assert.ok(Math.abs(s - 100) < 0.011, `${v} Anexo ${an} teto ISS soma ${s}`);
            }
        });
    });
});

test('Anexo III, 2ª faixa: alíquota efetiva e partilha', () => {
    const r = S.calcular({ comp: '2026-11', rbt12: 300000, parcelas: [{ atividade: 14, valor: 30000 }] });
    const l = r.linhas[0];
    assert.equal(l.faixa, 2);
    assert.equal(l.ef, 8.08);   // (300000 × 11,2% − 9.360) ÷ 300000
    assert.deepEqual(r.tributos, { IRPJ: 96.96, CSLL: 84.84, COFINS: 340.57, PIS: 73.93, CPP: 1052.02, ISS: 775.68 });
    assert.equal(r.das, 2424);
});

test('ISS retido sai do DAS; os demais tributos continuam', () => {
    const r = S.calcular({ comp: '2026-11', rbt12: 300000, parcelas: [{ atividade: 15, valor: 30000 }] });
    assert.equal(r.tributos.ISS, undefined);
    assert.equal(r.das, S.r2(2424 - 775.68));
});

test('teto de 5% do ISS no Anexo III, 5ª faixa', () => {
    const r = S.calcular({ comp: '2026-11', rbt12: 3000000, parcelas: [{ atividade: 14, valor: 100000 }] });
    const l = r.linhas[0];
    assert.equal(l.faixa, 5);
    assert.ok(l.ef > 14.92537);
    assert.equal(r.tributos.ISS, 5000);   // 5% da receita
    const resto = (l.ef - 5) / 100 * 100000;
    assert.equal(r.tributos.CPP, Math.round(resto * 0.6526 * 100) / 100);
});

test('revenda com ICMS-ST e PIS/Cofins monofásico tira esses tributos', () => {
    const cheio = S.calcular({ comp: '2026-11', rbt12: 500000, parcelas: [{ atividade: 1, valor: 10000 }] });
    const seg = S.calcular({ comp: '2026-11', rbt12: 500000, parcelas: [{ atividade: 2, valor: 10000, st: true, mono: true }] });
    assert.ok(cheio.tributos.ICMS > 0 && cheio.tributos.PIS > 0);
    assert.equal(seg.tributos.ICMS, undefined);
    assert.equal(seg.tributos.PIS, undefined);
    assert.equal(seg.tributos.COFINS, undefined);
    assert.equal(seg.tributos.CPP, cheio.tributos.CPP);
});

test('exportação de mercadoria: sem ICMS, PIS e Cofins', () => {
    const r = S.calcular({ comp: '2026-11', rbt12: 500000, parcelas: [{ atividade: 3, valor: 10000 }] });
    assert.deepEqual(Object.keys(r.tributos).sort(), ['CPP', 'CSLL', 'IRPJ']);
});

test('Fator R: 28% ou mais vai para o Anexo III; abaixo, Anexo V', () => {
    const a = S.calcular({ comp: '2026-11', rbt12: 200000, fs12: 56000, parcelas: [{ atividade: 11, valor: 10000 }] });
    const b = S.calcular({ comp: '2026-11', rbt12: 200000, fs12: 55999, parcelas: [{ atividade: 11, valor: 10000 }] });
    assert.equal(a.linhas[0].anexo, 'III');
    assert.equal(b.linhas[0].anexo, 'V');
});

test('transporte intermunicipal (§ 5º-E): Anexo III sem ISS e com o ICMS do Anexo I', () => {
    const r = S.calcular({ comp: '2026-11', rbt12: 300000, parcelas: [{ atividade: 34, valor: 10000 }] });
    assert.equal(r.tributos.ISS, undefined);
    const e1 = S.efetiva(S.T2018, 'I', 300000);
    assert.equal(r.tributos.ICMS, Math.round(10000 * e1.ef / 100 * 0.34 * 100) / 100);
});

test('2027: PIS/Cofins viram CBS, entra IBS e a regra da 6ª faixa muda', () => {
    const r = S.calcular({ comp: '2027-02', rbt12: 300000, parcelas: [{ atividade: 14, valor: 30000 }] });
    assert.equal(r.vigencia, '2027');
    assert.equal(r.tributos.PIS, undefined);
    assert.equal(r.tributos.COFINS, undefined);
    assert.ok(r.tributos.CBS > 0 && r.tributos.IBS > 0);
    assert.ok(Math.abs(r.das - 2424) <= 0.02);    // mesma alíquota efetiva; o arredondamento é por tributo
    assert.equal(S.T2027.III.faixas[5][1], 32.9);
});

test('acima de R$ 4,8 milhões: fora do Simples e aviso', () => {
    const r = S.calcular({ comp: '2026-11', rbt12: 5000000, parcelas: [{ atividade: 14, valor: 1000 }] });
    assert.equal(r.linhas[0].fora_do_simples, true);
    assert.ok(r.avisos.some((a) => a.t === 'vermelho'));
});

test('declaração do Integra Contador: atividades, receita interna/externa e qualificações', () => {
    const d = S.montarDeclaracao({ cnpj: '12.345.678/0001-95', comp: '2026-11', tipo: 1, transmitir: false,
        parcelas: [{ atividade: 2, valor: 4000, st: true }, { atividade: 14, valor: 6000 }, { atividade: 30, valor: 1000 }],
        folhas: [{ comp: '2025-11', valor: 2000 }], valoresComparacao: null });
    assert.equal(d.cnpjCompleto, '12345678000195');
    assert.equal(d.pa, 202611);
    assert.equal(d.indicadorTransmissao, false);
    assert.equal(d.declaracao.receitaPaCompetenciaInterno, 10000);
    assert.equal(d.declaracao.receitaPaCompetenciaExterno, 1000);
    const ats = d.declaracao.estabelecimentos[0].atividades;
    assert.equal(ats.length, 3);
    const st = ats.find((a) => a.idAtividade === 2);
    assert.deepEqual(st.receitasAtividade[0].qualificacoesTributarias, [{ codigoTributo: 1007, id: 8 }]);
    const soma = ats.reduce((s, a) => s + a.valorAtividade, 0);
    assert.equal(soma, 11000);   // regra ISN_021: soma das atividades = receita do PA
    assert.equal(d.declaracao.folhasSalario[0].pa, 202511);
});

test('sugestão de atividade pela nota', () => {
    assert.deepEqual(S.sugerirParcelas({ valor_produtos: 100, cfop: '5405' }, { anexo_mercadorias: 'I' }), [{ atividade: 2, valor: 100, st: true, mono: false }]);
    assert.deepEqual(S.sugerirParcelas({ valor_servicos: 50, iss_retido: true }, { anexo_servicos: 'III' }), [{ atividade: 15, valor: 50, st: false, mono: false }]);
    assert.deepEqual(S.sugerirParcelas({ valor_servicos: 50 }, { anexo_servicos: 'FR' }), [{ atividade: 11, valor: 50, st: false, mono: false }]);
});

test('comparação com a Receita acusa diferença de 1 centavo', () => {
    const c = S.comparar({ IRPJ: 10, ISS: 5 }, S.valoresDaReceita([{ codigoTributo: 1001, valor: 10 }, { codigoTributo: 1010, valor: 5.01 }]));
    assert.equal(c.find((x) => x.tributo === 'IRPJ').igual, true);
    assert.equal(c.find((x) => x.tributo === 'ISS').igual, false);
});

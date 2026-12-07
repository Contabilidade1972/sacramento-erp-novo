// Ligação do título à nota pelo número e pela parcela informados no próprio título (nota_numero / nota_parcela).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../../erp-exportador-contabil.js');

// Notas já convertidas, no formato que casarTitulos recebe (só os campos que ele usa).
const CLI = '99888777000166';
const nota = (numero, dups) => ({ numero: String(numero), chave: 'CH' + numero, especie: 'NFE', serie: '1', cnpj: CLI, direcao: 'saida', servico: false,
    dups: dups.map(([venc, valor], i) => ({ vencimento: venc, valor, parcela: String(i + 1).padStart(3, '0'), titulo: numero + '-' + (i + 1) })) });
const tit = (id, valor, extra) => Object.assign({ id, tipo: 'receber', cnpj: CLI, vencimento: '2026-12-10', data_pagamento: '2026-12-10', valor, descricao: '' }, extra || {});

test('sem número no título, duas notas com o mesmo CNPJ e valor ficam pendentes', () => {
    const r = D.casarTitulos([tit('a', 500)], [nota(10, [['2026-12-10', 500]]), nota(11, [['2026-12-10', 500]])]);
    assert.equal(r.vinculos.length, 0);
    assert.match(r.pendentes[0].motivo, /Mais de uma nota/);
});

test('número da nota no título resolve o empate', () => {
    const r = D.casarTitulos([tit('a', 500, { nota_numero: '0011' })], [nota(10, [['2026-12-10', 500]]), nota(11, [['2026-12-10', 500]])]);
    assert.equal(r.pendentes.length, 0);
    assert.equal(r.vinculos[0].nota.numero, '11');
    assert.match(r.vinculos[0].criterio, /Nota informada no título/);
});

test('parcela informada escolhe entre parcelas de mesmo valor', () => {
    const n = nota(20, [['2026-11-10', 300], ['2026-12-10', 300], ['2027-01-10', 300]]);
    const r = D.casarTitulos([tit('a', 300, { nota_numero: '20', nota_parcela: '3', vencimento: '2026-12-10' })], [n]);
    assert.equal(r.pendentes.length, 0);
    assert.equal(r.vinculos[0].slot, 2);
});

test('número informado que não existe, ou valor que não bate, vira pendência (não liga por CNPJ e valor)', () => {
    const notas = [nota(30, [['2026-12-10', 400]])];
    let r = D.casarTitulos([tit('a', 400, { nota_numero: '31' })], notas);
    assert.equal(r.vinculos.length, 0);
    assert.match(r.pendentes[0].motivo, /nota 31 informada/);
    r = D.casarTitulos([tit('b', 999, { nota_numero: '30' })], notas);
    assert.equal(r.vinculos.length, 0);
    assert.match(r.pendentes[0].motivo, /não bate com nenhuma parcela da NF-e 30/);
});

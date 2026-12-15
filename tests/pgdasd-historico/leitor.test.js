const test = require('node:test');
const assert = require('node:assert');
const L = require('../../erp-pgdasd-leitor.js');

const TEXTO = [
  'Programa Gerador do Documento de Arrecadação do Simples Nacional - Declaratório',
  'Declaração Original',
  'Nº da Declaração: 12345678202512001',
  'CNPJ Básico: 12.345.678 Nome empresarial: EMPRESA TESTE LTDA',
  'Período de Apuração (PA): 12/2025',
  '2) Informações da Declaração',
  '2.1) Discriminativo de Receitas',
  'Valores em R$ Mercado Interno Mercado Externo Total',
  'Receita Bruta do PA (RPA) - Competência 12.500,00 1.000,00 13.500,00',
  'Receita bruta acumulada nos doze meses anteriores ao PA (RBT12) 120.500,00 0,00 120.500,00',
  '2.2) Receitas Brutas Anteriores (R$)',
  '2.2.1) Mercado Interno',
  '12/2024 9.000,00 01/2025 10.000,00 02/2025 10.000,00 03/2025 10.000,00',
  '04/2025 10.000,00 05/2025 10.000,00 06/2025 10.000,00 07/2025 10.000,00',
  '08/2025 10.000,00 09/2025 10.000,00 10/2025 10.000,00 11/2025 11.000,00',
  '2.2.2) Mercado Externo',
  '12/2024 0,00 01/2025 0,00 11/2025 500,00',
  '2.3) Folha de Salários Anteriores (R$)',
  '12/2024 3.000,00 01/2025 3.100,00 11/2025 3.500,00',
  '3) Cálculo do Valor Devido'
].join('\n');

test('lê período, número, receita do mês, anteriores e folhas', function () {
  const r = L.ler(TEXTO);
  assert.strictEqual(r.pa, '2025-12');
  assert.strictEqual(r.numero, '12345678202512001');
  assert.deepStrictEqual(r.rpa, { interno: 12500, externo: 1000, total: 13500 });
  assert.strictEqual(Object.keys(r.anteriores).length, 12);
  assert.deepStrictEqual(r.anteriores['2024-12'], { interno: 9000, externo: 0 });
  assert.deepStrictEqual(r.anteriores['2025-05'], { interno: 10000 });
  assert.deepStrictEqual(r.anteriores['2025-11'], { interno: 11000, externo: 500 });
  assert.deepStrictEqual(r.folhas, { '2024-12': 3000, '2025-01': 3100, '2025-11': 3500 });
  assert.deepStrictEqual(r.avisos, []);
});

test('juntar: a receita do próprio período vence a lista de anteriores', function () {
  const a = L.ler(TEXTO);
  const b = L.ler(TEXTO.replace('12/2025', '12/2026').replace(/\n12\/2024[^\n]*/, '\n12/2025 99,00').replace('Receita Bruta do PA (RPA) - Competência 12.500,00 1.000,00 13.500,00', 'Receita Bruta do PA (RPA) - Competência 20.000,00 0,00 20.000,00'));
  const m = L.juntar([b, a]);
  assert.strictEqual(m['2025-12'].interno, 12500);   // declarado no próprio PA 12/2025
  assert.strictEqual(m['2025-12'].origem, 'periodo');
  assert.strictEqual(m['2026-12'].interno, 20000);
  assert.strictEqual(m['2025-01'].interno, 10000);
});

// Leiaute real do PDF da Receita (valores fictícios): período com dia, rótulos em duas linhas e 2 anos de receitas anteriores
const REAL = [
  'Programa Gerador do Documento de Arrecadação', 'do Simples Nacional - Declaratório', 'Declaração Original',
  'Período de Apuração: 01/12/2025 a 31/12/2025', '.', '1. Identificação do Contribuinte', 'CNPJ Matriz: 00.000.000/0001-00',
  'Nome empresarial: EMPRESA TESTE', 'Regime de Apuração: Competência', 'Nº da Declaração: 00000000202512001',
  '2.Apuração do Simples Nacional', '2.1 Discriminativo de Receitas', 'Mercado Interno Mercado Externo Total', 'Total de Receitas Brutas (R$)',
  'Receita Bruta do PA (RPA) - Competência 10.000,00 0,00 10.000,00', 'Receita bruta acumulada nos doze meses anteriores',
  '120.000,00 0,00 120.000,00', 'ao PA (RBT12)', 'Receita bruta acumulada nos doze meses anteriores', 'ao PA proporcionalizada (RBT12p)', '0,00 0,00 0,00',
  '2.2) Receitas Brutas Anteriores (R$)', '2.2.1) Mercado Interno',
  '12/2023 5,00 01/2024 1,00 02/2024 1,00 03/2024 1,00', '04/2024 1,00 05/2024 1,00 06/2024 1,00 07/2024 1,00', '08/2024 1,00 09/2024 1,00 10/2024 1,00 11/2024 1,00',
  '12/2024 10.000,00 01/2025 10.000,00 02/2025 10.000,00 03/2025 10.000,00', '04/2025 10.000,00 05/2025 10.000,00 06/2025 10.000,00 07/2025 10.000,00',
  '08/2025 10.000,00 09/2025 10.000,00 10/2025 10.000,00 11/2025 10.000,00',
  '2.2.2) Mercado Externo', '12/2024 0,00 01/2025 0,00 11/2025 0,00', '2.3) Folha de Salários Anteriores (R$)', '2.4) Fator r', '3. Informações da Recepção da Declaração'
].join('\n');

test('leiaute real: período com dia, RBT12 conferido e 24 meses anteriores', function () {
  const r = L.ler(REAL);
  assert.strictEqual(r.pa, '2025-12');
  assert.strictEqual(r.rbt12, 120000);
  assert.strictEqual(r.rbt12_conferido, true);
  assert.strictEqual(Object.keys(r.anteriores).length, 24);
  assert.deepStrictEqual(r.folhas, {});
  assert.deepStrictEqual(r.avisos, []);
  const errado = L.ler(REAL.replace('11/2025 10.000,00', '11/2025 9.000,00'));
  assert.strictEqual(errado.rbt12_conferido, false);
  assert.match(errado.avisos.join(' '), /não bate com o RBT12/);
});

test('texto sem as seções gera avisos, sem quebrar', function () {
  const r = L.ler('qualquer coisa');
  assert.strictEqual(r.pa, null);
  assert.strictEqual(r.avisos.length, 3);
});

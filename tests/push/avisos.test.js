'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { montarAvisos } = require('../../api/push-avisos.js');

test('avisos do dia: contas vencidas, hoje e amanhã; certificado em 30/15/7/3/1/0 dias; obrigações', () => {
    const hoje = '2026-12-07';
    const L = montarAvisos({
        pagar: [{ valor: 100, vencimento: '2026-12-01' }, { valor: 50.5, vencimento: '2026-12-07' }, { valor: 10, vencimento: '2026-12-08' }],
        receber: [{ valor: 200, vencimento: '2026-12-07' }],
        certificados: [{ tipo: 'A1', validade_fim: '2027-01-06' }, { tipo: 'A1', validade_fim: '2026-12-20' }, { tipo: 'A3', validade_fim: '2026-12-07' }],
        obrigacoes: [{ nome: 'DAS', competencia: '11/2026', data_vencimento: '2026-12-07', status: 'pendente' }, { nome: 'DCTFWeb', data_vencimento: '2026-12-08', status: 'Transmitida' }]
    }, hoje);
    assert.deepEqual(L, [
        '1 conta(s) a pagar vencida(s): R$ 100,00',
        '1 conta(s) a pagar vencem hoje: R$ 50,50',
        '1 conta(s) a pagar vencem amanhã: R$ 10,00',
        '1 recebimento(s) previsto(s) para hoje: R$ 200,00',
        'Certificado digital A1 vence em 30 dia(s) (06/01/2027).',
        'Certificado digital A3 vence HOJE.',
        'Obrigação vence hoje: DAS (11/2026).'
    ]);
    assert.deepEqual(montarAvisos({}, hoje), []);
});

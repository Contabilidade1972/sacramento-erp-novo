// Testes do gerador e do validador do "Leiaute com separador".
// Rodar: npm test
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const D = require('../../erp-exportador-contabil.js');
const { CASOS, SONDAGENS } = require('./casos.js');

const PASTA = path.join(__dirname, '..', '..', 'docs', 'exportacao-contabil', 'exemplos');
const ler = (arq) => fs.readFileSync(path.join(PASTA, arq), 'latin1');

// Compara linha a linha para a mensagem de erro mostrar o campo que mudou.
function compararArquivos(gerado, esperado, arquivo) {
    const g = gerado.split('\r\n'), e = esperado.split('\r\n');
    for (let i = 0; i < Math.max(g.length, e.length); i++) {
        if (g[i] === e[i]) continue;
        const cg = (g[i] || '').split('|'), ce = (e[i] || '').split('|');
        const dif = [];
        for (let k = 1; k < Math.max(cg.length, ce.length) - 1; k++) if (cg[k] !== ce[k]) dif.push(`campo ${k}: gerado "${cg[k]}" · esperado "${ce[k]}"`);
        assert.fail(`${arquivo}, linha ${i + 1} (${ce[1] || cg[1]}): ${dif.slice(0, 6).join('; ')}` + (dif.length ? '' : ` — tamanhos ${cg.length - 2} x ${ce.length - 2}`));
    }
}

test('todos os exemplos aceitos pelo sistema contábil têm um caso de teste', () => {
    const exemplos = fs.readdirSync(PASTA).filter((f) => f.endsWith('.txt') && !SONDAGENS.includes(f)).sort();
    assert.deepEqual(CASOS.map((c) => c.arquivo).sort(), exemplos);
});

for (const caso of CASOS) {
    test(`gera ${caso.arquivo} igual ao arquivo aceito pelo sistema contábil`, () => {
        const gerado = D.gerarTexto({ empresa: caso.empresa, registros: caso.registros });
        compararArquivos(gerado, ler(caso.arquivo), caso.arquivo);
        assert.equal(Buffer.from(D.paraLatin1(gerado)).equals(fs.readFileSync(path.join(PASTA, caso.arquivo))), true, 'bytes diferentes');
    });
    test(`validador aprova ${caso.arquivo}`, () => {
        const v = D.validar(ler(caso.arquivo));
        assert.deepEqual(v.erros, []);
    });
}

test('cada registro gerado tem exatamente o número de campos do importador 10.6A-11', () => {
    const esperado = { '0115': 92, '0200': 12, '1000': 97, '1020': 19, '1030': 119, '2000': 77, '2020': 14, '2030': 126,
        '3000': 32, '3020': 11, '5100': 24, '0010': 32, '0020': 33, '0100': 91, '1500': 14, '2500': 22, '5200': 25, '6000': 5, '6100': 10 };
    for (const [reg, n] of Object.entries(esperado)) {
        const l = D.linha(reg, {});
        assert.equal(l.slice(1, -1).split('|').length, n, reg);
        assert.equal(D.LEIAUTE[reg].total, n, reg);
    }
});

test('validador aponta o número de campos errado nos arquivos de sondagem', () => {
    for (const arq of SONDAGENS) {
        const txt = ler(arq);
        const v = D.validar(txt);
        const linhas = txt.split('\r\n').filter(Boolean);
        linhas.forEach((l, i) => {
            const c = l.slice(1, -1).split('|');
            const def = D.LEIAUTE[c[0]];
            const temErro = v.erros.some((e) => e.startsWith(`Linha ${i + 1}: ${c[0]} deve ter`));
            assert.equal(temErro, c.length !== def.total, `${arq} linha ${i + 1} (${c[0]} com ${c.length} campos)`);
        });
    }
});

test('0200 com 11 campos é recusado e com 12 é aceito', () => {
    const v = D.validar(ler('teste-0200-campos.txt'));
    assert.ok(v.erros.some((e) => /^Linha 2: 0200 deve ter 12 campos \(tem 11\)/.test(e)));
    assert.ok(!v.erros.some((e) => /^Linha 3:/.test(e)));
});

test('validador: lote desbalanceado, CRLF, subsérie vazia e chave da NF-e', () => {
    const base = '|0000|11222333000181|\r\n';
    let v = D.validar(base + '|6000|X||||\r\n|6100|03/11/2026|5|24|10,00|1|X||||\r\n');
    assert.deepEqual(v.erros, []);
    v = D.validar(base + '|6000|D||||\r\n|6100|03/11/2026|5||10,00|1|X||||\r\n|6100|03/11/2026||6|9,99|1|X||||\r\n');
    assert.ok(v.erros.some((e) => /débito 10,00 diferente do crédito 9,99/.test(e)));
    v = D.validar('|0000|11222333000181|\n');
    assert.ok(v.erros.includes('Quebra de linha deve ser CRLF.'));
    v = D.validar(base + '|5200|36|1||2002|25/11/2026|26/11/2026|750,00|||||||||||||||x|2002-1|\r\n');
    assert.ok(v.erros.some((e) => /subsérie vazia/.test(e)));
    v = D.validar(base + D.linha('2000', { especie: 36, inscricao: '44555666000181', acumulador: 200, cfop: 5102, numero: 1, dataSaida: '2026-11-10', dataEmissao: '2026-11-10', valorContabil: 10 }) + '\r\n');
    assert.ok(v.erros.some((e) => /exige chave de 44 dígitos/.test(e)));
    v = D.validar(base + '|6000|X||||\r\n|6100|31/11/2026|5|24|10,00|1|X||||\r\n');
    assert.ok(v.erros.some((e) => /data inexistente/.test(e)));
});

test('formatação: vírgula decimal, arredondamento meio para cima e texto seguro', () => {
    assert.equal(D.dec(2.4375, 2), '2,44');
    assert.equal(D.dec(1.005, 2), '1,01');
    assert.equal(D.dec(1175.25 * 0.1 / 100, 2), '1,18');
    assert.equal(D.dec(-2.5, 0), '-3');
    assert.equal(D.dec('1.234,5', 2), '1234,50');
    assert.equal(D.data('2026-11-05T10:00:00-03:00'), '05/11/2026');
    assert.equal(D.texto('Nota | com\r\nquebra “aspas” — travessão ✓'), 'Nota com quebra "aspas" - travessão');
    assert.equal(D.formatar(0, '2'), '0,00');
    assert.equal(D.formatar(0, 'N'), '0');
    assert.equal(D.formatar('', '2'), '');
    assert.throws(() => D.linha('1000', { campoQueNaoExiste: 1 }), /não existe no leiaute/);
    assert.throws(() => D.linha('9999', {}), /não está na tabela/);
});

test('arquivo sai em ISO-8859-1', () => {
    const b = D.paraLatin1(D.gerarTexto({ empresa: '11222333000181', registros: [{ reg: '0220', codigo: 1, descricao: 'AÇÃO É ÓTIMA' }] }));
    assert.deepEqual(Array.from(b.slice(31, 35)), [0x41, 0xC7, 0xC3, 0x4F]);
});

test('lote contábil: tipo X, D, C e V conforme as partidas', () => {
    const p = (tipo, conta, valor) => ({ tipo, conta, valor });
    assert.equal(D.loteContabil({ data: '2026-11-01', partidas: [p('D', 1, 5), p('C', 2, 5)] }).tipo, 'X');
    assert.equal(D.loteContabil({ data: '2026-11-01', partidas: [p('D', 1, 5), p('C', 2, 2), p('C', 3, 3)] }).tipo, 'D');
    const c = D.loteContabil({ data: '2026-11-01', partidas: [p('D', 1, 2), p('D', 3, 3), p('C', 2, 5)] });
    assert.equal(c.tipo, 'C');
    assert.equal(c.filhos[0].credito, 2);
    assert.equal(D.loteContabil({ data: '2026-11-01', partidas: [p('D', 1, 2), p('D', 3, 3), p('C', 2, 4), p('C', 4, 1)] }).tipo, 'V');
});

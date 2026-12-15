/* erp-pgdasd-leitor.js — lê o PDF da declaração do PGDAS-D devolvido pela Receita (Integra Contador)
 * e tira dele as receitas e folhas que a própria declaração informa:
 *   - Receita bruta do período (mercado interno e externo);
 *   - "Receitas Brutas Anteriores" (mercado interno e externo, mês a mês);
 *   - "Folha de Salários Anteriores" (mês a mês, quando houver).
 * Funciona no navegador (texto pelo pdf.js) e no Node (testes, com o texto já extraído).
 */
(function (raiz) {
    'use strict';
    const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    const PDFJS_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

    function num(s) { return Number(String(s).replace(/\./g, '').replace(',', '.')); }
    function comp(mm, aaaa) { return aaaa + '-' + mm; }
    function mesMenos(c, d) { let a = parseInt(c.slice(0, 4), 10), m = parseInt(c.slice(5, 7), 10) - 1 - d; a += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return a + '-' + String(m + 1).padStart(2, '0'); }
    // pares "MM/AAAA valor" dentro de um trecho
    function pares(trecho) {
        const out = {}; const re = /(\d{2})\/(\d{4})\s*:?\s*(?:R\$\s*)?(-?\d{1,3}(?:\.\d{3})*,\d{2})/g; let m;
        while ((m = re.exec(trecho))) { const mm = parseInt(m[1], 10); if (mm >= 1 && mm <= 12) out[comp(m[1], m[2])] = num(m[3]); }
        return out;
    }
    function fatia(texto, inicio, fins) {
        const i = texto.search(inicio); if (i < 0) return '';
        const resto = texto.slice(i);
        let fim = resto.length;
        fins.forEach(function (f) { const j = resto.slice(1).search(f); if (j >= 0 && j + 1 < fim) fim = j + 1; });
        return resto.slice(0, fim);
    }

    function ler(texto) {
        const t = String(texto || '').replace(/ /g, ' ');
        const r = { pa: null, numero: null, rpa: null, rbt12: null, anteriores: {}, folhas: {}, avisos: [] };
        const mPa = /Per[ií]odo\s+de\s+Apura[çc][ãa]o[^0-9]{0,30}(?:\d{2}\/)?(\d{2})\/(\d{4})/i.exec(t);
        if (mPa) r.pa = comp(mPa[1], mPa[2]);
        const mNum = /(?:N[º°o.]*\s*(?:da\s+)?Declara[çc][ãa]o|Declara[çc][ãa]o\s*n[º°o.]*)[^0-9]{0,10}(\d{17})/i.exec(t);
        if (mNum) r.numero = mNum[1];
        // Receita do próprio período: os três primeiros valores depois do rótulo (interno, externo, total)
        const tRpa = fatia(t, /Receita\s+Bruta\s+do\s+PA/i, [/Receita\s+bruta\s+acumulada/i, /RBT12/]);
        const vals = (tRpa.match(/-?\d{1,3}(?:\.\d{3})*,\d{2}/g) || []).map(num);
        if (vals.length >= 3) r.rpa = { interno: vals[0], externo: vals[1], total: vals[2] };
        else if (vals.length >= 1) r.rpa = { interno: vals[0], externo: 0, total: vals[0] };
        // RBT12 informado pela própria declaração (serve para conferir a leitura dos meses)
        const tRbt = fatia(t, /Receita\s+bruta\s+acumulada\s+nos\s+doze\s+meses\s+anteriores/i, [/proporcionalizada/i, /RBT12p/]);
        const vRbt = tRbt.match(/-?\d{1,3}(?:\.\d{3})*,\d{2}/);
        if (vRbt) r.rbt12 = num(vRbt[0]);
        // Receitas brutas anteriores
        const tAnt = fatia(t, /Receitas\s+Brutas\s+Anteriores/i, [/Folhas?\s+de\s+Sal[áa]rios\s+Anteriores/i, /\n\s*3[.)]\s/]);
        if (tAnt) {
            const tInt = fatia(tAnt, /Mercado\s+Interno/i, [/Mercado\s+Externo/i]);
            const tExt = fatia(tAnt, /Mercado\s+Externo/i, []);
            const pi = pares(tInt), pe = pares(tExt);
            Object.keys(pi).forEach(function (c) { r.anteriores[c] = { interno: pi[c] }; });
            Object.keys(pe).forEach(function (c) { r.anteriores[c] = r.anteriores[c] || {}; r.anteriores[c].externo = pe[c]; });
            if (!tInt && !tExt) { const pa = pares(tAnt); Object.keys(pa).forEach(function (c) { r.anteriores[c] = { interno: pa[c], externo: 0 }; }); }
        }
        const tFol = fatia(t, /Folhas?\s+de\s+Sal[áa]rios\s+Anteriores/i, [/\n\s*2\.4[.)]?\s/, /\n\s*3[.)]\s/, /Valor\s+Informado/i]);
        if (tFol) r.folhas = pares(tFol);
        if (!r.pa) r.avisos.push('Não achei o período de apuração no PDF.');
        if (r.pa && r.rbt12 != null && Object.keys(r.anteriores).length) {
            // até 12/2026: os 12 meses anteriores ao PA; a partir de 01/2027: os 12 meses antes do mês anterior
            const des = r.pa >= '2027-01' ? 1 : 0; let soma = 0, faltam = 0;
            for (let i = 12 + des; i >= 1 + des; i--) { const c = mesMenos(r.pa, i); const a = r.anteriores[c]; if (!a) faltam++; else soma += Number(a.interno || 0) + Number(a.externo || 0); }
            soma = Math.round(soma * 100) / 100; r.rbt12_conferido = !faltam && Math.abs(soma - r.rbt12) < 0.02;
            if (!faltam && !r.rbt12_conferido) r.avisos.push('A soma dos 12 meses lidos (' + soma.toFixed(2) + ') não bate com o RBT12 da declaração (' + r.rbt12.toFixed(2) + '): confira os valores.');
        }
        if (!r.rpa) r.avisos.push('Não achei a receita do período no PDF.');
        if (!Object.keys(r.anteriores).length) r.avisos.push('Não achei as receitas brutas anteriores no PDF.');
        return r;
    }

    // Junta várias leituras (uma por declaração) num quadro mês a mês. A declaração mais recente vence.
    function juntar(leituras) {
        const meses = {};
        const ord = leituras.filter(function (l) { return l && l.pa; }).sort(function (a, b) { return a.pa < b.pa ? -1 : 1; });
        ord.forEach(function (l) {
            Object.keys(l.anteriores).forEach(function (c) {
                const m = meses[c] = meses[c] || { interno: 0, externo: 0 }; const a = l.anteriores[c];
                if (m.origem === 'periodo') return;
                if (a.interno != null) m.interno = a.interno;
                if (a.externo != null) m.externo = a.externo;
                m.origem = 'anteriores'; m.pa_fonte = l.pa;
            });
            Object.keys(l.folhas).forEach(function (c) { meses[c] = Object.assign(meses[c] || {}, { folha: l.folhas[c] }); });
        });
        // a receita declarada no próprio período tem prioridade sobre a lista de anteriores
        ord.forEach(function (l) { if (l.rpa) meses[l.pa] = Object.assign(meses[l.pa] || {}, { interno: l.rpa.interno, externo: l.rpa.externo, origem: 'periodo', pa_fonte: l.pa, numero: l.numero || null }); });
        return meses;
    }

    // ---- navegador: texto do PDF em base64, linha a linha ----
    let carregando = null;
    function carregarPdfJs() {
        if (raiz.pdfjsLib) return Promise.resolve(raiz.pdfjsLib);
        if (carregando) return carregando;
        carregando = new Promise(function (ok, erro) {
            const s = document.createElement('script'); s.src = PDFJS;
            s.onload = function () { raiz.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER; ok(raiz.pdfjsLib); };
            s.onerror = function () { erro(new Error('Não consegui carregar o leitor de PDF.')); };
            document.head.appendChild(s);
        });
        return carregando;
    }
    async function textoDoPdf(b64) {
        const lib = await carregarPdfJs();
        const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        const doc = await lib.getDocument({ data: u8, isEvalSupported: false }).promise;
        const linhas = [];
        for (let p = 1; p <= doc.numPages; p++) {
            const pg = await doc.getPage(p); const tc = await pg.getTextContent();
            const porY = {};
            tc.items.forEach(function (it) { if (!it.str) return; const y = Math.round(it.transform[5]); (porY[y] = porY[y] || []).push({ x: it.transform[4], s: it.str }); });
            Object.keys(porY).map(Number).sort(function (a, b) { return b - a; }).forEach(function (y) {
                linhas.push(porY[y].sort(function (a, b) { return a.x - b.x; }).map(function (i) { return i.s; }).join(' ').replace(/\s+/g, ' ').trim());
            });
        }
        return linhas.join('\n');
    }

    const api = { ler: ler, juntar: juntar, pares: pares, textoDoPdf: textoDoPdf };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    raiz.ERPPgdasdLeitor = api;
})(typeof window !== 'undefined' ? window : globalThis);

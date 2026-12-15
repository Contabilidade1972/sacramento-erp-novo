/* ERPSimples — motor de cálculo do Simples Nacional (PGDAS-D).
 * Base legal: LC 123/2006, Anexos I a V (redação da LC 155/2016, vigência 2018 a 2026) e
 * Anexos XVIII a XXII da LC 214/2025 (redação da LC 227/2026) para os anos-calendário 2027 e 2028.
 * Partilha por tributo, teto de 5% do ISS (Anexos III e IV, 5ª faixa), segregação de receitas
 * (ST de ICMS, PIS/Cofins monofásico, ISS retido, exportação, locação de bens móveis,
 * transporte/comunicação do art. 18, § 5º-E, e atividades com IPI e ISS) e montagem da
 * declaração para o Integra Contador (PGDASD/TRANSDECLARACAO11).
 * Funciona no navegador (window.ERPSimples) e no Node (testes).
 */
(function (raiz, fabrica) {
    if (typeof module === 'object' && module.exports) module.exports = fabrica();
    else raiz.ERPSimples = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // Códigos de tributo do PGDAS-D (Integra Contador, dados de domínio)
    // CBS e IBS: a Receita ainda não publicou os códigos do PGDAS-D (dez/2026). Quando publicar, basta preencher aqui;
    // até lá, o sistema liga os códigos novos pelo valor (veja comparar) e transmite com o código que a própria Receita devolveu.
    const COD = { IRPJ: 1001, CSLL: 1002, COFINS: 1004, PIS: 1005, CPP: 1006, ICMS: 1007, IPI: 1008, ISS: 1010, CBS: null, IBS: null };
    const ORDEM = ['IRPJ', 'CSLL', 'COFINS', 'PIS', 'CBS', 'CPP', 'IPI', 'ICMS', 'ISS', 'IBS'];

    const F = [180000, 360000, 720000, 1800000, 3600000, 4800000];
    function faixas(aliqs, pds) { return F.map(function (l, i) { return [l, aliqs[i], pds[i]]; }); }
    // p(['IRPJ','CSLL',...], [linha faixa 1], ..., [linha faixa 6])
    function p(cols) { const linhas = Array.prototype.slice.call(arguments, 1); return linhas.map(function (l) { const o = {}; cols.forEach(function (c, i) { if (l[i]) o[c] = l[i]; }); return o; }); }

    const PD = {
        I: [0, 5940, 13860, 22500, 87300, 378000], II: [0, 5940, 13860, 22500, 85500, 720000],
        III: [0, 9360, 17640, 35640, 125640, 648000], IV: [0, 8100, 12420, 39780, 183780, 828000],
        V: [0, 4500, 9900, 17100, 62100, 540000]
    };

    // ---------- Vigência 2018 a 2026 (LC 155/2016) ----------
    const T2018 = {
        I: { faixas: faixas([4, 7.3, 9.5, 10.7, 14.3, 19], PD.I), part: p(['IRPJ', 'CSLL', 'COFINS', 'PIS', 'CPP', 'ICMS'],
            [5.5, 3.5, 12.74, 2.76, 41.5, 34], [5.5, 3.5, 12.74, 2.76, 41.5, 34], [5.5, 3.5, 12.74, 2.76, 42, 33.5],
            [5.5, 3.5, 12.74, 2.76, 42, 33.5], [5.5, 3.5, 12.74, 2.76, 42, 33.5], [13.5, 10, 28.27, 6.13, 42.1, 0]) },
        II: { faixas: faixas([4.5, 7.8, 10, 11.2, 14.7, 30], PD.II), part: p(['IRPJ', 'CSLL', 'COFINS', 'PIS', 'CPP', 'IPI', 'ICMS'],
            [5.5, 3.5, 11.51, 2.49, 37.5, 7.5, 32], [5.5, 3.5, 11.51, 2.49, 37.5, 7.5, 32], [5.5, 3.5, 11.51, 2.49, 37.5, 7.5, 32],
            [5.5, 3.5, 11.51, 2.49, 37.5, 7.5, 32], [5.5, 3.5, 11.51, 2.49, 37.5, 7.5, 32], [8.5, 7.5, 20.96, 4.54, 23.5, 35, 0]) },
        III: { faixas: faixas([6, 11.2, 13.5, 16, 21, 33], PD.III), part: p(['IRPJ', 'CSLL', 'COFINS', 'PIS', 'CPP', 'ISS'],
            [4, 3.5, 12.82, 2.78, 43.4, 33.5], [4, 3.5, 14.05, 3.05, 43.4, 32], [4, 3.5, 13.64, 2.96, 43.4, 32.5],
            [4, 3.5, 13.64, 2.96, 43.4, 32.5], [4, 3.5, 12.82, 2.78, 43.4, 33.5], [35, 15, 16.03, 3.47, 30.5, 0]),
            tetoIss: { faixa: 5, acima: 14.92537, part: { IRPJ: 6.02, CSLL: 5.26, COFINS: 19.28, PIS: 4.18, CPP: 65.26 } } },
        IV: { faixas: faixas([4.5, 9, 10.2, 14, 22, 33], PD.IV), part: p(['IRPJ', 'CSLL', 'COFINS', 'PIS', 'ISS'],
            [18.8, 15.2, 17.67, 3.83, 44.5], [19.8, 15.2, 20.55, 4.45, 40], [20.8, 15.2, 19.73, 4.27, 40],
            [17.8, 19.2, 18.9, 4.1, 40], [18.8, 19.2, 18.08, 3.92, 40], [53.5, 21.5, 20.55, 4.45, 0]),
            tetoIss: { faixa: 5, acima: 12.5, part: { IRPJ: 31.33, CSLL: 32, COFINS: 30.13, PIS: 6.54 } } },
        V: { faixas: faixas([15.5, 18, 19.5, 20.5, 23, 30.5], PD.V), part: p(['IRPJ', 'CSLL', 'COFINS', 'PIS', 'CPP', 'ISS'],
            [25, 15, 14.1, 3.05, 28.85, 14], [23, 15, 14.1, 3.05, 27.85, 17], [24, 15, 14.92, 3.23, 23.85, 19],
            [21, 15, 15.74, 3.41, 23.85, 21], [23, 12.5, 14.1, 3.05, 23.85, 23.5], [35, 15.5, 16.44, 3.56, 29.5, 0]) }
    };

    // ---------- Anos-calendário 2027 e 2028 (LC 214/2025, Anexos XVIII a XXII, com a LC 227/2026) ----------
    // PIS e Cofins saem; entram CBS e IBS. A 6ª faixa tem alíquota nominal nova.
    const T2027 = {
        I: { faixas: faixas([4, 7.3, 9.5, 10.7, 14.3, 18.9], PD.I), part: p(['IRPJ', 'CSLL', 'CBS', 'CPP', 'ICMS', 'IBS'],
            [5.5, 3.5, 15.33, 41.5, 34, 0.17], [5.5, 3.5, 15.33, 41.5, 34, 0.17], [5.5, 3.5, 15.33, 42, 33.5, 0.17],
            [5.5, 3.5, 15.33, 42, 33.5, 0.17], [5.5, 3.5, 15.33, 42, 33.5, 0.17], [13.58, 10.06, 34.02, 42.34, 0, 0]) },
        II: { faixas: faixas([4.5, 7.8, 10, 11.2, 14.7, 29.9], PD.II), part: p(['IRPJ', 'CSLL', 'CBS', 'CPP', 'IPI', 'ICMS', 'IBS'],
            [5.5, 3.5, 13.85, 37.5, 7.5, 32, 0.15], [5.5, 3.5, 13.85, 37.5, 7.5, 32, 0.15], [5.5, 3.5, 13.85, 37.5, 7.5, 32, 0.15],
            [5.5, 3.5, 13.85, 37.5, 7.5, 32, 0.15], [5.5, 3.5, 13.85, 37.5, 7.5, 32, 0.15], [8.53, 7.53, 25.22, 23.59, 35.13, 0, 0]) },
        III: { faixas: faixas([6, 11.2, 13.5, 16, 21, 32.9], PD.III), part: p(['IRPJ', 'CSLL', 'CBS', 'CPP', 'ISS', 'IBS'],
            [4, 3.5, 15.43, 43.4, 33.5, 0.17], [4, 3.5, 16.91, 43.4, 32, 0.19], [4, 3.5, 16.41, 43.4, 32.5, 0.19],
            [4, 3.5, 16.41, 43.4, 32.5, 0.19], [4, 3.5, 15.43, 43.4, 33.5, 0.17], [35.09, 15.04, 19.29, 30.58, 0, 0]),
            tetoIss: { faixa: 5, acima: 14.92537, part: { IRPJ: 6.02, CSLL: 5.26, CBS: 23.2, CPP: 65.26, IBS: 0.26 } } },
        IV: { faixas: faixas([4.5, 9, 10.2, 14, 22, 32.9], PD.IV), part: p(['IRPJ', 'CSLL', 'CBS', 'ISS', 'IBS'],
            [18.8, 15.2, 21.26, 44.5, 0.24], [19.8, 15.2, 24.73, 40, 0.27], [20.8, 15.2, 23.74, 40, 0.26],
            [17.8, 19.2, 22.75, 40, 0.25], [18.8, 19.2, 21.76, 40, 0.24], [53.71, 21.59, 24.7, 0, 0]),
            tetoIss: { faixa: 5, acima: 12.5, part: { IRPJ: 31.33, CSLL: 32, CBS: 36.27, IBS: 0.4 } } },
        V: { faixas: faixas([15.5, 18, 19.5, 20.5, 23, 30.4], PD.V), part: p(['IRPJ', 'CSLL', 'CBS', 'CPP', 'ISS', 'IBS'],
            [25, 15, 16.96, 28.85, 14, 0.19], [23, 15, 16.96, 27.85, 17, 0.19], [24, 15, 17.95, 23.85, 19, 0.2],
            [21, 15, 18.94, 23.85, 21, 0.21], [23, 12.5, 16.96, 23.85, 23.5, 0.19], [35.1, 15.54, 19.78, 29.58, 0, 0]) }
    };

    // ---------- 2029 a 2033 em diante (LC 214/2025, Anexos XVIII a XXII, com a redação da LC 227/2026) ----------
    // Transição: ICMS e ISS caem 10% ao ano e o IBS sobe; em 2033 só restam IRPJ, CSLL, CBS, CPP, IPI e IBS.
    // O teto do ISS (Anexos III e IV, 5ª faixa) passa a ser 4,5% em 2029, 4% em 2030, 3,5% em 2031 e 3% em 2032.
    const NOM2029 = { I: [4, 7.3, 9.5, 10.7, 14.3, 19], II: [4.5, 7.8, 10, 11.2, 14.7, 30], III: [6, 11.2, 13.5, 16, 21, 33], IV: [4.5, 9, 10.2, 14, 22, 33], V: [15.5, 18, 19.5, 20.5, 23, 30.5] };
    function ano(I, II, III, IV, V, tetoIII, tetoIV) {
        const o = { I: { faixas: faixas(NOM2029.I, PD.I), part: I }, II: { faixas: faixas(NOM2029.II, PD.II), part: II }, III: { faixas: faixas(NOM2029.III, PD.III), part: III },
            IV: { faixas: faixas(NOM2029.IV, PD.IV), part: IV }, V: { faixas: faixas(NOM2029.V, PD.V), part: V } };
        if (tetoIII) o.III.tetoIss = tetoIII;
        if (tetoIV) o.IV.tetoIss = tetoIV;
        return o;
    }
    // Anexo I: IRPJ, CSLL, CBS, CPP, ICMS, IBS (faixas 1–2 têm CPP 41,5; 3–5 têm 42)
    function pI(icms12, ibs12, icms35, ibs35) { const c = ['IRPJ', 'CSLL', 'CBS', 'CPP', 'ICMS', 'IBS']; return p(c, [5.5, 3.5, 15.5, 41.5, icms12, ibs12], [5.5, 3.5, 15.5, 41.5, icms12, ibs12], [5.5, 3.5, 15.5, 42, icms35, ibs35], [5.5, 3.5, 15.5, 42, icms35, ibs35], [5.5, 3.5, 15.5, 42, icms35, ibs35], [13.5, 10, 34.4, 42.1, 0, 0]); }
    function pII(icms, ibs) { const c = ['IRPJ', 'CSLL', 'CBS', 'CPP', 'IPI', 'ICMS', 'IBS'], l = [5.5, 3.5, 14, 37.5, 7.5, icms, ibs]; return p(c, l, l, l, l, l, [8.5, 7.5, 25.5, 23.5, 35, 0, 0]); }
    function pIII(iss, ibs) { const c = ['IRPJ', 'CSLL', 'CBS', 'CPP', 'ISS', 'IBS'], cbs = [15.6, 17.1, 16.6, 16.6, 15.6]; return p.apply(null, [c].concat(cbs.map(function (x, i) { return [4, 3.5, x, 43.4, iss[i], ibs[i]]; })).concat([[35, 15, 19.5, 30.5, 0, 0]])); }
    function pIV(iss, ibs) { const c = ['IRPJ', 'CSLL', 'CBS', 'ISS', 'IBS'], b = [[18.8, 15.2, 21.5], [19.8, 15.2, 25], [20.8, 15.2, 24], [17.8, 19.2, 23], [18.8, 19.2, 22]]; return p.apply(null, [c].concat(b.map(function (x, i) { return x.concat([iss[i], ibs[i]]); })).concat([[53.5, 21.5, 25, 0, 0]])); }
    function pV(iss, ibs) { const c = ['IRPJ', 'CSLL', 'CBS', 'CPP', 'ISS', 'IBS'], b = [[25, 15, 17.15, 28.85], [23, 15, 17.15, 27.85], [24, 15, 18.15, 23.85], [21, 15, 19.15, 23.85], [23, 12.5, 17.15, 23.85]]; return p.apply(null, [c].concat(b.map(function (x, i) { return x.concat([iss[i], ibs[i]]); })).concat([[35, 15.5, 20, 29.5, 0, 0]])); }
    function tIII(fixo, irpj, csll, cbs, cpp, ibs) { return { faixa: 5, acima: 14.92537, fixo: fixo, part: { IRPJ: irpj, CSLL: csll, CBS: cbs, CPP: cpp, IBS: ibs } }; }
    function tIV(fixo, irpj, csll, cbs, ibs) { return { faixa: 5, acima: 12.5, fixo: fixo, part: { IRPJ: irpj, CSLL: csll, CBS: cbs, IBS: ibs } }; }
    const T2029 = ano(pI(30.6, 3.4, 30.15, 3.35), pII(28.8, 3.2), pIII([30.15, 28.8, 29.25, 29.25, 30.15], [3.35, 3.2, 3.25, 3.25, 3.35]),
        pIV([40.05, 36, 36, 36, 36], [4.45, 4, 4, 4, 4]), pV([12.6, 15.3, 17.1, 18.9, 21.15], [1.4, 1.7, 1.9, 2.1, 2.35]),
        tIII(4.5, 5.73, 5.01, 22.33, 62.13, 4.8), tIV(4.5, 29.38, 30, 34.38, 6.25));
    const T2030 = ano(pI(27.2, 6.8, 26.8, 6.7), pII(25.6, 6.4), pIII([26.8, 25.6, 26, 26, 26.8], [6.7, 6.4, 6.5, 6.5, 6.7]),
        pIV([35.6, 32, 32, 32, 32], [8.9, 8, 8, 8, 8]), pV([11.2, 13.6, 15.2, 16.8, 18.8], [2.8, 3.4, 3.8, 4.2, 4.7]),
        tIII(4, 5.46, 4.78, 21.31, 59.29, 9.15), tIV(4, 27.65, 28.24, 32.35, 11.76));
    const T2031 = ano(pI(23.8, 10.2, 23.45, 10.05), pII(22.4, 9.6), pIII([23.45, 22.4, 22.75, 22.75, 23.45], [10.05, 9.6, 9.75, 9.75, 10.05]),
        pIV([31.15, 28, 28, 28, 28], [13.35, 12, 12, 12, 12]), pV([9.8, 11.9, 13.3, 14.7, 16.45], [4.2, 5.1, 5.7, 6.3, 7.05]),
        tIII(3.5, 5.23, 4.57, 20.38, 56.69, 13.13), tIV(3.5, 26.11, 26.67, 30.56, 16.67));
    const T2032 = ano(pI(20.4, 13.6, 20.1, 13.4), pII(19.2, 12.8), pIII([20.1, 19.2, 19.5, 19.5, 20.1], [13.4, 12.8, 13, 13, 13.4]),
        pIV([26.7, 24, 24, 24, 24], [17.8, 16, 16, 16, 16]), pV([8.4, 10.2, 11.4, 12.6, 14.1], [5.6, 6.8, 7.6, 8.4, 9.4]),
        tIII(3, 5.01, 4.38, 19.52, 54.32, 16.77), tIV(3, 24.74, 25.26, 28.95, 21.05));
    const T2033 = ano(pI(0, 34, 0, 33.5), pII(0, 32), pIII([0, 0, 0, 0, 0], [33.5, 32, 32.5, 32.5, 33.5]),
        pIV([0, 0, 0, 0, 0], [44.5, 40, 40, 40, 40]), pV([0, 0, 0, 0, 0], [14, 17, 19, 21, 23.5]), null, null);

    function tabelaDe(comp) {
        if (!comp || comp < '2018-01') return null;
        const a = parseInt(comp.slice(0, 4), 10);
        if (a <= 2026) return { id: '2018', t: T2018 };
        if (a <= 2028) return { id: '2027', t: T2027 };
        if (a === 2029) return { id: '2029', t: T2029 };
        if (a === 2030) return { id: '2030', t: T2030 };
        if (a === 2031) return { id: '2031', t: T2031 };
        if (a === 2032) return { id: '2032', t: T2032 };
        return { id: '2033', t: T2033 };
    }

    /* ---------- Atividades do PGDAS-D (idAtividade do Integra Contador) ----------
     * anexo: I, II, III, IV, V ou FR (Fator R: III ou V); ext: receita de exportação;
     * fora: tributos que não entram no DAS para essa receita; qual: aceita marcar ST/monofásico;
     * icmsAnexoI: troca o ISS pelo ICMS do Anexo I (art. 18, § 5º-E); issAnexoIII: troca o ICMS pelo ISS do Anexo III (IPI + ISS).
     */
    const EXP = ['PIS', 'COFINS', 'CBS', 'IBS'];
    const A = {};
    function at(id, nome, anexo, o) { A[id] = Object.assign({ id: id, nome: nome, anexo: anexo, ext: false, fora: [], qual: false }, o || {}); }
    at(1, 'Revenda de mercadorias', 'I');
    at(2, 'Revenda de mercadorias com ICMS-ST ou PIS/Cofins monofásico', 'I', { qual: true });
    at(3, 'Revenda de mercadorias para o exterior', 'I', { ext: true, fora: EXP.concat(['ICMS']) });
    at(4, 'Venda de produtos industrializados pela empresa', 'II');
    at(5, 'Venda de industrializados com ICMS-ST ou PIS/Cofins monofásico', 'II', { qual: true });
    at(6, 'Venda de industrializados para o exterior', 'II', { ext: true, fora: EXP.concat(['ICMS', 'IPI']) });
    at(7, 'Locação de bens móveis', 'III', { fora: ['ISS'] });
    at(8, 'Locação de bens móveis para o exterior', 'III', { ext: true, fora: EXP.concat(['ISS']) });
    at(9, 'Escritório contábil com ISS em valor fixo', 'III', { fora: ['ISS'] });
    at(10, 'Serviços com Fator R — ISS devido a outro município', 'FR');
    at(11, 'Serviços com Fator R — ISS devido ao próprio município', 'FR');
    at(12, 'Serviços com Fator R — ISS retido pelo tomador', 'FR', { fora: ['ISS'] });
    at(13, 'Serviços do Anexo III — ISS devido a outro município', 'III');
    at(14, 'Serviços do Anexo III — ISS devido ao próprio município', 'III');
    at(15, 'Serviços do Anexo III — ISS retido pelo tomador', 'III', { fora: ['ISS'] });
    at(16, 'Serviços do Anexo IV — ISS devido a outro município', 'IV');
    at(17, 'Serviços do Anexo IV — ISS devido ao próprio município', 'IV');
    at(18, 'Serviços do Anexo IV — ISS retido pelo tomador', 'IV', { fora: ['ISS'] });
    at(19, 'Construção civil (7.02/7.05) Anexo III — ISS outro município', 'III');
    at(20, 'Construção civil (7.02/7.05) Anexo III — ISS próprio município', 'III');
    at(21, 'Construção civil (7.02/7.05) Anexo III — ISS retido', 'III', { fora: ['ISS'] });
    at(22, 'Construção civil (7.02/7.05) Anexo IV — ISS outro município', 'IV');
    at(23, 'Construção civil (7.02/7.05) Anexo IV — ISS próprio município', 'IV');
    at(24, 'Construção civil (7.02/7.05) Anexo IV — ISS retido', 'IV', { fora: ['ISS'] });
    at(25, 'Transporte coletivo municipal de passageiros — ISS outro município', 'III');
    at(26, 'Transporte coletivo municipal de passageiros — ISS próprio município', 'III');
    at(27, 'Transporte coletivo municipal de passageiros — ISS retido', 'III', { fora: ['ISS'] });
    at(28, 'Escritório contábil — serviço para o exterior', 'III', { ext: true, fora: EXP.concat(['ISS']) });
    at(29, 'Serviços com Fator R para o exterior', 'FR', { ext: true, fora: EXP.concat(['ISS']) });
    at(30, 'Serviços do Anexo III para o exterior', 'III', { ext: true, fora: EXP.concat(['ISS']) });
    at(31, 'Serviços do Anexo IV para o exterior', 'IV', { ext: true, fora: EXP.concat(['ISS']) });
    at(32, 'Construção civil Anexo III para o exterior', 'III', { ext: true, fora: EXP.concat(['ISS']) });
    at(33, 'Construção civil Anexo IV para o exterior', 'IV', { ext: true, fora: EXP.concat(['ISS']) });
    at(34, 'Transporte intermunicipal/interestadual de carga ou passageiros', 'III', { icmsAnexoI: true });
    at(35, 'Transporte intermunicipal/interestadual com ICMS-ST (substituído)', 'III', { icmsAnexoI: true, fora: ['ICMS'] });
    at(36, 'Serviços de comunicação', 'III', { icmsAnexoI: true });
    at(37, 'Serviços de comunicação com ICMS-ST (substituído)', 'III', { icmsAnexoI: true, fora: ['ICMS'] });
    at(38, 'Transporte para o exterior', 'III', { icmsAnexoI: true, ext: true, fora: EXP.concat(['ICMS']) });
    at(39, 'Comunicação para o exterior', 'III', { icmsAnexoI: true, ext: true, fora: EXP.concat(['ICMS']) });
    at(40, 'Atividade com IPI e ISS — ISS devido a outro município', 'II', { issAnexoIII: true });
    at(41, 'Atividade com IPI e ISS — ISS devido ao próprio município', 'II', { issAnexoIII: true });
    at(42, 'Atividade com IPI e ISS — ISS retido', 'II', { issAnexoIII: true, fora: ['ISS'] });
    at(43, 'Atividade com IPI e ISS para o exterior', 'II', { issAnexoIII: true, ext: true, fora: EXP.concat(['ISS', 'IPI']) });

    function r2(v) { return Math.round((Number(v) || 0) * 100 + 1e-9) / 100; }

    // Faixa e alíquota efetiva: [(RBT12 × Aliq) − PD] ÷ RBT12. Sem receita anterior: 1ª faixa, alíquota nominal.
    function efetiva(tab, anexo, rbt12) {
        const fx = tab[anexo].faixas;
        if (!(rbt12 > 0)) return { faixa: 1, nominal: fx[0][1], pd: 0, ef: fx[0][1] };
        for (let i = 0; i < fx.length; i++) {
            if (rbt12 <= fx[i][0]) {
                const ef = (rbt12 * fx[i][1] / 100 - fx[i][2]) / rbt12 * 100;
                return { faixa: i + 1, nominal: fx[i][1], pd: fx[i][2], ef: Math.round(ef * 1e8) / 1e8 };
            }
        }
        return null;   // acima de R$ 4,8 milhões
    }

    // Percentuais da alíquota efetiva que vão para cada tributo (já com o teto de 5% do ISS)
    function partilha(tab, anexo, e) {
        const t = tab[anexo], base = t.part[e.faixa - 1], out = {};
        const teto = t.tetoIss;
        if (teto && e.faixa === teto.faixa && e.ef > teto.acima) {
            const fixo = teto.fixo || 5;    // ISS fixo: 5% até 2028; 4,5% em 2029 ... 3% em 2032
            Object.keys(teto.part).forEach(function (k) { out[k] = (e.ef - fixo) * teto.part[k] / 100; });
            out.ISS = fixo;
            return out;
        }
        Object.keys(base).forEach(function (k) { out[k] = e.ef * base[k] / 100; });
        return out;
    }

    /* Calcula o DAS do mês.
     * entrada: { comp:'AAAA-MM', rbt12, fs12 (folha 12 meses, para Fator R), parcelas:[{ atividade, valor, st, mono }], ibsCbsRegular (bool) }
     * Devolve { linhas[], tributos{}, das, avisos[], vigencia, fatorR }
     */
    function calcular(ent) {
        const tb = tabelaDe(ent.comp), avisos = [];
        if (!tb) return { erro: 'Competência inválida.', linhas: [], tributos: {}, das: 0, avisos: [] };
        const tab = tb.t, rbt12 = Number(ent.rbt12) || 0, novo = tb.id !== '2018';
        let fatorR = null;
        if (rbt12 > 4800000) avisos.push({ t: 'vermelho', m: 'RBT12 acima de R$ 4,8 milhões: a empresa ultrapassou o limite do Simples Nacional (LC 123, art. 3º, II). Fale com a contabilidade sobre a exclusão.' });
        else if (rbt12 > 3600000) avisos.push({ t: 'vermelho', m: 'RBT12 acima de R$ 3,6 milhões (sublimite): ICMS e ISS ficam fora do DAS e são recolhidos pelas regras normais do Estado e do Município (LC 123, art. 13-A).' });
        const tributos = {}, linhas = [];
        (ent.parcelas || []).forEach(function (pc) {
            const a = A[pc.atividade];
            const valor = r2(pc.valor);
            if (!a || !(valor > 0)) return;
            let anexo = a.anexo;
            if (anexo === 'FR') {
                if (ent.primeirosMeses2027) { fatorR = 0.28; anexo = 'III'; }
                else { fatorR = rbt12 > 0 ? (Number(ent.fs12) || 0) / rbt12 : 0; anexo = fatorR >= 0.28 ? 'III' : 'V'; }
            }
            const e = efetiva(tab, anexo, rbt12);
            if (!e) { linhas.push({ atividade: a.id, nome: a.nome, anexo: anexo, valor: valor, fora_do_simples: true, tributos: {}, das: 0 }); return; }
            const pct = partilha(tab, anexo, e);
            if (a.icmsAnexoI) {   // § 5º-E: Anexo III sem o ISS, mais o ICMS do Anexo I
                delete pct.ISS;
                const e1 = efetiva(tab, 'I', rbt12), b1 = tab.I.part[e1.faixa - 1];
                if (b1.ICMS) pct.ICMS = e1.ef * b1.ICMS / 100;
            }
            if (a.issAnexoIII) {  // IPI + ISS: Anexo II sem o ICMS, mais o ISS do Anexo III
                delete pct.ICMS;
                const e3 = efetiva(tab, 'III', rbt12), p3 = partilha(tab, 'III', e3);
                if (p3.ISS) pct.ISS = p3.ISS;
            }
            const fora = a.fora.slice();
            if (novo && ent.ibsCbsRegular) fora.push('CBS', 'IBS');   // opção pelo regime regular de IBS/CBS (LC 123, art. 13, § 3º-A, na redação da LC 214/2025)
            if (a.qual && pc.st) fora.push('ICMS');
            if (a.qual && pc.mono) { if (novo) avisos.push({ t: 'amarelo', m: 'A partir de 2027 o PIS e a Cofins deixam de existir; confira se ainda há tributação concentrada (monofásica) para este produto.' }); else fora.push('PIS', 'COFINS'); }
            const tribs = {}; let soma = 0, efLinha = 0;
            Object.keys(pct).forEach(function (k) {
                if (!pct[k] || fora.indexOf(k) > -1) return;
                const v = r2(valor * pct[k] / 100);
                if (v <= 0) return;
                tribs[k] = v; soma += v; efLinha += pct[k];
                tributos[k] = r2((tributos[k] || 0) + v);
            });
            linhas.push({ atividade: a.id, nome: a.nome, anexo: anexo, valor: valor, faixa: e.faixa, nominal: e.nominal, pd: e.pd, ef: e.ef,
                ef_devida: Math.round(efLinha * 10000) / 10000, tributos: tribs, das: r2(soma), excluidos: fora, ext: a.ext, st: !!pc.st, mono: !!pc.mono });
        });
        if (novo && ent.ibsCbsRegular) avisos.push({ t: 'azul', m: 'A empresa optou pelo regime regular de IBS e CBS: esses dois tributos saem do DAS e são apurados à parte, com crédito para os clientes.' });
        if (fatorR !== null && !ent.primeirosMeses2027 && !(Number(ent.fs12) > 0) && rbt12 > 0) avisos.push({ t: 'amarelo', m: 'Fator R: a folha dos 12 meses (FS12) não foi informada, então os serviços foram para o Anexo V.' });
        const das = r2(Object.keys(tributos).reduce(function (s, k) { return s + tributos[k]; }, 0));
        return { vigencia: tb.id, linhas: linhas, tributos: tributos, das: das, avisos: avisos, fatorR: fatorR };
    }

    /* Monta o objeto "dados" do PGDASD/TRANSDECLARACAO11.
     * o: { cnpj, comp, tipo (1 original | 2 retificadora), transmitir (bool), parcelas[], anteriores:[{comp, interno, externo}],
     *      folhas:[{comp, valor}], estabelecimentos:[cnpj...] (todos os vigentes), valoresComparacao:{IRPJ:..} ou null, valorFixoIss }
     */
    function montarDeclaracao(o) {
        const pa = parseInt(String(o.comp).replace('-', ''), 10);
        const so = function (s) { return String(s || '').replace(/\D/g, ''); };
        let interno = 0, externo = 0;
        const ativs = {};
        (o.parcelas || []).forEach(function (pc) {
            const a = A[pc.atividade], v = r2(pc.valor);
            if (!a || !(v > 0)) return;
            if (a.ext) externo += v; else interno += v;
            const quals = [];
            if (a.qual && pc.st) quals.push({ codigoTributo: COD.ICMS, id: 8 });
            if (a.qual && pc.mono) { quals.push({ codigoTributo: COD.COFINS, id: 9 }); quals.push({ codigoTributo: COD.PIS, id: 9 }); }
            const ch = a.id + '|' + quals.map(function (q) { return q.codigoTributo + ':' + q.id; }).join(',');
            const x = ativs[ch] = ativs[ch] || { idAtividade: a.id, valorAtividade: 0, receitasAtividade: [{ valor: 0, codigoOutroMunicipio: null, outraUf: null, isencoes: null, reducoes: null, qualificacoesTributarias: quals.length ? quals : null, exigibilidadesSuspensas: null }] };
            x.valorAtividade = r2(x.valorAtividade + v); x.receitasAtividade[0].valor = x.valorAtividade;
        });
        const matriz = so(o.cnpj);
        const estabs = (o.estabelecimentos && o.estabelecimentos.length ? o.estabelecimentos : [matriz]).map(so);
        const lista = estabs.map(function (c) { const e = { cnpjCompleto: c }; if (c === matriz && Object.keys(ativs).length) e.atividades = Object.keys(ativs).map(function (k) { return ativs[k]; }); return e; });
        const dec = {
            tipoDeclaracao: o.tipo === 2 ? 2 : 1,
            receitaPaCompetenciaInterno: r2(interno), receitaPaCompetenciaExterno: r2(externo),
            receitaPaCaixaInterno: null, receitaPaCaixaExterno: null,
            valorFixoIcms: null, valorFixoIss: o.valorFixoIss > 0 ? r2(o.valorFixoIss) : null,
            receitasBrutasAnteriores: (o.anteriores || []).map(function (x) { return { pa: parseInt(String(x.comp).replace('-', ''), 10), valorInterno: r2(x.interno), valorExterno: r2(x.externo) }; }),
            folhasSalario: (o.folhas || []).map(function (x) { return { pa: parseInt(String(x.comp).replace('-', ''), 10), valor: r2(x.valor) }; }),
            naoOptante: null,
            estabelecimentos: lista
        };
        const out = { cnpjCompleto: matriz, pa: pa, indicadorTransmissao: !!o.transmitir, indicadorComparacao: !!o.valoresComparacao, declaracao: dec };
        if (o.valoresComparacao) out.valoresParaComparacao = Object.keys(o.valoresComparacao)
            .map(function (k) { const cod = COD[k] || (/^COD_\d+$/.test(k) ? parseInt(k.slice(4), 10) : null); return cod && o.valoresComparacao[k] > 0 ? { codigoTributo: cod, valor: r2(o.valoresComparacao[k]) } : null; })
            .filter(Boolean);
        return out;
    }

    // Converte a lista de valores devidos da Receita ([{codigoTributo, valor}]) em { IRPJ: .. }.
    // Código ainda não conhecido pelo sistema (ex.: CBS e IBS, enquanto a Receita não publica): fica como "COD_<código>".
    function valoresDaReceita(lista) {
        const inv = {}; Object.keys(COD).forEach(function (k) { if (COD[k]) inv[COD[k]] = k; });
        const o = {}; (lista || []).forEach(function (x) { const k = inv[x.codigoTributo] || ('COD_' + x.codigoTributo); o[k] = r2((o[k] || 0) + Number(x.valor || 0)); });
        return o;
    }

    /* Compara o cálculo do sistema com o da Receita (diferença de 1 centavo já conta).
     * Tributos que a Receita devolve com código novo são ligados ao tributo do sistema de valor mais próximo
     * (ex.: CBS e IBS em 2027) e aparecem com o código da Receita ao lado. */
    function comparar(nosso, receita) {
        nosso = nosso || {}; receita = receita || {};
        const out = [], usadosR = {};
        Object.keys(nosso).forEach(function (k) { if (receita[k] !== undefined) { usadosR[k] = 1; out.push({ tributo: k, sistema: r2(nosso[k]), receita: r2(receita[k]) }); } });
        const sobraN = Object.keys(nosso).filter(function (k) { return receita[k] === undefined; });
        const sobraR = Object.keys(receita).filter(function (k) { return !usadosR[k] && /^COD_/.test(k); });
        sobraN.sort(function (a, b) { return nosso[b] - nosso[a]; }).forEach(function (k) {
            let melhor = null;
            sobraR.forEach(function (c) { if (usadosR[c]) return; if (melhor === null || Math.abs(receita[c] - nosso[k]) < Math.abs(receita[melhor] - nosso[k])) melhor = c; });
            if (melhor) { usadosR[melhor] = 1; out.push({ tributo: k, sistema: r2(nosso[k]), receita: r2(receita[melhor]), codigoReceita: melhor.slice(4) }); }
            else out.push({ tributo: k, sistema: r2(nosso[k]), receita: 0 });
        });
        Object.keys(receita).forEach(function (k) { if (!usadosR[k]) out.push({ tributo: k, sistema: 0, receita: r2(receita[k]) }); });
        out.forEach(function (x) { x.igual = Math.abs(x.sistema - x.receita) < 0.005; });
        return out.sort(function (a, b) { return (ORDEM.indexOf(a.tributo) + 99) % 99 - (ORDEM.indexOf(b.tributo) + 99) % 99; });
    }

    /* Sugere a atividade do PGDAS-D para uma nota de saída.
     * nota: { modelo, valor_produtos, valor_servicos, cfop, iss_retido }, cfg: { anexo_mercadorias:'I'|'II', anexo_servicos:'III'|'IV'|'V'|'FR' }
     * Devolve [{ atividade, valor, st, mono }]
     */
    const CFOP_ST_SUBST = ['5405', '6404'];   // venda de mercadoria com ICMS já retido por ST (contribuinte substituído)
    function sugerirParcelas(nota, cfg) {
        cfg = cfg || {};
        const out = [];
        const cfop = String(nota.cfop || '');
        const exterior = cfop.charAt(0) === '7';
        const merc = r2(nota.valor_produtos), serv = r2(nota.valor_servicos);
        if (merc > 0) {
            const ind = cfg.anexo_mercadorias === 'II';
            const st = CFOP_ST_SUBST.indexOf(cfop) > -1;
            const atv = exterior ? (ind ? 6 : 3) : (st ? (ind ? 5 : 2) : (ind ? 4 : 1));
            out.push({ atividade: atv, valor: merc, st: st && !exterior, mono: false });
        }
        if (serv > 0) {
            const an = cfg.anexo_servicos || 'III', ret = !!nota.iss_retido;
            let atv;
            if (an === 'FR') atv = exterior ? 29 : (ret ? 12 : 11);
            else if (an === 'IV') atv = exterior ? 31 : (ret ? 18 : 17);
            else if (an === 'V') atv = exterior ? 29 : (ret ? 12 : 11);   // Anexo V é sempre por Fator R no PGDAS-D
            else atv = exterior ? 30 : (ret ? 15 : 14);
            out.push({ atividade: atv, valor: serv, st: false, mono: false });
        }
        return out;
    }

    return { COD: COD, ORDEM: ORDEM, ATIVIDADES: A, T2018: T2018, T2027: T2027, TABELAS: { '2018': T2018, '2027': T2027, '2029': T2029, '2030': T2030, '2031': T2031, '2032': T2032, '2033': T2033 }, tabelaDe: tabelaDe, efetiva: efetiva, partilha: partilha,
        calcular: calcular, montarDeclaracao: montarDeclaracao, valoresDaReceita: valoresDaReceita, comparar: comparar, sugerirParcelas: sugerirParcelas, r2: r2 };
});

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
    const COD = { IRPJ: 1001, CSLL: 1002, COFINS: 1004, PIS: 1005, CPP: 1006, ICMS: 1007, IPI: 1008, ISS: 1010 };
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

    function tabelaDe(comp) {
        if (!comp || comp < '2018-01') return null;
        if (comp >= '2029-01') return null;           // tabelas de 2029 em diante entram antes de 2029
        return comp >= '2027-01' ? { id: '2027', t: T2027 } : { id: '2018', t: T2018 };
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
            Object.keys(teto.part).forEach(function (k) { out[k] = (e.ef - 5) * teto.part[k] / 100; });
            out.ISS = 5;
            return out;
        }
        Object.keys(base).forEach(function (k) { out[k] = e.ef * base[k] / 100; });
        return out;
    }

    /* Calcula o DAS do mês.
     * entrada: { comp:'AAAA-MM', rbt12, fs12 (folha 12 meses, para Fator R), parcelas:[{ atividade, valor, st, mono }] }
     * Devolve { linhas[], tributos{}, das, avisos[], vigencia, fatorR }
     */
    function calcular(ent) {
        const tb = tabelaDe(ent.comp), avisos = [];
        if (!tb) return { erro: ent.comp >= '2029-01' ? 'As tabelas do Simples para 2029 em diante ainda não foram carregadas no sistema.' : 'Competência inválida.', linhas: [], tributos: {}, das: 0, avisos: [] };
        const tab = tb.t, rbt12 = Number(ent.rbt12) || 0, novo = tb.id === '2027';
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
        if (o.valoresComparacao) out.valoresParaComparacao = Object.keys(o.valoresComparacao).filter(function (k) { return COD[k] && o.valoresComparacao[k] > 0; })
            .map(function (k) { return { codigoTributo: COD[k], valor: r2(o.valoresComparacao[k]) }; });
        return out;
    }

    // Converte a lista de valores devidos da Receita ([{codigoTributo, valor}]) em { IRPJ: .. }
    function valoresDaReceita(lista) {
        const inv = {}; Object.keys(COD).forEach(function (k) { inv[COD[k]] = k; });
        const o = {}; (lista || []).forEach(function (x) { const k = inv[x.codigoTributo] || String(x.codigoTributo); o[k] = r2((o[k] || 0) + Number(x.valor || 0)); });
        return o;
    }

    // Compara o cálculo do sistema com o da Receita (diferença de 1 centavo já conta)
    function comparar(nosso, receita) {
        const ks = {}; Object.keys(nosso || {}).concat(Object.keys(receita || {})).forEach(function (k) { ks[k] = 1; });
        return Object.keys(ks).sort(function (a, b) { return ORDEM.indexOf(a) - ORDEM.indexOf(b); }).map(function (k) {
            const a = r2((nosso || {})[k] || 0), b = r2((receita || {})[k] || 0);
            return { tributo: k, sistema: a, receita: b, igual: Math.abs(a - b) < 0.005 };
        });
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

    return { COD: COD, ORDEM: ORDEM, ATIVIDADES: A, T2018: T2018, T2027: T2027, tabelaDe: tabelaDe, efetiva: efetiva, partilha: partilha,
        calcular: calcular, montarDeclaracao: montarDeclaracao, valoresDaReceita: valoresDaReceita, comparar: comparar, sugerirParcelas: sugerirParcelas, r2: r2 };
});

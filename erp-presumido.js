/* ============================================================
 * erp-presumido.js — Sacramento ERP
 * Lucro Presumido: IRPJ e CSLL trimestrais e PIS/Cofins cumulativos mensais.
 *
 * Base legal (conferir sempre com a contabilidade):
 * - Lei 9.249/1995, arts. 15 e 20 (percentuais de presunção do IRPJ e da CSLL);
 * - Lei 9.430/1996, arts. 1º, 5º, 25 e 29 (apuração trimestral, quotas, demais receitas);
 * - Lei 9.249/1995, art. 3º, § 1º (adicional de 10% do IRPJ acima de R$ 20.000,00 por mês do período);
 * - LC 224/2025, art. 4º, § 4º, VII e § 5º, Decreto 12.808/2025 e IN RFB 2.305/2025:
 *   acréscimo de 10% nos percentuais de presunção sobre a parcela da receita bruta que exceder
 *   R$ 5.000.000,00 no ano, proporcional ao período (R$ 1.250.000,00 por trimestre), repartido entre as atividades;
 *   IRPJ desde o 1º trimestre de 2026 e CSLL desde o 2º trimestre de 2026 (FAQ RFB, v5, jul/2026);
 *   IN RFB 2.306/2026: sobra de limite passa aos trimestres seguintes e o 4º trimestre confere o ano (anoCalendario);
 * - Lei 9.718/1998 e Lei 10.637/2002, art. 8º (PIS 0,65% e Cofins 3% cumulativos);
 * - LC 214/2025: PIS e Cofins deixam de existir em 2027 (substituídos pela CBS).
 * Funciona no navegador (window.ERPPresumido) e no Node (testes).
 * ============================================================ */
(function (raiz, fabrica) {
    if (typeof module === 'object' && module.exports) module.exports = fabrica();
    else raiz.ERPPresumido = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // Atividades com os percentuais de presunção (IRPJ / CSLL), em %.
    var ATIVIDADES = [
        { id: 'comercio', nome: 'Venda de mercadorias e produtos (comércio e indústria)', irpj: 8, csll: 12 },
        { id: 'combustivel', nome: 'Revenda de combustíveis (gás natural, álcool, derivados de petróleo)', irpj: 1.6, csll: 12 },
        { id: 'transp_carga', nome: 'Transporte de cargas', irpj: 8, csll: 12 },
        { id: 'transp_pass', nome: 'Transporte de passageiros', irpj: 16, csll: 12 },
        { id: 'hospitalar', nome: 'Serviços hospitalares e de auxílio diagnóstico (sociedade empresária com Anvisa)', irpj: 8, csll: 12 },
        { id: 'obra_material', nome: 'Construção por empreitada com fornecimento de todos os materiais', irpj: 8, csll: 12 },
        { id: 'imobiliaria', nome: 'Atividade imobiliária (venda de imóveis próprios, loteamento, incorporação)', irpj: 8, csll: 12 },
        { id: 'servicos', nome: 'Prestação de serviços em geral (inclui profissões regulamentadas)', irpj: 32, csll: 32 },
        { id: 'servicos_16', nome: 'Serviços com receita anual até R$ 120 mil (Lei 9.250/95, art. 40; exceto profissões regulamentadas)', irpj: 16, csll: 32 },
        { id: 'intermediacao', nome: 'Intermediação de negócios, administração e locação de bens, corretagem', irpj: 32, csll: 32 },
        { id: 'factoring', nome: 'Factoring (fomento mercantil)', irpj: 32, csll: 32 },
        { id: 'obra_mao_obra', nome: 'Construção só com mão de obra (empreitada sem materiais ou por administração)', irpj: 32, csll: 32 }
    ];
    var IDX = {}; ATIVIDADES.forEach(function (a) { IDX[a.id] = a; });

    var LIMITE_ANUAL_LC224 = 5000000;
    var LIMITE_TRIM_LC224 = 1250000;
    var ADICIONAL_LIMITE_MES = 20000;

    function r2(v) { return Math.round((Number(v) + Number.EPSILON) * 100) / 100; }
    function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }

    // Último dia útil (seg–sex) de um mês (feriados nacionais fixos considerados).
    var FERIADOS_FIXOS = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'];
    function ehUtil(d) { var w = d.getUTCDay(); if (w === 0 || w === 6) return false; var md = d.toISOString().slice(5, 10); return FERIADOS_FIXOS.indexOf(md) < 0; }
    function ultimoDiaUtil(ano, mes) { var d = new Date(Date.UTC(ano, mes, 0)); while (!ehUtil(d)) d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); }
    function diaUtilAteDia(ano, mes, dia) { var d = new Date(Date.UTC(ano, mes - 1, dia)); while (!ehUtil(d)) d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); }

    function mesesDoTrimestre(ano, tri) { var m0 = (tri - 1) * 3 + 1; return [0, 1, 2].map(function (k) { return ano + '-' + String(m0 + k).padStart(2, '0'); }); }

    /*
     * IRPJ e CSLL do trimestre.
     * e = { ano, trimestre (1–4), receitas: [{ atividade, valor }],
     *       demaisReceitas (financeiras, ganhos de capital, outras: entram integralmente), irrfRetido, csllRetida,
     *       aplicarLC224 (padrão true),
     *       excessoIrpj / excessoCsll (opcionais: parcela da receita do trimestre sujeita ao acréscimo, já calculada
     *       pelas regras anuais da IN RFB 2.305/2025 alterada pela IN 2.306/2026 — ver anoCalendario; se ausentes,
     *       usa o limite isolado de R$ 1,25 milhão do trimestre),
     *       deducaoRecalculo (só no 4º trimestre: diferença dos trimestres anteriores recalculados, IN 2.305, art. 15, § 5º) }
     */
    function irpjCsll(e) {
        var ano = Number(e.ano), tri = Number(e.trimestre);
        if (!(tri >= 1 && tri <= 4)) throw new Error('Trimestre inválido.');
        var recs = (e.receitas || []).filter(function (x) { return num(x.valor) > 0; });
        recs.forEach(function (x) { if (!IDX[x.atividade]) throw new Error('Atividade desconhecida: ' + x.atividade); });
        var receitaTri = r2(recs.reduce(function (s, x) { return s + num(x.valor); }, 0));
        var aplicar = e.aplicarLC224 !== false && ano >= 2026;
        var csllComAcrescimo = aplicar && (ano > 2026 || tri >= 2);
        var isolado = aplicar ? Math.max(0, receitaTri - LIMITE_TRIM_LC224) : 0;
        var excIr = !aplicar ? 0 : (e.excessoIrpj != null ? Math.min(receitaTri, Math.max(0, num(e.excessoIrpj))) : isolado);
        var excCs = !csllComAcrescimo ? 0 : (e.excessoCsll != null ? Math.min(receitaTri, Math.max(0, num(e.excessoCsll))) : isolado);
        // O excedente é repartido entre as atividades na proporção da receita de cada uma (IN 2.305, art. 15, § 6º).
        var fIr = receitaTri > 0 ? excIr / receitaTri : 0, fCs = receitaTri > 0 ? excCs / receitaTri : 0;
        var linhas = recs.map(function (x) {
            var a = IDX[x.atividade], v = num(x.valor);
            var vIr = v * fIr, vCs = v * fCs;
            var baseIr = (v - vIr) * a.irpj / 100 + vIr * a.irpj * 1.1 / 100;
            var baseCs = (v - vCs) * a.csll / 100 + vCs * a.csll * 1.1 / 100;
            return { atividade: a.id, nome: a.nome, receita: r2(v), pIrpj: a.irpj, pCsll: a.csll, excedenteLC224: r2(vIr), excedenteCsll: r2(vCs), baseIrpj: r2(baseIr), baseCsll: r2(baseCs) };
        });
        var demais = r2(num(e.demaisReceitas));
        var baseIrpj = r2(linhas.reduce(function (s, l) { return s + l.baseIrpj; }, 0) + demais);
        var baseCsll = r2(linhas.reduce(function (s, l) { return s + l.baseCsll; }, 0) + demais);
        var irpjNormal = r2(baseIrpj * 0.15);
        var adicional = r2(Math.max(0, baseIrpj - ADICIONAL_LIMITE_MES * 3) * 0.10);
        var irpjDevido = r2(irpjNormal + adicional);
        var csllDevida = r2(baseCsll * 0.09);
        var dIr = tri === 4 ? r2(num(e.deducaoRecalculo && e.deducaoRecalculo.irpj)) : 0;
        var dCs = tri === 4 ? r2(num(e.deducaoRecalculo && e.deducaoRecalculo.csll)) : 0;
        var irpjBruto = irpjDevido - num(e.irrfRetido) - dIr, csllBruto = csllDevida - num(e.csllRetida) - dCs;
        var irpj = r2(Math.max(0, irpjBruto)), csll = r2(Math.max(0, csllBruto));
        var venc = ultimoDiaUtil(tri === 4 ? ano + 1 : ano, tri === 4 ? 1 : tri * 3 + 1);
        return {
            ano: ano, trimestre: tri, meses: mesesDoTrimestre(ano, tri), receitaTrimestre: receitaTri,
            excedenteLC224: r2(excIr), excedenteCsll: r2(excCs), csllComAcrescimo: csllComAcrescimo, linhas: linhas, demaisReceitas: demais,
            baseIrpj: baseIrpj, baseCsll: baseCsll, irpjNormal: irpjNormal, adicionalIrpj: adicional, irpjDevido: irpjDevido, csllDevida: csllDevida,
            irrfRetido: r2(num(e.irrfRetido)), csllRetida: r2(num(e.csllRetida)), deducaoIrpj: dIr, deducaoCsll: dCs,
            saldoCredorIrpj: r2(Math.max(0, -irpjBruto)), saldoCredorCsll: r2(Math.max(0, -csllBruto)), irpj: irpj, csll: csll,
            darf: [{ tributo: 'IRPJ', codigo: '2089', valor: irpj, vencimento: venc, quotas: quotas(irpj, venc) },
                   { tributo: 'CSLL', codigo: '2372', valor: csll, vencimento: venc, quotas: quotas(csll, venc) }]
        };
    }

    function receitaDe(t) { return t ? r2((t.receitas || []).reduce(function (s, x) { return s + Math.max(0, num(x.valor)); }, 0)) : 0; }

    /*
     * Ano-calendário inteiro, com as regras da IN RFB 2.305/2025 (redação da IN 2.306/2026), art. 15:
     * - limite de R$ 1,25 milhão por trimestre; a parte não usada passa para os trimestres seguintes do ano (§ 4º);
     * - CSLL em 2026: conta só a partir do 2º trimestre (noventena); início de atividade no ano: conta a partir dele (§ 9º);
     * - 4º trimestre: confere o ano todo (§ 5º). Se o acumulado ficar abaixo do limite anual, não há acréscimo no 4º e os
     *   trimestres anteriores são recalculados sem ele; se o excesso do ano for menor que o já tributado, os anteriores são
     *   recalculados na proporção; se for maior, o 4º tributa só a diferença. O que foi pago a mais é deduzido do 4º
     *   trimestre e, se sobrar, pode ser restituído ou compensado (§§ 7º e 8º).
     * e = { ano, trimestreInicio (padrão 1), trimestres: { 1: entrada, 2: entrada, ... } } (entrada = como em irpjCsll)
     */
    function anoCalendario(e) {
        var ano = Number(e.ano), ini = Math.max(1, Number(e.trimestreInicio) || 1);
        var T = e.trimestres || {}, aplicar = ano >= 2026;
        var res = {}, faltando = [];
        ['Irpj', 'Csll'].forEach(function (tb) {
            var inicio = tb === 'Csll' && ano === 2026 ? Math.max(ini, 2) : ini;
            var acum = 0, S = 0, exc = {};
            for (var q = 1; q <= 4; q++) {
                var t = T[q];
                if (q < inicio || !aplicar) { exc[q] = 0; continue; }
                acum += receitaDe(t);
                var n = q - inicio + 1, totalAno = Math.max(0, acum - LIMITE_TRIM_LC224 * n);
                if (q < 4) { exc[q] = r2(Math.max(0, totalAno - S)); S = r2(S + exc[q]); }
                else {
                    exc[4] = r2(Math.max(0, totalAno - S));
                    exc.fator = S > 0 ? Math.min(1, totalAno / S) : 1;   // recálculo proporcional dos anteriores
                }
            }
            res[tb] = exc;
        });
        for (var q = 1; q <= 4; q++) if (!T[q] && q >= ini && T[4] && q < 4) faltando.push(q);
        var out = { ano: ano, trimestres: {}, faltando: faltando, recalculo: null };
        for (q = 1; q <= 4; q++) {
            if (!T[q]) continue;
            out.trimestres[q] = irpjCsll(Object.assign({}, T[q], { ano: ano, trimestre: q, excessoIrpj: res.Irpj[q], excessoCsll: res.Csll[q] }));
        }
        if (T[4]) {
            var dif = { irpj: 0, csll: 0 }, linhas = [];
            for (q = 1; q <= 3; q++) {
                if (!T[q]) continue;
                var antes = out.trimestres[q];
                var depois = irpjCsll(Object.assign({}, T[q], { ano: ano, trimestre: q,
                    excessoIrpj: r2(res.Irpj[q] * (res.Irpj.fator == null ? 1 : res.Irpj.fator)),
                    excessoCsll: r2(res.Csll[q] * (res.Csll.fator == null ? 1 : res.Csll.fator)) }));
                var di = r2(antes.irpjDevido - depois.irpjDevido), dc = r2(antes.csllDevida - depois.csllDevida);
                dif.irpj = r2(dif.irpj + di); dif.csll = r2(dif.csll + dc);
                linhas.push({ trimestre: q, irpjAntes: antes.irpjDevido, irpjDepois: depois.irpjDevido, csllAntes: antes.csllDevida, csllDepois: depois.csllDevida, difIrpj: di, difCsll: dc });
            }
            out.trimestres[4] = irpjCsll(Object.assign({}, T[4], { ano: ano, trimestre: 4, excessoIrpj: res.Irpj[4], excessoCsll: res.Csll[4], deducaoRecalculo: dif }));
            out.recalculo = { linhas: linhas, diferencaIrpj: dif.irpj, diferencaCsll: dif.csll, receitaAno: r2([1, 2, 3, 4].reduce(function (s, k) { return s + receitaDe(T[k]); }, 0)) };
        }
        return out;
    }

    // Pagamento em até 3 quotas mensais (mínimo R$ 1.000 cada; abaixo de R$ 2.000, quota única). Quotas 2ª e 3ª têm juros (Selic + 1%).
    function quotas(valor, venc1) {
        if (valor < 2000) return [{ n: 1, valor: r2(valor), vencimento: venc1 }];
        var k = Math.min(3, Math.floor(valor / 1000));
        var q = r2(valor / k), lista = [];
        var y = Number(venc1.slice(0, 4)), m = Number(venc1.slice(5, 7));
        for (var i = 0; i < k; i++) {
            var mm = m + i, yy = y + Math.floor((mm - 1) / 12); mm = ((mm - 1) % 12) + 1;
            lista.push({ n: i + 1, valor: i === k - 1 ? r2(valor - q * (k - 1)) : q, vencimento: ultimoDiaUtil(yy, mm), juros: i > 0 });
        }
        return lista;
    }

    /*
     * PIS e Cofins cumulativos do mês (Lucro Presumido). Até a competência 12/2026.
     * e = { competencia 'AAAA-MM', receitaBruta, exclusoes (vendas canceladas, devoluções, descontos incondicionais, IPI, ICMS-ST),
     *       icmsDestacado (excluído da base: STF, Tema 69), pisRetido, cofinsRetida }
     */
    function pisCofins(e) {
        var comp = String(e.competencia || '');
        if (!/^\d{4}-\d{2}$/.test(comp)) throw new Error('Competência inválida (AAAA-MM).');
        if (comp >= '2027-01') return { competencia: comp, extinto: true, aviso: 'A partir de 01/2027 o PIS e a Cofins deixam de existir (LC 214/2025). Use a apuração da CBS.' };
        var base = r2(Math.max(0, num(e.receitaBruta) - num(e.exclusoes) - num(e.icmsDestacado)));
        var pisD = r2(base * 0.0065), cofD = r2(base * 0.03);
        var pis = r2(Math.max(0, pisD - num(e.pisRetido))), cofins = r2(Math.max(0, cofD - num(e.cofinsRetida)));
        var y = Number(comp.slice(0, 4)), m = Number(comp.slice(5, 7)) + 1; if (m > 12) { m = 1; y++; }
        var venc = diaUtilAteDia(y, m, 25);
        return { competencia: comp, base: base, pisDevido: pisD, cofinsDevida: cofD, pisRetido: r2(num(e.pisRetido)), cofinsRetida: r2(num(e.cofinsRetida)), pis: pis, cofins: cofins,
                 darf: [{ tributo: 'PIS', codigo: '8109', valor: pis, vencimento: venc }, { tributo: 'Cofins', codigo: '2172', valor: cofins, vencimento: venc }] };
    }

    return { ATIVIDADES: ATIVIDADES, irpjCsll: irpjCsll, anoCalendario: anoCalendario, pisCofins: pisCofins, quotas: quotas, mesesDoTrimestre: mesesDoTrimestre, ultimoDiaUtil: ultimoDiaUtil,
             LIMITE_ANUAL_LC224: LIMITE_ANUAL_LC224, LIMITE_TRIM_LC224: LIMITE_TRIM_LC224 };
});

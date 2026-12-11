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
     * e = { ano, trimestre (1–4), receitas: [{ atividade, valor }], receitaAnteriorAno (receita bruta dos trimestres anteriores do ano),
     *       demaisReceitas (financeiras, ganhos de capital, outras: entram integralmente), irrfRetido, csllRetida,
     *       aplicarLC224 (padrão true) }
     */
    function irpjCsll(e) {
        var ano = Number(e.ano), tri = Number(e.trimestre);
        if (!(tri >= 1 && tri <= 4)) throw new Error('Trimestre inválido.');
        var recs = (e.receitas || []).filter(function (x) { return num(x.valor) > 0; });
        recs.forEach(function (x) { if (!IDX[x.atividade]) throw new Error('Atividade desconhecida: ' + x.atividade); });
        var receitaTri = r2(recs.reduce(function (s, x) { return s + num(x.valor); }, 0));
        var aplicar = e.aplicarLC224 !== false && ano >= 2026;
        // Limite proporcional ao período (R$ 1,25 milhão no trimestre), repartido entre as atividades
        // na proporção da receita de cada uma (FAQ RFB sobre a LC 224/2025, exemplos A e B).
        var anterior = num(e.receitaAnteriorAno);
        var excedente = aplicar ? Math.max(0, receitaTri - LIMITE_TRIM_LC224) : 0;
        var fracExc = receitaTri > 0 ? excedente / receitaTri : 0;
        var csllComAcrescimo = aplicar && (ano > 2026 || tri >= 2);
        var linhas = recs.map(function (x) {
            var a = IDX[x.atividade], v = num(x.valor);
            var vExc = v * fracExc, vNorm = v - vExc;
            var baseIr = vNorm * a.irpj / 100 + vExc * a.irpj * 1.1 / 100;
            var baseCs = csllComAcrescimo ? (vNorm * a.csll / 100 + vExc * a.csll * 1.1 / 100) : v * a.csll / 100;
            return { atividade: a.id, nome: a.nome, receita: r2(v), pIrpj: a.irpj, pCsll: a.csll, excedenteLC224: r2(vExc), baseIrpj: r2(baseIr), baseCsll: r2(baseCs) };
        });
        var demais = r2(num(e.demaisReceitas));
        var baseIrpj = r2(linhas.reduce(function (s, l) { return s + l.baseIrpj; }, 0) + demais);
        var baseCsll = r2(linhas.reduce(function (s, l) { return s + l.baseCsll; }, 0) + demais);
        var irpjNormal = r2(baseIrpj * 0.15);
        var adicional = r2(Math.max(0, baseIrpj - ADICIONAL_LIMITE_MES * 3) * 0.10);
        var irpjDevido = r2(irpjNormal + adicional);
        var csllDevida = r2(baseCsll * 0.09);
        var irpj = r2(Math.max(0, irpjDevido - num(e.irrfRetido)));
        var csll = r2(Math.max(0, csllDevida - num(e.csllRetida)));
        var venc = ultimoDiaUtil(tri === 4 ? ano + 1 : ano, tri === 4 ? 1 : tri * 3 + 1);
        return {
            ano: ano, trimestre: tri, meses: mesesDoTrimestre(ano, tri), receitaTrimestre: receitaTri, receitaAcumuladaAno: r2(anterior + receitaTri),
            excedenteLC224: r2(excedente), csllComAcrescimo: csllComAcrescimo, linhas: linhas, demaisReceitas: demais,
            baseIrpj: baseIrpj, baseCsll: baseCsll, irpjNormal: irpjNormal, adicionalIrpj: adicional, irpjDevido: irpjDevido, csllDevida: csllDevida,
            irrfRetido: r2(num(e.irrfRetido)), csllRetida: r2(num(e.csllRetida)), irpj: irpj, csll: csll,
            darf: [{ tributo: 'IRPJ', codigo: '2089', valor: irpj, vencimento: venc, quotas: quotas(irpj, venc) },
                   { tributo: 'CSLL', codigo: '2372', valor: csll, vencimento: venc, quotas: quotas(csll, venc) }]
        };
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

    return { ATIVIDADES: ATIVIDADES, irpjCsll: irpjCsll, pisCofins: pisCofins, quotas: quotas, mesesDoTrimestre: mesesDoTrimestre, ultimoDiaUtil: ultimoDiaUtil,
             LIMITE_ANUAL_LC224: LIMITE_ANUAL_LC224, LIMITE_TRIM_LC224: LIMITE_TRIM_LC224 };
});

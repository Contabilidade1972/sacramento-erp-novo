/* ============================================================
 * erp-lucroreal.js — Sacramento ERP
 * Lucro Real: estimativa mensal (com balancete de suspensão/redução), apuração trimestral ou anual
 * (LALUR/LACS simplificado: adições, exclusões e compensação de prejuízo limitada a 30%) e
 * PIS/Cofins não cumulativos com créditos.
 *
 * Base legal (conferir sempre com a contabilidade):
 * - Lei 9.430/1996, arts. 1º, 2º, 5º, 6º e 28; Lei 9.249/1995, art. 3º (IRPJ 15% + adicional 10% acima de R$ 20.000/mês);
 * - Lei 7.689/1988 e Lei 13.169/2015 (CSLL 9% para as demais pessoas jurídicas);
 * - Lei 8.981/1995, art. 35 (suspensão ou redução da estimativa por balancete); Lei 9.065/1995, art. 15 e
 *   Lei 8.981/1995, art. 58 (compensação de prejuízo fiscal e base negativa limitada a 30% do lucro ajustado);
 * - Estimativa: percentuais da Lei 9.249/1995, art. 15 e 20 (os mesmos do presumido). O acréscimo da LC 224/2025
 *   é tratado pela RFB como regra do lucro presumido (IN RFB 2.305/2025, art. 14); por isso fica desligado aqui,
 *   com opção de ligar se a contabilidade entender diferente;
 * - Lei 10.637/2002 (PIS 1,65%) e Lei 10.833/2003 (Cofins 7,6%) não cumulativos, art. 3º (créditos);
 *   Decreto 8.426/2015 (receitas financeiras: PIS 0,65% e Cofins 4%); STF Tema 69 (ICMS fora da base);
 *   Lei 14.592/2023 (ICMS destacado fora da base dos créditos); LC 214/2025: PIS e Cofins acabam em 2027 (CBS).
 * Códigos de DARF: IRPJ estimativa 2362 (obrigada ao lucro real) / 5993 (optante); CSLL estimativa 2484;
 * trimestral IRPJ 0220 / 3373, CSLL 6012; ajuste anual IRPJ 2430 / 2456, CSLL 6773; PIS 6912; Cofins 5856.
 * Funciona no navegador (window.ERPLucroReal; precisa de erp-presumido.js antes) e no Node (testes).
 * ============================================================ */
(function (raiz, fabrica) {
    if (typeof module === 'object' && module.exports) module.exports = fabrica(require('./erp-presumido.js'));
    else raiz.ERPLucroReal = fabrica(raiz.ERPPresumido);
})(typeof self !== 'undefined' ? self : this, function (P) {
    'use strict';
    function r2(v) { return Math.round((Number(v) + Number.EPSILON) * 100) / 100; }
    function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
    function soma(l, k) { return r2((l || []).reduce(function (s, x) { return s + num(k ? x[k] : x); }, 0)); }
    var IDX = {}; P.ATIVIDADES.forEach(function (a) { IDX[a.id] = a; });
    var ADIC_MES = 20000;

    function vencMesSeguinte(ano, mes) { var m = mes + 1, y = ano; if (m > 12) { m = 1; y++; } return P.ultimoDiaUtil(y, m); }
    function irpjDe(base, meses) {
        var normal = r2(Math.max(0, base) * 0.15), adic = r2(Math.max(0, base - ADIC_MES * meses) * 0.10);
        return { normal: normal, adicional: adic, total: r2(normal + adic) };
    }

    /*
     * Estimativa mensal.
     * e = { ano, mes, obrigada (true: 2362; false: 5993), receitas: [{ atividade, valor }], demaisReceitas,
     *       irrfRetido, csllRetida, aplicarLC224 (padrão false),
     *       balancete: opcional { lucroAjustadoAcumulado (lucro real do ano até o mês, já com adições/exclusões/compensação),
     *                  baseCsllAcumulada (padrão = lucro), irpjPagoAno, csllPagaAno (estimativas já pagas no ano, sem este mês),
     *                  irrfAno, csllRetidaAno (retenções do ano até o mês) } }
     */
    function estimativaMensal(e) {
        var ano = Number(e.ano), mes = Number(e.mes);
        if (!(mes >= 1 && mes <= 12)) throw new Error('Mês inválido.');
        var recs = (e.receitas || []).filter(function (x) { return num(x.valor) > 0; });
        recs.forEach(function (x) { if (!IDX[x.atividade]) throw new Error('Atividade desconhecida: ' + x.atividade); });
        var fator = e.aplicarLC224 ? 1.1 : 1;
        var linhas = recs.map(function (x) { var a = IDX[x.atividade], v = num(x.valor); return { atividade: a.id, nome: a.nome, receita: r2(v), pIrpj: a.irpj * fator, pCsll: a.csll * fator, baseIrpj: r2(v * a.irpj * fator / 100), baseCsll: r2(v * a.csll * fator / 100) }; });
        var demais = r2(num(e.demaisReceitas));
        var baseIr = r2(soma(linhas, 'baseIrpj') + demais), baseCs = r2(soma(linhas, 'baseCsll') + demais);
        var ir = irpjDe(baseIr, 1), cs = r2(baseCs * 0.09);
        var porReceita = { irpj: r2(Math.max(0, ir.total - num(e.irrfRetido))), csll: r2(Math.max(0, cs - num(e.csllRetida))) };
        var res = { ano: ano, mes: mes, competencia: ano + '-' + String(mes).padStart(2, '0'), linhas: linhas, demaisReceitas: demais, receita: soma(linhas, 'receita'),
                    baseIrpj: baseIr, baseCsll: baseCs, irpjNormal: ir.normal, adicionalIrpj: ir.adicional, irpjDevido: ir.total, csllDevida: cs,
                    porReceita: porReceita, irpj: porReceita.irpj, csll: porReceita.csll, forma: 'receita', balancete: null };
        var b = e.balancete;
        if (b && (b.lucroAjustadoAcumulado != null && b.lucroAjustadoAcumulado !== '')) {
            var lucro = num(b.lucroAjustadoAcumulado), bcs = b.baseCsllAcumulada != null && b.baseCsllAcumulada !== '' ? num(b.baseCsllAcumulada) : lucro;
            var irAc = irpjDe(lucro, mes), csAc = r2(Math.max(0, bcs) * 0.09);
            var dIr = r2(Math.max(0, irAc.total - num(b.irrfAno) - num(b.irpjPagoAno)));
            var dCs = r2(Math.max(0, csAc - num(b.csllRetidaAno) - num(b.csllPagaAno)));
            // Paga-se o menor: a estimativa pela receita ou o devido pelo balancete (suspensão se zero, redução se menor).
            var irpj = Math.min(porReceita.irpj, dIr), csll = Math.min(porReceita.csll, dCs);
            res.balancete = { lucroAjustadoAcumulado: r2(lucro), baseCsllAcumulada: r2(bcs), irpjAcumulado: irAc.total, adicionalAcumulado: irAc.adicional, csllAcumulada: csAc, irpjDevidoBalancete: dIr, csllDevidaBalancete: dCs };
            res.irpj = r2(irpj); res.csll = r2(csll);
            res.forma = (res.irpj === 0 && res.csll === 0) ? 'suspensao' : ((res.irpj < porReceita.irpj || res.csll < porReceita.csll) ? 'reducao' : 'receita');
        }
        var venc = vencMesSeguinte(ano, mes);
        res.darf = [{ tributo: 'IRPJ', codigo: e.obrigada === false ? '5993' : '2362', valor: res.irpj, vencimento: venc },
                    { tributo: 'CSLL', codigo: '2484', valor: res.csll, vencimento: venc }];
        return res;
    }

    /*
     * Apuração do lucro real (trimestral ou anual) — LALUR (Parte A e B) e LACS simplificados.
     * e = { tipo: 'trimestral' | 'anual', ano, trimestre (se trimestral), obrigada,
     *       lucroAntesIR (resultado contábil antes do IRPJ e da CSLL; prejuízo = negativo),
     *       adicoes: [{ descricao, valor, csll (padrão true: vale também para a CSLL) }], exclusoes: [mesmo formato],
     *       prejuizoAnterior (saldo de prejuízo fiscal a compensar, Parte B), baseNegativaAnterior (CSLL),
     *       irrfRetido, csllRetida, estimativasIrpj, estimativasCsll (só anual) }
     */
    function lucroReal(e) {
        var anual = e.tipo === 'anual', ano = Number(e.ano), tri = Number(e.trimestre);
        if (!anual && !(tri >= 1 && tri <= 4)) throw new Error('Trimestre inválido.');
        var meses = anual ? 12 : 3, lucro = r2(num(e.lucroAntesIR));
        var ad = (e.adicoes || []).filter(function (x) { return num(x.valor) > 0; }), ex = (e.exclusoes || []).filter(function (x) { return num(x.valor) > 0; });
        var adIr = soma(ad, 'valor'), exIr = soma(ex, 'valor');
        var adCs = soma(ad.filter(function (x) { return x.csll !== false; }), 'valor'), exCs = soma(ex.filter(function (x) { return x.csll !== false; }), 'valor');
        function compensar(ajustado, saldo) {
            saldo = Math.max(0, num(saldo));
            if (ajustado <= 0) return { compensado: 0, base: 0, saldoFinal: r2(saldo + Math.abs(ajustado)), prejuizoPeriodo: r2(Math.abs(ajustado)) };
            var c = r2(Math.min(saldo, ajustado * 0.3));
            return { compensado: c, base: r2(ajustado - c), saldoFinal: r2(saldo - c), prejuizoPeriodo: 0 };
        }
        var ajIr = r2(lucro + adIr - exIr), ajCs = r2(lucro + adCs - exCs);
        var cIr = compensar(ajIr, e.prejuizoAnterior), cCs = compensar(ajCs, e.baseNegativaAnterior);
        var ir = irpjDe(cIr.base, meses), cs = r2(cCs.base * 0.09);
        var dedIr = r2(num(e.irrfRetido) + (anual ? num(e.estimativasIrpj) : 0)), dedCs = r2(num(e.csllRetida) + (anual ? num(e.estimativasCsll) : 0));
        var saldoIr = r2(ir.total - dedIr), saldoCs = r2(cs - dedCs);
        var venc = anual ? P.ultimoDiaUtil(ano + 1, 3) : P.ultimoDiaUtil(tri === 4 ? ano + 1 : ano, tri === 4 ? 1 : tri * 3 + 1);
        var irpj = r2(Math.max(0, saldoIr)), csll = r2(Math.max(0, saldoCs));
        var cod = anual ? { ir: e.obrigada === false ? '2456' : '2430', cs: '6773' } : { ir: e.obrigada === false ? '3373' : '0220', cs: '6012' };
        return {
            tipo: anual ? 'anual' : 'trimestral', ano: ano, trimestre: anual ? null : tri, meses: meses, lucroAntesIR: lucro,
            adicoesIrpj: adIr, exclusoesIrpj: exIr, adicoesCsll: adCs, exclusoesCsll: exCs, lucroAjustado: ajIr, baseAjustadaCsll: ajCs,
            compensacaoPrejuizo: cIr.compensado, compensacaoBaseNegativa: cCs.compensado, lucroReal: cIr.base, baseCsll: cCs.base,
            prejuizoPeriodo: cIr.prejuizoPeriodo, baseNegativaPeriodo: cCs.prejuizoPeriodo, saldoPrejuizo: cIr.saldoFinal, saldoBaseNegativa: cCs.saldoFinal,
            irpjNormal: ir.normal, adicionalIrpj: ir.adicional, irpjDevido: ir.total, csllDevida: cs, deducoesIrpj: dedIr, deducoesCsll: dedCs,
            saldoNegativoIrpj: r2(Math.max(0, -saldoIr)), saldoNegativoCsll: r2(Math.max(0, -saldoCs)), irpj: irpj, csll: csll,
            darf: [{ tributo: 'IRPJ', codigo: cod.ir, valor: irpj, vencimento: venc, quotas: anual ? [{ n: 1, valor: irpj, vencimento: venc }] : P.quotas(irpj, venc) },
                   { tributo: 'CSLL', codigo: cod.cs, valor: csll, vencimento: venc, quotas: anual ? [{ n: 1, valor: csll, vencimento: venc }] : P.quotas(csll, venc) }],
            avisoAnual: anual ? 'Saldo do ajuste anual: quota única até o último dia útil de março, com juros Selic a partir de 1º de fevereiro (Lei 9.430/1996, art. 6º, § 1º).' : ''
        };
    }

    /*
     * PIS e Cofins não cumulativos do mês.
     * e = { competencia, receitaTributada, exclusoes (devoluções, cancelamentos, descontos incondicionais, IPI, ICMS-ST),
     *       icmsDestacado (sai da base: STF Tema 69), receitaNaoTributada (exportação, alíquota zero, isenta, suspensa: só informativo),
     *       receitasFinanceiras (PIS 0,65% e Cofins 4%),
     *       creditos: [{ tipo, base }] (bens para revenda, insumos, energia, aluguéis pagos a PJ, depreciação, fretes, devoluções de vendas…),
     *       icmsCreditos (ICMS destacado nas entradas, fora da base dos créditos: Lei 14.592/2023),
     *       saldoCredorPis, saldoCredorCofins (de meses anteriores), pisRetido, cofinsRetida }
     */
    var TIPOS_CREDITO = [
        { id: 'revenda', nome: 'Bens adquiridos para revenda' },
        { id: 'insumos', nome: 'Bens e serviços usados como insumo' },
        { id: 'energia', nome: 'Energia elétrica e térmica' },
        { id: 'alugueis', nome: 'Aluguéis de prédios, máquinas e equipamentos pagos a PJ' },
        { id: 'arrendamento', nome: 'Arrendamento mercantil (PJ)' },
        { id: 'depreciacao', nome: 'Depreciação de máquinas, equipamentos e edificações' },
        { id: 'fretes', nome: 'Frete e armazenagem na venda (pago pelo vendedor)' },
        { id: 'devolucoes', nome: 'Devoluções de vendas tributadas' },
        { id: 'outros', nome: 'Outros créditos permitidos (art. 3º)' }
    ];
    function pisCofinsNaoCumulativo(e) {
        var comp = String(e.competencia || '');
        if (!/^\d{4}-\d{2}$/.test(comp)) throw new Error('Competência inválida (AAAA-MM).');
        if (comp >= '2027-01') return { competencia: comp, extinto: true, aviso: 'A partir de 01/2027 o PIS e a Cofins deixam de existir (LC 214/2025). Use a apuração da CBS.' };
        var base = r2(Math.max(0, num(e.receitaTributada) - num(e.exclusoes) - num(e.icmsDestacado)));
        var fin = r2(Math.max(0, num(e.receitasFinanceiras)));
        var debPis = r2(base * 0.0165 + fin * 0.0065), debCof = r2(base * 0.076 + fin * 0.04);
        var cred = (e.creditos || []).filter(function (c) { return num(c.base) > 0; });
        var baseCred = r2(Math.max(0, soma(cred, 'base') - num(e.icmsCreditos)));
        var crPis = r2(baseCred * 0.0165), crCof = r2(baseCred * 0.076);
        var antP = r2(num(e.saldoCredorPis)), antC = r2(num(e.saldoCredorCofins));
        var sP = r2(debPis - crPis - antP - num(e.pisRetido)), sC = r2(debCof - crCof - antC - num(e.cofinsRetida));
        var y = Number(comp.slice(0, 4)), m = Number(comp.slice(5, 7)) + 1; if (m > 12) { m = 1; y++; }
        var d = new Date(Date.UTC(y, m - 1, 25)); while (d.getUTCDay() === 0 || d.getUTCDay() === 6 || ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'].indexOf(d.toISOString().slice(5, 10)) >= 0) d.setUTCDate(d.getUTCDate() - 1);
        var venc = d.toISOString().slice(0, 10);
        var pis = r2(Math.max(0, sP)), cofins = r2(Math.max(0, sC));
        return { competencia: comp, base: base, receitasFinanceiras: fin, receitaNaoTributada: r2(num(e.receitaNaoTributada)), debitoPis: debPis, debitoCofins: debCof,
                 baseCreditos: baseCred, creditoPis: crPis, creditoCofins: crCof, saldoAnteriorPis: antP, saldoAnteriorCofins: antC,
                 pisRetido: r2(num(e.pisRetido)), cofinsRetida: r2(num(e.cofinsRetida)), pis: pis, cofins: cofins,
                 saldoCredorPis: r2(Math.max(0, -sP)), saldoCredorCofins: r2(Math.max(0, -sC)),
                 darf: [{ tributo: 'PIS', codigo: '6912', valor: pis, vencimento: venc }, { tributo: 'Cofins', codigo: '5856', valor: cofins, vencimento: venc }] };
    }

    return { estimativaMensal: estimativaMensal, lucroReal: lucroReal, pisCofinsNaoCumulativo: pisCofinsNaoCumulativo, TIPOS_CREDITO: TIPOS_CREDITO, ATIVIDADES: P.ATIVIDADES };
});

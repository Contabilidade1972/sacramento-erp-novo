/* =====================================================================
   erp-exportador-contabil.js — Exportador "Leiaute com separador"
   Versão do leiaute: 10.6A-11 (medida por sondagem em 05–06/12/2026).
   Especificação: docs/exportacao-contabil/leiaute-com-separador.md e
                  docs/exportacao-contabil/levantamento-exportacao-contabil.md (seção 7).

   Camadas:
   1. LEIAUTE: número de campos que o importador espera e o nome de cada campo.
   2. Formatação: datas dd/mm/aaaa, decimais com vírgula e arredondamento
      "meio para cima" (AwayFromZero), texto sem "|" nem quebra de linha.
   3. Gerador: transforma uma árvore { reg, campo: valor, filhos: [...] } em linhas.
   4. Validador: porte de docs/exportacao-contabil/scripts/validar-leiaute.ps1.
   5. Conversores do ERP: lançamentos contábeis, plano de contas, NF-e, NFS-e e
      baixas, usando o cadastro de de-para da empresa.

   Funciona no navegador (window.ERPExportacaoContabil) e no Node (require), para os testes.
   ===================================================================== */
(function (raiz, fabrica) {
    'use strict';
    var api = fabrica();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else raiz.ERPExportacaoContabil = api;
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var VERSAO_LEIAUTE = '10.6A-11';

    // ------------------------------------------------------------------
    // 1. LEIAUTE
    // Tipos: C texto · I inscrição (CPF/CNPJ) · N número/código (só dígitos)
    //        D data · S sim/não · 2..6 decimal com essa quantidade de casas
    // ------------------------------------------------------------------
    var LEIAUTE = {};
    var MAXIMOS = { '0010.razaoSocial': 150, '0020.razaoSocial': 150, '0010.apelido': 40, '0020.apelido': 40,
        '0100.codigo': 14, '0100.identificador': 60, '5100.historico': 200, '5200.historico': 200, '5300.historico': 200,
        '1030.identificador': 60, '2030.identificador': 60, '3030.identificador': 60, '0010.processo': 21, '0020.processo': 21 };

    function def(reg, total, spec) {
        var campos = {};
        spec.trim().split(/\s+/).forEach(function (t) {
            var p = t.split(':');
            var n = parseInt(p[1], 10);
            if (!(n >= 2 && n <= total)) throw new Error('Leiaute ' + reg + ': campo ' + p[0] + ' fora do registro.');
            campos[p[0]] = { n: n, t: p[2] || 'C', max: MAXIMOS[reg + '.' + p[0]] || 0 };
        });
        LEIAUTE[reg] = { total: total, campos: campos };
    }

    var PARTICIPANTE = 'inscricao:2:I razaoSocial:3 apelido:4 endereco:5 numero:6:N complemento:7 bairro:8 municipio:9:N uf:10 ' +
        'pais:11:N cep:12:N ie:13 im:14 suframa:15 ddd:16 telefone:17 fax:18 dataCadastro:19:D conta:20:N ';
    var LANC_NOTA = 'data:2:D debito:3:N credito:4:N valor:5:2 historico:6:N complemento:7 usuario:8 filial:9:N';
    var GUIA_IVA = 'classTrib:2:N base:3:2 aliquota:4:2 valor:5:2';
    var BAIXA_SAIDA = 'especie:2:N serie:3 subserie:4 numero:5:N vencimento:6:D dataPagamento:7:D valor:8:2 juros:9:2 multa:10:2 ' +
        'desconto:11:2 devolucao:12:2 pis:13:2 cofins:14:2 csll:15:2 irrf:16:2 cosirfPis:17:2 cosirfCofins:18:2 cosirfCsll:19:2 ' +
        'cosirfIrpj:20:2 irrfp:21:2 outras:22:2 segmento:23:N historico:24 titulo:25';
    var PARCELA_SAIDA = 'vencimento:2:D valor:3:2 aliquotaCrf:4:2 valorCrf:5:2 irrf:6:2 issRetido:7:2 inssRetido:8:2 ' +
        'cosirfAliqPis:9:2 cosirfPis:10:2 cosirfAliqCofins:11:2 cosirfCofins:12:2 cosirfAliqCsll:13:2 cosirfCsll:14:2 ' +
        'cosirfAliqIrpj:15:2 cosirfIrpj:16:2 irrfp:17:2 pisRetido:18:2 cofinsRetida:19:2 csllRetida:20:2';

    def('0000', 2, 'inscricao:2:I');
    def('0010', 32, PARTICIPANTE + 'contaFornecedor:21:N agropecuario:22:S naturezaJuridica:23:N regime:24 contribuinteIcms:25:S ' +
        'aliquotaIcms:26:2 categoria:27 interdependencia:28:S cargaMediaMT:29:2 paa:30:S tipoInscricao:31:N processo:32');
    def('0020', 33, PARTICIPANTE + 'contaCliente:21:N agropecuario:22:S naturezaJuridica:23:N regime:24 contribuinteIcms:25:S ' +
        'aliquotaIcms:26:2 categoria:27 ieST:28 email:29 interdependencia:30:S cprb:31:S processo:32 tipoInscricao:33:N');
    def('0100', 91, 'codigo:2 descricao:3 nbm:4 ncm:5:N ncmExterior:6:N codigoBarras:7 impostoImportacao:8:N grupo:9:N unidade:10 ' +
        'unidadeInventariadaDiferente:11:S tipoProduto:12 tipoArma:13:N descricaoArma:14 tipoMedicamento:15:N servicoIssqn:16:S ' +
        'chassi:17 valorUnitario:18:3 quantidadeInicial:19:5 valorInicial:20:3 cstIcms:21:N aliquotaIcms:22:2 aliquotaIpi:23:2 ' +
        'periodicidadeIpi:24 observacao:25 exportaDnf:26:S exTipi:27 spedGenero:66:N spedCodigoServico:67:N spedTipoItem:68:N ' +
        'spedClassificacao:69:N spedTipoReceita:73 dataCadastro:75:D cest:89:N identificador:91');
    def('0115', 92, 'vigencia:2:D descricao:3 tipoContribuicao:4 pisCumulativo:5:S cofinsCumulativa:6:S cstEntrada:7:N ' +
        'vinculoCredito:8:N baseCredito:9:N recPisEntrada:10:N recCofinsEntrada:11:N entAproveitarProporcional:12:S ' +
        'entExcluirFreteImportacao:13:S entCreditoUnidade:14:S entUnidadeDiferente:15:S entUnidadeTributavel:16 entFator:17:6 ' +
        'entValorPis:18:4 entValorCofins:19:4 entCreditoAliqDif:20:S entAliqPis:21:4 entAliqCofins:22:4 cstSaida:23:N ' +
        'naturezaReceita:24:N recPisSaida:25 recCofinsSaida:26 saiReducaoBc:27:S saiPercReducao:28:2 saiBebidasFrias:29:S ' +
        'saiDebitoAliqDif:30:S saiAliqPis:31:4 saiAliqCofins:32:4 saiBebidasVarejo:33:S saiBebidasPis:34:4 saiBebidasCofins:35:4 ' +
        'saiDebitoUnidade:36:S saiUnidadeDiferente:37:S saiUnidadeTributavel:38 saiFator:39:6 saiValorPis:40:4 saiValorCofins:41:4 ' +
        'refri:42:S efdTabela:43:N efdMarca:44:N icmsCstEntrada:45:N icmsCstSaida:46:N icmsTabelaAliquota:47:N ' +
        'icmsAliquotaInterna:48:2 icmsGenero:49:S ipiCstEntrada:50:N ipiCstSaida:51:N ipiRecolhimento:52 ipiPeriodicidade:53 ' +
        'ipiAliquota:54:2 ipiPorUnidade:55:S ipiUnidadeDiferente:56:S ipiUnidadeTributavel:57 ipiFator:58:6 ipiClasse:59 ' +
        'ipiValor:60:4 snIncidencia:61:S snTipoIncidencia:62:N ecfInformar:63:S ecfSituacao:64 ecfAliquota:65:2 stBase:66 ' +
        'stMva:67:2 stValorUnitario:68:2 stRecolhimento:69:N stIncluido:70:S stDataInicio:71:D stGrupo:72:N stTipoMercadoria:73 ' +
        'rsDetalhamento:74:S rsAnexoVA:75:N rsAnexoVB:76:N entBebidasSN:77:S entBebidasPis:78:4 entBebidasCofins:79:4 ' +
        'rsRessarcimento:80:S rsPercBase:81:2 rsPmpf:82:S esBeneficio1:83:S esBeneficio2:84:S ibsClassTrib:85:N cbsClassTrib:86:N ' +
        'ibsTabelaNcm:87:S cbsTabelaNcm:88:S ibsAdValorem:89:4 ibsAdRem:90:4 cbsAdValorem:91:4 cbsAdRem:92:4');
    def('0160', 3, 'codigo:2:N descricao:3');
    def('0200', 12, 'reduzido:2:N classificacao:3 tipo:4 descricao:5 dataCadastro:6:D situacao:7 dataInativacao:8:D ' +
        'dlpa:9:N doar:10:N dre:11:N');
    def('0220', 3, 'codigo:2:N descricao:3');

    def('1000', 97, 'especie:2:N inscricao:3:I exclusaoDief:4:N acumulador:5:N cfop:6:N segmento:7:N numero:8:N serie:9 ' +
        'numeroFinal:10:N dataEntrada:11:D dataEmissao:12:D valorContabil:13:2 valorExclusaoDief:14:2 observacao:15 ' +
        'modalidadeFrete:16 emitente:17 cfopEstendido:18:N transferenciaCredito:19:N recolhimentoIss:20 recolhimentoIrrf:21 ' +
        'codigoObservacao:22:N dataVisto:23:D fatoGeradorCrf:24 fatoGeradorIrrf:25 valorFrete:26:2 valorSeguro:27:2 ' +
        'valorDespesas:28:2 valorPis:29:2 antecipacao:30:N valorCofins:31:2 baseIcmsStOrigem:34:N valorProdutos:39:2 ' +
        'municipioOrigem:40:N situacao:41:N cst:42:N subserie:43:N ieFornecedor:44 imFornecedor:45 competencia:48:D ' +
        'chave:54:N cfopDocumento:57:N cstPisCofins:73:N baseCreditoPisCofins:74:N valorItensPisCofins:75:2 basePisCofins:76:2 ' +
        'aliquotaPis:77:2 aliquotaCofins:78:2 chaveNfse:79 cstIpi:85 scp:86:N valorIpi:90:2 valorIcmsSt:91:2 ' +
        'reinfTipoServico:92:N reinfIndicativo:93:N');
    def('1020', 19, 'imposto:2:N reducaoBc:3:2 base:4:2 aliquota:5:2 valor:6:2 isentas:7:2 outras:8:2 valorIpi:9:2 valorSt:10:2 ' +
        'valorContabil:11:2 recolhimento:12 naoTributadas:13:2 parcelaReduzida:14:2 aliquotaInterestadual:15:N ' +
        'naturezaRendimento:16:N');
    def('1030', 119, 'produto:2 quantidade:3:2 valorTotal:4:2 valorIpi:5:2 base:6:2 tipoLancamento:7:N data:8:D numeroDi:9:2 ' +
        'cstIcms:10:N valorBruto:11:2 desconto:12:2 baseIcms:13:2 baseIcmsSt:14:2 aliquotaIcms:15:2 frete:18:2 seguro:19:2 ' +
        'despesas:20:2 valorIcms:22:2 valorSubtri:23:2 valorUnitario:27:6 aliquotaSt:28:2 aliquotaIpi:30:2 baseIss:31:2 ' +
        'aliquotaIss:32:2 valorIss:33:2 cfop:34:N aliquotaPis:36:4 valorPis:37:2 aliquotaCofins:38:4 valorCofins:39:2 ' +
        'custoTotal:40:2 cstPis:41:N basePis:42:2 cstCofins:43:N baseCofins:44:2 movimentacaoFisica:56:S unidade:57 ' +
        'valorContabil:60:2 baseCreditoPisCofins:67:N notaDevolvida:68:N descricaoComplementar:69 devolvidaCstPis:70:N ' +
        'devolvidaCstCofins:71:N cest:91:N identificador:95 ibsClassTrib:104:N ibsBase:105:2 ibsAliquota:106:2 ibsValor:107:2 ' +
        'cbsClassTrib:108:N cbsBase:109:2 cbsAliquota:110:2 cbsValor:111:2 ibsMonoBase:112:2 ibsMonoAdValorem:113:4 ' +
        'ibsMonoAdRem:114:4 ibsMonoValor:115:2 cbsMonoBase:116:2 cbsMonoAdValorem:117:4 cbsMonoAdRem:118:4 cbsMonoValor:119:2');
    def('1081', 10, 'operacao:2:N documento:3:N participante:4:I modelo:5:N dataEmissao:6:D serie:7 subserie:8:N emitente:9:N chave:10:N');
    def('1150', 5, GUIA_IVA);
    def('1151', 5, GUIA_IVA);
    def('1300', 9, LANC_NOTA);
    def('1500', 14, 'vencimento:2:D valor:3:2 aliquotaCrf:4:2 valorCrf:5:2 irrf:6:2 issRetido:7:2 inssRetido:8:2 funrural:9:2 ' +
        'pisRetido:10:2 cofinsRetida:11:2 csllRetida:12:2 irrfPf:13:2 titulo:14');

    def('2000', 77, 'especie:2:N inscricao:3:I acumulador:4:N cfop:5:N exclusaoDief:6:N uf:7 segmento:8:N numero:9:N serie:10 ' +
        'numeroFinal:11:N dataSaida:12:D dataEmissao:13:D valorContabil:14:2 valorExclusaoDief:15:2 observacao:16 municipio:17:N ' +
        'modalidadeFrete:18 cfopEstendido:19:N transferenciaCredito:20:N codigoObservacao:21:N dataVisto:22:D antecipacao:23:N ' +
        'fatoGeradorCrf:24 fatoGeradorCosirf:25 fatoGeradorIrrfp:26 tipoReceita:27:N valorFrete:28:2 valorSeguro:29:2 ' +
        'valorDespesas:30:2 valorProdutos:31:2 baseIcmsStOrigem:32:N situacao:37:N codigoFiscalPrestacao:38:N cst:39:N ' +
        'subserie:40:N tipoTitulo:41:N identificacaoTitulo:42 ieCliente:43 imCliente:44 chave:45:N informacoesComplementares:51 ' +
        'cstPisCofins:52:N naturezaReceita:53:N valorItensPisCofins:54:2 basePisCofins:55:2 aliquotaPis:56:2 aliquotaCofins:57:2 ' +
        'cstIpi:59 scp:62:N emitente:67 valorIpi:69:2 valorIcmsSt:70:2 reinfTipoServico:71:N tipoAtendimento:72:N ' +
        'consumidorFinal:73:N reinfIndicativo:74:N');
    def('2020', 14, 'imposto:2:N reducaoBc:3:2 base:4:2 aliquota:5:2 valor:6:2 isentas:7:2 outras:8:2 valorContabil:9:2 ' +
        'naoTributadas:10:2 parcelaReduzida:11:2 valorIpi:12:2 recolhimento:13');
    def('2030', 126, 'produto:2 quantidade:3:2 valorTotal:4:2 valorIpi:5:2 base:6:2 tipoLancamento:7:N data:8:D cstIcms:9:N ' +
        'valorBruto:10:2 desconto:11:2 baseIcms:12:2 baseIcmsSt:13:2 aliquotaIcms:14:2 frete:19:2 seguro:20:2 despesas:21:2 ' +
        'valorIcms:23:2 valorSubtri:24:2 valorUnitario:27:3 aliquotaSt:28:2 aliquotaIpi:30:2 baseIss:31:2 aliquotaIss:32:2 ' +
        'valorIss:33:2 cstPis:48:N basePis:49:2 aliquotaPis:50:4 valorPis:51:2 cstCofins:52:N baseCofins:53:2 ' +
        'aliquotaCofins:54:4 valorCofins:55:2 movimentacaoFisica:59:S unidade:60 valorContabil:62:2 notaDevolvida:69:N ' +
        'descricaoComplementar:70 cest:106:N identificador:108 ibsClassTrib:111:N ibsBase:112:2 ibsAliquota:113:2 ' +
        'ibsValor:114:2 cbsClassTrib:115:N cbsBase:116:2 cbsAliquota:117:2 cbsValor:118:2 ibsMonoBase:119:2 ' +
        'ibsMonoAdValorem:120:4 ibsMonoAdRem:121:4 ibsMonoValor:122:2 cbsMonoBase:123:2 cbsMonoAdValorem:124:4 ' +
        'cbsMonoAdRem:125:4 cbsMonoValor:126:2');
    def('2300', 9, LANC_NOTA);
    def('2500', 22, PARCELA_SAIDA + ' funrural:21:2 titulo:22');

    def('3000', 32, 'especie:2:N inscricao:3:I uf:4 acumulador:5:N serie:6 numero:7:N segmento:8:N numeroFinal:9:N ' +
        'dataServico:10:D dataEmissao:11:D valorContabil:12:2 observacao:13 codigoObservacao:14:N fatoGeradorCrf:15 ' +
        'fatoGeradorIrrf:16 fatoGeradorCosirf:17 fatoGeradorIrrfp:18 municipio:19:N modelo:20:N codigoFiscalPrestacao:21:N ' +
        'subserie:22 ieCliente:23 imCliente:24 chave:25:N scp:26:N reinfTipoServico:27:N reinfIndicativo:28:N ' +
        'valorServicos:29:2 desconto:30:2');
    def('3020', 11, 'imposto:2:N reducaoBc:3:2 base:4:2 aliquota:5:2 valor:6:2 isentas:7:2 outras:8:2 valorContabil:9:2 recolhimento:10');
    // 3030: a ajuda lista 32 campos; a solução 672 acrescenta IBS/CBS nos campos 33–40.
    def('3030', 40, 'produto:2 data:3:D quantidade:4:2 valorProduto:5:2 desconto:6:2 valorUnitario:7:4 cstIss:8:N baseIss:9:2 ' +
        'aliquotaIss:10:2 valorIss:11:3 isentasIss:12:2 naoIncidenciaIss:13:2 issRetido:14:2 cstPis:17:N basePis:18:2 ' +
        'aliquotaPis:19:4 valorPis:20:2 cstCofins:21:N baseCofins:22:2 aliquotaCofins:23:4 valorCofins:24:2 ' +
        'descricaoComplementar:25 identificador:32 ibsClassTrib:33:N ibsBase:34:2 ibsAliquota:35:2 ibsValor:36:2 ' +
        'cbsClassTrib:37:N cbsBase:38:2 cbsAliquota:39:2 cbsValor:40:2');
    def('3100', 5, GUIA_IVA);
    def('3110', 5, GUIA_IVA);
    def('3300', 9, LANC_NOTA);
    def('3500', 21, PARCELA_SAIDA + ' titulo:21');

    def('5100', 24, 'especie:2:N serie:3 subserie:4:N numero:5:N vencimento:6:D dataPagamento:7:D valor:8:2 juros:9:2 multa:10:2 ' +
        'desconto:11:2 devolucao:12:2 pis:13:2 cofins:14:2 csll:15:2 crf:16:2 irrf:17:2 irrfp:18:2 outras:19:2 ' +
        'cnpjFornecedor:20:I segmento:21:N historico:22 titulo:23');
    def('5200', 25, BAIXA_SAIDA);
    def('5300', 25, BAIXA_SAIDA);

    def('6000', 5, 'tipo:2 lancamentoPadrao:3:N localizador:4 rtt:5');
    def('6100', 10, 'data:2:D debito:3:N credito:4:N valor:5:2 historico:6:N complemento:7 usuario:8 filial:9:N scp:10:N');
    def('6110', 4, 'ccDebito:2:N ccCredito:3:N valor:4:2');
    def('6130', 3, 'dfc:2:N valor:3:2');

    // ------------------------------------------------------------------
    // 2. Formatação
    // ------------------------------------------------------------------
    // Arredondamento "meio para cima" (AwayFromZero), à prova do erro do ponto flutuante.
    function arred(v, casas) {
        var n = num(v);
        var f = Math.pow(10, casas === undefined ? 2 : casas);
        var x = Math.abs(n) * f;
        var r = Math.floor(x + 0.5 + 1e-7);
        return (n < 0 ? -r : r) / f;
    }
    // Aceita número, "1234.56" ou "1.234,56".
    function num(v) {
        if (v === null || v === undefined || v === '') return 0;
        if (typeof v === 'number') return v;
        var s = String(v).trim();
        if (s.indexOf(',') > -1) s = s.replace(/\./g, '').replace(',', '.');
        var n = Number(s);
        if (isNaN(n)) throw new Error('Valor numérico inválido: "' + v + '".');
        return n;
    }
    function dec(v, casas) { return arred(v, casas).toFixed(casas).replace('.', ','); }
    function soDig(s) { return String(s === null || s === undefined ? '' : s).replace(/\D/g, ''); }
    function data(v) {
        if (v === null || v === undefined || v === '') return '';
        if (v instanceof Date) return String(v.getDate()).padStart(2, '0') + '/' + String(v.getMonth() + 1).padStart(2, '0') + '/' + v.getFullYear();
        var s = String(v).trim();
        var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (m) return m[3] + '/' + m[2] + '/' + m[1];
        if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) return s;
        throw new Error('Data inválida: "' + v + '".');
    }
    var TROCAS = { '‘': "'", '’': "'", '‚': "'", '“': '"', '”': '"', '„': '"', '–': '-', '—': '-',
        '…': '...', ' ': ' ', '•': '-', 'º': 'o', 'ª': 'a' };
    // Texto livre: sem "|", sem quebra de linha e só com caracteres do ISO-8859-1.
    function texto(v, max) {
        if (v === null || v === undefined) return '';
        var s = String(v).normalize ? String(v).normalize('NFC') : String(v);
        s = s.replace(/[\r\n\t|]+/g, ' ').replace(/[‘’‚“”„–—… •]/g, function (c) { return TROCAS[c]; });
        s = s.replace(/[^ -~ -ÿ]/g, '').replace(/ {2,}/g, ' ').trim();
        return max ? s.slice(0, max) : s;
    }
    function formatar(v, tipo, max) {
        if (v === null || v === undefined || v === '') return '';
        switch (tipo) {
            case 'N': return soDig(v);
            case 'I': return String(v).toUpperCase().replace(/[^0-9A-Z]/g, '');
            case 'D': return data(v);
            case 'S': return (v === true || /^(s|sim|true)$/i.test(String(v))) ? 'S' : 'N';
            case 'C': return texto(v, max);
            default: return dec(v, parseInt(tipo, 10));
        }
    }

    // ------------------------------------------------------------------
    // 3. Gerador
    // Cada registro é { reg: '1000', <campo>: valor, filhos: [...] }.
    // "campos" ({ 17: 'x' }) grava um campo pela posição, para campos sem nome documentado.
    // ------------------------------------------------------------------
    var RESERVADOS = { reg: 1, filhos: 1, campos: 1 };
    function linha(reg, dados) {
        var d = LEIAUTE[reg];
        if (!d) throw new Error('Registro ' + reg + ' não está na tabela do leiaute.');
        var v = [];
        for (var i = 0; i < d.total; i++) v.push('');
        v[0] = reg;
        Object.keys(dados || {}).forEach(function (k) {
            if (RESERVADOS[k] || k.charAt(0) === '_') return;
            var c = d.campos[k];
            if (!c) throw new Error('Registro ' + reg + ': o campo "' + k + '" não existe no leiaute.');
            v[c.n - 1] = formatar(dados[k], c.t, c.max);
        });
        if (dados && dados.campos) Object.keys(dados.campos).forEach(function (k) {
            var n = parseInt(k, 10);
            if (!(n >= 2 && n <= d.total)) throw new Error('Registro ' + reg + ': posição ' + k + ' fora do registro.');
            v[n - 1] = texto(dados.campos[k]);
        });
        return '|' + v.join('|') + '|';
    }
    function gerarLinhas(doc) {
        var out = [linha('0000', { inscricao: doc.empresa })];
        (function percorrer(lista) {
            (lista || []).forEach(function (r) { out.push(linha(r.reg, r)); percorrer(r.filhos); });
        })(doc.registros);
        return out;
    }
    function gerarTexto(doc) { return gerarLinhas(doc).join('\r\n') + '\r\n'; }
    // Bytes em ISO-8859-1 (o texto já só tem caracteres até U+00FF).
    function paraLatin1(txt) {
        var b = new Uint8Array(txt.length);
        for (var i = 0; i < txt.length; i++) { var c = txt.charCodeAt(i); b[i] = c > 255 ? 63 : c; }
        return b;
    }

    // Lote contábil a partir de partidas { tipo: 'D'|'C', conta, valor, complemento }.
    // X = 1 débito x 1 crédito (uma linha só); D = 1 débito x vários créditos;
    // C = 1 crédito x vários débitos; V = vários x vários. O lado único vem primeiro.
    function loteContabil(l) {
        var ds = l.partidas.filter(function (p) { return p.tipo === 'D'; });
        var cs = l.partidas.filter(function (p) { return p.tipo === 'C'; });
        var base = { data: l.data, historico: l.historico || '', usuario: l.usuario || '', filial: l.filial || '' };
        function partida(p, lado, valor) {
            var o = Object.assign({ reg: '6100' }, base, { valor: valor === undefined ? p.valor : valor, complemento: p.complemento || l.complemento || '' });
            if (lado === 'D') o.debito = p.conta; else o.credito = p.conta;
            return o;
        }
        var tipo, filhos;
        if (ds.length === 1 && cs.length === 1) {
            tipo = 'X';
            filhos = [Object.assign({ reg: '6100' }, base, { debito: ds[0].conta, credito: cs[0].conta, valor: ds[0].valor,
                complemento: ds[0].complemento || cs[0].complemento || l.complemento || '' })];
        } else if (ds.length === 1) {
            tipo = 'D'; filhos = [partida(ds[0], 'D')].concat(cs.map(function (p) { return partida(p, 'C'); }));
        } else if (cs.length === 1) {
            tipo = 'C'; filhos = [partida(cs[0], 'C')].concat(ds.map(function (p) { return partida(p, 'D'); }));
        } else {
            tipo = 'V'; filhos = ds.map(function (p) { return partida(p, 'D'); }).concat(cs.map(function (p) { return partida(p, 'C'); }));
        }
        return { reg: '6000', tipo: tipo, filhos: filhos };
    }

    // ------------------------------------------------------------------
    // 4. Validador (porte de validar-leiaute.ps1)
    // Erros impedem a entrega do arquivo; avisos são para conferir.
    // ------------------------------------------------------------------
    var RE_DATA = /^\d{2}\/\d{2}\/\d{4}$/, RE_DEC2 = /^\d+(,\d{1,2})?$/, RE_DEC = /^\d+(,\d+)?$/, RE_NUM = /^\d+$/;
    var RE_INSC = /^([0-9]{11}|[0-9A-Z]{12}[0-9]{2})$/;
    var GRUPOS_IVA = { '1030': [103, 107], '2030': [110, 114], '3030': [32, 36], '1150': [1], '1151': [1], '3100': [1], '3110': [1] };
    function dataExiste(s) {
        var p = s.split('/').map(Number), d = new Date(p[2], p[1] - 1, p[0]);
        return d.getFullYear() === p[2] && d.getMonth() === p[1] - 1 && d.getDate() === p[0];
    }
    function centavos(s) { return Math.round(num(s) * 100); }

    function validar(txt) {
        var erros = [], avisos = [];
        if (/(^|[^\r])\n/.test(txt)) erros.push('Quebra de linha deve ser CRLF.');
        var linhas = txt.split('\r\n').filter(function (l) { return l !== ''; });
        var lote = null, lotes = [], contas = {}, temContas = false, participantes = {}, produtos = {}, nota = null, notas = [];

        function grupoIva(c, k, rot) {
            var cls = c[k], b = c[k + 1], a = c[k + 2], v = c[k + 3];
            if (!(cls || b || a || v)) return;
            if (!/^\d{6}$/.test(cls)) erros.push(rot + ': cClassTrib "' + cls + '" deve ter 6 dígitos.');
            if (![b, a, v].every(function (x) { return RE_DEC2.test(x); })) { erros.push(rot + ': base/alíquota/valor inválido.'); return; }
            var calc = arred(num(b) * num(a) / 100, 2);
            if (centavos(calc) !== centavos(v)) erros.push(rot + ': base x alíquota = ' + dec(calc, 2) + ', informado ' + v + '.');
        }

        for (var i = 0; i < linhas.length; i++) {
            var n = i + 1, l = linhas[i], ln = 'Linha ' + n;
            if (l.charAt(0) !== '|' || l.charAt(l.length - 1) !== '|' || l.length < 2) { erros.push(ln + ': deve começar e terminar com "|".'); continue; }
            var c = l.slice(1, -1).split('|'), reg = c[0], d = LEIAUTE[reg];
            if (i === 0 && reg !== '0000') erros.push('Linha 1: o primeiro registro deve ser 0000.');
            if (!d) { erros.push(ln + ': registro "' + reg + '" não é gerado por este exportador.'); continue; }
            if (c.length !== d.total) erros.push(ln + ': ' + reg + ' deve ter ' + d.total + ' campos (tem ' + c.length + ')' +
                (c.length < d.total ? '; o importador ' + VERSAO_LEIAUTE + ' avisa "tamanho da linha menor que o definido no registro".' : '.'));

            switch (reg) {
                case '0000':
                    if (!RE_INSC.test(c[1] || '')) erros.push(ln + ': 0000 campo 2 deve ser CPF (11) ou CNPJ (14) só números.');
                    if (i > 0) erros.push(ln + ': o 0000 só pode aparecer na primeira linha (um arquivo por empresa).');
                    break;
                case '6000':
                    if (['D', 'C', 'X', 'V'].indexOf(c[1]) < 0) erros.push(ln + ': 6000 tipo inválido "' + c[1] + '" (D/C/X/V).');
                    if (c[2] && !RE_NUM.test(c[2])) erros.push(ln + ': 6000 código do lançamento padrão deve ser numérico.');
                    lote = { linha: n, tipo: c[1], deb: 0, cred: 0, qDeb: 0, qCred: 0, partidas: 0 }; lotes.push(lote);
                    break;
                case '6100':
                    if (!lote) { erros.push(ln + ': 6100 sem 6000 antes.'); break; }
                    if (!RE_DATA.test(c[1] || '')) erros.push(ln + ': data "' + c[1] + '" fora de dd/mm/aaaa.');
                    else if (!dataExiste(c[1])) erros.push(ln + ': data inexistente "' + c[1] + '".');
                    [2, 3].forEach(function (k) {
                        if (!c[k]) return;
                        if (!RE_NUM.test(c[k])) erros.push(ln + ': conta (campo ' + (k + 1) + ') deve ser o código reduzido numérico.');
                        else if (temContas && contas[c[k]] === 'S') erros.push(ln + ': conta ' + c[k] + ' é sintética; lançar só em analítica.');
                        else if (temContas && !contas[c[k]]) avisos.push(ln + ': conta ' + c[k] + ' não está nos 0200 do arquivo (precisa existir no sistema contábil).');
                    });
                    if (!c[2] && !c[3]) erros.push(ln + ': informe conta débito e/ou crédito.');
                    if (!RE_DEC2.test(c[4] || '')) erros.push(ln + ': valor "' + c[4] + '" deve usar vírgula, 2 casas, sem milhar.');
                    if (c[5] && !RE_NUM.test(c[5])) erros.push(ln + ': código do histórico deve ser numérico.');
                    if (!c[5] && !c[6]) erros.push(ln + ': informe código do histórico ou descrição.');
                    if (c[8] && !RE_NUM.test(c[8])) erros.push(ln + ': filial deve ser numérica.');
                    lote.partidas++;
                    if (!RE_DEC2.test(c[4] || '')) break;
                    if (c[2]) { lote.deb += centavos(c[4]); lote.qDeb++; }
                    if (c[3]) { lote.cred += centavos(c[4]); lote.qCred++; }
                    break;
                case '6110': case '6130': break;
                case '0200':
                    if (!RE_NUM.test(c[1] || '')) erros.push(ln + ': 0200 código reduzido deve ser numérico.');
                    if (!/^\d+(\.\d+)*$/.test(c[2] || '')) erros.push(ln + ': 0200 classificação inválida "' + c[2] + '".');
                    if (['A', 'S'].indexOf(c[3]) < 0) erros.push(ln + ': 0200 tipo deve ser A ou S.');
                    if (!RE_DATA.test(c[5] || '')) erros.push(ln + ': 0200 data do cadastro inválida.');
                    if (['A', 'I'].indexOf(c[6]) < 0) erros.push(ln + ': 0200 situação deve ser A ou I.');
                    contas[c[1]] = c[3]; temContas = true;
                    break;
                case '0220':
                    if (!RE_NUM.test(c[1] || '')) erros.push(ln + ': 0220 código deve ser numérico.');
                    break;
                case '0010': case '0020':
                    if (!RE_INSC.test(c[1] || '')) erros.push(ln + ': ' + reg + ' inscrição deve ser CPF/CNPJ só números.');
                    else participantes[reg + ':' + c[1]] = true;
                    if (c[18] && !RE_DATA.test(c[18])) erros.push(ln + ': ' + reg + ' data do cadastro inválida.');
                    break;
                case '0160': break;
                case '0100':
                    if (!c[1] || c[1].length > 14) erros.push(ln + ': 0100 código do produto obrigatório, máx. 14.');
                    else produtos[c[1]] = true;
                    break;
                case '0115':
                    if (i === 0 || !/^\|(0100|0110|0115)\|/.test(linhas[i - 1])) erros.push(ln + ': 0115 deve vir logo após o 0100 do produto.');
                    if (!RE_DATA.test(c[1] || '')) erros.push(ln + ': 0115 data da vigência inválida.');
                    [6, 7].forEach(function (k) { if (c[k] && !/^\d{2}$/.test(c[k])) erros.push(ln + ': 0115 campo ' + (k + 1) + ' (CST) deve ter 2 dígitos.'); });
                    if (c[3] && ['N', 'C', 'S', 'T'].indexOf(c[3]) < 0) erros.push(ln + ': 0115 campo 4 (tipo de contribuição) deve ser N, C, S ou T.');
                    [4, 5].forEach(function (k) { if (c[k] && ['S', 'N'].indexOf(c[k]) < 0) erros.push(ln + ': 0115 campo ' + (k + 1) + ' deve ser S ou N.'); });
                    break;
                case '1000': case '2000': {
                    var ent = reg === '1000';
                    var insc = c[2], acu = ent ? c[4] : c[3], cfop = ent ? c[5] : c[4];
                    var vc = ent ? c[12] : c[13], canc = (ent ? c[40] : c[36]) === '02';
                    if (!RE_NUM.test(c[1] || '')) erros.push(ln + ': ' + reg + ' código da espécie obrigatório e numérico.');
                    var cad = ent ? '0020' : '0010';
                    if (!participantes[cad + ':' + insc]) avisos.push(ln + ': ' + reg + ' inscrição ' + insc + ' sem ' + cad + ' no arquivo (precisa existir no sistema contábil).');
                    if (!RE_NUM.test(acu || '')) erros.push(ln + ': ' + reg + ' código do acumulador obrigatório.');
                    if (!/^\d{4}$/.test(cfop || '') || (ent && '123'.indexOf(cfop.charAt(0)) < 0) || (!ent && '567'.indexOf(cfop.charAt(0)) < 0))
                        erros.push(ln + ': ' + reg + ' CFOP "' + cfop + '" incompatível com ' + (ent ? 'entrada' : 'saída') + '.');
                    (ent ? [10, 11] : [11, 12]).forEach(function (k) { if (!RE_DATA.test(c[k] || '')) erros.push(ln + ': ' + reg + ' campo ' + (k + 1) + ' deve ser data dd/mm/aaaa.'); });
                    if (!RE_DEC2.test(vc || '')) erros.push(ln + ': ' + reg + ' valor contábil "' + vc + '" inválido.');
                    var chave = ent ? c[53] : c[44];
                    if (c[1] === '36' && !/^\d{44}$/.test(chave || '')) erros.push(ln + ': ' + reg + ' espécie 36 (NF-e) exige chave de 44 dígitos (o importador rejeita em branco).');
                    if (!ent && c[51] && !/^\d{2}$/.test(c[51])) erros.push(ln + ': 2000 CST PIS/COFINS deve ter 2 dígitos.');
                    nota = { linha: n, reg: reg, valor: RE_DEC2.test(vc || '') ? centavos(vc) : 0, itens: 0, qItens: 0, parcelas: 0, qParc: 0, cancelada: canc };
                    notas.push(nota);
                    break;
                }
                case '3000':
                    if (!RE_NUM.test(c[1] || '')) erros.push(ln + ': 3000 código da espécie obrigatório e numérico.');
                    if (!participantes['0010:' + c[2]]) avisos.push(ln + ': 3000 inscrição ' + c[2] + ' sem 0010 no arquivo (precisa existir no sistema contábil).');
                    if (!RE_NUM.test(c[4] || '')) erros.push(ln + ': 3000 código do acumulador obrigatório.');
                    if (!RE_NUM.test(c[6] || '')) erros.push(ln + ': 3000 número do documento obrigatório e numérico.');
                    [9, 10].forEach(function (k) { if (!RE_DATA.test(c[k] || '')) erros.push(ln + ': 3000 campo ' + (k + 1) + ' deve ser data dd/mm/aaaa.'); });
                    if (!RE_DEC2.test(c[11] || '')) erros.push(ln + ': 3000 valor contábil "' + c[11] + '" inválido.');
                    for (var k3 = 14; k3 <= 17; k3++) if (c[k3] && ['E', 'P'].indexOf(c[k3]) < 0) erros.push(ln + ': 3000 campo ' + (k3 + 1) + ' (fato gerador) deve ser E ou P.');
                    if (c[1] === '46' && !/^\d{50}$/.test(c[24] || '')) erros.push(ln + ': 3000 espécie 46 (NFS-e Padrão Nacional) exige chave de 50 dígitos.');
                    nota = { linha: n, reg: reg, valor: RE_DEC2.test(c[11] || '') ? centavos(c[11]) : 0, itens: 0, qItens: 0, parcelas: 0, qParc: 0 };
                    notas.push(nota);
                    break;
                case '1020': case '2020': case '3020':
                    if (!nota) { erros.push(ln + ': ' + reg + ' sem nota antes.'); break; }
                    if (!RE_NUM.test(c[1] || '')) erros.push(ln + ': ' + reg + ' código do imposto obrigatório.');
                    if (RE_DEC2.test(c[3] || '') && RE_DEC2.test(c[4] || '') && RE_DEC2.test(c[5] || '')) {
                        var calc = arred(num(c[3]) * num(c[4]) / 100, 2);
                        if (centavos(calc) !== centavos(c[5])) erros.push(ln + ': ' + reg + ' imposto ' + c[1] + ': base x alíquota = ' + dec(calc, 2) + ', informado ' + c[5] + '.');
                    }
                    break;
                case '1030': case '2030': case '3030': {
                    if (!nota) { erros.push(ln + ': ' + reg + ' sem nota antes.'); break; }
                    var cod = reg === '3030' ? c[1] : c[1];
                    if (!produtos[cod]) avisos.push(ln + ': ' + reg + ' produto "' + cod + '" sem 0100 no arquivo (precisa existir no sistema contábil).');
                    var vItem = reg === '1030' ? (c[59] || c[3]) : reg === '2030' ? (c[61] || c[3]) : c[4];
                    if (RE_DEC2.test(vItem || '')) { nota.itens += centavos(vItem); nota.qItens++; } else erros.push(ln + ': ' + reg + ' valor do item inválido.');
                    (GRUPOS_IVA[reg] || []).forEach(function (k) { grupoIva(c, k, ln + ': ' + reg + ' IBS/CBS (campo ' + (k + 1) + ')'); });
                    break;
                }
                case '1150': case '1151': case '3100': case '3110': {
                    if (!nota) { erros.push(ln + ': ' + reg + ' sem nota antes.'); break; }
                    var pai = reg.charAt(0) === '1' ? '1000' : '3000';
                    if (nota.reg !== pai) erros.push(ln + ': ' + reg + ' deve ser filho do ' + pai + '.');
                    grupoIva(c, 1, ln + ': ' + reg);
                    break;
                }
                case '5100': case '5200': case '5300': {
                    if (!RE_NUM.test(c[1] || '')) erros.push(ln + ': ' + reg + ' código da espécie obrigatório.');
                    if (!RE_NUM.test(c[4] || '')) erros.push(ln + ': ' + reg + ' número do documento obrigatório e numérico.');
                    if (reg !== '5300' && !RE_NUM.test(c[3] || '')) erros.push(ln + ': ' + reg + ' subsérie vazia não localiza a nota no sistema contábil; informe 0.');
                    [5, 6].forEach(function (k) { if (!RE_DATA.test(c[k] || '')) erros.push(ln + ': ' + reg + ' campo ' + (k + 1) + ' deve ser data dd/mm/aaaa.'); });
                    var ult = reg === '5100' ? 18 : 21;
                    if (reg === '5100' && c[19] && !RE_INSC.test(c[19])) erros.push(ln + ': 5100 CNPJ do fornecedor inválido.');
                    for (var kb = 7; kb <= ult; kb++) if (c[kb] && !RE_DEC2.test(c[kb])) erros.push(ln + ': ' + reg + ' campo ' + (kb + 1) + ' valor "' + c[kb] + '" inválido.');
                    if (!c[7]) erros.push(ln + ': ' + reg + ' valor da baixa obrigatório.');
                    break;
                }
                case '1300': case '2300': case '3300':
                    if (!nota) { erros.push(ln + ': ' + reg + ' sem nota antes.'); break; }
                    if (!RE_DATA.test(c[1] || '')) erros.push(ln + ': ' + reg + ' data do lançamento inválida.');
                    [2, 3].forEach(function (k) { if (c[k] && !RE_NUM.test(c[k])) erros.push(ln + ': ' + reg + ' conta (campo ' + (k + 1) + ') deve ser o código reduzido numérico.'); });
                    if (!c[2] && !c[3]) erros.push(ln + ': ' + reg + ' informe conta débito e/ou crédito.');
                    if (!RE_DEC2.test(c[4] || '')) erros.push(ln + ': ' + reg + ' valor "' + c[4] + '" inválido.');
                    if (!c[5] && !c[6]) erros.push(ln + ': ' + reg + ' informe código do histórico ou descrição.');
                    break;
                case '1081':
                    if (!nota) { erros.push(ln + ': 1081 sem nota antes.'); break; }
                    if (['0', '1'].indexOf(c[1]) < 0) erros.push(ln + ': 1081 operação deve ser 0 (entrada) ou 1 (saída).');
                    if (!RE_NUM.test(c[2] || '')) erros.push(ln + ': 1081 número do documento referenciado obrigatório.');
                    if (!RE_NUM.test(c[4] || '')) erros.push(ln + ': 1081 modelo deve ser o código da tabela (31 = NF-e 55).');
                    if (c[5] && !RE_DATA.test(c[5])) erros.push(ln + ': 1081 data de emissão inválida.');
                    if (c[4] === '31' && !/^\d{44}$/.test(c[9] || '')) erros.push(ln + ': 1081 NF-e referenciada sem chave de 44 dígitos.');
                    avisos.push(ln + ': o importador ' + VERSAO_LEIAUTE + ' descarta o 1081 (documento referenciado); é só informativo.');
                    break;
                case '1500': case '2500': case '3500':
                    if (!nota) { erros.push(ln + ': ' + reg + ' sem nota antes.'); break; }
                    if (!RE_DATA.test(c[1] || '')) erros.push(ln + ': ' + reg + ' vencimento inválido.');
                    if (RE_DEC2.test(c[2] || '')) { nota.parcelas += centavos(c[2]); nota.qParc++; } else erros.push(ln + ': ' + reg + ' valor inválido.');
                    // 3500: valor líquido; o sistema contábil soma as retenções da parcela para chegar ao bruto.
                    if (reg === '3500') [4, 5, 6, 7, 9, 11, 13, 15, 16, 17, 18, 19].forEach(function (k) { if (RE_DEC2.test(c[k] || '')) nota.parcelas += centavos(c[k]); });
                    break;
                default:
                    break;
            }
            // Campos decimais e datas de qualquer registro conhecido
            Object.keys(d.campos).forEach(function (nome) {
                var cp = d.campos[nome], val = c[cp.n - 1];
                if (!val) return;
                if (cp.t === 'D' && (!RE_DATA.test(val) || !dataExiste(val))) erros.push(ln + ': ' + reg + ' campo ' + cp.n + ' (' + nome + ') data inválida "' + val + '".');
                else if (/^[2-6]$/.test(cp.t) && !RE_DEC.test(val)) erros.push(ln + ': ' + reg + ' campo ' + cp.n + ' (' + nome + ') deve ser número com vírgula, sem milhar: "' + val + '".');
            });
        }

        lotes.forEach(function (lt) {
            if (!lt.partidas) { erros.push('Lote da linha ' + lt.linha + ': sem 6100.'); return; }
            if (lt.deb !== lt.cred) erros.push('Lote da linha ' + lt.linha + ': débito ' + dec(lt.deb / 100, 2) + ' diferente do crédito ' + dec(lt.cred / 100, 2) + '.');
            if (lt.tipo === 'X' && lt.partidas !== 1) erros.push('Lote X da linha ' + lt.linha + ': deve ter 1 partida com débito e crédito.');
            if (lt.tipo === 'D' && lt.qDeb !== 1) erros.push('Lote D da linha ' + lt.linha + ': deve ter exatamente 1 débito.');
            if (lt.tipo === 'C' && lt.qCred !== 1) erros.push('Lote C da linha ' + lt.linha + ': deve ter exatamente 1 crédito.');
        });
        notas.forEach(function (nt) {
            if (nt.qItens && nt.itens !== nt.valor) erros.push('Nota da linha ' + nt.linha + ': soma dos itens ' + dec(nt.itens / 100, 2) + ' diferente do valor contábil ' + dec(nt.valor / 100, 2) + '.');
            if (nt.qParc && nt.parcelas !== nt.valor) erros.push('Nota da linha ' + nt.linha + ': soma das parcelas ' + dec(nt.parcelas / 100, 2) + ' diferente do valor contábil ' + dec(nt.valor / 100, 2) + '.');
        });
        return { ok: !erros.length, erros: erros, avisos: avisos, linhas: linhas.length, lotes: lotes.length, notas: notas.length };
    }

    // ------------------------------------------------------------------
    // 5. Conversores do ERP
    // ------------------------------------------------------------------

    // ---------- De-para por empresa ----------
    // Tipos: conta, historico, acumulador, especie, imposto, filial, config.
    // O objeto de de-para é { tipo: { chave: codigoDestino } }.
    var TIPOS_DEPARA = {
        conta: 'Contas contábeis (código reduzido no sistema contábil)',
        historico: 'Históricos contábeis',
        acumulador: 'Acumuladores (escrituração fiscal)',
        especie: 'Espécies de documento',
        imposto: 'Códigos de imposto',
        filial: 'Filial',
        config: 'Configurações da exportação'
    };
    // Sugestões testadas nas empresas 9900 (Lucro Presumido) e 9901 (Lucro Real).
    var SUGESTOES = {
        especie: { nfe: '36', nfse: '39', nfse_nacional: '46' },
        imposto: { ICMS: '1', IPI: '2', ISS: '3', PIS: '4', COFINS: '5', IRRF: '16', ISS_RETIDO: '18', CRF: '25', INSS: '26' },
        imposto_real: { PIS: '17', COFINS: '19' },
        config: { regime: 'presumido', cfop_servico_tomado: '1933', grupo_produto: '1', grupo_produto_descricao: 'MERCADORIAS PARA REVENDA',
            tipo_item_sped: '0', fato_gerador: 'E', reinf_indicativo: '0', inss_recolhimento: '2631', vigencia_pis_cofins: 'N',
            cst_pis_cofins_devolucao: '01', credito_pis_cofins: 'N', base_credito_pis_cofins: '01', ibs_cbs: 'N' }
    };
    var ROTULOS_CONFIG = {
        regime: 'Regime de tributação no sistema contábil (presumido, real ou simples)',
        cfop_servico_tomado: 'CFOP das notas de serviço tomado',
        grupo_produto: 'Código do grupo de produtos (0160)',
        grupo_produto_descricao: 'Descrição do grupo de produtos',
        tipo_item_sped: 'Tipo do item no SPED (0 = mercadoria para revenda)',
        fato_gerador: 'Fato gerador das retenções (E = emissão, P = pagamento)',
        reinf_tipo_servico: 'Tipo de serviço EFD-Reinf (obrigatório com INSS retido, ex.: 100000001)',
        reinf_indicativo: 'Indicativo de obra EFD-Reinf (0 = não é obra)',
        inss_recolhimento: 'Código de recolhimento do INSS retido (como no sistema contábil, ex.: 2631)',
        natureza_rendimento: 'Natureza de rendimento do IRRF/CRF retidos (EFD-Reinf, ex.: 15003)',
        vigencia_pis_cofins: 'Gerar vigência de PIS/COFINS do produto (0115): S ou N',
        ibs_cbs: 'Enviar IBS/CBS das notas (S só quando o escritório já configurou IBS e CBS nos acumuladores)',
        cst_pis_cofins_devolucao: 'CST de PIS/COFINS na devolução de venda',
        credito_pis_cofins: 'Lucro Real: lançar crédito de PIS/COFINS nas compras (S ou N)',
        base_credito_pis_cofins: 'Base do crédito de PIS/COFINS nas compras (01 = bens para revenda)',
        historico_padrao: 'Código do histórico padrão dos lançamentos (0220)',
        lanc_entrada_debito: 'Lançamento da nota de compra (1300): conta débito (reduzido no sistema contábil)',
        lanc_entrada_credito: 'Lançamento da nota de compra (1300): conta crédito',
        lanc_saida_debito: 'Lançamento da nota de venda (2300): conta débito',
        lanc_saida_credito: 'Lançamento da nota de venda (2300): conta crédito',
        lanc_servico_debito: 'Lançamento da NFS-e prestada (3300): conta débito',
        lanc_servico_credito: 'Lançamento da NFS-e prestada (3300): conta crédito',
        lanc_servico_tomado_debito: 'Lançamento do serviço tomado (1300): conta débito',
        lanc_servico_tomado_credito: 'Lançamento do serviço tomado (1300): conta crédito',
        lanc_devolucao_debito: 'Lançamento da devolução de venda (1300): conta débito',
        lanc_devolucao_credito: 'Lançamento da devolução de venda (1300): conta crédito',
        filial: 'Código da filial no sistema contábil (vazio se não for filial)'
    };

    function criarResolvedor(depara) {
        depara = depara || {};
        var pend = {};
        function cfg(chave) {
            var v = depara.config && depara.config[chave];
            // A filial também pode vir do tipo "filial" do de-para (chave "filial"), como a tela orienta.
            if ((v === undefined || v === null || v === '') && chave === 'filial' && depara.filial) v = depara.filial.filial;
            if (v !== undefined && v !== null && v !== '') return String(v);
            var s = SUGESTOES.config[chave];
            return s === undefined ? '' : s;
        }
        function obter(tipo, chave, rotulo, obrigatorio) {
            var t = depara[tipo] || {};
            var v = t[chave];
            if (v !== undefined && v !== null && v !== '') return String(v);
            if (tipo === 'imposto' && cfg('regime') === 'real' && SUGESTOES.imposto_real[chave]) return SUGESTOES.imposto_real[chave];
            if (SUGESTOES[tipo] && SUGESTOES[tipo][chave]) return SUGESTOES[tipo][chave];
            if (obrigatorio !== false) pend[tipo + '|' + chave] = { tipo: tipo, chave: chave, rotulo: rotulo || chave };
            return '';
        }
        return {
            cfg: cfg,
            obter: obter,
            acumulador: function (operacao, cfop) {
                var t = depara.acumulador || {};
                var v = (cfop && t[operacao + ':' + cfop]) || t[operacao];
                if (v) return String(v);
                pend['acumulador|' + operacao + (cfop ? ':' + cfop : '')] = { tipo: 'acumulador', chave: operacao + (cfop ? ':' + cfop : ''),
                    rotulo: 'Acumulador para ' + ({ entrada: 'compras', saida: 'vendas', servico: 'serviços prestados', servico_tomado: 'serviços tomados', devolucao: 'devolução de venda' }[operacao] || operacao) + (cfop ? ' com CFOP ' + cfop : '') };
                return '';
            },
            pendencias: function () { return Object.keys(pend).map(function (k) { return pend[k]; }); }
        };
    }

    // ---------- Leitor de XML (pequeno, sem dependências; serve também no Node) ----------
    var ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
    function entidades(s) {
        return s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, function (m, e) {
            if (e.charAt(0) === '#') return String.fromCharCode(e.charAt(1).toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
            return ENT[e.toLowerCase()];
        });
    }
    function lerXml(txt) {
        var raizNo = { nome: '#doc', attrs: {}, filhos: [], texto: '' }, pilha = [raizNo], i = 0, n = txt.length;
        txt = String(txt).replace(/^﻿/, '');
        while (i < n) {
            var lt = txt.indexOf('<', i), topo = pilha[pilha.length - 1];
            if (lt < 0) { topo.texto += entidades(txt.slice(i)); break; }
            if (lt > i) topo.texto += entidades(txt.slice(i, lt));
            if (txt.substr(lt, 4) === '<!--') { var fc = txt.indexOf('-->', lt); i = fc < 0 ? n : fc + 3; continue; }
            if (txt.substr(lt, 9) === '<![CDATA[') { var fd = txt.indexOf(']]>', lt); topo.texto += txt.slice(lt + 9, fd < 0 ? n : fd); i = fd < 0 ? n : fd + 3; continue; }
            if (txt.charAt(lt + 1) === '?' || txt.charAt(lt + 1) === '!') { var fq = txt.indexOf('>', lt); i = fq < 0 ? n : fq + 1; continue; }
            var j = lt + 1, aspas = '';
            while (j < n) { var ch = txt.charAt(j); if (aspas) { if (ch === aspas) aspas = ''; } else if (ch === '"' || ch === "'") aspas = ch; else if (ch === '>') break; j++; }
            var tag = txt.slice(lt + 1, j); i = j + 1;
            if (tag.charAt(0) === '/') { if (pilha.length > 1) pilha.pop(); continue; }
            var auto = tag.charAt(tag.length - 1) === '/';
            if (auto) tag = tag.slice(0, -1);
            var mNome = tag.match(/^\s*([^\s/]+)/);
            if (!mNome) continue;
            var no = { nome: mNome[1].replace(/^.*:/, ''), attrs: {}, filhos: [], texto: '' };
            tag.replace(/([^\s=]+)\s*=\s*("([^"]*)"|'([^']*)')/g, function (m, k, v, a, b) { no.attrs[k.replace(/^.*:/, '')] = entidades(a !== undefined ? a : b); return m; });
            topo.filhos.push(no);
            if (!auto) pilha.push(no);
        }
        return raizNo;
    }
    function achar(no, nome) {
        if (!no) return null;
        for (var i = 0; i < no.filhos.length; i++) {
            var f = no.filhos[i];
            if (f.nome === nome) return f;
            var r = achar(f, nome); if (r) return r;
        }
        return null;
    }
    function todos(no, nome, out) {
        out = out || [];
        if (!no) return out;
        no.filhos.forEach(function (f) { if (f.nome === nome) out.push(f); todos(f, nome, out); });
        return out;
    }
    function filho(no, nome) { if (!no) return null; for (var i = 0; i < no.filhos.length; i++) if (no.filhos[i].nome === nome) return no.filhos[i]; return null; }
    function tx(no, nome) { var f = nome ? achar(no, nome) : no; return f ? f.texto.trim() : ''; }
    function vx(no, nome) { var t = tx(no, nome); return t ? Number(t) : 0; }

    // ---------- Apoio ----------
    var UF_IBGE = { 11: 'RO', 12: 'AC', 13: 'AM', 14: 'RR', 15: 'PA', 16: 'AP', 17: 'TO', 21: 'MA', 22: 'PI', 23: 'CE', 24: 'RN', 25: 'PB',
        26: 'PE', 27: 'AL', 28: 'SE', 29: 'BA', 31: 'MG', 32: 'ES', 33: 'RJ', 35: 'SP', 41: 'PR', 42: 'SC', 43: 'RS', 50: 'MS', 51: 'MT', 52: 'GO', 53: 'DF' };
    function ufDoMunicipio(cMun) { return UF_IBGE[String(cMun || '').slice(0, 2)] || ''; }
    function iso(d) { var m = String(d || '').match(/^(\d{4}-\d{2}-\d{2})/); return m ? m[1] : ''; }
    function inicioMes(isoData) { return isoData ? isoData.slice(0, 8) + '01' : ''; }
    function cfopEntrada(cfop) { var c = soDig(cfop); return ({ 5: '1', 6: '2', 7: '3' }[c.charAt(0)] || c.charAt(0)) + c.slice(1); }
    function cst2(v) { var s = soDig(v); return s ? String(parseInt(s, 10)) : ''; }
    function positivo(v) { return v > 0 ? v : ''; }
    function hash(s, semente) { var h = semente >>> 0; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
    // Código do produto: até 14 caracteres (chave dos itens). Códigos maiores viram um código estável de 14.
    function codigoProduto(cProd, cnpjOrigem) {
        var c = texto(cProd).replace(/\s+/g, '').toUpperCase();
        if (c && c.length <= 14) return c;
        var base = String(cnpjOrigem || '') + '|' + c;
        return ('P' + hash(base, 2166136261).toString(36) + hash(base, 5381).toString(36)).toUpperCase().slice(0, 14);
    }
    function rateioCentavos(total, pesos) {
        var t = Math.round(total * 100), soma = pesos.reduce(function (s, p) { return s + p; }, 0), acum = 0;
        return pesos.map(function (p, i) {
            if (i === pesos.length - 1) return (t - acum) / 100;
            var v = soma ? Math.round(t * p / soma) : 0; acum += v; return v / 100;
        });
    }
    function participanteDeEnd(doc, nome, fantasia, end, ie, dataIso, tipo, extra) {
        var p = { reg: tipo, inscricao: doc, razaoSocial: nome, apelido: fantasia || nome,
            endereco: tx(end, 'xLgr') || tx(end, 'Endereco'), numero: tx(end, 'nro') || tx(end, 'Numero'),
            complemento: tx(end, 'xCpl') || tx(end, 'Complemento'), bairro: tx(end, 'xBairro') || tx(end, 'Bairro'),
            municipio: tx(end, 'cMun') || tx(end, 'CodigoMunicipio'), uf: tx(end, 'UF') || tx(end, 'Uf') || ufDoMunicipio(tx(end, 'cMun') || tx(end, 'CodigoMunicipio')),
            cep: tx(end, 'CEP') || tx(end, 'Cep'), ie: ie, dataCadastro: inicioMes(dataIso),
            agropecuario: 'N', naturezaJuridica: '7', regime: 'N', contribuinteIcms: ie ? 'S' : 'N' };
        if (tipo === '0010') p.interdependencia = 'N'; else { p.interdependencia = 'N'; p.cprb = 'N'; }
        return Object.assign(p, extra || {});
    }

    // ---------- NF-e (modelo 55) ----------
    // ctx: { empresaCnpj, direcao: 'entrada'|'saida', cancelada, r: resolvedor }
    function deNFe(xmlTxt, ctx) {
        var doc = typeof xmlTxt === 'string' ? lerXml(xmlTxt) : xmlTxt;
        var inf = achar(doc, 'infNFe');
        if (!inf) return { erro: 'XML sem infNFe (não é NF-e).' };
        var r = ctx.r, avisos = [];
        var ide = filho(inf, 'ide'), emit = filho(inf, 'emit'), dest = filho(inf, 'dest'), tot = achar(inf, 'ICMSTot');
        var chave = String(inf.attrs.Id || '').replace(/^NFe/i, '') || tx(doc, 'chNFe');
        var numero = tx(ide, 'nNF'), serie = tx(ide, 'serie');
        var dEmi = iso(tx(ide, 'dhEmi') || tx(ide, 'dEmi')), dSai = iso(tx(ide, 'dhSaiEnt') || tx(ide, 'dSaiEnt')) || dEmi;
        var saida = ctx.direcao === 'saida';
        var cnpjEmit = soDig(tx(emit, 'CNPJ') || tx(emit, 'CPF')), cnpjDest = soDig(tx(dest, 'CNPJ') || tx(dest, 'CPF') || tx(dest, 'idEstrangeiro'));
        var devolucao = tx(ide, 'finNFe') === '4';
        var regime = r.cfg('regime');

        // Participante: cliente (0010) na venda; fornecedor (0020) na compra e na devolução de venda.
        var partNo = saida ? dest : emit;
        var partDoc = saida ? cnpjDest : cnpjEmit;
        if (!saida && cnpjEmit === soDig(ctx.empresaCnpj)) { partNo = dest; partDoc = cnpjDest; }   // entrada emitida pela própria empresa
        var endP = filho(partNo, saida || partNo === dest ? 'enderDest' : 'enderEmit');
        var ieP = tx(partNo, 'IE') || ((tx(partNo, 'indIEDest') === '2' || !tx(partNo, 'IE')) ? 'ISENTO' : '');
        if (partNo === dest && tx(dest, 'indIEDest') === '9' && !tx(dest, 'IE')) ieP = '';
        var participante = participanteDeEnd(partDoc, tx(partNo, 'xNome'), tx(partNo, 'xFant'), endP, ieP, dEmi, saida ? '0010' : '0020');
        if (!partDoc) return { erro: 'NF-e ' + numero + ': destinatário/emitente sem CPF/CNPJ (consumidor não identificado não é exportado por este leiaute).' };

        var itensXml = todos(inf, 'det');
        var cfopNota = soDig(tx(itensXml[0], 'CFOP'));
        var cfop = saida ? cfopNota : cfopEntrada(cfopNota);
        var vNF = vx(tot, 'vNF'), vProd = vx(tot, 'vProd');
        var modFrete = tx(achar(inf, 'transp'), 'modFrete');
        var especie = r.obter('especie', 'nfe', 'Espécie da NF-e (modelo 55)');
        var impICMS = r.obter('imposto', 'ICMS', 'Imposto ICMS'), impIPI = r.obter('imposto', 'IPI', 'Imposto IPI');
        var impPIS = r.obter('imposto', 'PIS', 'Imposto PIS'), impCOF = r.obter('imposto', 'COFINS', 'Imposto COFINS');
        var operacao = saida ? 'saida' : (devolucao ? 'devolucao' : 'entrada');
        var acumulador = r.acumulador(operacao, cfop);
        var dataMov = saida ? dSai : (dSai || dEmi);

        var nota = { reg: saida ? '2000' : '1000', especie: especie, inscricao: partDoc, acumulador: acumulador, cfop: cfop,
            numero: numero, serie: serie, dataEmissao: dEmi, valorContabil: vNF, chave: chave, filhos: [] };
        nota.modalidadeFrete = modFrete === '0' ? 'C' : modFrete === '1' ? 'F' : '';
        if (vx(tot, 'vFrete')) nota.valorFrete = vx(tot, 'vFrete');
        if (vx(tot, 'vSeg')) nota.valorSeguro = vx(tot, 'vSeg');
        if (vx(tot, 'vOutro')) nota.valorDespesas = vx(tot, 'vOutro');
        if (saida) {
            nota.uf = tx(endP, 'UF'); nota.dataSaida = dSai; nota.municipio = tx(endP, 'cMun'); nota.valorProdutos = vProd; nota.emitente = 'P';
        } else {
            nota.dataEntrada = dataMov; nota.valorProdutos = vProd; nota.emitente = cnpjEmit === soDig(ctx.empresaCnpj) ? 'P' : 'T';
        }
        if (vx(tot, 'vIPI')) nota.valorIpi = vx(tot, 'vIPI');
        if (vx(tot, 'vST')) nota.valorIcmsSt = vx(tot, 'vST');

        // Itens e totais por imposto
        var icms = {}, pisT = { base: 0, valor: 0, aliq: 0, cst: '' }, cofT = { base: 0, valor: 0, aliq: 0, cst: '' }, ipiT = 0;
        var produtos = [], itens = [];
        var pesos = itensXml.map(function (d) {
            var p = filho(d, 'prod'), imp = filho(d, 'imposto');
            return vx(p, 'vProd') - vx(p, 'vDesc') + vx(p, 'vFrete') + vx(p, 'vSeg') + vx(p, 'vOutro') + vx(achar(imp, 'IPI'), 'vIPI') + vx(achar(imp, 'ICMS'), 'vICMSST');
        });
        var contabeis = rateioCentavos(vNF, pesos);
        itensXml.forEach(function (d, idx) {
            var p = filho(d, 'prod'), imp = filho(d, 'imposto');
            var gI = achar(imp, 'ICMS'), gIcms = gI && gI.filhos[0];
            var gPis = achar(imp, 'PIS'), gCof = achar(imp, 'COFINS'), gIpi = achar(imp, 'IPI');
            var vProdI = vx(p, 'vProd'), vDesc = vx(p, 'vDesc'), vIpi = vx(gIpi, 'vIPI');
            var cod = codigoProduto(tx(p, 'cProd'), saida ? ctx.empresaCnpj : cnpjEmit);
            if (cod !== texto(tx(p, 'cProd')).replace(/\s+/g, '').toUpperCase()) avisos.push('NF-e ' + numero + ': código do produto "' + tx(p, 'cProd') + '" tem mais de 14 caracteres; exportado como ' + cod + '.');
            var cst = cst2(tx(gIcms, 'orig') + (tx(gIcms, 'CST') || tx(gIcms, 'CSOSN')));
            var baseIcms = vx(gIcms, 'vBC'), aliqIcms = vx(gIcms, 'pICMS'), valIcms = vx(gIcms, 'vICMS');
            var item = { reg: saida ? '2030' : '1030', produto: cod, quantidade: vx(p, 'qCom'), valorTotal: arred(vProdI - vDesc + vIpi, 2),
                base: arred(vProdI - vDesc, 2), tipoLancamento: '1', data: dataMov, cstIcms: cst, valorBruto: vProdI,
                valorUnitario: vx(p, 'vUnCom'), movimentacaoFisica: 'S', unidade: tx(p, 'uCom'), valorContabil: contabeis[idx] };
            if (vDesc) item.desconto = vDesc;
            if (vIpi) { item.valorIpi = vIpi; item.aliquotaIpi = vx(gIpi, 'pIPI'); ipiT += vIpi; }
            if (vx(p, 'vFrete')) item.frete = vx(p, 'vFrete');
            if (vx(p, 'vSeg')) item.seguro = vx(p, 'vSeg');
            if (vx(p, 'vOutro')) item.despesas = vx(p, 'vOutro');
            if (baseIcms || valIcms) { item.baseIcms = baseIcms; item.aliquotaIcms = aliqIcms; item.valorIcms = valIcms;
                var k = dec(aliqIcms, 2); icms[k] = icms[k] || { base: 0, aliq: aliqIcms, valor: 0 }; icms[k].base += baseIcms; icms[k].valor += valIcms; }
            if (vx(gIcms, 'vICMSST')) { item.baseIcmsSt = vx(gIcms, 'vBCST'); item.aliquotaSt = vx(gIcms, 'pICMSST'); item.valorSubtri = vx(gIcms, 'vICMSST'); }
            if (tx(p, 'CEST')) item.cest = tx(p, 'CEST');
            if (saida) {
                var cstP = tx(gPis, 'CST'), cstC = tx(gCof, 'CST');
                if (cstP) { item.cstPis = cst2(cstP); if (vx(gPis, 'vBC') || vx(gPis, 'vPIS')) { item.basePis = vx(gPis, 'vBC'); item.aliquotaPis = vx(gPis, 'pPIS'); item.valorPis = vx(gPis, 'vPIS'); } }
                if (cstC) { item.cstCofins = cst2(cstC); if (vx(gCof, 'vBC') || vx(gCof, 'vCOFINS')) { item.baseCofins = vx(gCof, 'vBC'); item.aliquotaCofins = vx(gCof, 'pCOFINS'); item.valorCofins = vx(gCof, 'vCOFINS'); } }
                pisT.base += vx(gPis, 'vBC'); pisT.valor += vx(gPis, 'vPIS'); pisT.aliq = pisT.aliq || vx(gPis, 'pPIS'); pisT.cst = pisT.cst || soDig(cstP);
                cofT.base += vx(gCof, 'vBC'); cofT.valor += vx(gCof, 'vCOFINS'); cofT.aliq = cofT.aliq || vx(gCof, 'pCOFINS'); cofT.cst = cofT.cst || soDig(cstC);
            } else {
                item.cfop = cfopEntrada(tx(p, 'CFOP'));
                if (devolucao) {
                    var cstDev = r.cfg('cst_pis_cofins_devolucao');
                    var aP = regime === 'real' ? 1.65 : 0.65, aC = regime === 'real' ? 7.6 : 3;
                    var bDev = arred(vProdI - vDesc, 2);
                    Object.assign(item, { aliquotaPis: aP, valorPis: arred(bDev * aP / 100, 2), aliquotaCofins: aC, valorCofins: arred(bDev * aC / 100, 2),
                        cstPis: cstDev, basePis: bDev, cstCofins: cstDev, baseCofins: bDev, baseCreditoPisCofins: '12', devolvidaCstPis: '01', devolvidaCstCofins: '01' });
                    pisT.base += bDev; pisT.valor += item.valorPis; pisT.aliq = aP; pisT.cst = cstDev;
                    cofT.base += bDev; cofT.valor += item.valorCofins; cofT.aliq = aC; cofT.cst = cstDev;
                } else if (regime === 'real' && r.cfg('credito_pis_cofins') === 'S') {
                    // Lucro Real: crédito não cumulativo (CST 50 = crédito vinculado a receita tributada).
                    var bCr = arred(vProdI - vDesc, 2), vPc = arred(bCr * 1.65 / 100, 2), vCc = arred(bCr * 7.6 / 100, 2);
                    Object.assign(item, { aliquotaPis: 1.65, valorPis: vPc, aliquotaCofins: 7.6, valorCofins: vCc, cstPis: '50', basePis: bCr,
                        cstCofins: '50', baseCofins: bCr, baseCreditoPisCofins: r.cfg('base_credito_pis_cofins') });
                    pisT.base += bCr; pisT.valor += vPc; pisT.aliq = 1.65;
                    cofT.base += bCr; cofT.valor += vCc; cofT.aliq = 7.6;
                }
            }
            // IBS/CBS do item (o sistema contábil usa os valores do arquivo, não recalcula)
            var gIva = achar(imp, 'IBSCBS'), g = gIva && achar(gIva, 'gIBSCBS');
            if (g && r.cfg('ibs_cbs') === 'S') {
                var cls = tx(gIva, 'cClassTrib'), bIva = vx(g, 'vBC');
                var pIbs = vx(achar(g, 'gIBSUF'), 'pIBSUF') + vx(achar(g, 'gIBSMun'), 'pIBSMun'), vIbs = vx(g, 'vIBS') || (vx(achar(g, 'gIBSUF'), 'vIBSUF') + vx(achar(g, 'gIBSMun'), 'vIBSMun'));
                var gC = achar(g, 'gCBS'), pCbs = vx(gC, 'pCBS'), vCbs = vx(gC, 'vCBS');
                Object.assign(item, { ibsClassTrib: cls, ibsBase: bIva, ibsAliquota: pIbs, ibsValor: vIbs, cbsClassTrib: cls, cbsBase: bIva, cbsAliquota: pCbs, cbsValor: vCbs });
            }
            itens.push(item);
            produtos.push({ codigo: cod, xProd: tx(p, 'xProd'), ncm: tx(p, 'NCM'), unidade: tx(p, 'uCom'), valorUnitario: vx(p, 'vUnCom'),
                cstIcms: cst, aliquotaIcms: aliqIcms, cest: tx(p, 'CEST'), data: dEmi, cClassTrib: g ? tx(gIva, 'cClassTrib') : '' });
        });

        if (ctx.cancelada) {
            // Cancelada: só o cabeçalho, com a situação 02 (o ICMS de um 2020 entraria na apuração).
            nota.valorContabil = vNF;
            if (saida) nota.situacao = '02'; else nota.situacao = '02';
            if (saida && pisT.cst) Object.assign(nota, { cstPisCofins: pisT.cst.padStart(2, '0'), valorItensPisCofins: positivo(pisT.base), basePisCofins: positivo(pisT.base), aliquotaPis: positivo(pisT.aliq), aliquotaCofins: positivo(cofT.aliq) });
            return { nota: nota, participante: participante, produtos: [], avisos: avisos, dups: [], numero: numero, serie: serie, especie: especie, chave: chave, direcao: ctx.direcao, cnpj: partDoc, data: dEmi };
        }

        if (saida && pisT.cst) {
            nota.cstPisCofins = pisT.cst.padStart(2, '0');
            if (pisT.base) { nota.valorItensPisCofins = arred(pisT.base, 2); nota.basePisCofins = arred(pisT.base, 2); }
            if (pisT.aliq) nota.aliquotaPis = pisT.aliq;
            if (cofT.aliq) nota.aliquotaCofins = cofT.aliq;
        }
        if (devolucao) Object.assign(nota, { cstPisCofins: pisT.cst, valorItensPisCofins: arred(pisT.base, 2), basePisCofins: arred(pisT.base, 2), aliquotaPis: pisT.aliq, aliquotaCofins: cofT.aliq });

        var impReg = saida ? '2020' : '1020';
        Object.keys(icms).forEach(function (k) {
            var g = icms[k]; nota.filhos.push({ reg: impReg, imposto: impICMS, base: arred(g.base, 2), aliquota: g.aliq, valor: arred(g.valor, 2), valorContabil: vNF });
        });
        if (ipiT) nota.filhos.push({ reg: impReg, imposto: impIPI, valor: arred(ipiT, 2), valorContabil: vNF });
        if (pisT.valor) nota.filhos.push({ reg: impReg, imposto: impPIS, base: arred(pisT.base, 2), aliquota: pisT.aliq, valor: arred(pisT.valor, 2), valorContabil: vNF });
        if (cofT.valor) nota.filhos.push({ reg: impReg, imposto: impCOF, base: arred(cofT.base, 2), aliquota: cofT.aliq, valor: arred(cofT.valor, 2), valorContabil: vNF });
        nota.filhos = nota.filhos.concat(itens);

        // Documento referenciado (devolução): o importador 10.6A-11 descarta o 1081, mas ele documenta a origem.
        if (!saida && devolucao) {
            todos(ide, 'refNFe').forEach(function (rf) {
                var ch = soDig(rf.texto);
                if (ch.length !== 44) return;
                itens.forEach(function (it) { it.notaDevolvida = String(parseInt(ch.slice(25, 34), 10)); });
                nota.filhos.push({ reg: '1081', operacao: '1', documento: String(parseInt(ch.slice(25, 34), 10)), participante: partDoc, modelo: '31',
                    serie: String(parseInt(ch.slice(22, 25), 10)), subserie: '0', emitente: '0', chave: ch });
            });
        }

        // Parcelas (duplicatas). A soma tem de fechar com o valor contábil; se não fechar, ficam de fora.
        var dups = todos(achar(inf, 'cobr'), 'dup').map(function (dp, i) {
            var nd = tx(dp, 'nDup'), ndn = /^\d+$/.test(nd) ? String(parseInt(nd, 10)) : (nd || String(i + 1));
            return { vencimento: iso(tx(dp, 'dVenc')), valor: vx(dp, 'vDup'), titulo: numero + '-' + ndn, parcela: ndn };
        });
        var somaDup = Math.round(dups.reduce(function (s, x) { return s + x.valor; }, 0) * 100);
        if (dups.length && somaDup !== Math.round(vNF * 100)) {
            avisos.push('NF-e ' + numero + ': as duplicatas somam ' + dec(somaDup / 100, 2) + ' e a nota ' + dec(vNF, 2) + '; parcelas não exportadas.');
            dups = [];
        }
        var lanc = lancamentoNota(r, operacao, saida ? '2300' : '1300', dataMov, vNF, (saida ? 'VENDA NF ' : devolucao ? 'DEVOLUCAO NF ' : 'COMPRA NF ') + numero);
        if (lanc) nota.filhos.push(lanc);
        dups.forEach(function (x) { nota.filhos.push({ reg: saida ? '2500' : '1500', vencimento: x.vencimento, valor: x.valor, titulo: x.titulo }); });

        var prods = produtos.map(function (pr) {
            var p = { reg: '0100', codigo: pr.codigo, descricao: pr.xProd, ncm: pr.ncm, grupo: r.cfg('grupo_produto'), unidade: pr.unidade,
                unidadeInventariadaDiferente: 'N', tipoProduto: 'O', servicoIssqn: 'N', valorUnitario: pr.valorUnitario, cstIcms: pr.cstIcms || '0',
                aliquotaIcms: pr.aliquotaIcms || '', periodicidadeIpi: 'M', exportaDnf: 'N', spedTipoItem: r.cfg('tipo_item_sped'),
                dataCadastro: inicioMes(pr.data), cest: pr.cest, filhos: [] };
            if (r.cfg('vigencia_pis_cofins') === 'S') p.filhos.push(vigenciaPisCofins(regime, inicioMes(pr.data), pr.aliquotaIcms, pr.cClassTrib));
            return p;
        });
        // Venda/compra à vista (NF-e sem duplicatas): parcela única virtual, vencendo na emissão. Só vai para o arquivo
        // se um título do financeiro for ligado a ela (regra confirmada pela contadora em 07/12/2026).
        var avista = (!dups.length && !devolucao && vNF > 0) ? { vencimento: iso(dEmi), valor: arred(vNF, 2), titulo: numero + '-1', parcela: '1', aVista: true } : null;
        return { nota: nota, participante: participante, produtos: prods, avisos: avisos, dups: dups, avista: avista, numero: numero, serie: serie,
            especie: especie, chave: chave, direcao: ctx.direcao, cnpj: partDoc, data: dEmi };
    }

    // Vigência de PIS/COFINS do produto (0115), no formato aceito pelo sistema contábil (testes 9900 e 9901).
    function vigenciaPisCofins(regime, vigencia, aliqIcms, cClassTrib) {
        var real = regime === 'real';
        var v = { reg: '0115', vigencia: vigencia, descricao: real ? 'PIS COFINS NAO CUMULATIVO' : 'PIS COFINS CUMULATIVO',
            tipoContribuicao: real ? 'N' : 'C', pisCumulativo: 'N', cofinsCumulativa: 'N', cstEntrada: real ? '50' : '98',
            entAproveitarProporcional: 'N', entExcluirFreteImportacao: 'N', entCreditoUnidade: 'N', entUnidadeDiferente: 'N', entCreditoAliqDif: 'N',
            cstSaida: '01', saiReducaoBc: 'N', saiBebidasFrias: 'N', saiDebitoAliqDif: 'N', saiBebidasVarejo: 'N', saiDebitoUnidade: 'N',
            saiUnidadeDiferente: 'N', refri: 'N', icmsCstEntrada: '00', icmsCstSaida: '00', icmsAliquotaInterna: aliqIcms || '', icmsGenero: 'N',
            ipiPeriodicidade: 'M', ipiPorUnidade: 'N', ipiUnidadeDiferente: 'N', snIncidencia: 'N', ecfInformar: 'N', rsDetalhamento: 'N',
            entBebidasSN: 'N', rsRessarcimento: 'N', rsPmpf: 'N' };
        if (real) { v.vinculoCredito = '01'; v.baseCredito = '01'; }
        if (cClassTrib) Object.assign(v, { esBeneficio1: 'N', esBeneficio2: 'N', ibsClassTrib: cClassTrib, cbsClassTrib: cClassTrib, ibsTabelaNcm: 'N', cbsTabelaNcm: 'N' });
        return v;
    }

    // ---------- NFS-e (Padrão Nacional e ABRASF) ----------
    function deNFSe(xmlTxt, ctx) {
        var doc = typeof xmlTxt === 'string' ? lerXml(xmlTxt) : xmlTxt;
        var r = ctx.r, avisos = [], saida = ctx.direcao === 'saida';
        var nac = achar(doc, 'infNFSe'), abr = !nac && achar(doc, 'InfNfse');
        if (!nac && !abr) return { erro: 'XML sem infNFSe/InfNfse (não é NFS-e).' };
        var d;
        if (nac) {
            var dps = achar(nac, 'infDPS') || nac, prest = filho(dps, 'prest') || achar(nac, 'emit'), toma = achar(dps, 'toma');
            var emitN = achar(nac, 'emit') || prest;
            var vals = achar(dps, 'valores'), trib = achar(dps, 'trib'), tribMun = achar(trib, 'tribMun'), tribFed = achar(trib, 'tribFed');
            var valNfse = filho(nac, 'valores');
            var pc = achar(tribFed, 'piscofins');
            var chN = soDig(String(nac.attrs.Id || '').replace(/^NFS/i, '')) || soDig(tx(doc, 'chNFSe'));
            d = { nacional: true, numero: tx(nac, 'nNFSe') || tx(dps, 'nDPS'), serie: tx(dps, 'serie'),
                dEmi: iso(tx(dps, 'dhEmi') || tx(nac, 'dhProc')), dCompet: iso(tx(dps, 'dCompet')),
                prestDoc: soDig(tx(emitN, 'CNPJ') || tx(emitN, 'CPF')), prestNome: tx(emitN, 'xNome'), prestFant: tx(emitN, 'xFant'), prestEnd: achar(emitN, 'enderNac') || achar(emitN, 'end'), prestIm: tx(emitN, 'IM'),
                tomaDoc: soDig(tx(toma, 'CNPJ') || tx(toma, 'CPF')), tomaNome: tx(toma, 'xNome'), tomaEnd: achar(toma, 'end'), tomaIm: tx(toma, 'IM'),
                vServ: vx(vals, 'vServ') || vx(valNfse, 'vServ'), vDesc: vx(vals, 'vDescIncond'),
                vBCiss: vx(valNfse, 'vBC') || vx(vals, 'vServ'), pIss: vx(valNfse, 'pAliqAplic') || vx(tribMun, 'pAliq'), vIss: vx(valNfse, 'vISSQN'),
                issRetido: tx(tribMun, 'tpRetISSQN') === '2' || tx(tribMun, 'tpRetISSQN') === '3',
                vIrrf: vx(tribFed, 'vRetIRRF'), vCsll: vx(tribFed, 'vRetCSLL'), vInss: vx(tribFed, 'vRetCP'),
                vPis: tx(pc, 'tpRetPisCofins') === '1' ? vx(pc, 'vPis') : 0, vCofins: tx(pc, 'tpRetPisCofins') === '1' ? vx(pc, 'vCofins') : 0,
                municipio: tx(dps, 'cLocPrestacao') || tx(achar(emitN, 'enderNac'), 'cMun'), chave: chN.length === 50 ? chN : '' };
        } else {
            var prA = achar(abr, 'PrestadorServico') || achar(abr, 'Prestador'), tmA = achar(abr, 'TomadorServico') || achar(abr, 'Tomador');
            var sv = achar(abr, 'Servico'), vl = achar(sv, 'Valores') || sv;
            var aliqAbr = vx(vl, 'Aliquota');
            d = { nacional: false, numero: tx(abr, 'Numero'), serie: tx(achar(abr, 'IdentificacaoRps'), 'Serie'),
                dEmi: iso(tx(abr, 'DataEmissao')), dCompet: iso(tx(abr, 'Competencia')),
                prestDoc: soDig(tx(prA, 'Cnpj') || tx(prA, 'Cpf')), prestNome: tx(prA, 'RazaoSocial'), prestFant: tx(prA, 'NomeFantasia'), prestEnd: achar(prA, 'Endereco'), prestIm: tx(prA, 'InscricaoMunicipal'),
                tomaDoc: soDig(tx(tmA, 'Cnpj') || tx(tmA, 'Cpf')), tomaNome: tx(tmA, 'RazaoSocial'), tomaEnd: achar(tmA, 'Endereco'), tomaIm: tx(tmA, 'InscricaoMunicipal'),
                vServ: vx(vl, 'ValorServicos'), vDesc: vx(vl, 'DescontoIncondicionado'),
                vBCiss: vx(vl, 'BaseCalculo') || vx(vl, 'ValorServicos'), pIss: aliqAbr > 0 && aliqAbr < 1 ? arred(aliqAbr * 100, 4) : aliqAbr, vIss: vx(vl, 'ValorIss'),
                issRetido: tx(sv, 'IssRetido') === '1' || tx(abr, 'IssRetido') === '1',
                vIrrf: vx(vl, 'ValorIr'), vCsll: vx(vl, 'ValorCsll'), vInss: vx(vl, 'ValorInss'), vPis: vx(vl, 'ValorPis'), vCofins: vx(vl, 'ValorCofins'),
                municipio: tx(sv, 'CodigoMunicipio') || tx(sv, 'MunicipioIncidencia') || tx(achar(prA, 'Endereco'), 'CodigoMunicipio'), chave: '' };
        }
        if (d.issRetido && !d.vIss) d.vIss = vx(achar(doc, 'ValoresNfse') || doc, 'ValorIssRetido') || arred(d.vBCiss * d.pIss / 100, 2);
        var dataIso = d.dEmi || d.dCompet;
        var partDoc = saida ? d.tomaDoc : d.prestDoc;
        if (!partDoc) return { erro: 'NFS-e ' + d.numero + ': ' + (saida ? 'tomador' : 'prestador') + ' sem CPF/CNPJ.' };
        var end = saida ? d.tomaEnd : d.prestEnd;
        var part = participanteDeEnd(partDoc, saida ? d.tomaNome : d.prestNome, saida ? '' : d.prestFant, end, 'ISENTO', dataIso, saida ? '0010' : '0020');
        part.im = saida ? d.tomaIm : d.prestIm;
        if (!part.im) delete part.im;
        var especie = r.obter('especie', d.chave ? 'nfse_nacional' : 'nfse', d.chave ? 'Espécie da NFS-e Padrão Nacional' : 'Espécie da NFS-e');
        var fg = r.cfg('fato_gerador');
        var temInss = d.vInss > 0;
        function aliq(v, b) { return b ? arred(v / b * 100, 2) : 0; }
        var base = d.vServ;
        var crf = arred(d.vPis + d.vCofins + d.vCsll, 2);
        var impostos = [];
        if (d.vIrrf) impostos.push({ cod: r.obter('imposto', 'IRRF', 'Imposto IRRF retido'), valor: d.vIrrf, nat: true });
        if (crf) impostos.push({ cod: r.obter('imposto', 'CRF', 'Imposto CRF (PIS/COFINS/CSLL retidos)'), valor: crf, nat: true });
        if (d.vIss) impostos.push({ cod: d.issRetido ? r.obter('imposto', 'ISS_RETIDO', 'Imposto ISS retido') : r.obter('imposto', 'ISS', 'Imposto ISS'),
            valor: d.vIss, base: d.vBCiss, aliquota: d.pIss || aliq(d.vIss, d.vBCiss) });
        if (temInss) impostos.push({ cod: r.obter('imposto', 'INSS', 'Imposto INSS retido'), valor: d.vInss, inss: true });

        var nota, dups = [];
        if (saida) {
            nota = { reg: '3000', especie: especie, inscricao: partDoc, uf: part.uf, acumulador: r.acumulador('servico'), serie: d.serie || '',
                numero: d.numero, segmento: '1', dataServico: d.dCompet || dataIso, dataEmissao: dataIso, valorContabil: d.vServ,
                fatoGeradorCrf: fg, fatoGeradorIrrf: fg, fatoGeradorCosirf: 'E', fatoGeradorIrrfp: 'E', municipio: d.municipio,
                chave: d.chave, valorServicos: d.vServ, desconto: d.vDesc || 0, filhos: [] };
            if (temInss) { nota.reinfTipoServico = r.cfg('reinf_tipo_servico') || r.obter('config', 'reinf_tipo_servico', ROTULOS_CONFIG.reinf_tipo_servico); nota.reinfIndicativo = r.cfg('reinf_indicativo'); }
            // ISS primeiro, como no teste 6.1.6; retenções depois.
            impostos.sort(function (a, b) { return (a.base ? 0 : 1) - (b.base ? 0 : 1); });
            impostos.forEach(function (im) {
                nota.filhos.push({ reg: '3020', imposto: im.cod, base: im.base || base, aliquota: im.aliquota || aliq(im.valor, base), valor: im.valor, valorContabil: d.vServ });
            });
            dups = parcelasServico(ctx.parcelas, d, fg, crf, avisos);
            dups.forEach(function (x) {
                var pa = { reg: '3500', vencimento: x.vencimento, valor: x.valor, titulo: x.titulo };
                if (x.crf) { pa.aliquotaCrf = aliq(crf, base); pa.valorCrf = x.crf; }
                if (x.irrf) pa.irrf = x.irrf;
                nota.filhos.push(pa);
            });
        } else {
            nota = { reg: '1000', especie: especie, inscricao: partDoc, acumulador: r.acumulador('servico_tomado'), cfop: r.cfg('cfop_servico_tomado'),
                numero: d.numero, serie: d.serie || '', dataEntrada: dataIso, dataEmissao: dataIso, valorContabil: d.vServ, emitente: 'T',
                fatoGeradorCrf: fg, fatoGeradorIrrf: fg, valorProdutos: d.vServ, municipioOrigem: d.municipio, filhos: [] };
            if (d.chave) nota.chaveNfse = d.chave;
            if (temInss) { nota.reinfTipoServico = r.cfg('reinf_tipo_servico') || r.obter('config', 'reinf_tipo_servico', ROTULOS_CONFIG.reinf_tipo_servico); nota.reinfIndicativo = r.cfg('reinf_indicativo'); }
            impostos.forEach(function (im) {
                var f = { reg: '1020', imposto: im.cod, base: im.base || base, aliquota: im.aliquota || aliq(im.valor, base), valor: im.valor, valorContabil: d.vServ };
                if (im.nat) f.naturezaRendimento = r.cfg('natureza_rendimento') || r.obter('config', 'natureza_rendimento', ROTULOS_CONFIG.natureza_rendimento);
                if (im.inss) f.recolhimento = r.cfg('inss_recolhimento');
                nota.filhos.push(f);
            });
        }
        // IBS/CBS da NFS-e (guia IVA, notas sem itens): 3100/3110 na prestada, 1150/1151 na tomada.
        var gIva = r.cfg('ibs_cbs') === 'S' ? achar(doc, 'IBSCBS') : null;
        if (gIva) {
            var g = achar(gIva, 'gIBSCBS') || gIva, cls = tx(gIva, 'cClassTrib');
            var bIva = vx(g, 'vBC') || vx(gIva, 'vBC') || d.vServ;
            var vIbs = vx(g, 'vIBS') || vx(gIva, 'vIBSTot'), vCbs = vx(achar(g, 'gCBS'), 'vCBS') || vx(gIva, 'vCBS');
            var pIbs = vx(achar(g, 'gIBSUF'), 'pIBSUF') + vx(achar(g, 'gIBSMun'), 'pIBSMun') || aliq(vIbs, bIva);
            var pCbs = vx(achar(g, 'gCBS'), 'pCBS') || aliq(vCbs, bIva);
            if (vIbs || vCbs) {
                nota.filhos.push({ reg: saida ? '3100' : '1150', classTrib: cls, base: bIva, aliquota: pIbs, valor: vIbs });
                nota.filhos.push({ reg: saida ? '3110' : '1151', classTrib: cls, base: bIva, aliquota: pCbs, valor: vCbs });
            }
        }
        var lanc = lancamentoNota(r, saida ? 'servico' : 'servico_tomado', saida ? '3300' : '1300', dataIso, d.vServ, (saida ? 'RECEITA NFS-E ' : 'SERVICO TOMADO NFS-E ') + d.numero);
        if (lanc) nota.filhos.push(lanc);
        // Filhos na ordem dos registros (3020, 3100/3110, 3300, 3500), como no leiaute.
        nota.filhos = nota.filhos.map(function (f, i) { return { f: f, i: i }; })
            .sort(function (a, b) { return a.f.reg < b.f.reg ? -1 : a.f.reg > b.f.reg ? 1 : a.i - b.i; }).map(function (x) { return x.f; });
        // Líquido = o que o tomador paga: valor dos serviços menos as retenções que ele faz.
        var liquido = arred(d.vServ - (d.issRetido ? d.vIss : 0) - d.vIrrf - crf - d.vInss, 2);
        return { nota: nota, participante: part, produtos: [], avisos: avisos, dups: dups, numero: d.numero, serie: d.serie || '',
            especie: especie, chave: d.chave, direcao: ctx.direcao, cnpj: partDoc, data: dataIso, servico: true,
            valorServico: d.vServ, valorLiquido: liquido };
    }

    // Lançamento contábil pronto da nota (1300/2300/3300, aprendizados 54 e 58): entra direto na contabilidade do
    // escritório, sem depender das contas do acumulador. Opcional: só sai com as duas contas no de-para.
    function lancamentoNota(r, operacao, reg, dataIso, valor, complemento) {
        var deb = r.cfg('lanc_' + operacao + '_debito'), cre = r.cfg('lanc_' + operacao + '_credito');
        if (!deb || !cre || !(valor > 0)) return null;
        return { reg: reg, data: dataIso, debito: deb, credito: cre, valor: valor, historico: r.cfg('historico_padrao'), complemento: complemento, filial: r.cfg('filial') };
    }

    // Parcelas da NFS-e prestada (3500). A NFS-e não traz duplicatas: o ERP informa as parcelas
    // ([{ vencimento, valor }], valor bruto de cada uma). Fato gerador E: parcela pelo bruto (nota 3003).
    // Fato gerador P: parcela pelo LÍQUIDO, com a CRF e o IRRF da parcela nos campos 4–6 (nota 3004, aprendizado 35).
    function parcelasServico(lista, d, fg, crf, avisos) {
        lista = (lista || []).filter(function (x) { return x && iso(x.vencimento) && num(x.valor) > 0; });
        if (!lista.length) return [];
        var soma = Math.round(lista.reduce(function (s, x) { return s + num(x.valor); }, 0) * 100);
        if (soma !== Math.round(d.vServ * 100)) {
            avisos.push('NFS-e ' + d.numero + ': as parcelas somam ' + dec(soma / 100, 2) + ' e a nota ' + dec(d.vServ, 2) + '; parcelas não exportadas.');
            return [];
        }
        var pesos = lista.map(function (x) { return num(x.valor); });
        var porPag = fg === 'P';
        var rCrf = rateioCentavos(porPag ? crf : 0, pesos), rIr = rateioCentavos(porPag ? d.vIrrf : 0, pesos);
        var rPis = rateioCentavos(porPag ? d.vPis : 0, pesos), rCof = rateioCentavos(porPag ? d.vCofins : 0, pesos), rCsll = rateioCentavos(porPag ? d.vCsll : 0, pesos);
        return lista.map(function (x, i) {
            var bruto = arred(num(x.valor), 2);
            return { vencimento: iso(x.vencimento), valor: arred(bruto - rCrf[i] - rIr[i], 2), bruto: bruto, titulo: d.numero + '-' + (i + 1), parcela: String(i + 1),
                crf: rCrf[i], irrf: rIr[i], pis: rPis[i], cofins: rCof[i], csll: rCsll[i] };
        });
    }

    // ---------- Plano de contas (0200) ----------
    function dePlano(contas, ctx) {
        var r = ctx.r, ano = ctx.ano || new Date().getFullYear();
        return contas.map(function (c) {
            return { reg: '0200', reduzido: (r && ctx.depara && ctx.depara.conta && ctx.depara.conta[c.codigo]) || c.reduzido,
                classificacao: String(c.codigo).replace(/[^\d.]/g, ''), tipo: c.analitica ? 'A' : 'S', descricao: c.descricao,
                dataCadastro: iso(c.criado_em) || (ano + '-01-01'), situacao: c.ativa === false ? 'I' : 'A' };
        });
    }

    // ---------- Lançamentos contábeis (6000/6100) ----------
    // lotes: [{ id, data, historico, origem, partidas: [{ conta_id, tipo, valor, complemento }] }]
    // contasPorId: { id: { codigo, reduzido, descricao, analitica } }
    function deLotes(lotes, contasPorId, ctx) {
        var r = ctx.r, dp = ctx.depara || {}, avisos = [];
        var hPadrao = r.cfg('historico_padrao'), filial = r.cfg('filial');
        var nodos = [];
        lotes.forEach(function (l) {
            var falta = false;
            var partidas = (l.partidas || []).map(function (p) {
                var c = contasPorId[p.conta_id] || {};
                var red = (dp.conta && dp.conta[c.codigo]) || (ctx.usarReduzidoErp ? c.reduzido : '');
                if (!red) { falta = true; r.obter('conta', c.codigo || ('#' + p.conta_id), 'Conta ' + (c.codigo || '') + ' - ' + (c.descricao || ''), true); }
                return { tipo: p.tipo, conta: red, valor: Number(p.valor), complemento: p.complemento ? (texto(l.historico) + ' ' + texto(p.complemento)).trim().slice(0, 250) : '' };
            });
            if (!partidas.length) return;
            var origem = String(l.origem || 'manual').split(':')[0];
            var hCod = (dp.historico && (dp.historico[l.origem] || dp.historico[origem])) || hPadrao || '';
            var no = loteContabil({ data: l.data, historico: hCod, complemento: texto(l.historico).slice(0, 250), filial: filial, partidas: partidas });
            no._lote = l.id; no._falta = falta;
            nodos.push(no);
        });
        return { lotes: nodos, avisos: avisos };
    }

    // ---------- Ligação dos títulos do financeiro às notas ----------
    // Regras:
    //  0. se o título traz o número da nota (nota_numero) e, opcionalmente, a parcela (nota_parcela), liga por eles,
    //     conferindo CPF/CNPJ e valor; se não bater, vira pendência (nunca cai na regra 1);
    //  1. sem número da nota, liga pelo CPF/CNPJ e pelo valor da parcela, com tolerância de centavos;
    //  2. o número da nota na descrição só serve para desempatar;
    //  3. o que não casar com segurança vira pendência para o escritório revisar e nunca entra no arquivo.
    // titulos: [{ id, tipo: 'pagar'|'receber', cnpj, vencimento, data_pagamento, valor, juros, multa, desconto, descricao, baixar }]
    //          (baixar = pago no período; sem o campo, vale ter data de pagamento)
    // notas: resultados de deNFe/deNFSe. NF-e (e NFS-e com parcelas informadas) usam as parcelas da nota;
    //        NFS-e prestada sem parcelas ganha as parcelas dos títulos ligados, se a soma fechar com o
    //        valor da nota (bruto) ou com o líquido das retenções.
    var TOLERANCIA_TITULOS = 0.05;
    function chaveNota(n) { return (n.chave || (n.especie + '/' + n.serie + '/' + n.numero)) + '|' + n.cnpj + '|' + n.direcao; }
    function rotuloNota(n) { return (n.servico ? 'NFS-e ' : 'NF-e ') + n.numero; }
    function citaNumero(desc, numero) {
        var nn = soDig(numero).replace(/^0+/, '');
        return !!nn && new RegExp('(^|\\D)0*' + nn + '(\\D|$)').test(String(desc || ''));
    }
    function planejaParcelas(n) { return !!(n.servico && n.direcao === 'saida' && !(n.dups && n.dups.length)); }
    function casarTitulos(titulos, notas, opcoes) {
        opcoes = opcoes || {};
        (notas || []).forEach(function (n) { if (!n.servico && n.avista && !(n.dups && n.dups.length)) { n.dups = [n.avista]; n._avista = true; } });
        var tolC = Math.round((opcoes.tolerancia != null ? num(opcoes.tolerancia) : TOLERANCIA_TITULOS) * 100);
        function perto(a, b, vezes) { return Math.abs(Math.round(a * 100) - Math.round(b * 100)) <= tolC * (vezes || 1); }
        function cabeValor(n, v) {
            if (planejaParcelas(n)) {
                for (var k = 1; k <= 12; k++) if (perto(v, n.valorServico / k) || perto(v, n.valorLiquido / k)) return true;
                return false;
            }
            return (n.dups || []).some(function (d) { return perto(v, d.valor); });
        }
        var vinculos = [], pendentes = [], planos = [], grupos = {};
        function pendente(x, motivo, cands) { pendentes.push({ titulo: x.t, motivo: motivo, candidatos: (cands || []).map(rotuloNota) }); }
        function ligar(x, n, slot, crit) { vinculos.push({ titulo: x.t, nota: n, slot: slot, criterio: crit }); }
        var ts = (titulos || []).map(function (t, i) {
            return { t: t, i: i, cnpj: soDig(t.cnpj), valor: arred(num(t.valor), 2), venc: iso(t.vencimento), dir: t.tipo === 'pagar' ? 'entrada' : 'saida',
                baixar: t.baixar !== undefined ? !!t.baixar : !!t.data_pagamento,
                notaNum: soDig(t.nota_numero).replace(/^0+/, ''), parcela: soDig(t.nota_parcela).replace(/^0+/, '') };
        });
        // Passo 1: notas possíveis pelo CPF/CNPJ e pelo valor; empate desfeito só pelo número citado na descrição.
        ts.forEach(function (x) {
            var mesmas = x.cnpj ? notas.filter(function (n) { return n.cnpj === x.cnpj && n.direcao === x.dir; }) : [];
            if (x.notaNum) {
                // Regra 0: o título diz qual é a nota.
                var daNota = notas.filter(function (n) { return n.direcao === x.dir && soDig(n.numero).replace(/^0+/, '') === x.notaNum; });
                if (x.cnpj) daNota = daNota.filter(function (n) { return n.cnpj === x.cnpj; });
                if (!daNota.length) { if (x.baixar) pendente(x, 'A nota ' + x.notaNum + ' informada no título não está no período consultado' + (x.cnpj ? ' para este CPF/CNPJ' : '') + '.', mesmas); return; }
                if (daNota.length > 1) { pendente(x, 'Há mais de uma nota com o número ' + x.notaNum + (x.cnpj ? '' : '; informe o CPF/CNPJ no título') + '.', daNota); return; }
                if (!cabeValor(daNota[0], x.valor)) { if (x.baixar) pendente(x, 'O valor do título não bate com nenhuma parcela da ' + rotuloNota(daNota[0]) + ' informada nele.', daNota); return; }
                x.crit = 'Nota informada no título' + (x.parcela ? ' (parcela ' + x.parcela + ')' : '');
                var kn = chaveNota(daNota[0]);
                (grupos[kn] = grupos[kn] || { n: daNota[0], xs: [] }).xs.push(x);
                return;
            }
            if (!mesmas.length) { if (x.baixar) pendente(x, 'Nenhuma nota deste CPF/CNPJ no período consultado.'); return; }
            var cand = mesmas.filter(function (n) { return cabeValor(n, x.valor); });
            if (!cand.length) { if (x.baixar) pendente(x, 'O valor não bate com nenhuma parcela das notas deste CPF/CNPJ.', mesmas); return; }
            var crit = 'CNPJ e valor';
            if (cand.length > 1) {
                var cit = cand.filter(function (n) { return citaNumero(x.t.descricao, n.numero); });
                if (cit.length !== 1) {
                    pendente(x, cit.length ? 'A descrição cita mais de uma das notas possíveis.' : 'Mais de uma nota com este CNPJ e valor, e a descrição não cita o número de nenhuma delas.', cand);
                    return;
                }
                cand = cit; crit = 'CNPJ e valor; desempate pelo número na descrição';
            }
            x.crit = crit;
            var k = chaveNota(cand[0]);
            (grupos[k] = grupos[k] || { n: cand[0], xs: [] }).xs.push(x);
        });
        // Passo 2: cada nota com os seus títulos.
        Object.keys(grupos).forEach(function (k) {
            var g = grupos[k], n = g.n;
            if (planejaParcelas(n)) {
                var ord = function (a, b) { return a.venc < b.venc ? -1 : a.venc > b.venc ? 1 : a.i - b.i; };
                var fecha = function (xs) {
                    var soma = xs.reduce(function (s, x) { return s + x.valor; }, 0);
                    return xs.length && (perto(soma, n.valorServico, xs.length) || perto(soma, n.valorLiquido, xs.length));
                };
                var ok = g.xs.slice().sort(ord), fora = [];
                if (!fecha(ok)) {
                    // Desempate: só os títulos que citam o número da nota, se eles fecharem sozinhos.
                    var cit = ok.filter(function (x) { return citaNumero(x.t.descricao, n.numero); });
                    if (cit.length && cit.length < ok.length && fecha(cit)) {
                        fora = ok.filter(function (x) { return cit.indexOf(x) < 0; });
                        ok = cit;
                        ok.forEach(function (x) { x.crit = 'CNPJ e valor; desempate pelo número na descrição'; });
                    } else { fora = ok; ok = []; }
                }
                var soma = g.xs.reduce(function (s, x) { return s + x.valor; }, 0);
                fora.forEach(function (x) {
                    pendente(x, ok.length ? 'A ' + rotuloNota(n) + ' já fechou com outros títulos (que citam o número dela).'
                        : 'Os títulos ligados à ' + rotuloNota(n) + ' somam ' + dec(soma, 2) + ', e a nota vale ' + dec(n.valorServico, 2) +
                          (Math.round(n.valorLiquido * 100) !== Math.round(n.valorServico * 100) ? ' (líquido das retenções ' + dec(n.valorLiquido, 2) + ')' : '') + '.', [n]);
                });
                if (ok.length) {
                    planos.push({ nota: n, titulos: ok.map(function (x) { return x.t; }) });
                    ok.forEach(function (x, pos) { ligar(x, n, pos, x.crit); });
                }
                return;
            }
            // Parcelas fixas (duplicatas da NF-e): cada título numa parcela livre do mesmo valor.
            // Com parcelas de mesmo valor, o vencimento igual escolhe a parcela; sem isso, fica pendente.
            var livres = n.dups.map(function (d, j) { return j; }), resto = g.xs.slice();
            function compat(x) { return livres.filter(function (j) { return perto(x.valor, n.dups[j].valor); }); }
            function escolha(x) {
                var c = compat(x);
                if (x.parcela) {
                    // Parcela informada no título: só ela serve.
                    var pi = c.filter(function (j) { return soDig(n.dups[j].parcela).replace(/^0+/, '') === x.parcela; });
                    return pi.length === 1 ? pi[0] : -1;
                }
                if (c.length === 1) return c[0];
                var ex = c.filter(function (j) { return n.dups[j].vencimento === x.venc; });
                return ex.length === 1 ? ex[0] : -1;
            }
            var mudou = true;
            while (mudou) {
                mudou = false;
                for (var a = 0; a < resto.length; a++) {
                    var x = resto[a], j = escolha(x);
                    if (j < 0) continue;
                    var rival = resto.some(function (y) { return y !== x && escolha(y) === j; });
                    if (rival) continue;
                    ligar(x, n, j, x.crit);
                    livres.splice(livres.indexOf(j), 1); resto.splice(a, 1); mudou = true; break;
                }
            }
            resto.forEach(function (x) {
                pendente(x, compat(x).length ? 'Mais de um título ou parcela possível na ' + rotuloNota(n) + ' (mesmo valor e vencimento diferente).'
                    : 'A parcela da ' + rotuloNota(n) + ' com este valor já está ligada a outro título.', [n]);
            });
        });
        vinculos.forEach(function (v) { v.baixar = ts.filter(function (x) { return x.t === v.titulo; })[0].baixar; });
        return { vinculos: vinculos, pendentes: pendentes, planos: planos };
    }

    // ---------- Baixas (5100/5200/5300) a partir dos títulos ligados ----------
    function baixaDeVinculo(v) {
        var t = v.titulo, n = v.nota, dp = n.dups[v.slot], principal = arred(num(t.valor), 2);
        var serv = !!n.servico, pagar = t.tipo === 'pagar';
        var b = { reg: pagar ? '5100' : (serv ? '5300' : '5200'), especie: n.especie, serie: n.serie, subserie: serv ? '' : '0', numero: n.numero,
            vencimento: dp.vencimento, dataPagamento: iso(t.data_pagamento), valor: dp.valor,
            historico: (pagar ? 'PAGAMENTO NF ' : (serv ? 'RECEBIMENTO NFS-E ' : 'RECEBIMENTO NF ')) + n.numero + ' PARCELA ' + dp.parcela, titulo: dp.titulo };
        // NFS-e (3000 sem subsérie): 5300 com subsérie vazia, a mesma da nota (aprendizado 38).
        // Retenções no recebimento (fato gerador P): PIS, COFINS, CSLL e IRRF da parcela (campos 13–16).
        if (serv) ['pis', 'cofins', 'csll', 'irrf'].forEach(function (k) { if (dp[k]) b[k] = dp[k]; });
        var juros = num(t.juros), desconto = num(t.desconto), dif = Math.round((principal - dp.valor) * 100) / 100;
        // Diferença de centavos (dentro da tolerância) entre o título e a parcela: juros ou desconto, para a parcela quitar inteira.
        if (dif > 0) juros += dif; else if (dif < 0) desconto -= dif;
        if (juros) b.juros = arred(juros, 2);
        if (num(t.multa)) b.multa = num(t.multa);
        if (desconto) b.desconto = arred(desconto, 2);
        if (pagar) b.cnpjFornecedor = soDig(t.cnpj);
        b._titulo = t.id;
        return b;
    }

    // ---------- Montagem do arquivo completo (ordem da seção 7) ----------
    // entrada: { empresaCnpj, depara, ano,
    //            opcoes: { plano, historicos, cadastros, usarReduzidoErp },
    //            contas, lotes, notas: [{ xml, modelo, direcao, situacao, numero, parcelas? }], titulos }
    //            (parcelas só para NFS-e prestada: [{ vencimento, valor bruto }]; a NF-e usa as duplicatas do XML)
    function montarExportacao(e) {
        var r = criarResolvedor(e.depara), dp = e.depara || {}, op = e.opcoes || {};
        // Com o plano de contas no arquivo (0200), a conta sem de-para usa o reduzido do próprio Sacramento.
        var ctxBase = { r: r, depara: dp, empresaCnpj: e.empresaCnpj, ano: e.ano, usarReduzidoErp: !!(op.usarReduzidoErp || op.plano) };
        var avisos = [], erros = [];
        var fornecedores = {}, clientes = {}, produtos = {}, entradas = [], saidas = [], servicos = [], convertidas = [];
        // Nome curto (apelido) vem do cadastro de parceiros do ERP: a NF-e não traz nome fantasia do destinatário.
        var apelidos = {};
        (e.parceiros || []).forEach(function (p) {
            var doc = soDig(p.cnpj_cpf || p.cnpj || p.cpf), nome = texto(p.nome_fantasia || p.nome);
            if (doc && nome && nome !== texto(p.razao_social)) apelidos[doc] = nome;
        });

        (e.notas || []).forEach(function (n) {
            var ctx = Object.assign({}, ctxBase, { direcao: n.direcao, cancelada: /cancel/i.test(n.situacao || ''), parcelas: n.parcelas });
            var res;
            try { res = n.modelo === 'nfse' ? deNFSe(n.xml, ctx) : deNFe(n.xml, ctx); }
            catch (err) { res = { erro: 'Nota ' + (n.numero || '') + ': ' + (err.message || err) }; }
            if (res.erro) { erros.push(res.erro); return; }
            if (res.servico && ctx.cancelada) { avisos.push('NFS-e ' + res.numero + ' cancelada: não exportada.'); return; }
            res._fonte = { xml: n.xml, ctx: ctx }; res.noArquivo = true;
            avisos = avisos.concat(res.avisos);
            convertidas.push(res);
            var p = res.participante, mapa = p.reg === '0020' ? fornecedores : clientes;
            if (apelidos[p.inscricao]) p.apelido = apelidos[p.inscricao];
            if (!mapa[p.inscricao] || (p.dataCadastro && p.dataCadastro < mapa[p.inscricao].dataCadastro)) mapa[p.inscricao] = p;
            res.produtos.forEach(function (pr) { if (!produtos[pr.codigo] || pr.dataCadastro < produtos[pr.codigo].dataCadastro) produtos[pr.codigo] = pr; });
            (res.servico && n.direcao === 'saida' ? servicos : n.direcao === 'saida' ? saidas : entradas).push(res);
        });
        function porData(a, b) { return (a.data + String(a.numero).padStart(12, '0')) < (b.data + String(b.numero).padStart(12, '0')) ? -1 : 1; }
        [entradas, saidas, servicos].forEach(function (l) { l.sort(porData); });

        var regs = [];
        if (op.cadastros !== false) {
            Object.keys(fornecedores).forEach(function (k) { regs.push(fornecedores[k]); });
            Object.keys(clientes).forEach(function (k) { regs.push(clientes[k]); });
            var cods = Object.keys(produtos);
            if (cods.length) {
                regs.push({ reg: '0160', codigo: r.cfg('grupo_produto'), descricao: r.cfg('grupo_produto_descricao') });
                cods.forEach(function (k) { regs.push(produtos[k]); });
            }
        }
        if (op.plano && e.contas) regs = regs.concat(dePlano(e.contas, ctxBase));
        if (op.historicos && dp.historico) {
            var vistos = {};
            Object.keys(dp.historico).forEach(function (k) { var cod = dp.historico[k]; if (cod && !vistos[cod]) { vistos[cod] = 1; regs.push({ reg: '0220', codigo: cod, descricao: (dp.rotulos && dp.rotulos['historico|' + k]) || k }); } });
        }
        // Notas de referência (meses anteriores): só para ligar títulos e datar a nota devolvida; não vão para o arquivo.
        // Podem vir com o XML (convertidas aqui, sem gerar pendência de de-para) ou já convertidas.
        var rRef = criarResolvedor(e.depara), refs = [];
        (e.notasReferencia || []).forEach(function (n) {
            if (n.xml) {
                if (/cancel/i.test(n.situacao || '')) return;
                var ctxR = Object.assign({}, ctxBase, { r: rRef, direcao: n.direcao, parcelas: n.parcelas });
                var rr;
                try { rr = n.modelo === 'nfse' ? deNFSe(n.xml, ctxR) : deNFe(n.xml, ctxR); } catch (err) { return; }
                if (rr.erro) return;
                rr._fonte = { xml: n.xml, ctx: ctxR };
                refs.push(rr);
            } else if (n.dups) refs.push(n);
        });

        // Títulos do financeiro ligados às notas: parcelas da NFS-e e baixas.
        var casamento = { vinculos: [], pendentes: [], planos: [] };
        if (e.titulos && e.titulos.length) {
            casamento = casarTitulos(e.titulos, convertidas.concat(refs), { tolerancia: e.toleranciaTitulos });
            casamento.planos.forEach(function (pl) {
                var n = pl.nota, f = n._fonte;
                if (!f) return;
                // Parcelas pelo bruto, na proporção dos títulos (o arquivo leva o bruto; com fato gerador P, o líquido de CRF/IRRF).
                var brutos = rateioCentavos(n.valorServico, pl.titulos.map(function (t) { return num(t.valor); }));
                var novo = deNFSe(f.xml, Object.assign({}, f.ctx, { parcelas: pl.titulos.map(function (t, i) { return { vencimento: t.vencimento, valor: brutos[i] }; }) }));
                n.nota = novo.nota; n.dups = novo.dups;
                if (n.noArquivo) avisos = avisos.concat(novo.avisos.filter(function (a) { return n.avisos.indexOf(a) < 0; }));
            });
        }

        // Data da nota devolvida (1081): procurada entre as notas do ERP pela chave.
        var datas = {};
        convertidas.concat(refs, e.notasReferencia || []).forEach(function (x) { if (x.chave) datas[soDig(x.chave)] = x.data || x.data_emissao; });
        entradas.forEach(function (n) { n.nota.filhos.forEach(function (f) { if (f.reg === '1081' && !f.dataEmissao && datas[f.chave]) f.dataEmissao = iso(datas[f.chave]); }); });
        entradas.concat(saidas, servicos).forEach(function (n) { regs.push(n.nota); });

        // Baixas: só dos títulos ligados com segurança e pagos no período. Na NFS-e, o valor pago tem de bater
        // com a parcela como ela fica no sistema contábil; se não bater (ISS/INSS retidos), a baixa fica pendente.
        var tolB = Math.round((e.toleranciaTitulos != null ? num(e.toleranciaTitulos) : TOLERANCIA_TITULOS) * 100);
        var vinculos = casamento.vinculos.map(function (v) {
            var n = v.nota, dp = n.dups[v.slot] || {}, t = v.titulo;
            var item = { titulo: t, nota: rotuloNota(n), notaData: n.data, notaNoArquivo: !!n.noArquivo, parcela: dp.titulo || '', valorParcela: dp.valor,
                diferenca: dp.valor != null ? arred(num(t.valor) - dp.valor, 2) : 0, criterio: v.criterio, baixa: false, situacao: '' };
            if (n._avista) {
                if (n.noArquivo) {
                    // Parcela única da nota à vista: entra no arquivo junto com a nota (uma vez só).
                    if (!n._avistaNoArquivo) { n.nota.filhos.push({ reg: n.direcao === 'saida' ? '2500' : '1500', vencimento: dp.vencimento, valor: dp.valor, titulo: dp.titulo }); n._avistaNoArquivo = true; }
                    item.criterio += '; nota à vista (parcela única)';
                } else if (v.baixar) {
                    item.situacao = 'Nota à vista de outro período: a parcela não foi para o escritório. Faça a baixa à mão.';
                    casamento.pendentes.push({ titulo: t, candidatos: [rotuloNota(n)], motivo: 'Ligado à ' + rotuloNota(n) + ' (à vista, de outro período): a parcela única não está no arquivo. Faça a baixa à mão no escritório.' });
                    return item;
                }
            }
            if (!v.baixar) { item.situacao = 'Ainda não pago no período: só liga a parcela.'; return item; }
            if (dp.valor == null) { item.situacao = 'Parcela não encontrada.'; return item; }
            if (Math.abs(Math.round(num(t.valor) * 100) - Math.round(dp.valor * 100)) > tolB) {
                item.situacao = 'Sem baixa no arquivo: o título não bate com a parcela no sistema contábil.';
                casamento.pendentes.push({ titulo: t, candidatos: [rotuloNota(n)], motivo: 'Ligado à ' + rotuloNota(n) + ', mas o valor recebido (' + dec(num(t.valor), 2) +
                    ') difere da parcela como fica no sistema contábil (' + dec(dp.valor, 2) + '), por causa das retenções. Faça a baixa à mão no escritório.' });
                return item;
            }
            regs.push(baixaDeVinculo(Object.assign({}, v, { nota: n })));
            item.baixa = true; item.situacao = 'Baixa no arquivo.';
            return item;
        });
        if (e.lotes && e.lotes.length) {
            var mapaContas = {}; (e.contas || []).forEach(function (c) { mapaContas[c.id] = c; });
            var lt = deLotes(e.lotes, mapaContas, ctxBase);
            regs = regs.concat(lt.lotes); avisos = avisos.concat(lt.avisos);
        }

        var docExp = { empresa: soDig(e.empresaCnpj), registros: regs };
        var txt = gerarTexto(docExp);
        var val = validar(txt);
        var pend = r.pendencias();
        return { doc: docExp, texto: txt, validacao: val, pendencias: pend, erros: erros, avisos: avisos,
            vinculos: vinculos, titulosPendentes: casamento.pendentes,
            ok: val.ok && !pend.length && !erros.length,
            resumo: { notasEntrada: entradas.length, notasSaida: saidas.length, servicos: servicos.length, fornecedores: Object.keys(fornecedores).length,
                clientes: Object.keys(clientes).length, produtos: Object.keys(produtos).length, lotes: (e.lotes || []).length,
                baixas: regs.filter(function (x) { return /^5[123]00$/.test(x.reg); }).length,
                titulosLigados: vinculos.length, titulosPendentes: casamento.pendentes.length } };
    }

    return {
        VERSAO_LEIAUTE: VERSAO_LEIAUTE, LEIAUTE: LEIAUTE, TIPOS_DEPARA: TIPOS_DEPARA, SUGESTOES: SUGESTOES, ROTULOS_CONFIG: ROTULOS_CONFIG,
        arred: arred, dec: dec, data: data, texto: texto, formatar: formatar,
        linha: linha, gerarLinhas: gerarLinhas, gerarTexto: gerarTexto, paraLatin1: paraLatin1, loteContabil: loteContabil,
        validar: validar, criarResolvedor: criarResolvedor, lerXml: lerXml, codigoProduto: codigoProduto,
        deNFe: deNFe, deNFSe: deNFSe, dePlano: dePlano, deLotes: deLotes, casarTitulos: casarTitulos, TOLERANCIA_TITULOS: TOLERANCIA_TITULOS, vigenciaPisCofins: vigenciaPisCofins,
        montarExportacao: montarExportacao
    };
});

/* erp-ecd.js — Gera a ECD (SPED Contábil, Leiaute 9, livro G - Diário Geral) a partir da escrituração do ERP.
   Base: Manual de Orientação da ECD - Leiaute 9 (Anexo ao ADE Cofis nº 01/2026). Código do leiaute no I010: 9.00.
   Blocos gerados: 0 (0000, 0001, 0990), I (I001, I010, I030, I050, I052, I150, I155, I200, I250, I350, I355, I990),
   J (J001, J005, J100, J150, J900, J930, J990) e 9 (9001, 9900, 9990, 9999).
   Não grava nada: monta o texto, confere e devolve as pendências. A validação final e a assinatura são feitas no
   programa oficial da Receita (PGE da ECD). */
(function (raiz) {
    'use strict';

    var NAT = { ativo: '01', passivo: '02', patrimonio_liquido: '03', receita: '04', custo: '04', despesa: '04' };
    var RESULTADO = { receita: 1, custo: 1, despesa: 1 };
    var RX_ENCERRAMENTO = /encerramento|apura[cç][aã]o do resultado/i;

    function c2(n) { return Math.round((Number(n) || 0) * 100); }           // centavos inteiros
    function num(cent) { var v = Math.abs(cent); return Math.floor(v / 100) + ',' + String(v % 100).padStart(2, '0'); }
    function dt(iso) { var s = String(iso || '').slice(0, 10); return s ? s.slice(8, 10) + s.slice(5, 7) + s.slice(0, 4) : ''; }
    function txt(v) { return String(v == null ? '' : v).replace(/[|\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim(); }
    function so(v) { return String(v || '').replace(/\D/g, ''); }
    function dc(cent, natural) { return cent === 0 ? natural : (cent > 0 ? 'D' : 'C'); }
    function ultimoDia(ano, mes) { return new Date(ano, mes, 0).getDate(); }

    /* dados: {
         empresa: { razao_social, cnpj, uf, ie, municipio_ibge, cidade, im },
         ano: 2026,
         contas: [{ id, codigo, descricao, pai_codigo, nivel, analitica, grupo, natureza }],
         lotes: [{ id, numero, data, historico, partidas: [{ conta_id, tipo 'D'|'C', valor, complemento, centro_custo }] }]   (todos os anos)
         cfg: { num_ord, nire, dt_arq, dt_arq_conv, sit_ini (0..3), conta_encerramento (codigo de conta do PL),
                responsavel: { nome, cpf, cod_assin, email, fone }, contador: { nome, cpf, crc, uf_crc, num_seq_crc, dt_crc, email, fone } }
       } */
    function gerar(dados) {
        var erros = [], avisos = [], e = dados.empresa || {}, cfg = dados.cfg || {}, ano = Number(dados.ano);
        var ini = ano + '-01-01', fim = ano + '-12-31';
        var cnpj = so(e.cnpj);
        if (!/^\d{4}$/.test(String(ano))) erros.push('Ano inválido.');
        if (cnpj.length !== 14) erros.push('CNPJ da empresa inválido.');
        if (!e.uf) erros.push('UF da empresa não cadastrada (Dados da Empresa).');
        if (so(e.municipio_ibge).length !== 7) erros.push('Código IBGE do município não cadastrado (Dados da Empresa).');

        /* ---------- plano de contas ---------- */
        var contas = (dados.contas || []).slice().sort(function (a, b) { return String(a.codigo).localeCompare(String(b.codigo), 'pt-BR', { numeric: true }); });
        var porId = {}, porCod = {};
        contas.forEach(function (c) { porId[c.id] = c; porCod[c.codigo] = c; c._nat = NAT[c.grupo]; c._filhos = []; });
        contas.forEach(function (c) {
            if (!c._nat) erros.push('Conta ' + c.codigo + ' sem grupo contábil válido (ativo, passivo, PL, receita, custo ou despesa).');
            if (c.pai_codigo) { if (porCod[c.pai_codigo]) porCod[c.pai_codigo]._filhos.push(c); else erros.push('Conta ' + c.codigo + ': conta superior ' + c.pai_codigo + ' não existe no plano.'); }
            else if (Number(c.nivel) !== 1) erros.push('Conta ' + c.codigo + ' sem conta superior e com nível ' + c.nivel + '.');
            if (c.analitica && c._filhos && c._filhos.length) erros.push('Conta analítica ' + c.codigo + ' tem contas abaixo dela.');
        });
        function raizDe(c) { var x = c, g = 0; while (x && x.pai_codigo && porCod[x.pai_codigo] && g < 30) { x = porCod[x.pai_codigo]; g++; } return x; }
        function lado(g) { return g === 'ativo' ? 'A' : (g === 'passivo' || g === 'patrimonio_liquido') ? 'P' : RESULTADO[g] ? 'R' : ''; }
        contas.forEach(function (c) {
            var rz = raizDe(c);
            if (rz && rz !== c && lado(rz.grupo) && lado(c.grupo) && lado(rz.grupo) !== lado(c.grupo))
                erros.push('Conta ' + c.codigo + ' (' + c.grupo.replace('_', ' ') + ') está dentro do grupo ' + rz.codigo + ' (' + rz.grupo.replace('_', ' ') + '): mova a conta para o grupo certo no plano de contas.');
        });
        contas.forEach(function (c) {
            if (!c.analitica && !c._filhos.length) avisos.push('Conta sintética ' + c.codigo + ' sem contas abaixo dela: fica no plano, sem saldo.');
            if (c.analitica && Number(c.nivel) < 2) erros.push('Conta analítica ' + c.codigo + ' no nível 1: a ECD exige ao menos um grupo acima.');
        });
        var encerr = porCod[String(cfg.conta_encerramento || '').trim()];
        if (!encerr) erros.push('Escolha a conta do Patrimônio Líquido que recebe o resultado do exercício (lucros ou prejuízos acumulados).');
        else if (!encerr.analitica || encerr.grupo !== 'patrimonio_liquido') erros.push('A conta de encerramento ' + encerr.codigo + ' precisa ser analítica e do Patrimônio Líquido.');

        /* ---------- partidas por período ---------- */
        var saldoAntes = {}, resAnoAnterior = {}, movMes = {}, lotesAno = [], resAntes = 0;
        (dados.lotes || []).forEach(function (l) {
            var d = String(l.data || '').slice(0, 10), deb = 0, cred = 0;
            (l.partidas || []).forEach(function (p) {
                var c = porId[p.conta_id], v = c2(p.valor);
                if (!c) { erros.push('Lançamento ' + (l.numero || l.id) + ': conta inexistente no plano.'); return; }
                if (p.tipo === 'D') deb += v; else cred += v;
                if (d < ini) {
                    var s = p.tipo === 'D' ? v : -v;
                    if (RESULTADO[c.grupo]) {
                        resAntes += s;
                        if (d >= (ano - 1) + '-01-01') resAnoAnterior[c.id] = (resAnoAnterior[c.id] || 0) + s;
                    } else saldoAntes[c.id] = (saldoAntes[c.id] || 0) + s;
                }
            });
            if (deb !== cred) erros.push('Lançamento ' + (l.numero || l.id) + ' de ' + d.split('-').reverse().join('/') + ' não fecha: débitos ' + num(deb) + ' x créditos ' + num(cred) + '.');
            if (d >= ini && d <= fim) lotesAno.push(l);
        });
        if (resAntes !== 0 && encerr) {
            saldoAntes[encerr.id] = (saldoAntes[encerr.id] || 0) + resAntes;
            avisos.push('Há resultado de anos anteriores sem lançamento de encerramento (' + num(resAntes) + (resAntes > 0 ? ' devedor' : ' credor') + '): foi somado ao saldo inicial da conta ' + encerr.codigo + '. Confira com o balanço do ano anterior.');
        }
        if (!lotesAno.length) erros.push('Não há lançamentos contábeis em ' + ano + '.');
        lotesAno.sort(function (a, b) { return String(a.data).localeCompare(String(b.data)) || (Number(a.numero) || 0) - (Number(b.numero) || 0); });

        /* encerramento: lançamento do usuário (histórico com "encerramento"/"apuração do resultado", em 31/12) vira tipo E;
           o que sobrar nas contas de resultado é zerado por um lançamento E gerado aqui, contra a conta escolhida. */
        var lotesN = [], lotesE = [];
        lotesAno.forEach(function (l) { (String(l.data).slice(0, 10) === fim && RX_ENCERRAMENTO.test(l.historico || '') ? lotesE : lotesN).push(l); });
        var resAntesEnc = {};
        lotesN.forEach(function (l) { (l.partidas || []).forEach(function (p) { var c = porId[p.conta_id]; if (c && RESULTADO[c.grupo]) resAntesEnc[c.id] = (resAntesEnc[c.id] || 0) + (p.tipo === 'D' ? c2(p.valor) : -c2(p.valor)); }); });
        var resDepois = Object.assign({}, resAntesEnc);
        lotesE.forEach(function (l) { (l.partidas || []).forEach(function (p) { var c = porId[p.conta_id]; if (c && RESULTADO[c.grupo]) resDepois[c.id] = (resDepois[c.id] || 0) + (p.tipo === 'D' ? c2(p.valor) : -c2(p.valor)); }); });
        var partE = [], totE = 0;
        Object.keys(resDepois).forEach(function (id) {
            var s = resDepois[id]; if (!s) return;
            partE.push({ conta_id: Number(id), tipo: s > 0 ? 'C' : 'D', valor: Math.abs(s) / 100, complemento: 'Encerramento do resultado do exercício' }); totE += s;
        });
        if (partE.length && encerr) {
            partE.push({ conta_id: encerr.id, tipo: totE > 0 ? 'D' : 'C', valor: Math.abs(totE) / 100, complemento: 'Resultado do exercício de ' + ano });
            lotesE.push({ id: 'E' + ano, numero: 'ENC' + ano, data: fim, historico: 'Encerramento do exercício de ' + ano, partidas: partE, _gerado: true });
            avisos.push('O lançamento de encerramento do exercício (zera as contas de resultado contra ' + encerr.codigo + ') foi incluído no arquivo. Registre-o também na Escrituração Contábil para o balancete do ERP ficar igual à ECD.');
        }

        /* ---------- saldos mensais (I150/I155) ---------- */
        var saldo = {}; Object.keys(saldoAntes).forEach(function (k) { saldo[k] = saldoAntes[k]; });
        var meses = [];
        for (var m = 1; m <= 12; m++) {
            var mi = ano + '-' + String(m).padStart(2, '0') + '-01', mf = ano + '-' + String(m).padStart(2, '0') + '-' + ultimoDia(ano, m);
            var mov = {};
            lotesN.concat(m === 12 ? lotesE : []).forEach(function (l) {
                var d = String(l.data).slice(0, 10); if (d < mi || d > mf) return;
                (l.partidas || []).forEach(function (p) {
                    var x = mov[p.conta_id] || (mov[p.conta_id] = { d: 0, c: 0 });
                    if (p.tipo === 'D') x.d += c2(p.valor); else x.c += c2(p.valor);
                });
            });
            var linhas = [];
            contas.forEach(function (c) {
                if (!c.analitica) return;
                var s0 = saldo[c.id] || 0, x = mov[c.id] || { d: 0, c: 0 }, s1 = s0 + x.d - x.c;
                saldo[c.id] = s1;
                if (s0 || s1 || x.d || x.c) linhas.push({ c: c, s0: s0, d: x.d, cr: x.c, s1: s1 });
            });
            meses.push({ ini: mi, fim: mf, linhas: linhas });
        }
        var saldoFinal = saldo;
        contas.forEach(function (c) { if (RESULTADO[c.grupo] && saldoFinal[c.id]) erros.push('Conta de resultado ' + c.codigo + ' ficou com saldo após o encerramento.'); });

        /* ---------- somas por conta (sintéticas) ---------- */
        function somaArvore(mapa) {
            var r = {};
            function s(c) { if (c.analitica) return (r[c.codigo] = mapa[c.id] || 0); var t = 0; c._filhos.forEach(function (f) { t += s(f); }); return (r[c.codigo] = t); }
            contas.forEach(function (c) { if (!c.pai_codigo) s(c); });
            return r;
        }
        var balIni = somaArvore(saldoAntes), balFim = somaArvore(saldoFinal), dreAtual = somaArvore(resAntesEnc), dreAnt = somaArvore(resAnoAnterior);

        var totA = 0, totP = 0;
        contas.forEach(function (c) { if (c.analitica) { if (c.grupo === 'ativo') totA += saldoFinal[c.id] || 0; else if (c.grupo === 'passivo' || c.grupo === 'patrimonio_liquido') totP += saldoFinal[c.id] || 0; } });
        if (totA + totP !== 0) erros.push('O balanço não fecha: Ativo ' + num(totA) + ' x Passivo + PL ' + num(-totP) + '. Confira lançamentos sem contrapartida ou saldos iniciais.');

        if (!cfg.num_ord) erros.push('Informe o número de ordem do livro Diário.');
        var r = cfg.responsavel || {}, k = cfg.contador || {};
        if (!r.nome || so(r.cpf).length !== 11) erros.push('Informe nome e CPF do responsável legal (sócio administrador).');
        if (String(r.cod_assin || '') === '900') erros.push('O responsável legal não pode ter a qualificação de contador.');
        if (!k.nome || so(k.cpf).length !== 11 || !k.crc || !k.uf_crc) erros.push('Informe nome, CPF, CRC e UF do CRC do contador.');
        if (!k.num_seq_crc || !k.dt_crc) avisos.push('Sem o número e a validade da Certidão de Regularidade Profissional (DHP) do contador, o programa da Receita pode recusar o J930.');
        if (cfg.nire && so(cfg.nire).length !== 11) erros.push('O NIRE deve ter 11 dígitos.');
        if (!cfg.dt_arq) erros.push('Informe a data de arquivamento dos atos constitutivos.');

        /* ---------- montagem ---------- */
        var L = [], cont = {};
        function reg() { var a = Array.prototype.slice.call(arguments); cont[a[0]] = (cont[a[0]] || 0) + 1; L.push('|' + a.map(function (v) { return txt(v); }).join('|') + '|'); }
        var nome = txt(e.razao_social).toUpperCase(), temNire = so(cfg.nire).length === 11;

        reg('0000', 'LECD', dt(ini), dt(fim), nome, cnpj, String(e.uf || '').toUpperCase(), so(e.ie), so(e.municipio_ibge), txt(e.im), '', String(cfg.sit_ini || 0), temNire ? '1' : '0', '0', '', '0', '0', '', 'N', 'N', '0', '0', '');
        reg('0001', '1');
        reg('0990', '3');
        reg('I001', '0');
        reg('I010', 'G', '9.00');
        var iI030 = L.length; reg('I030', 'TERMO DE ABERTURA', String(cfg.num_ord || ''), 'DIARIO GERAL', '#QTD#', nome, temNire ? so(cfg.nire) : '', cnpj, dt(cfg.dt_arq), dt(cfg.dt_arq_conv), txt(e.cidade).toUpperCase(), dt(fim));
        contas.forEach(function (c) {
            reg('I050', dt(ini), c._nat || '', c.analitica ? 'A' : 'S', String(c.nivel), c.codigo, c.pai_codigo || '', txt(c.descricao));
            if (c.analitica && (NAT[c.grupo] === '01' || NAT[c.grupo] === '02' || NAT[c.grupo] === '03' || RESULTADO[c.grupo])) reg('I052', '', c.codigo);
        });
        meses.forEach(function (mm) {
            reg('I150', dt(mm.ini), dt(mm.fim));
            mm.linhas.forEach(function (x) { var nat = x.c.natureza === 'C' ? 'C' : 'D'; reg('I155', x.c.codigo, '', num(x.s0), dc(x.s0, nat), num(x.d), num(x.cr), num(x.s1), dc(x.s1, nat)); });
        });
        lotesN.concat(lotesE).forEach(function (l, i) {
            var tot = 0; (l.partidas || []).forEach(function (p) { if (p.tipo === 'D') tot += c2(p.valor); });
            var nlc = txt(l.numero || l.id || (i + 1));
            reg('I200', nlc, dt(l.data), num(tot), lotesE.indexOf(l) > -1 ? 'E' : 'N', '');
            (l.partidas || []).forEach(function (p) {
                var c = porId[p.conta_id]; if (!c) return;
                var h = txt([l.historico, p.complemento].filter(Boolean).join(' - ')) || 'Lançamento ' + nlc;
                reg('I250', c.codigo, txt(p.centro_custo || ''), num(c2(p.valor)), p.tipo === 'D' ? 'D' : 'C', '', '', h, '');
            });
        });
        if (Object.keys(resAntesEnc).some(function (id) { return resAntesEnc[id]; })) {
            reg('I350', dt(fim));
            contas.forEach(function (c) { var v = resAntesEnc[c.id] || 0; if (c.analitica && v) reg('I355', c.codigo, '', num(v), v > 0 ? 'D' : 'C'); });
        }
        reg('I990', String(L.filter(function (x) { return x.charAt(1) === 'I'; }).length + 1));

        reg('J001', '0');
        reg('J005', dt(ini), dt(fim), '1', '');
        contas.forEach(function (c) {
            var g = c.grupo; if (g !== 'ativo' && g !== 'passivo' && g !== 'patrimonio_liquido') return;
            var nat = c.natureza === 'C' ? 'C' : 'D', vi = balIni[c.codigo] || 0, vf = balFim[c.codigo] || 0;
            reg('J100', c.codigo, c.analitica ? 'D' : 'T', String(c.nivel), c.pai_codigo || '', g === 'ativo' ? 'A' : 'P', txt(c.descricao), num(vi), dc(vi, nat), num(vf), dc(vf, nat), '');
        });
        var ordem = 0;
        contas.forEach(function (c) {
            if (!RESULTADO[c.grupo]) return;
            var nat = c.natureza === 'C' ? 'C' : 'D', va = dreAnt[c.codigo] || 0, vf = dreAtual[c.codigo] || 0;
            reg('J150', String(++ordem), c.codigo, c.analitica ? 'D' : 'T', String(c.nivel), c.pai_codigo || '', txt(c.descricao), num(va), dc(va, nat), num(vf), dc(vf, nat), nat === 'C' ? 'R' : 'D', '');
        });
        var iJ900 = L.length; reg('J900', 'TERMO DE ENCERRAMENTO', String(cfg.num_ord || ''), 'DIARIO GERAL', nome, '#QTD#', dt(ini), dt(fim));
        reg('J930', txt(r.nome).toUpperCase(), so(r.cpf), qualif(r.cod_assin || '205'), String(r.cod_assin || '205'), '', txt(r.email), so(r.fone), '', '', '', 'S');
        reg('J930', txt(k.nome).toUpperCase(), so(k.cpf), 'Contador/Contabilista', '900', txt(k.crc).toUpperCase(), txt(k.email), so(k.fone), String(k.uf_crc || '').toUpperCase(), txt(k.num_seq_crc).toUpperCase(), dt(k.dt_crc), 'N');
        reg('J990', String(L.filter(function (x) { return x.charAt(1) === 'J'; }).length + 1));

        reg('9001', '0');
        var tipos = Object.keys(cont).concat(['9900', '9990', '9999']);
        tipos.forEach(function (t) { if (t !== '9900') reg('9900', t, String(t === '9990' || t === '9999' ? 1 : cont[t])); });
        reg('9900', '9900', '#Q9900#');
        var q9900 = cont['9900'];
        L[L.length - 1] = L[L.length - 1].replace('#Q9900#', String(q9900));
        reg('9990', String(q9900 + 3));
        reg('9999', String(L.length + 1));
        var total = L.length;
        L[iI030] = L[iI030].replace('#QTD#', String(total));
        L[iJ900] = L[iJ900].replace('#QTD#', String(total));

        return {
            ok: erros.length === 0, erros: erros, avisos: avisos, texto: L.join('\r\n') + '\r\n', linhas: total,
            resumo: { contas: contas.length, lancamentos: lotesN.length + lotesE.length, encerramentoGerado: lotesE.some(function (l) { return l._gerado; }), ativo: totA, passivoPl: -totP,
                resultado: -Object.keys(resAntesEnc).reduce(function (a, id) { return a + resAntesEnc[id]; }, 0), registros: cont }
        };
    }
    var QUALIF = { '203': 'Diretor', '205': 'Administrador', '309': 'Procurador', '801': 'Empresário', '401': 'Titular Pessoa Física EIRELI', '999': 'Outros' };
    function qualif(c) { return QUALIF[String(c)] || 'Administrador'; }

    /* Texto -> bytes ISO-8859-1 (formato do arquivo da ECD). Caracteres fora do Latin-1 viram '?'. */
    function latin1(s) { var b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); b[i] = c < 256 ? c : 63; } return b; }

    var api = { gerar: gerar, latin1: latin1, QUALIF: QUALIF };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else raiz.ERPEcd = api;
})(typeof window !== 'undefined' ? window : this);

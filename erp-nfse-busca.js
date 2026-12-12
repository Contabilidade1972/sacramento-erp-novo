/* ERPNfseBusca — campos de busca da Emissão de NFS-e (código nacional, código municipal, NBS)
 * e calculadora da alíquota efetiva do Simples Nacional.
 * Usa as tabelas oficiais de erp-nfse-tabelas.js e o motor de cálculo de erp-simples.js.
 */
(function () {
    'use strict';
    var T = window.ERPNfseTabelas || { serv: [], nbs: [], corr: {}, ativSN: {} };
    var DESC_SERV = {}, DESC_NBS = {};
    T.serv.forEach(function (s) { DESC_SERV[s[0]] = s[1]; });
    T.nbs.forEach(function (n) { DESC_NBS[n[0]] = n[1]; });

    function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function norm(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
    function dig(t) { return String(t || '').replace(/\D/g, ''); }
    function fmtCod(c) { c = dig(c); return c.length === 6 ? c.replace(/(\d{2})(\d{2})(\d{2})/, '$1.$2.$3') : c; }
    function fmtBR(v) { return Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

    // Busca por código ou por palavras (todas as palavras precisam aparecer, sem acento)
    function filtrar(lista, termo, max) {
        var t = norm(termo).trim(), d = dig(termo);
        if (!t) return lista.slice(0, max);
        var palavras = t.split(/\s+/).filter(Boolean), soNumero = /^[\d.\s-]+$/.test(t);
        var out = [];
        for (var i = 0; i < lista.length && out.length < max; i++) {
            var it = lista[i], cod = dig(it.cod), txt = norm(it.cod + ' ' + it.desc + ' ' + (it.extra || ''));
            var okCod = d && d.length >= 2 && cod.indexOf(d) === 0;
            var okTxt = !soNumero && palavras.every(function (p) { return txt.indexOf(p) > -1; });
            if (okCod || okTxt) out.push(it);
        }
        return out;
    }

    // ---------- lista suspensa de busca ----------
    var aberto = null;
    function fechar() { if (aberto) { aberto.box.remove(); aberto = null; } }
    document.addEventListener('mousedown', function (e) { if (aberto && !aberto.box.contains(e.target) && e.target !== aberto.input) fechar(); });

    function ligar(inputId, fonte, aoEscolher) {
        var inp = document.getElementById(inputId); if (!inp) return;
        inp.setAttribute('autocomplete', 'off');
        function mostrar() {
            fechar();
            var grupos = fonte(inp.value);
            var box = document.createElement('div');
            box.className = 'nfse-busca-lista';
            var h = '', n = 0;
            grupos.forEach(function (g) {
                if (!g.itens.length && !g.vazio) return;
                h += '<div class="nb-grupo">' + esc(g.titulo) + '</div>';
                if (!g.itens.length) h += '<div class="nb-vazio">' + esc(g.vazio) + '</div>';
                g.itens.forEach(function (it) {
                    h += '<div class="nb-item" data-i="' + n + '"><b>' + esc(it.mostrar || it.cod) + '</b> <span>' + esc(it.desc) + '</span>' + (it.nota ? '<small>' + esc(it.nota) + '</small>' : '') + '</div>';
                    n++;
                });
            });
            if (!n && !h) h = '<div class="nb-vazio">Nada encontrado. Tente outra palavra (ex.: "contabilidade", "consultoria", "limpeza") ou o número do código.</div>';
            box.innerHTML = h;
            var todos = []; grupos.forEach(function (g) { todos = todos.concat(g.itens); });
            box.addEventListener('mousedown', function (e) {
                var el = e.target.closest('.nb-item'); if (!el) return;
                e.preventDefault();
                var it = todos[parseInt(el.getAttribute('data-i'), 10)];
                fechar(); aoEscolher(it);
            });
            var r = inp.getBoundingClientRect();
            box.style.left = (r.left + window.scrollX) + 'px';
            box.style.top = (r.bottom + window.scrollY + 4) + 'px';
            box.style.width = Math.max(r.width, Math.min(620, window.innerWidth - r.left - 16)) + 'px';
            document.body.appendChild(box);
            aberto = { box: box, input: inp };
        }
        inp.addEventListener('focus', mostrar);
        inp.addEventListener('input', mostrar);
        inp.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') fechar();
            if (e.key === 'Enter' && aberto) { var p = aberto.box.querySelector('.nb-item'); if (p) { e.preventDefault(); p.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); } }
        });
        inp.addEventListener('blur', function () { setTimeout(function () { if (aberto && aberto.input === inp && document.activeElement !== inp) fechar(); }, 150); });
    }

    // ---------- dados de apoio ----------
    var LISTA_SERV = T.serv.map(function (s) { return { cod: s[0], mostrar: fmtCod(s[0]), desc: s[1], extra: 'item ' + s[0].slice(0, 2) + '.' + s[0].slice(2, 4) }; });
    var LISTA_NBS = T.nbs.map(function (n) { return { cod: n[0], desc: n[1] }; });
    var usados = { serv: [], mun: [] };   // códigos já usados por esta empresa (modelos salvos)

    function corrDe(cod) { cod = dig(cod); return cod.length >= 4 ? T.corr[cod.slice(0, 4)] : null; }
    function anexoSN(sn) {
        if (!sn) return null;
        if (sn === 'IMP') return { anexo: null, texto: 'Atividade impeditiva no Simples Nacional' };
        if (sn === '9') return { anexo: 'III', fatorR: true, texto: 'Anexo III ou V (depende do Fator "R": folha ÷ receita ≥ 28% = Anexo III)' };
        if (sn === '13' || sn === '14') return { anexo: 'IV', texto: 'Anexo IV (o INSS patronal é pago à parte, fora do DAS)' };
        return { anexo: 'III', texto: 'Anexo III' };
    }

    function infoServico() {
        var cod = dig(document.getElementById('s_cod').value), box = document.getElementById('infoServ');
        if (!box) return;
        if (cod.length !== 6) { box.innerHTML = ''; return; }
        var d = DESC_SERV[cod], c = corrDe(cod), a = c ? anexoSN(c.sn) : null;
        if (!d) { box.innerHTML = '<span style="color:#b91c1c;"><i class="fas fa-triangle-exclamation"></i> Código ' + esc(fmtCod(cod)) + ' não está na lista nacional (Anexo B). Use a busca para escolher um código válido.</span>'; return; }
        var h = '<i class="fas fa-circle-check" style="color:#15803d;"></i> <b>' + esc(fmtCod(cod)) + '</b> — ' + esc(d);
        if (a) h += '<br><i class="fas fa-scale-balanced"></i> Simples Nacional: <b>' + esc(a.texto) + '</b>';
        if (c && c.nbs.length) h += '<br><i class="fas fa-list"></i> ' + c.nbs.length + ' código(s) NBS ligados a este serviço pela tabela oficial — clique no campo NBS para ver.';
        if (c && c.op) h += '<br><i class="fas fa-landmark"></i> IBS/CBS (opcional em 2026): cIndOp sugerido <b>' + esc(c.op) + '</b>' + (c.cc.length ? ' · cClassTrib mais comum <b>' + esc(c.cc[0][0]) + '</b>' : '') + '.';
        box.innerHTML = h;
    }

    function infoNbs() {
        var v = String(document.getElementById('s_nbs').value || '').trim(), box = document.getElementById('infoNbs');
        if (!box) return;
        if (!v) { box.innerHTML = ''; return; }
        var d = DESC_NBS[v];
        if (!d) { box.innerHTML = '<span style="color:#b91c1c;"><i class="fas fa-triangle-exclamation"></i> NBS não encontrada na tabela oficial. Formato: 1.2301.99.00.</span>'; return; }
        var c = corrDe(document.getElementById('s_cod').value);
        var ligado = c && c.nbs.indexOf(v) > -1;
        box.innerHTML = '<i class="fas fa-circle-check" style="color:#15803d;"></i> ' + esc(d) + (c && !ligado ? '<br><span style="color:#b45309;"><i class="fas fa-triangle-exclamation"></i> Esta NBS não aparece ligada ao código nacional escolhido na tabela de correlação oficial. Confira com a contabilidade.</span>' : '');
    }

    function ligarCampos() {
        ligar('s_cod', function (termo) {
            var grupos = [];
            var us = usados.serv.map(function (c) { return { cod: c, mostrar: fmtCod(c), desc: DESC_SERV[c] || '' }; });
            if (us.length && !termo.trim()) grupos.push({ titulo: 'Já usados por esta empresa', itens: us });
            grupos.push({ titulo: termo.trim() ? 'Lista nacional de serviços — resultado da busca' : 'Lista nacional de serviços (digite para buscar: código ou palavra)', itens: filtrar(LISTA_SERV, termo, 80) });
            return grupos;
        }, function (it) {
            document.getElementById('s_cod').value = fmtCod(it.cod);
            var c = corrDe(it.cod), nbs = document.getElementById('s_nbs');
            if (c && c.nbs.length === 1 && !nbs.value) nbs.value = c.nbs[0];
            if (nbs.value && c && c.nbs.indexOf(nbs.value) === -1) nbs.value = '';
            infoServico(); infoNbs(); sugerirAnexo();
        });
        ligar('s_nbs', function (termo) {
            var c = corrDe(document.getElementById('s_cod').value), grupos = [];
            if (c && c.nbs.length) {
                var rec = c.nbs.map(function (n) { return { cod: n, desc: DESC_NBS[n] || '' }; });
                grupos.push({ titulo: 'Ligadas ao serviço ' + fmtCod(document.getElementById('s_cod').value) + ' (tabela oficial de correlação)', itens: termo.trim() ? filtrar(rec, termo, 50) : rec });
            } else grupos.push({ titulo: 'Dica', itens: [], vazio: 'Escolha primeiro o código de tributação nacional: as NBS certas para ele aparecem aqui no topo.' });
            grupos.push({ titulo: 'Todas as NBS (digite para buscar)', itens: filtrar(LISTA_NBS, termo, 60) });
            return grupos;
        }, function (it) { document.getElementById('s_nbs').value = it.cod; infoNbs(); });
        ligar('s_codmun', function (termo) {
            var grupos = [];
            var us = usados.mun.filter(function (m) { return m !== '001'; }).map(function (m) { return { cod: m, desc: 'já usado em modelo desta empresa' }; });
            grupos.push({ titulo: 'Desdobramento municipal', itens: [{ cod: '001', desc: 'Desdobramento 001 — já aceito em Belo Horizonte para P&D (02.01.01); para outros serviços, confira na prefeitura' }].concat(us) });
            grupos.push({ titulo: 'Onde conferir', itens: [], vazio: 'Cada prefeitura define os próprios desdobramentos (3 dígitos). Em BH, confira no serviço "ISSQN - Correlação CTISS / Código de Tributação Nacional", pelo link abaixo do campo.' });
            return grupos;
        }, function (it) { document.getElementById('s_codmun').value = it.cod; });
        document.getElementById('s_cod').addEventListener('change', function () { infoServico(); infoNbs(); sugerirAnexo(); });
        document.getElementById('s_nbs').addEventListener('change', infoNbs);
    }

    // ---------- alíquota efetiva do Simples ----------
    function sugerirAnexo() {
        var c = corrDe(document.getElementById('s_cod').value), sel = document.getElementById('alqAnexo');
        if (!c || !sel) return;
        var a = anexoSN(c.sn); if (a && a.anexo) sel.value = a.anexo;
        var dica = document.getElementById('alqDicaAnexo');
        if (dica) dica.textContent = a ? 'Pela tabela oficial, este serviço é do ' + a.texto + '.' : '';
    }
    async function carregarRbt12(cid) {
        var inp = document.getElementById('alqRbt'), dica = document.getElementById('alqDicaRbt');
        if (!inp || typeof sb === 'undefined') return;
        try {
            var r = await sb.from('fiscal_apuracoes').select('competencia, rbt12').eq('cliente_id', cid).order('competencia', { ascending: false }).limit(1);
            var a = r && r.data && r.data[0];
            if (a && Number(a.rbt12) >= 0) {
                inp.value = fmtBR(a.rbt12);
                dica.textContent = 'Receita bruta dos últimos 12 meses (RBT12) da última apuração do Simples salva no sistema (' + String(a.competencia).slice(5, 7) + '/' + String(a.competencia).slice(0, 4) + '). Confira.';
            } else { inp.value = ''; dica.textContent = 'Não há apuração do Simples salva para esta empresa. Digite a receita bruta dos últimos 12 meses (RBT12); empresa sem receita: deixe 0.'; }
        } catch (e) { dica.textContent = 'Digite a receita bruta dos últimos 12 meses (RBT12).'; }
    }
    function lerBR(v) { v = String(v || '').trim(); if (!v) return 0; return Number(v.replace(/\./g, '').replace(',', '.')) || 0; }
    function calcularAliq() {
        var out = document.getElementById('alqResultado');
        if (!window.ERPSimples) { out.textContent = 'Motor do Simples não carregou.'; return null; }
        var hoje = new Date(), comp = hoje.getFullYear() + '-' + String(hoje.getMonth() + 1).padStart(2, '0');
        var tab = ERPSimples.tabelaDe(comp), anexo = document.getElementById('alqAnexo').value, rbt = lerBR(document.getElementById('alqRbt').value);
        var e = ERPSimples.efetiva(tab.t, anexo, rbt);
        if (!e) { out.innerHTML = '<span style="color:#b91c1c;">Receita acima de R$ 4,8 milhões: a empresa sai do Simples.</span>'; return null; }
        var ef = Math.round(e.ef * 100) / 100;
        out.innerHTML = 'Anexo <b>' + esc(anexo) + '</b> · ' + e.faixa + 'ª faixa · alíquota nominal ' + fmtBR(e.nominal) + '% · parcela a deduzir R$ ' + fmtBR(e.pd) + '<br>Alíquota efetiva: <b style="font-size:15px;">' + fmtBR(ef) + '%</b>';
        return ef;
    }
    function abrirCalc() {
        var m = document.getElementById('modalAliq'); if (!m) return;
        m.style.display = 'flex';
        sugerirAnexo();
        var cid = typeof window.nfseCid === 'function' ? window.nfseCid() : (window.clienteIdAtual && window.clienteIdAtual());
        carregarRbt12(cid).then(calcularAliq);
    }
    function usarAliq() {
        var ef = calcularAliq(); if (ef == null) return;
        document.getElementById('s_aliq').value = fmtBR(ef);
        document.getElementById('modalAliq').style.display = 'none';
    }

    async function carregarUsados(cid) {
        usados = { serv: [], mun: [] };
        try {
            var r = await sb.from('nfse_modelos').select('nota').eq('cliente_id', cid).eq('ativo', true);
            ((r && r.data) || []).forEach(function (m) {
                var s = (m.nota || {}).servico || {}, c = dig(s.codigo_trib_nac), mu = String(s.codigo_trib_mun || '').trim();
                if (c.length === 6 && usados.serv.indexOf(c) === -1) usados.serv.push(c);
                if (mu && usados.mun.indexOf(mu) === -1) usados.mun.push(mu);
            });
        } catch (e) { /* segue sem os usados */ }
    }

    var css = document.createElement('style');
    css.textContent = '.nfse-busca-lista{position:absolute;z-index:6000;max-height:340px;overflow:auto;background:var(--card,#fff);color:var(--text-main,#0f172a);border:1px solid var(--border,#cbd5e1);border-radius:10px;box-shadow:0 14px 34px rgba(0,0,0,.25);font-size:12.5px;}' +
        '.nfse-busca-lista .nb-grupo{position:sticky;top:0;background:var(--secondary,#1e3a8a);color:#fff;font-size:10.5px;font-weight:800;text-transform:uppercase;padding:6px 10px;letter-spacing:.3px;}' +
        '.nfse-busca-lista .nb-item{padding:7px 10px;cursor:pointer;border-bottom:1px solid var(--border,#e2e8f0);line-height:1.4;}' +
        '.nfse-busca-lista .nb-item:hover{background:rgba(37,99,235,.14);}' +
        '.nfse-busca-lista .nb-item b{color:var(--primary,#2563eb);white-space:nowrap;}' +
        '.nfse-busca-lista .nb-item small{display:block;color:var(--text-light,#64748b);}' +
        '.nfse-busca-lista .nb-vazio{padding:8px 10px;color:var(--text-light,#64748b);font-size:12px;line-height:1.5;}' +
        '.nfse-info{font-size:11.5px;color:var(--text-light,#64748b);margin:-6px 0 10px;line-height:1.6;}' +
        '.campo-lupa{position:relative;}.campo-lupa .fa-magnifying-glass{position:absolute;right:12px;top:37px;color:var(--text-light,#94a3b8);pointer-events:none;font-size:12px;}';
    document.head.appendChild(css);

    window.ERPNfseBusca = { ligarCampos: ligarCampos, carregarUsados: carregarUsados, infoServico: infoServico, infoNbs: infoNbs, abrirCalc: abrirCalc, calcularAliq: calcularAliq, usarAliq: usarAliq, sugerirAnexo: sugerirAnexo, DESC_SERV: DESC_SERV };
})();

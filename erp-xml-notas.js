/* erp-xml-notas.js — Sacramento ERP
   Leitor único de XML de notas (NF-e, NFS-e Nacional e NFS-e ABRASF), o mesmo usado em Fiscal > Notas fiscais.
   Uso: ERPXmlNotas.ler(textoXml, nomeArquivo) -> { erro } ou { notas: [...] }
        ERPXmlNotas.direcao(nota, cnpjEmpresa)  -> 'saida' | 'entrada' | ''
        ERPXmlNotas.paraFiscal(nota, direcao, arquivo, xml) -> linha no formato da função fiscal_importar_notas */
(function () {
    function soDig(s) { return String(s || '').replace(/\D/g, ''); }
    function eAll(root, nome) { return root ? Array.prototype.slice.call(root.getElementsByTagNameNS('*', nome)) : []; }
    function eFirst(root, nome) { const l = root ? root.getElementsByTagNameNS('*', nome) : []; return l.length ? l[0] : null; }
    function eTxt(root, nome) { const e = eFirst(root, nome); return e ? String(e.textContent || '').trim() : ''; }
    function num(v) { const n = parseFloat(String(v || '').replace(',', '.')); return isNaN(n) ? 0 : n; }
    // IBS e CBS (Reforma Tributária): lê os valores destacados no XML, se existirem (notas de 2026 em diante)
    function ibsCbs(inf, tipo) {
        let ibs = 0, cbs = 0;
        const tot = eFirst(inf, 'IBSCBSTot');
        if (tot) {
            ibs = num(eTxt(eFirst(tot, 'gIBS'), 'vIBS'));
            cbs = num(eTxt(eFirst(tot, 'gCBS'), 'vCBS'));
        } else {
            const grupos = eAll(inf, 'IBSCBS');
            for (let i = 0; i < grupos.length; i++) {
                const g = eFirst(grupos[i], 'gIBSCBS') || grupos[i];
                const vi = num(eTxt(g, 'vIBS')), vc = num(eTxt(eFirst(g, 'gCBS'), 'vCBS'));
                if (tipo === 'nfse') { if (vi || vc) { ibs = vi; cbs = vc; break; } }
                else { ibs += vi; cbs += vc; }
            }
        }
        return { ibs: Math.round(ibs * 100) / 100, cbs: Math.round(cbs * 100) / 100 };
    }
    // IBS/CBS por item (det > imposto > IBSCBS): CST, cClassTrib, valores e indicação de monofásico
    function itemIbsCbs(d) {
        const g = eFirst(d, 'IBSCBS');
        if (!g) return null;
        const gi = eFirst(g, 'gIBSCBS'), mono = eFirst(g, 'gIBSCBSMono');
        const r2 = function (v) { return Math.round(v * 100) / 100; };
        let vi = gi ? num(eTxt(gi, 'vIBS')) : 0, vc = gi ? num(eTxt(eFirst(gi, 'gCBS'), 'vCBS')) : 0;
        if (mono) { vi += num(eTxt(mono, 'vTotIBSMonoItem') || eTxt(mono, 'vIBSMono')); vc += num(eTxt(mono, 'vTotCBSMonoItem') || eTxt(mono, 'vCBSMono')); }
        return { cst: eTxt(g, 'CST'), cclasstrib: eTxt(g, 'cClassTrib'), vibs: r2(vi), vcbs: r2(vc), mono: !!mono };
    }
    function docDe(root) { return soDig(eTxt(root, 'CNPJ') || eTxt(root, 'Cnpj') || eTxt(root, 'CPF') || eTxt(root, 'Cpf')); }

    // Lê UM arquivo e devolve { erro } ou { notas: [ {...} ] } (um arquivo pode trazer várias notas)
    function lerXml(texto, nomeArq) {
        let doc;
        try { doc = new (typeof DOMParser !== 'undefined' ? DOMParser : require('@xmldom/xmldom').DOMParser)().parseFromString(texto, 'application/xml'); } catch (e) { return { erro: 'Arquivo não é um XML válido.' }; }
        if (!doc || doc.getElementsByTagName('parsererror').length) return { erro: 'Arquivo não é um XML válido.' };
        const lista = [];

        const infNFe = eAll(doc, 'infNFe');
        const infNacional = eAll(doc, 'infNFSe');
        const infAbrasf = eAll(doc, 'InfNfse');

        if (infNFe.length) {
            infNFe.forEach(function (inf) {
                const ic = ibsCbs(inf, 'nfe'); const ide = eFirst(inf, 'ide'), emit = eFirst(inf, 'emit'), dest = eFirst(inf, 'dest'), tot = eFirst(inf, 'ICMSTot');
                let chave = String(inf.getAttribute('Id') || '').replace(/^NFe/i, '');
                if (!chave) chave = eTxt(doc, 'chNFe');
                const dh = eTxt(ide, 'dhEmi') || eTxt(ide, 'dEmi');
                const cStat = eTxt(doc, 'cStat');
                const itens = eAll(inf, 'det').map(function (d, i) {
                    const p = eFirst(d, 'prod');
                    return { descricao: eTxt(p, 'xProd'), ncm: eTxt(p, 'NCM'), cfop: eTxt(p, 'CFOP'), quantidade: num(eTxt(p, 'qCom')), valor_unitario: num(eTxt(p, 'vUnCom')), valor_total: num(eTxt(p, 'vProd')), ibscbs: itemIbsCbs(d) };
                });
                lista.push({
                    modelo: 'nfe', valor_ibs: ic.ibs, valor_cbs: ic.cbs, dedup: chave || ('nfe:' + docDe(emit) + ':' + eTxt(ide, 'nNF') + ':' + eTxt(ide, 'serie')), chave: chave,
                    numero: eTxt(ide, 'nNF'), serie: eTxt(ide, 'serie'), data_emissao: dh.slice(0, 10),
                    emit: { doc: docDe(emit), nome: eTxt(emit, 'xNome') }, outro: { doc: docDe(dest), nome: eTxt(dest, 'xNome') || (dest ? '' : 'Consumidor final') },
                    natureza: eTxt(ide, 'natOp'), cfop: itens.length ? itens[0].cfop : '',
                    valor_total: num(eTxt(tot, 'vNF')), valor_produtos: num(eTxt(tot, 'vProd')), valor_servicos: 0,
                    valor_icms: num(eTxt(tot, 'vICMS')), valor_ipi: num(eTxt(tot, 'vIPI')), valor_pis: num(eTxt(tot, 'vPIS')), valor_cofins: num(eTxt(tot, 'vCOFINS')), valor_iss: 0, iss_retido: false,
                    situacao: (cStat && ['101', '135', '151', '155'].indexOf(cStat) > -1) ? 'cancelada' : 'autorizada', itens: itens
                });
            });
        } else if (infNacional.length) {
            infNacional.forEach(function (inf) {
                const ic = ibsCbs(inf, 'nfse'); const emit = eFirst(inf, 'emit'), dps = eFirst(inf, 'infDPS') || inf, toma = eFirst(dps, 'toma');
                const num_ = eTxt(inf, 'nNFSe') || eTxt(dps, 'nDPS');
                const dh = eTxt(dps, 'dhEmi') || eTxt(inf, 'dhProc') || eTxt(dps, 'dCompet');
                const vserv = num(eTxt(dps, 'vServ')) || num(eTxt(inf, 'vLiq'));
                const ret = eTxt(dps, 'tpRetISSQN');
                lista.push({
                    modelo: 'nfse', valor_ibs: ic.ibs, valor_cbs: ic.cbs, dedup: 'nfse:' + docDe(emit) + ':' + num_, chave: '', numero: num_, serie: eTxt(dps, 'serie'), data_emissao: dh.slice(0, 10),
                    emit: { doc: docDe(emit), nome: eTxt(emit, 'xNome') }, outro: { doc: docDe(toma), nome: eTxt(toma, 'xNome') },
                    natureza: eTxt(dps, 'xDescServ'), cfop: '',
                    valor_total: vserv, valor_produtos: 0, valor_servicos: vserv, valor_icms: 0, valor_ipi: 0, valor_pis: 0, valor_cofins: 0,
                    valor_iss: num(eTxt(inf, 'vISSQN')), iss_retido: ret === '2' || ret === '3', situacao: 'autorizada',
                    itens: [{ descricao: eTxt(dps, 'xDescServ'), ncm: '', cfop: '', quantidade: 1, valor_unitario: vserv, valor_total: vserv }]
                });
            });
        } else if (infAbrasf.length) {
            infAbrasf.forEach(function (inf) {
                const ic = ibsCbs(inf, 'nfse'); const prest = eFirst(inf, 'PrestadorServico') || eFirst(inf, 'Prestador');
                const toma = eFirst(inf, 'TomadorServico') || eFirst(inf, 'Tomador');
                const serv = eFirst(inf, 'Servico');
                const num_ = eTxt(inf, 'Numero');
                const vserv = num(eTxt(serv, 'ValorServicos')) || num(eTxt(inf, 'ValorServicos')) || num(eTxt(inf, 'ValorLiquidoNfse'));
                const iss = num(eTxt(serv, 'ValorIss')) || num(eTxt(inf, 'ValorIss'));
                const desc = eTxt(serv, 'Discriminacao') || eTxt(inf, 'Discriminacao');
                lista.push({
                    modelo: 'nfse', valor_ibs: ic.ibs, valor_cbs: ic.cbs, dedup: 'nfse:' + docDe(prest) + ':' + num_, chave: '', numero: num_, serie: '', data_emissao: eTxt(inf, 'DataEmissao').slice(0, 10),
                    emit: { doc: docDe(prest), nome: eTxt(prest, 'RazaoSocial') || eTxt(prest, 'NomeFantasia') }, outro: { doc: docDe(toma), nome: eTxt(toma, 'RazaoSocial') },
                    natureza: desc, cfop: '', valor_total: vserv, valor_produtos: 0, valor_servicos: vserv, valor_icms: 0, valor_ipi: 0, valor_pis: 0, valor_cofins: 0,
                    valor_iss: iss, iss_retido: (eTxt(serv, 'IssRetido') || eTxt(inf, 'IssRetido')) === '1', situacao: 'autorizada',
                    itens: [{ descricao: desc, ncm: '', cfop: '', quantidade: 1, valor_unitario: vserv, valor_total: vserv }]
                });
            });
        } else if (eFirst(doc, 'procEventoNFe') || eFirst(doc, 'evento') || eFirst(doc, 'retEvento')) {
            return { erro: 'Este arquivo é um evento (ex.: cancelamento), não uma nota. Importe o XML da própria nota.' };
        } else {
            return { erro: 'Formato não reconhecido. Use o XML da NF-e ou da NFS-e.' };
        }
        for (let i = 0; i < lista.length; i++) {
            const n = lista[i];
            if (!/^\d{4}-\d{2}-\d{2}$/.test(n.data_emissao)) return { erro: 'Não encontrei a data de emissão da nota ' + (n.numero || '') + '.' };
        }
        return { notas: lista };
    }

    // ---------- prévia ----------

    function direcao(n, cnpjEmpresa) {
        const e = soDig(cnpjEmpresa);
        if (!e) return '';
        if (n.emit.doc === e) return 'saida';
        if (n.outro.doc === e) return 'entrada';
        return '';
    }
    function paraFiscal(n, dir, arquivo, xml) {
        const saida = dir === 'saida', outro = saida ? n.outro : n.emit;
        return { modelo: n.modelo, direcao: dir, dedup: n.dedup, chave: n.chave, numero: n.numero, serie: n.serie, data_emissao: n.data_emissao,
            emitente_cnpj: n.emit.doc, emitente_nome: n.emit.nome, parceiro_cnpj: outro.doc, parceiro_nome: outro.nome, natureza: n.natureza, cfop: n.cfop,
            valor_total: n.valor_total, valor_produtos: n.valor_produtos, valor_servicos: n.valor_servicos, valor_icms: n.valor_icms, valor_ipi: n.valor_ipi,
            valor_pis: n.valor_pis, valor_cofins: n.valor_cofins, valor_iss: n.valor_iss, valor_ibs: n.valor_ibs || 0, valor_cbs: n.valor_cbs || 0, iss_retido: n.iss_retido, situacao: n.situacao,
            arquivo: arquivo || '', xml: xml || '', itens: n.itens };
    }
    var api = { ler: lerXml, direcao: direcao, paraFiscal: paraFiscal, soDig: soDig };
    if (typeof module === 'object' && module.exports) module.exports = api;   // servidor (api/nfse-nacional.js)
    else window.ERPXmlNotas = api;
})();

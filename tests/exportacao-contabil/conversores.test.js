// Testes dos conversores do ERP: XML de NF-e/NFS-e, lançamentos contábeis e baixas -> arquivo da exportação contábil.
// Os XML abaixo são fictícios e reproduzem as notas dos testes reais (empresas 9900/9901); o arquivo gerado
// tem de ser igual ao que o sistema contábil aceitou (docs/exportacao-contabil/exemplos).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const D = require('../../erp-exportador-contabil.js');
const { chaveNfe, EMP, EMP_REAL, FORN, CLI, PREST, BH } = require('./casos.js');

const PASTA = path.join(__dirname, '..', '..', 'docs', 'exportacao-contabil', 'exemplos');
const ler = (arq) => fs.readFileSync(path.join(PASTA, arq), 'latin1');
const linhas = (txt) => txt.split('\r\n').filter(Boolean);

// ---------- XML de teste ----------
const END = (lgr, nro, cep) => `<xLgr>${lgr}</xLgr><nro>${nro}</nro><xBairro>CENTRO</xBairro><cMun>${BH}</cMun><xMun>BELO HORIZONTE</xMun><UF>MG</UF><CEP>${cep}</CEP>`;
const P_FORN = { doc: FORN, nome: 'FORNECEDOR TESTE SACRAMENTO ERP LTDA', fant: 'FORNECEDOR TESTE', end: END('RUA DOS TESTES', 100, '30110000') };
const P_CLI = { doc: CLI, nome: 'CLIENTE TESTE SACRAMENTO ERP LTDA', fant: 'CLIENTE TESTE', end: END('AVENIDA DOS TESTES', 200, '30120000') };
const P_EMP = (cnpj) => ({ doc: cnpj, nome: 'EMPRESA TESTE SACRAMENTO ERP', fant: 'EMPRESA TESTE', end: END('RUA DA EMPRESA', 1, '30140000') });
const PARCEIROS = [{ cnpj_cpf: CLI, nome: 'CLIENTE TESTE', razao_social: 'CLIENTE TESTE SACRAMENTO ERP LTDA' }];

function xmlNFe(o) {
    const itens = o.itens.map((it, i) => `<det nItem="${i + 1}"><prod><cProd>SACTESTE001</cProd><cEAN>SEM GTIN</cEAN><xProd>PRODUTO TESTE SACRAMENTO ERP</xProd>
        <NCM>84713012</NCM><CFOP>${o.cfop}</CFOP><uCom>UN</uCom><qCom>${it.q}.0000</qCom><vUnCom>${it.vun}</vUnCom><vProd>${it.v.toFixed(2)}</vProd><indTot>1</indTot></prod>
        <imposto><ICMS><ICMS00><orig>0</orig><CST>00</CST><modBC>3</modBC><vBC>${it.v.toFixed(2)}</vBC><pICMS>18.00</pICMS><vICMS>${(it.v * 0.18).toFixed(2)}</vICMS></ICMS00></ICMS>
        <PIS><PISAliq><CST>01</CST><vBC>${it.v.toFixed(2)}</vBC><pPIS>${o.pis.toFixed(2)}</pPIS><vPIS>${D.arred(it.v * o.pis / 100, 2).toFixed(2)}</vPIS></PISAliq></PIS>
        <COFINS><COFINSAliq><CST>01</CST><vBC>${it.v.toFixed(2)}</vBC><pCOFINS>${o.cofins.toFixed(2)}</pCOFINS><vCOFINS>${D.arred(it.v * o.cofins / 100, 2).toFixed(2)}</vCOFINS></COFINSAliq></COFINS>
        ${it.iva ? `<IBSCBS><CST>000</CST><cClassTrib>000001</cClassTrib><gIBSCBS><vBC>${it.iva.base}</vBC><gIBSUF><pIBSUF>${it.iva.pibs}</pIBSUF><vIBSUF>${it.iva.vibs}</vIBSUF></gIBSUF>
            <gIBSMun><pIBSMun>0.0000</pIBSMun><vIBSMun>0.00</vIBSMun></gIBSMun><vIBS>${it.iva.vibs}</vIBS><gCBS><pCBS>${it.iva.pcbs}</pCBS><vCBS>${it.iva.vcbs}</vCBS></gCBS></gIBSCBS></IBSCBS>` : ''}
        </imposto></det>`).join('');
    const vnf = o.itens.reduce((s, it) => s + it.v, 0).toFixed(2);
    const dups = (o.dups || []).map((d, i) => `<dup><nDup>${String(i + 1).padStart(3, '0')}</nDup><dVenc>${d[0]}</dVenc><vDup>${d[1].toFixed(2)}</vDup></dup>`).join('');
    const refs = o.ref ? `<NFref><refNFe>${o.ref}</refNFe></NFref>` : '';
    return `<?xml version="1.0" encoding="UTF-8"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><NFe><infNFe Id="NFe${o.chave}" versao="4.00">
        <ide><cUF>31</cUF><natOp>VENDA</natOp><mod>55</mod><serie>1</serie><nNF>${o.numero}</nNF><dhEmi>${o.data}T10:00:00-03:00</dhEmi><tpNF>1</tpNF><finNFe>${o.fin || 1}</finNFe>${refs}</ide>
        <emit><CNPJ>${o.emit.doc}</CNPJ><xNome>${o.emit.nome}</xNome><xFant>${o.emit.fant}</xFant><enderEmit>${o.emit.end}</enderEmit><IE>ISENTO</IE><CRT>3</CRT></emit>
        <dest><CNPJ>${o.dest.doc}</CNPJ><xNome>${o.dest.nome}</xNome><enderDest>${o.dest.end}</enderDest><indIEDest>2</indIEDest></dest>
        ${itens}<total><ICMSTot><vBC>${vnf}</vBC><vICMS>${(vnf * 0.18).toFixed(2)}</vICMS><vProd>${vnf}</vProd><vFrete>0.00</vFrete><vSeg>0.00</vSeg><vDesc>0.00</vDesc><vIPI>0.00</vIPI><vOutro>0.00</vOutro><vNF>${vnf}</vNF></ICMSTot></total>
        <transp><modFrete>0</modFrete></transp>${dups ? `<cobr>${dups}</cobr>` : ''}</infNFe><Signature><SignatureValue>AAAA&amp;BBBB</SignatureValue></Signature></NFe>
        <protNFe><infProt><cStat>100</cStat><chNFe>${o.chave}</chNFe></infProt></protNFe></nfeProc>`;
}
function compra(numero, data, dups, empresa) {
    return { modelo: 'nfe', direcao: 'entrada', situacao: 'autorizada', numero, xml: xmlNFe({ numero, data, cfop: 5102, pis: 0.65, cofins: 3,
        chave: chaveNfe('31', '2611', FORN, 1, numero), emit: P_FORN, dest: P_EMP(empresa || EMP), itens: [{ q: 10, vun: '100.0000000000', v: 1000 }], dups }) };
}
function venda(numero, data, dups, empresa, pis, cofins, iva) {
    return { modelo: 'nfe', direcao: 'saida', situacao: 'autorizada', numero, xml: xmlNFe({ numero, data, cfop: 5102, pis: pis || 0.65, cofins: cofins || 3,
        chave: chaveNfe('31', '2611', empresa || EMP, 1, numero), emit: P_EMP(empresa || EMP), dest: P_CLI, itens: [{ q: 4, vun: '375.0000000000', v: 1500, iva }], dups }) };
}

function xmlNfseAbrasf(o) {
    const pessoa = (tag, p) => `<${tag}><IdentificacaoPrestador><CpfCnpj><Cnpj>${p.doc}</Cnpj></CpfCnpj></IdentificacaoPrestador><RazaoSocial>${p.nome}</RazaoSocial>${p.fant ? `<NomeFantasia>${p.fant}</NomeFantasia>` : ''}
        <Endereco><Endereco>${p.lgr}</Endereco><Numero>${p.nro}</Numero><Bairro>CENTRO</Bairro><CodigoMunicipio>${BH}</CodigoMunicipio><Uf>MG</Uf><Cep>${p.cep}</Cep></Endereco></${tag}>`;
    const r = o.ret || {};
    return `<?xml version="1.0"?><CompNfse xmlns="http://www.abrasf.org.br/nfse.xsd"><Nfse><InfNfse><Numero>${o.numero}</Numero><DataEmissao>${o.data}T09:00:00</DataEmissao>
        <IdentificacaoRps><Numero>1</Numero><Serie>1</Serie><Tipo>1</Tipo></IdentificacaoRps><Competencia>${o.data}</Competencia>
        <Servico><Valores><ValorServicos>${o.valor.toFixed(2)}</ValorServicos><ValorPis>${r.pis || 0}</ValorPis><ValorCofins>${r.cofins || 0}</ValorCofins><ValorInss>${r.inss || 0}</ValorInss>
        <ValorIr>${r.ir || 0}</ValorIr><ValorCsll>${r.csll || 0}</ValorCsll><ValorIss>${(o.valor * 0.05).toFixed(2)}</ValorIss><Aliquota>5.00</Aliquota><BaseCalculo>${o.valor.toFixed(2)}</BaseCalculo></Valores>
        <IssRetido>${r.iss ? 1 : 2}</IssRetido><ItemListaServico>17.01</ItemListaServico><Discriminacao>SERVICO TESTE</Discriminacao><CodigoMunicipio>${BH}</CodigoMunicipio></Servico>
        ${pessoa('PrestadorServico', o.prest)}${pessoa('TomadorServico', o.toma).replace(/IdentificacaoPrestador/g, 'IdentificacaoTomador')}</InfNfse></Nfse></CompNfse>`;
}
const A_CLI = { doc: CLI, nome: 'CLIENTE TESTE SACRAMENTO ERP LTDA', lgr: 'AVENIDA DOS TESTES', nro: 200, cep: '30120000' };
const A_EMP = { doc: EMP, nome: 'EMPRESA TESTE SACRAMENTO ERP', lgr: 'RUA DA EMPRESA', nro: 1, cep: '30140000' };
const A_PREST = { doc: PREST, nome: 'PRESTADOR TESTE SACRAMENTO ERP LTDA', fant: 'PRESTADOR TESTE', lgr: 'RUA DOS SERVICOS', nro: 300, cep: '30130000' };

function xmlNfseNacional(o) {
    return `<?xml version="1.0" encoding="UTF-8"?><NFSe xmlns="http://www.sped.fazenda.gov.br/nfse" versao="1.00"><infNFSe Id="NFS${o.chave}">
        <xLocEmi>BELO HORIZONTE</xLocEmi><nNFSe>${o.numero}</nNFSe><dhProc>${o.data}T10:00:00-03:00</dhProc>
        <emit><CNPJ>${EMP}</CNPJ><xNome>EMPRESA TESTE SACRAMENTO ERP</xNome><enderNac><xLgr>RUA DA EMPRESA</xLgr><nro>1</nro><xBairro>CENTRO</xBairro><cMun>${BH}</cMun><UF>MG</UF><CEP>30140000</CEP></enderNac></emit>
        <valores><vBC>${o.valor.toFixed(2)}</vBC><pAliqAplic>5.00</pAliqAplic><vISSQN>${(o.valor * 0.05).toFixed(2)}</vISSQN><vLiq>${o.valor.toFixed(2)}</vLiq></valores>
        <DPS versao="1.00"><infDPS Id="DPS1"><tpAmb>1</tpAmb><dhEmi>${o.data}T09:59:00-03:00</dhEmi><serie>1</serie><nDPS>${o.numero}</nDPS><dCompet>${o.data}</dCompet>
        <prest><CNPJ>${EMP}</CNPJ></prest><toma><CNPJ>${CLI}</CNPJ><xNome>CLIENTE TESTE SACRAMENTO ERP LTDA</xNome><end><endNac><cMun>${BH}</cMun><CEP>30120000</CEP></endNac>
        <xLgr>AVENIDA DOS TESTES</xLgr><nro>200</nro><xBairro>CENTRO</xBairro></end></toma>
        <serv><locPrest><cLocPrestacao>${BH}</cLocPrestacao></locPrest><cServ><cTribNac>170101</cTribNac><xDescServ>SERVICO TESTE</xDescServ></cServ></serv>
        <valores><vServPrest><vServ>${o.valor.toFixed(2)}</vServ></vServPrest><trib><tribMun><tribISSQN>1</tribISSQN><tpRetISSQN>1</tpRetISSQN></tribMun></trib></valores>
        </infDPS></DPS></infNFSe></NFSe>`;
}

// Escritório que já configurou IBS e CBS nos acumuladores (padrão é não enviar).
const DEPARA_IVA_CFG = { ibs_cbs: 'S' };
const DEPARA = {
    acumulador: { 'entrada:1102': 100, 'saida:5102': 200, servico: 300, servico_tomado: 179, 'devolucao:1202': 112 },
    config: { reinf_tipo_servico: '100000001', natureza_rendimento: '15003' }
};
const DEPARA_IVA = Object.assign({}, DEPARA, { config: Object.assign({}, DEPARA.config, DEPARA_IVA_CFG) });

test('NF-e de compra e de venda geram teste-notas.txt (cadastros, notas, impostos, itens e parcelas)', () => {
    const r = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, parceiros: PARCEIROS,
        notas: [compra(1001, '2026-11-05', [['2026-12-05', 1000]]), venda(2001, '2026-11-10', [['2026-12-10', 1500]])] });
    assert.deepEqual(r.erros, []);
    assert.deepEqual(r.pendencias, []);
    assert.deepEqual(r.validacao.erros, []);
    assert.equal(r.texto, ler('teste-notas.txt'));
    assert.equal(r.ok, true);
});

test('Lucro Real: vigência 0115, crédito na compra (CST 50) e débito na venda geram teste-notas-real.txt', () => {
    const dp = { acumulador: DEPARA.acumulador, config: { regime: 'real', vigencia_pis_cofins: 'S', credito_pis_cofins: 'S' } };
    const r = D.montarExportacao({ empresaCnpj: EMP_REAL, depara: dp, parceiros: PARCEIROS, notas: [
        compra(1001, '2026-11-05', [['2026-11-20', 500], ['2026-12-20', 500]], EMP_REAL),
        venda(2001, '2026-11-10', [['2026-11-25', 750], ['2026-12-25', 750]], EMP_REAL, 1.65, 7.6)] });
    assert.deepEqual(r.validacao.erros, []);
    assert.equal(r.texto, ler('teste-notas-real.txt'));
});

test('venda com IBS/CBS por item gera os campos 111–118 do 2030 como no teste da 9900', () => {
    const r = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA_IVA, parceiros: PARCEIROS, opcoes: { cadastros: false },
        notas: [venda(2101, '2026-11-12', [], EMP, 0.65, 3, { base: '1175.25', pibs: '0.1000', vibs: '1.18', pcbs: '0.9000', vcbs: '10.58' })] });
    const esperado = linhas(ler('teste-ibscbs-9900.txt')).slice(4);   // 2000, 2020 x3, 2030
    assert.deepEqual(linhas(r.texto).slice(1), esperado);
});

test('NFS-e ABRASF (espécie 39) e Padrão Nacional (espécie 46 com chave de 50 dígitos) geram teste-servicos.txt', () => {
    const chave = '31062001211222333000181000000000300226110000210145';
    const r = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, parceiros: PARCEIROS, notas: [
        { modelo: 'nfse', direcao: 'saida', xml: xmlNfseAbrasf({ numero: 3001, data: '2026-11-15', valor: 2000, prest: A_EMP, toma: A_CLI }) },
        { modelo: 'nfse', direcao: 'saida', xml: xmlNfseNacional({ numero: 3002, data: '2026-11-20', valor: 1000, chave }) }] });
    assert.deepEqual(r.validacao.erros, []);
    assert.equal(r.texto, ler('teste-servicos.txt'));
});

test('NFS-e tomada com IRRF, CRF, ISS e INSS retidos gera o 1000/1020 aceito (teste-inss-9900, nota 706)', () => {
    const r = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, notas: [{ modelo: 'nfse', direcao: 'entrada',
        xml: xmlNfseAbrasf({ numero: 706, data: '2026-11-17', valor: 5000, prest: A_PREST, toma: A_EMP, ret: { ir: 75, pis: 32.5, cofins: 150, csll: 50, inss: 550, iss: true } }) }] });
    assert.deepEqual(r.pendencias, []);
    assert.deepEqual(r.validacao.erros, []);
    const ex = linhas(ler('teste-inss-9900.txt'));
    const i706 = ex.findIndex((l) => l.startsWith('|1000|39|55666777000181||179|1933||706|'));
    assert.deepEqual(linhas(r.texto), ex.slice(0, 2).concat(ex.slice(i706, i706 + 5)));
});

test('falta de de-para (acumulador, Reinf) vira pendência e bloqueia a entrega', () => {
    const r = D.montarExportacao({ empresaCnpj: EMP, depara: {}, notas: [{ modelo: 'nfse', direcao: 'entrada',
        xml: xmlNfseAbrasf({ numero: 707, data: '2026-11-17', valor: 5000, prest: A_PREST, toma: A_EMP, ret: { inss: 550 } }) }] });
    assert.equal(r.ok, false);
    const chaves = r.pendencias.map((p) => p.tipo + ':' + p.chave).sort();
    assert.deepEqual(chaves, ['acumulador:servico_tomado', 'config:reinf_tipo_servico']);
});

test('NF-e cancelada sai só com o cabeçalho e situação 02 (teste-entrada-cancelada)', () => {
    const n = compra(1010, '2026-11-21', []);
    n.xml = n.xml.replace(/<vUnCom>100.0000000000/, '<vUnCom>80.0000000000').replace(/1000\.00/g, '800.00').replace(/180\.00/g, '144.00')
        .replace(chaveNfe('31', '2611', FORN, 1, 1001), chaveNfe('31', '2611', FORN, 1, 1010));
    n.situacao = 'cancelada';
    const r = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, opcoes: { cadastros: false }, notas: [n] });
    assert.deepEqual(linhas(r.texto), linhas(ler('teste-entrada-cancelada.txt')));
});

test('devolução de venda: CST, alíquotas, nota devolvida e 1081 como em teste-devolucao2-9900', () => {
    const chOrig = chaveNfe('31', '2611', EMP, 1, 2001);
    const dev = { modelo: 'nfe', direcao: 'entrada', situacao: 'autorizada', xml: xmlNFe({ numero: 505, data: '2026-11-14', cfop: 5202, pis: 0.65, cofins: 3,
        chave: chaveNfe('31', '2611', CLI, 1, 505), emit: P_CLI, dest: P_EMP(EMP), itens: [{ q: 1, vun: '375.0000000000', v: 375 }], fin: 4, ref: chOrig }) };
    const r = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, notas: [dev], notasReferencia: [{ chave: chOrig, data_emissao: '2026-11-10' }] });
    assert.deepEqual(r.validacao.erros, []);
    const gerado = linhas(r.texto).filter((l) => !/^\|01[06]0\|/.test(l));   // o exemplo não traz o 0100/0160
    assert.deepEqual(gerado, linhas(ler('teste-devolucao2-9900.txt')));
});

test('lançamentos contábeis e plano de contas do ERP geram teste-6000-6100.txt', () => {
    const plano = [[1, '1', false, 'ATIVO'], [2, '1.1', false, 'ATIVO CIRCULANTE'], [3, '1.1.01', false, 'DISPONIVEL'], [4, '1.1.01.01', false, 'CAIXA E BANCOS'],
        [5, '1.1.01.01.001', true, 'CAIXA GERAL'], [6, '1.1.01.01.002', true, 'BANCO TESTE'], [20, '3', false, 'RECEITAS'], [21, '3.1', false, 'RECEITA OPERACIONAL'],
        [22, '3.1.01', false, 'RECEITA DE SERVICOS'], [23, '3.1.01.01', false, 'SERVICOS PRESTADOS'], [24, '3.1.01.01.001', true, 'RECEITA DE SERVICOS TESTE']]
        .map(([red, cod, an, desc]) => ({ id: 1000 + red, reduzido: red, codigo: cod, analitica: an, descricao: desc, ativa: true, criado_em: '2026-01-01T12:00:00Z' }));
    const lotes = [
        { id: 1, data: '2026-11-03', historico: 'LOTE X', origem: 'fin:receber:9', partidas: [{ conta_id: 1005, tipo: 'D', valor: '5571.24' }, { conta_id: 1024, tipo: 'C', valor: '5571.24' }] },
        { id: 2, data: '2026-11-04', historico: 'TESTE SACRAMENTO ERP', origem: 'manual', partidas: [{ conta_id: 1006, tipo: 'D', valor: 300, complemento: 'LOTE D DEBITO' },
            { conta_id: 1005, tipo: 'C', valor: 100, complemento: 'CREDITO 1' }, { conta_id: 1024, tipo: 'C', valor: 200, complemento: 'CREDITO 2' }] }];
    const r = D.montarExportacao({ empresaCnpj: EMP, contas: plano, lotes, opcoes: { plano: true, historicos: true },
        depara: { historico: { fin: 1 }, rotulos: { 'historico|fin': 'RECEBIMENTO TESTE SACRAMENTO ERP' } } });
    assert.deepEqual(r.pendencias, []);
    assert.equal(r.texto, ler('teste-6000-6100.txt'));
});

test('lançamento com conta sem de-para (e sem o plano no arquivo) vira pendência', () => {
    const r = D.montarExportacao({ empresaCnpj: EMP, contas: [{ id: 1, codigo: '1.1.01.01.001', reduzido: 5, analitica: true, descricao: 'CAIXA' },
        { id: 2, codigo: '3.1.01.01.001', reduzido: 24, analitica: true, descricao: 'RECEITA' }],
    lotes: [{ id: 1, data: '2026-11-03', historico: 'X', partidas: [{ conta_id: 1, tipo: 'D', valor: 10 }, { conta_id: 2, tipo: 'C', valor: 10 }] }],
    depara: { conta: { '1.1.01.01.001': 55 } } });
    assert.deepEqual(r.pendencias.map((p) => p.chave), ['3.1.01.01.001']);
    assert.equal(r.ok, false);
    assert.match(linhas(r.texto)[2], /^\|6100\|03\/11\/2026\|55\|\|10,00\|/);
});

test('baixas: título pago/recebido casa com a parcela da nota e gera 5100/5200 (teste-baixas)', () => {
    const notas = [compra(1002, '2026-11-05', [['2026-11-20', 500], ['2026-12-20', 500]]), venda(2002, '2026-11-10', [['2026-11-25', 750], ['2026-12-25', 750]])];
    const titulos = [
        { id: 'p1', tipo: 'pagar', cnpj: '33.444.555/0001-81', vencimento: '2026-11-20', data_pagamento: '2026-11-20', valor: 500, descricao: 'NF 1002 1/2' },
        { id: 'r1', tipo: 'receber', cnpj: CLI, vencimento: '2026-11-25', data_pagamento: '2026-11-26', valor: 750, juros: 5, descricao: 'NF 2002 1/2' },
        { id: 'r9', tipo: 'receber', cnpj: CLI, vencimento: '2026-11-25', data_pagamento: '2026-11-26', valor: 123.45, descricao: 'SEM NOTA' }];
    const r = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, notas, titulos, opcoes: { cadastros: false } });
    const baixas = linhas(r.texto).filter((l) => /^\|5[12]00\|/.test(l));
    // O histórico do exemplo tinha o sufixo "TESTE SACRAMENTO ERP"; os demais campos têm de ser iguais.
    const semHist = (l) => l.split('|').map((v, i) => (/PAGAMENTO|RECEBIMENTO/.test(v) ? '' : v)).join('|');
    assert.deepEqual(baixas.map(semHist), linhas(ler('teste-baixas.txt')).slice(1).map(semHist));
    assert.deepEqual(r.titulosPendentes.map((p) => p.titulo.id), ['r9']);
    assert.match(r.titulosPendentes[0].motivo, /não bate com nenhuma parcela/);
    assert.deepEqual(r.vinculos.map((v) => [v.titulo.id, v.nota, v.parcela, v.baixa]), [['p1', 'NF-e 1002', '1002-1', true], ['r1', 'NF-e 2002', '2002-1', true]]);
    assert.deepEqual(r.validacao.erros, []);
});

test('leitor de XML: entidades, CDATA, comentários e prefixo de namespace', () => {
    const x = D.lerXml('<?xml version="1.0"?><!-- c --><ns:a x="1&amp;2"><b>t&lt;1&#233;</b><c><![CDATA[<z>]]></c><d/></ns:a>');
    const a = x.filhos[0];
    assert.equal(a.nome, 'a');
    assert.equal(a.attrs.x, '1&2');
    assert.equal(a.filhos[0].texto, 't<1é');
    assert.equal(a.filhos[1].texto, '<z>');
    assert.equal(a.filhos[2].nome, 'd');
});

test('código de produto com mais de 14 caracteres vira um código estável de 14', () => {
    const c1 = D.codigoProduto('PRODUTO-COM-CODIGO-MUITO-LONGO-123', FORN);
    assert.equal(c1.length <= 14, true);
    assert.equal(c1, D.codigoProduto('PRODUTO-COM-CODIGO-MUITO-LONGO-123', FORN));
    assert.notEqual(c1, D.codigoProduto('PRODUTO-COM-CODIGO-MUITO-LONGO-124', FORN));
    assert.equal(D.codigoProduto('ABC 123'), 'ABC123');
});

test('filial informada no tipo "filial" do de-para vai no campo 9 do 6100', () => {
    const contas = [{ id: 1, codigo: '1.1.01.01.001', reduzido: 5, analitica: true, descricao: 'CAIXA' }, { id: 2, codigo: '3.1.01.01.001', reduzido: 24, analitica: true, descricao: 'RECEITA' }];
    const lotes = [{ id: 1, data: '2026-11-03', historico: 'X', partidas: [{ conta_id: 1, tipo: 'D', valor: 10 }, { conta_id: 2, tipo: 'C', valor: 10 }] }];
    for (const dp of [{ filial: { filial: '2' } }, { config: { filial: '2' } }]) {
        const r = D.montarExportacao({ empresaCnpj: EMP, contas, lotes, opcoes: { usarReduzidoErp: true }, depara: dp });
        assert.match(linhas(r.texto)[2], /^\|6100\|03\/11\/2026\|5\|24\|10,00\|\|X\|\|2\|\|$/);
    }
});

test('NF-e de venda cancelada sai só com o 2000, situação 02 e PIS/COFINS da nota (teste-devolucao, nota 2010)', () => {
    const n = { modelo: 'nfe', direcao: 'saida', situacao: 'cancelada', xml: xmlNFe({ numero: 2010, data: '2026-11-12', cfop: 5102, pis: 0.65, cofins: 3,
        chave: chaveNfe('31', '2611', EMP, 1, 2010), emit: P_EMP(EMP), dest: P_CLI, itens: [{ q: 1, vun: '300.0000000000', v: 300 }] }) };
    const r = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, opcoes: { cadastros: false }, notas: [n] });
    assert.deepEqual(r.validacao.erros, []);
    const ex = linhas(ler('teste-devolucao.txt'));
    assert.deepEqual(linhas(r.texto), [ex[0], ex.find((l) => l.startsWith('|2000|'))]);
});

test('devolução de venda no Lucro Real: CST 50, PIS 17 e COFINS 19 como em teste-devolucao-real (nota 501)', () => {
    const chOrig = chaveNfe('31', '2611', EMP_REAL, 1, 2001);
    const dev = { modelo: 'nfe', direcao: 'entrada', situacao: 'autorizada', xml: xmlNFe({ numero: 501, data: '2026-11-14', cfop: 5202, pis: 0.65, cofins: 3,
        chave: chaveNfe('31', '2611', CLI, 1, 501), emit: P_CLI, dest: P_EMP(EMP_REAL), itens: [{ q: 1, vun: '375.0000000000', v: 375 }], fin: 4, ref: chOrig }) };
    const dp = { acumulador: DEPARA.acumulador, config: { regime: 'real', cst_pis_cofins_devolucao: '50' } };
    const r = D.montarExportacao({ empresaCnpj: EMP_REAL, depara: dp, notas: [dev], notasReferencia: [{ chave: chOrig, data_emissao: '2026-11-10' }] });
    assert.deepEqual(r.pendencias, []);
    assert.deepEqual(r.validacao.erros, []);
    const gerado = linhas(r.texto).filter((l) => !/^\|01[06]0\|/.test(l));
    assert.deepEqual(gerado, linhas(ler('teste-devolucao-real.txt')).slice(0, 8));
});

test('Lucro Presumido com vigência de PIS/COFINS: grupo, produto e 0115 cumulativo como em teste-produto-9900', () => {
    const dp = { acumulador: DEPARA.acumulador, config: { vigencia_pis_cofins: 'S' } };
    const r = D.montarExportacao({ empresaCnpj: EMP, depara: dp, notas: [compra(1001, '2026-11-05', [])] });
    const cad = linhas(r.texto).filter((l) => /^\|01(00|15|60)\|/.test(l));
    assert.deepEqual(cad, linhas(ler('teste-produto-9900.txt')).slice(1));
});

test('IBS/CBS na compra (1030 campos 104–111) e na NFS-e prestada (3100/3110) geram teste-ibscbs2-9900', () => {
    const iva = { base: '820.00', pibs: '0.1000', vibs: '0.82', pcbs: '0.9000', vcbs: '7.38' };
    const comp = { modelo: 'nfe', direcao: 'entrada', situacao: 'autorizada', xml: xmlNFe({ numero: 1101, data: '2026-11-08', cfop: 5102, pis: 0.65, cofins: 3,
        chave: chaveNfe('31', '2611', FORN, 1, 1101), emit: P_FORN, dest: P_EMP(EMP), itens: [{ q: 10, vun: '100.0000000000', v: 1000, iva }] }) };
    const gIva = '<IBSCBS><CST>000</CST><cClassTrib>000001</cClassTrib><gIBSCBS><vBC>1900.00</vBC><gIBSUF><pIBSUF>0.1000</pIBSUF><vIBSUF>1.90</vIBSUF></gIBSUF>' +
        '<gIBSMun><pIBSMun>0.0000</pIBSMun><vIBSMun>0.00</vIBSMun></gIBSMun><vIBS>1.90</vIBS><gCBS><pCBS>0.9000</pCBS><vCBS>17.10</vCBS></gCBS></gIBSCBS></IBSCBS>';
    const serv = { modelo: 'nfse', direcao: 'saida', xml: xmlNfseAbrasf({ numero: 3101, data: '2026-11-22', valor: 2000, prest: A_EMP, toma: A_CLI }).replace('</InfNfse>', gIva + '</InfNfse>') };
    const r = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA_IVA, opcoes: { cadastros: false }, notas: [comp, serv] });
    assert.deepEqual(r.pendencias, []);
    assert.deepEqual(r.validacao.erros, []);
    assert.equal(r.texto, ler('teste-ibscbs2-9900.txt'));
});

test('NFS-e com retenções e parcelas: fato gerador E (3003) e P (3004) geram o 3020 e o 3500 de teste-servicos-retencoes', () => {
    const dp = { acumulador: { servico: 303 }, config: { reinf_tipo_servico: '100000001' } };
    const ret = (v) => ({ ir: v * 0.015, pis: v * 0.0065, cofins: v * 0.03, csll: v * 0.01, inss: v * 0.11, iss: true });
    const n3003 = { modelo: 'nfse', direcao: 'saida', parcelas: [{ vencimento: '2026-12-16', valor: 5000 }, { vencimento: '2027-01-16', valor: 5000 }],
        xml: xmlNfseAbrasf({ numero: 3003, data: '2026-11-16', valor: 10000, prest: A_EMP, toma: A_CLI, ret: ret(10000) }) };
    const n3004 = { modelo: 'nfse', direcao: 'saida', parcelas: [{ vencimento: '2026-12-18', valor: 2000 }, { vencimento: '2027-01-18', valor: 2000 }],
        xml: xmlNfseAbrasf({ numero: 3004, data: '2026-11-18', valor: 4000, prest: A_EMP, toma: A_CLI, ret: ret(4000) }) };
    const ex = linhas(ler('teste-servicos-retencoes.txt'));
    const i3004 = ex.findIndex((l) => l.startsWith('|3000|') && l.includes('|3004|'));

    let r = D.montarExportacao({ empresaCnpj: EMP, depara: dp, parceiros: PARCEIROS, notas: [n3003] });
    assert.deepEqual(r.pendencias, []);
    assert.deepEqual(r.validacao.erros, []);
    assert.deepEqual(linhas(r.texto), ex.slice(0, i3004));

    // Fato gerador P: a ordem dos 3020 no arquivo de teste era outra (a ordem não importa ao importador).
    r = D.montarExportacao({ empresaCnpj: EMP, depara: { acumulador: dp.acumulador, config: Object.assign({ fato_gerador: 'P' }, dp.config) },
        opcoes: { cadastros: false }, notas: [n3004] });
    assert.deepEqual(r.validacao.erros, []);
    const g = linhas(r.texto).slice(1), e = ex.slice(i3004);
    assert.equal(g[0], e[0]);
    assert.deepEqual(g.filter((l) => l.startsWith('|3020|')).sort(), e.filter((l) => l.startsWith('|3020|')).sort());
    assert.deepEqual(g.filter((l) => l.startsWith('|3500|')), e.filter((l) => l.startsWith('|3500|')));
});

test('parcelas da NFS-e que não fecham com o valor da nota ficam de fora, com aviso', () => {
    const r = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, opcoes: { cadastros: false }, notas: [{ modelo: 'nfse', direcao: 'saida',
        parcelas: [{ vencimento: '2026-12-15', valor: 1500 }], xml: xmlNfseAbrasf({ numero: 3001, data: '2026-11-15', valor: 2000, prest: A_EMP, toma: A_CLI }) }] });
    assert.equal(linhas(r.texto).some((l) => l.startsWith('|3500|')), false);
    assert.ok(r.avisos.some((a) => /NFS-e 3001: as parcelas somam 1500,00 e a nota 2000,00/.test(a)));
});

test('recebimento de NFS-e: 5300 com subsérie vazia e retenções da parcela (teste-servicos-baixa, nota 3004)', () => {
    const n3004 = { modelo: 'nfse', direcao: 'saida', parcelas: [{ vencimento: '2026-12-18', valor: 2000 }, { vencimento: '2027-01-18', valor: 2000 }],
        xml: xmlNfseAbrasf({ numero: 3004, data: '2026-11-18', valor: 4000, prest: A_EMP, toma: A_CLI, ret: { ir: 60, pis: 26, cofins: 120, csll: 40, inss: 440, iss: true } }) };
    const titulos = [{ id: 'r1', tipo: 'receber', cnpj: CLI, vencimento: '2026-12-18', data_pagamento: '2026-11-25', valor: 1877, descricao: 'NFS-e 3004 1/2' }];
    const r = D.montarExportacao({ empresaCnpj: EMP, depara: { acumulador: { servico: 303 }, config: { fato_gerador: 'P', reinf_tipo_servico: '100000001' } },
        opcoes: { cadastros: false }, notas: [n3004], titulos });
    assert.deepEqual(r.validacao.erros, []);
    assert.equal(r.resumo.baixas, 1);
    const semHist = (l) => l.split('|').map((v) => (/RECEBIMENTO/.test(v) ? '' : v)).join('|');
    assert.deepEqual(linhas(r.texto).filter((l) => l.startsWith('|5300|')).map(semHist), linhas(ler('teste-servicos-baixa.txt')).slice(1).map(semHist));
    assert.match(linhas(r.texto).find((l) => l.startsWith('|5300|')), /\|RECEBIMENTO NFS-E 3004 PARCELA 1\|3004-1\|$/);
});

test('lançamento contábil da NFS-e (3300) sai com as contas do de-para, como na nota 3005 de teste-tomados', () => {
    const nota = { modelo: 'nfse', direcao: 'saida', xml: xmlNfseAbrasf({ numero: 3005, data: '2026-11-19', valor: 1000, prest: A_EMP, toma: A_CLI }) };
    const dp = { acumulador: DEPARA.acumulador, config: { lanc_servico_debito: '5', lanc_servico_credito: '24' } };
    const r = D.montarExportacao({ empresaCnpj: EMP, depara: dp, opcoes: { cadastros: false }, notas: [nota] });
    assert.deepEqual(r.validacao.erros, []);
    const ex = linhas(ler('teste-tomados.txt'));
    const i = ex.findIndex((l) => l.startsWith('|3000|') && l.includes('|3005|'));
    const semTeste = (l) => l.replace(' TESTE SACRAMENTO ERP', '');
    assert.deepEqual(linhas(r.texto).slice(1), ex.slice(i, i + 3).map(semTeste));
    // Sem as duas contas no de-para, a nota sai sem o 3300 (o escritório contabiliza pelo acumulador).
    const r2 = D.montarExportacao({ empresaCnpj: EMP, depara: { acumulador: DEPARA.acumulador, config: { lanc_servico_debito: '5' } }, opcoes: { cadastros: false }, notas: [nota] });
    assert.equal(linhas(r2.texto).some((l) => l.startsWith('|3300|')), false);
    assert.deepEqual(r2.pendencias, []);
});

test('lançamento contábil da NF-e: 1300 na compra e 2300 na venda, antes das parcelas', () => {
    const dp = { acumulador: DEPARA.acumulador, config: { lanc_entrada_debito: '30', lanc_entrada_credito: '14', lanc_saida_debito: '40', lanc_saida_credito: '24', historico_padrao: '1' } };
    const r = D.montarExportacao({ empresaCnpj: EMP, depara: dp, parceiros: PARCEIROS, opcoes: { cadastros: false },
        notas: [compra(1001, '2026-11-05', [['2026-12-05', 1000]]), venda(2001, '2026-11-10', [['2026-12-10', 1500]])] });
    assert.deepEqual(r.validacao.erros, []);
    const ls = linhas(r.texto);
    const i13 = ls.findIndex((l) => l.startsWith('|1300|')), i23 = ls.findIndex((l) => l.startsWith('|2300|'));
    assert.equal(ls[i13], '|1300|05/11/2026|30|14|1000,00|1|COMPRA NF 1001|||');
    assert.equal(ls[i23], '|2300|10/11/2026|40|24|1500,00|1|VENDA NF 2001|||');
    assert.ok(ls[i13 + 1].startsWith('|1500|') && ls[i23 + 1].startsWith('|2500|'));
});

// ---------- Ligação dos títulos às notas (CNPJ + valor; número na descrição só para desempatar) ----------
const nfseSaida = (numero, data, valor, ret) => ({ modelo: 'nfse', direcao: 'saida', numero,
    xml: xmlNfseAbrasf({ numero, data, valor, prest: A_EMP, toma: A_CLI, ret }) });
const tituloR = (id, valor, vencimento, extra) => Object.assign({ id, tipo: 'receber', cnpj: CLI, valor, vencimento, descricao: '' }, extra || {});
const baixas = (r) => linhas(r.texto).filter((l) => /^\|5[123]00\|/.test(l));

test('títulos da NFS-e viram as parcelas 3500 (pelo bruto ou pelo líquido das retenções), como na nota 3003', () => {
    const dp = { acumulador: { servico: 303 }, config: { reinf_tipo_servico: '100000001' } };
    const ret = { ir: 150, pis: 65, cofins: 300, csll: 100, inss: 1100, iss: true };    // líquido = 10.000 − 2.215 = 7.785
    const ex = linhas(ler('teste-servicos-retencoes.txt')).filter((l) => l.startsWith('|3500|') && l.includes('3003-'));
    for (const v of [5000, 3892.5]) {
        const r = D.montarExportacao({ empresaCnpj: EMP, depara: dp, opcoes: { cadastros: false }, notas: [nfseSaida(3003, '2026-11-16', 10000, ret)],
            titulos: [tituloR('a', v, '2027-01-16'), tituloR('b', v, '2026-12-16')] });
        assert.deepEqual(r.validacao.erros, []);
        assert.deepEqual(linhas(r.texto).filter((l) => l.startsWith('|3500|')), ex, 'títulos de ' + v);
        assert.deepEqual(r.vinculos.map((x) => [x.titulo.id, x.parcela, x.baixa]), [['b', '3003-1', false], ['a', '3003-2', false]]);
        assert.deepEqual(r.titulosPendentes, []);
        assert.deepEqual(baixas(r), []);                                     // títulos não pagos: só ligam a parcela
    }
});

test('NFS-e recebida no período: parcela, 5300 com subsérie vazia e diferença de centavos como desconto', () => {
    const r = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, opcoes: { cadastros: false }, notas: [nfseSaida(3001, '2026-11-15', 2000)],
        titulos: [tituloR('t1', 1999.97, '2026-12-15', { data_pagamento: '2026-11-30', descricao: 'Serviço de novembro' })] });
    assert.deepEqual(r.validacao.erros, []);
    assert.ok(linhas(r.texto).includes('|3500|15/12/2026|2000,00||||||||||||||||||3001-1|'));
    assert.deepEqual(baixas(r), ['|5300|39|1||3001|15/12/2026|30/11/2026|2000,00|||0,03|||||||||||||RECEBIMENTO NFS-E 3001 PARCELA 1|3001-1|']);
    assert.equal(r.vinculos[0].diferenca, -0.03);
    assert.equal(r.vinculos[0].criterio, 'CNPJ e valor');
});

test('diferença acima da tolerância de centavos não liga: o título fica pendente e fora do arquivo', () => {
    const r = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, opcoes: { cadastros: false }, notas: [nfseSaida(3001, '2026-11-15', 2000)],
        titulos: [tituloR('t1', 1999.90, '2026-12-15', { data_pagamento: '2026-11-30' })] });
    assert.deepEqual(r.vinculos, []);
    assert.deepEqual(r.titulosPendentes.map((p) => [p.titulo.id, p.candidatos]), [['t1', ['NFS-e 3001']]]);
    assert.deepEqual(baixas(r), []);
    assert.equal(linhas(r.texto).some((l) => l.startsWith('|3500|')), false);
});

test('duas NFS-e iguais do mesmo cliente: o número na descrição desempata; sem ele (ou citando as duas), fica pendente', () => {
    const notas = [nfseSaida(3001, '2026-11-05', 2000), nfseSaida(3002, '2026-11-20', 2000)];
    const r = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, opcoes: { cadastros: false }, notas, titulos: [
        tituloR('cita', 2000, '2026-12-20', { data_pagamento: '2026-11-28', descricao: 'NFS-e nº 3002 - manutenção' }),
        tituloR('nada', 2000, '2026-12-05', { data_pagamento: '2026-11-28', descricao: 'Contrato de manutenção' }),
        tituloR('duas', 2000, '2026-12-05', { data_pagamento: '2026-11-28', descricao: 'NF 3001 e 3002' })] });
    assert.deepEqual(r.vinculos.map((v) => [v.titulo.id, v.nota, v.criterio]), [['cita', 'NFS-e 3002', 'CNPJ e valor; desempate pelo número na descrição']]);
    assert.deepEqual(r.titulosPendentes.map((p) => [p.titulo.id, p.candidatos]), [['nada', ['NFS-e 3001', 'NFS-e 3002']], ['duas', ['NFS-e 3001', 'NFS-e 3002']]]);
    assert.match(r.titulosPendentes[0].motivo, /não cita o número/);
    assert.deepEqual(baixas(r).map((l) => l.split('|')[5]), ['3002']);
    // "30021" não é o número 3002
    const r2 = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, opcoes: { cadastros: false }, notas,
        titulos: [tituloR('x', 2000, '2026-12-05', { data_pagamento: '2026-11-28', descricao: 'pedido 30021' })] });
    assert.deepEqual(r2.vinculos, []);
});

test('títulos que não fecham com o valor da NFS-e ficam pendentes; o que cita o número desempata', () => {
    const notas = [nfseSaida(3001, '2026-11-15', 2000)];
    const t = (id, desc) => tituloR(id, 2000, '2026-12-15', { data_pagamento: '2026-11-30', descricao: desc });
    let r = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, opcoes: { cadastros: false }, notas, titulos: [t('a', 'mensalidade'), t('b', 'mensalidade')] });
    assert.deepEqual(r.vinculos, []);
    assert.deepEqual(r.titulosPendentes.map((p) => p.titulo.id), ['a', 'b']);
    assert.match(r.titulosPendentes[0].motivo, /somam 4000,00, e a nota vale 2000,00/);
    assert.deepEqual(baixas(r), []);
    r = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, opcoes: { cadastros: false }, notas, titulos: [t('a', 'mensalidade'), t('b', 'NFS-e 3001')] });
    assert.deepEqual(r.vinculos.map((v) => v.titulo.id), ['b']);
    assert.deepEqual(r.titulosPendentes.map((p) => p.titulo.id), ['a']);
    assert.equal(baixas(r).length, 1);
});

test('NF-e com parcelas de mesmo valor: vencimento igual escolhe a parcela; sem ele, ou com dois títulos na mesma parcela, fica pendente', () => {
    const notas = [venda(2002, '2026-11-10', [['2026-11-25', 750], ['2026-12-25', 750]])];
    const t = (id, venc) => tituloR(id, 750, venc, { data_pagamento: '2026-11-26' });
    let r = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, opcoes: { cadastros: false }, notas, titulos: [t('a', '2026-11-30')] });
    assert.deepEqual(r.vinculos, []);
    assert.match(r.titulosPendentes[0].motivo, /Mais de um título ou parcela possível na NF-e 2002/);
    r = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, opcoes: { cadastros: false }, notas, titulos: [t('a', '2026-11-25'), t('b', '2026-11-25')] });
    assert.deepEqual(r.vinculos, []);
    assert.deepEqual(r.titulosPendentes.map((p) => p.titulo.id), ['a', 'b']);
    assert.deepEqual(baixas(r), []);
    r = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, opcoes: { cadastros: false }, notas, titulos: [t('a', '2026-12-25'), t('b', '2026-11-25')] });
    assert.deepEqual(r.vinculos.map((v) => [v.titulo.id, v.parcela]), [['a', '2002-2'], ['b', '2002-1']]);
});

test('recebimento de NFS-e de mês anterior (nota de referência): 5300 no arquivo, sem repetir a nota', () => {
    const ref = nfseSaida(3001, '2026-10-15', 2000);
    const r = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, opcoes: { cadastros: false }, notas: [], notasReferencia: [ref],
        titulos: [tituloR('t1', 2000, '2026-11-15', { data_pagamento: '2026-11-16' })] });
    assert.deepEqual(linhas(r.texto).map((l) => l.split('|')[1]), ['0000', '5300']);
    assert.equal(r.vinculos[0].notaNoArquivo, false);
    assert.deepEqual(r.pendencias, []);
});

test('NFS-e com ISS retido recebida pelo líquido: liga a parcela, mas a baixa fica pendente (forma não testada no sistema contábil)', () => {
    const r = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, opcoes: { cadastros: false }, notas: [nfseSaida(3001, '2026-11-15', 2000, { iss: true })],
        titulos: [tituloR('t1', 1900, '2026-12-15', { data_pagamento: '2026-11-30' })] });
    assert.ok(linhas(r.texto).includes('|3500|15/12/2026|2000,00||||||||||||||||||3001-1|'));
    assert.deepEqual(baixas(r), []);
    assert.equal(r.vinculos[0].baixa, false);
    assert.match(r.titulosPendentes[0].motivo, /Faça a baixa à mão/);
});

test('título pago sem nota do mesmo CNPJ fica pendente; título em aberto sem nota é ignorado', () => {
    const r = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, opcoes: { cadastros: false }, notas: [], titulos: [
        { id: 'p', tipo: 'receber', cnpj: '12345678000195', valor: 10, vencimento: '2026-11-10', data_pagamento: '2026-11-10' },
        { id: 'q', tipo: 'receber', cnpj: '12345678000195', valor: 10, vencimento: '2026-12-10' }] });
    assert.deepEqual(r.titulosPendentes.map((p) => p.titulo.id), ['p']);
    assert.deepEqual(baixas(r), []);
});

test('venda à vista (NF-e sem duplicatas): título recebido liga como parcela única, que entra no arquivo com a baixa', () => {
    const notas = [venda(2050, '2026-11-12', [])];
    const titulos = [{ id: 'r1', tipo: 'receber', cnpj: CLI, vencimento: '2026-11-12', data_pagamento: '2026-11-12', valor: 0, descricao: 'Venda à vista' }];
    const pre = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, notas, opcoes: { cadastros: false } });
    assert.equal(linhas(pre.texto).filter((l) => /^\|2500\|/.test(l)).length, 0, 'sem título ligado, a nota à vista não ganha parcela');
    titulos[0].valor = 1500; // vNF da venda de teste (4 x 375,00)
    const r = D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, notas, titulos, opcoes: { cadastros: false } });
    assert.deepEqual(r.titulosPendentes, []);
    assert.equal(r.vinculos.length, 1);
    assert.match(r.vinculos[0].criterio, /parcela única/);
    assert.equal(r.vinculos[0].baixa, true);
    const ls = linhas(r.texto);
    assert.equal(ls.filter((l) => /^\|2500\|/.test(l)).length, 1);
    assert.equal(ls.filter((l) => /^\|5200\|/.test(l)).length, 1);
    assert.deepEqual(r.validacao.erros, []);
});

test('IBS/CBS ficam fora do arquivo quando o escritório ainda não configurou (padrão)', () => {
    const notas = [venda(2101, '2026-11-12', [], EMP, 0.65, 3, { base: '1175.25', pibs: '0.1000', vibs: '1.18', pcbs: '0.9000', vcbs: '10.58' })];
    const com = linhas(D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA_IVA, parceiros: PARCEIROS, opcoes: { cadastros: false }, notas }).texto);
    const sem = linhas(D.montarExportacao({ empresaCnpj: EMP, depara: DEPARA, parceiros: PARCEIROS, opcoes: { cadastros: false }, notas }).texto);
    const iva = (ls) => ls.filter((l) => /^\|2030\|/.test(l)).map((l) => l.split('|').slice(111, 119).join('|'));
    assert.ok(iva(com).some((x) => /1,18/.test(x)), 'com a opção S os valores vão');
    assert.ok(iva(sem).every((x) => !/\d/.test(x)), 'sem a opção, os campos de IBS/CBS ficam vazios');
});

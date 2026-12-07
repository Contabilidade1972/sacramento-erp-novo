// Eventos do eSocial (leiaute S-1.3): monta com dados FICTÍCIOS, assina com um certificado de teste
// gerado na hora e valida contra os XSD oficiais (pasta xsd). Precisa do openssl e do xmllint; sem eles, pula.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const cp = require('node:child_process');
const E = require('../../api/_esocial.js');

const XSD = path.join(__dirname, 'xsd');
const tem = (cmd) => { try { cp.execSync(cmd, { stdio: 'ignore' }); return true; } catch (e) { return false; } };
const pronto = tem('xmllint --version') && tem('openssl version');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'esocial-'));
let cred = null;
if (pronto) {
    cp.execSync(`openssl req -x509 -newkey rsa:2048 -nodes -keyout "${dir}/k.pem" -out "${dir}/c.pem" -days 1 -subj "/CN=TESTE"`, { stdio: 'ignore' });
    cred = { keyPem: fs.readFileSync(path.join(dir, 'k.pem'), 'utf8'), certPem: fs.readFileSync(path.join(dir, 'c.pem'), 'utf8') };
}
function valida(nome, r) {
    const arq = path.join(dir, nome + '-' + r.id + '.xml');
    fs.writeFileSync(arq, E.assinarEvento(r.xml, r.id, cred));
    try { cp.execSync(`xmllint --noout --schema "${path.join(XSD, nome + '.xsd')}" "${arq}"`, { stdio: 'pipe' }); }
    catch (e) { assert.fail(nome + ': ' + String(e.stderr || e.stdout)); }
}
const CNPJ = '11222333000181', T = E.TESTE_TRABALHADOR;
const opc = { skip: pronto ? false : 'sem xmllint/openssl' };

test('S-1000, S-1005, S-1020 e todas as rubricas do S-1010 passam no XSD', opc, () => {
    valida('evtInfoEmpregador', E.montarS1000({ cnpj: CNPJ, ambiente: 2, iniValid: '2025-07', classTrib: '01', indOptRegEletron: 0 }));
    valida('evtTabEstab', E.montarS1005({ cnpj: CNPJ, ambiente: 2, iniValid: '2025-07', cnaePrep: '7210000' }));
    valida('evtTabLotacao', E.montarS1020({ cnpj: CNPJ, ambiente: 2, iniValid: '2025-07', codLotacao: 'LOT01', tpLotacao: '01', fpas: '515', codTercs: '0000' }));
    E.RUBRICAS_BASE.forEach((r, i) => valida('evtTabRubrica', E.montarS1010({ cnpj: CNPJ, ambiente: 2, iniValid: '2025-07', seq: i + 1 }, r)));
});

test('S-2200, S-2300 e S-1200 passam no XSD', opc, () => {
    valida('evtAdmissao', E.montarS2200({ cnpj: CNPJ, ambiente: 2, trabalhador: T, vinculo: { matricula: 'TESTE001', dtAdm: '2026-12-16', cnpjSindicato: '00000000000191', cargo: 'ANALISTA', cbo: '252105', salario: 3000 } }));
    valida('evtTSVInicio', E.montarS2300({ cnpj: CNPJ, ambiente: 2, trabalhador: T, vinculo: { dtInicio: '2026-12-01', codCateg: '701' } }));
    valida('evtRemun', E.montarS1200({ cnpj: CNPJ, ambiente: 2, perApur: '2026-12', cpf: T.cpf, matricula: 'TESTE001', itens: [{ cod: 'SAL001', valor: 3000 }] }));
});

test('S-1210 (pagamento) passa no XSD e recusa data fora do período', opc, () => {
    valida('evtPgtos', E.montarS1210({ cnpj: CNPJ, ambiente: 2, perApur: '2027-01', cpf: T.cpf, pagamentos: [{ dtPgto: '2027-01-07', tpPgto: 1, perRef: '2026-12', ideDmDev: 'DM001', vrLiq: 2765.4 }] }));
    assert.throws(() => E.montarS1210({ cnpj: CNPJ, perApur: '2026-12', cpf: T.cpf, pagamentos: [{ dtPgto: '2027-01-07', perRef: '2026-12', ideDmDev: 'DM001', vrLiq: 1 }] }), /periodo de apuracao/);
});

test('S-1299 (fechamento) passa no XSD', opc, () => {
    const r = E.montarS1299({ cnpj: CNPJ, ambiente: 2, perApur: '2026-12', temRemun: true, temPgtos: true });
    valida('evtFechaEvPer', r);
    assert.match(r.xml, /<evtRemun>S<\/evtRemun><evtPgtos>S<\/evtPgtos><evtComProd>N/);
});

test('S-2299 (desligamento) passa no XSD para cada motivo do ERP', opc, () => {
    const verbas = [{ cod: 'SAL', valor: 2000 }, { cod: 'AVI', valor: 3000 }, { cod: '13P', valor: 3000 }, { cod: 'FVE', valor: 3000 }, { cod: 'FVT', valor: 1000 },
        { cod: 'FPR', valor: 1500 }, { cod: 'FPT', valor: 500 }, { cod: 'INS', valor: 180 }, { cod: 'IRS', valor: 0 }];
    Object.keys(E.MOTIVO_DESLIG).forEach((m, i) => {
        const r = E.montarS2299({ cnpj: CNPJ, ambiente: 2, seq: i + 1, cpf: T.cpf, matricula: 'TESTE001', motivo: m, dtDeslig: '2026-12-20',
            dtProjFimAPI: m === 'sem_justa' ? '2027-01-19' : '', indSimples: 1, verbas });
        valida('evtDeslig', r);
        assert.match(r.xml, new RegExp('<mtvDeslig>' + E.MOTIVO_DESLIG[m] + '</mtvDeslig>'));
    });
    // toda verba de rescisão usada no S-2299 tem rubrica no S-1010
    const cods = new Set(E.RUBRICAS_BASE.map((r) => r.cod));
    Object.values(E.RUBRICA_RESC).forEach((c) => assert.ok(cods.has(c), 'rubrica sem S-1010: ' + c));
});

test('incidências das rubricas seguem a lei (INSS/IRRF/FGTS)', () => {
    const r = Object.fromEntries(E.RUBRICAS_BASE.map((x) => [x.cod, x]));
    const inc = (c) => [r[c].cp, r[c].irrf, r[c].fgts].join('/');
    assert.equal(inc('SAL001'), '11/11/11');   // salário: base mensal nos três
    assert.equal(inc('RESSAL'), '11/11/11');   // saldo de salário
    assert.equal(inc('RES13P'), '12/12/12');   // 13º
    assert.equal(inc('RESAVI'), '00/79/21');
    assert.equal(inc('RES13A'), '12/12/21');   // 13º sobre o aviso: INSS (STJ Tema 1170), IR de 13º, FGTS do aviso   // aviso prévio indenizado: sem INSS, IR isento, FGTS rescisório
    ['RESFVE', 'RESFVT', 'RESFPR', 'RESFPT'].forEach((c) => assert.equal(inc(c), '00/79/00'));   // férias indenizadas
    assert.equal(inc('INSS01'), '31/41/00');   // desconto INSS mensal: contribuição descontada e dedução no IR
    assert.equal(inc('INSS13'), '32/42/00');
    assert.equal(inc('IRRF01'), '00/31/00');   // IRRF retido mensal
    assert.equal(inc('IRRF13'), '00/32/00');
    assert.equal(inc('SALFAM'), '51/79/00');   // salário-família
    assert.equal(inc('DSR001'), '11/11/11');   // DSR: mesma incidência do salário
    assert.equal(r.DSR001.nat, '1012');         // a natureza 1002 terminou em 30/04/2024; vigente é 1012 (DSR e feriado)
    assert.equal(inc('PENS01'), '00/51/00');   // pensão alimentícia: dedução do IRRF
});

test('jornada máxima da EC 141/2026: 44 h até 16/12/2026, 42 h desde 17/12/2026, 40 h desde 17/12/2027', () => {
    assert.equal(E.jornadaVigente('2026-12-16').horasSemana, 44);
    assert.equal(E.jornadaVigente('2026-12-17').horasSemana, 42);
    assert.equal(E.jornadaVigente('2027-12-16').horasSemana, 42);
    assert.equal(E.jornadaVigente('2027-12-17').horasSemana, 40);
    assert.equal(E.jornadaVigente('2027-12-17').divisor, 200);
});

test('folha real -> S-1200, S-1210 e S-1299 passam no XSD; toda linha do holerite tem rubrica no S-1010', opc, () => {
    const detalhe = [{ cod: '001', prov: 3000 }, { cod: 'HE50', prov: 230 }, { cod: 'DSR', prov: 70 }, { cod: 'SF', prov: 67.54 }, { cod: 'FALTA', desc_v: 100 },
        { cod: 'VT', desc_v: 180 }, { cod: 'INSS', desc_v: 260 }, { cod: 'IRRF', desc_v: 0 }, { cod: 'PENSAO', desc_v: 500 }];
    const r = E.eventosDaFolha({ cnpj: CNPJ, ambiente: 2, competencia: '2026-11', dataPagamento: '2026-12-05', codLotacao: 'LOT01',
        itens: [{ cpf: T.cpf, matricula: 'TESTE001', nome: 'Maria', liquido: 2327.54, detalhe }, { cpf: '', nome: 'Sem CPF', liquido: 100, detalhe }] });
    assert.deepEqual(r.eventos.map((e) => e.rubrica), ['S-1200', 'S-1210', 'S-1299', 'S-1299']);
    assert.match(r.avisos[0], /Sem CPF/);
    const nome = { 'S-1200': 'evtRemun', 'S-1210': 'evtPgtos', 'S-1299': 'evtFechaEvPer' };
    r.eventos.forEach((e) => valida(nome[e.rubrica], e));
    assert.match(r.eventos[0].xml, /<codRubr>DSR001<\/codRubr>/);
    assert.ok(!/<vrRubr>0\.00<\/vrRubr>/.test(r.eventos[0].xml), 'linha zerada não vai');
    const cods = new Set(E.RUBRICAS_BASE.map((x) => x.cod));
    Object.values(E.RUBRICA_FOLHA).forEach((c) => assert.ok(cods.has(c), 'rubrica sem S-1010: ' + c));
    assert.throws(() => E.eventosDaFolha({ cnpj: CNPJ, competencia: '2026-11', dataPagamento: '2026-10-30', itens: [] }), /antes da competencia/);
});

test('S-2299 montado de uma rescisão gravada no ERP (linhas do demonstrativo) passa no XSD', opc, () => {
    const resc = { cpf: T.cpf, nome: 'TESTE', data_desligamento: '2026-12-20', motivo: 'sem_justa', aviso: 'indenizado',
        dados: { res: { projecao: '2027-01-22', linhas: [
            { cod: 'SAL', prov: 2000, desc_v: 0 }, { cod: 'AVI', prov: 3300, desc_v: 0 }, { cod: '13P', prov: 2750, desc_v: 0 },
            { cod: '13A', prov: 250, desc_v: 0 }, { cod: 'FPR', prov: 3000, desc_v: 0 }, { cod: 'FPT', prov: 1000, desc_v: 0 },
            { cod: 'INS', prov: 0, desc_v: 160.5 }, { cod: 'IN13', prov: 0, desc_v: 240.1 }, { cod: 'VT', prov: 0, desc_v: 120 }, { cod: 'OUT', prov: 0, desc_v: 50 } ] } } };
    const r = E.eventoDaRescisao(resc, { matricula: 'M001' }, { cnpj: CNPJ, ambiente: 2, seq: 1, indSimples: 1 });
    valida('evtDeslig', r.evento);
    assert.deepEqual(r.avisos, []);
    assert.match(r.evento.xml, /<indPagtoAPI>S<\/indPagtoAPI><dtProjFimAPI>2027-01-22<\/dtProjFimAPI>/);
    assert.match(r.evento.xml, /<codRubr>RES13A<\/codRubr><ideTabRubr>TAB01<\/ideTabRubr><vrRubr>250.00/);
    assert.match(r.evento.xml, /<codRubr>VTR001<\/codRubr>/);
    // pedido de demissão com aviso não cumprido: desconto com rubrica própria (natureza 6901), sem aviso indenizado
    const p = E.eventoDaRescisao({ cpf: T.cpf, data_desligamento: '2026-12-20', motivo: 'pedido', dados: { res: { projecao: '2026-12-20',
        linhas: [{ cod: 'SAL', prov: 2000, desc_v: 0 }, { cod: 'AVD', prov: 0, desc_v: 3000 }] } } }, { matricula: 'M001' }, { cnpj: CNPJ, seq: 2 });
    valida('evtDeslig', p.evento);
    assert.match(p.evento.xml, /<mtvDeslig>07<\/mtvDeslig>.*<indPagtoAPI>N<\/indPagtoAPI>/);
    assert.match(p.evento.xml, /<codRubr>AVD001<\/codRubr>/);
    assert.equal(E.RUBRICAS_BASE.find((x) => x.cod === 'AVD001').nat, '6901');
});

test('lote de envio e consulta passam no XSD de comunicação; respostas são lidas', opc, () => {
    const s1 = E.montarS1000({ cnpj: CNPJ, ambiente: 2, iniValid: '2025-07', classTrib: '01', indOptRegEletron: 0 });
    assert.match(s1.id, /^ID111222333000000\d{14}00001$/);   // raiz do CNPJ + zeros
    const assinado = E.assinarEvento(s1.xml, s1.id, cred);
    const l = E.montarLoteEnvio({ grupo: 1, cnpjEmpregador: CNPJ, cnpjTransmissor: CNPJ, eventos: [{ id: s1.id, xml: assinado }] });
    const val = (xsd, xml, nome) => { const a = path.join(dir, nome); fs.writeFileSync(a, xml);
        try { cp.execSync(`xmllint --noout --schema "${path.join(XSD, 'lote', xsd)}" "${a}"`, { stdio: 'pipe' }); } catch (e) { assert.fail(String(e.stderr || e.stdout)); } };
    val('EnvioLoteEventos-v1_1_1.xsd', l.lote, 'lote.xml');
    assert.match(l.soap, /<v1:EnviarLoteEventos xmlns:v1="http:\/\/www.esocial.gov.br\/servicos\/empregador\/lote\/eventos\/envio\/v1_1_0"><v1:loteEventos><eSocial/);
    assert.ok(!/<evento Id="[^"]+"><\?xml/.test(l.soap));
    assert.throws(() => E.montarLoteEnvio({ grupo: 2, cnpjEmpregador: CNPJ, eventos: [{ id: s1.id, xml: assinado }] }), /grupo/);
    const c = E.montarConsultaLote('1.2.202612.0000000000000123456');
    val('ConsultaLoteEventos-v1_0_0.xsd', c.consulta, 'consulta.xml');

    const retEnvio = '<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/"><s:Body><EnviarLoteEventosResponse><EnviarLoteEventosResult><eSocial xmlns="x"><retornoEnvioLoteEventos><ideEmpregador><tpInsc>1</tpInsc><nrInsc>11222333</nrInsc></ideEmpregador><status><cdResposta>201</cdResposta><descResposta>Lote Recebido com Sucesso.</descResposta></status><dadosRecepcaoLote><dhRecepcao>2026-12-07T19:00:00</dhRecepcao><versaoAplicativoRecepcao>1.0</versaoAplicativoRecepcao><protocoloEnvio>1.2.202612.0000000000000123456</protocoloEnvio></dadosRecepcaoLote></retornoEnvioLoteEventos></eSocial></EnviarLoteEventosResult></EnviarLoteEventosResponse></s:Body></s:Envelope>';
    const re = E.lerRetornoEnvio(retEnvio);
    assert.deepEqual([re.ok, re.cdResposta, re.protocolo], [true, '201', '1.2.202612.0000000000000123456']);
    const retCons = '<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/"><s:Body><x><eSocial><retornoProcessamentoLoteEventos><status><cdResposta>201</cdResposta><descResposta>Lote processado com sucesso.</descResposta></status><retornoEventos>' +
        '<evento Id="ID1112223330000002026120719000000001"><retornoEvento><eSocial><retornoEvento Id="R1"><processamento><cdResposta>201</cdResposta><descResposta>Sucesso.</descResposta></processamento><recibo><nrRecibo>1.1.0000000000000000001</nrRecibo></recibo></retornoEvento></eSocial></retornoEvento></evento>' +
        '<evento Id="ID1112223330000002026120719000000002"><retornoEvento><eSocial><retornoEvento Id="R2"><processamento><cdResposta>401</cdResposta><descResposta>Lote processado com erros.</descResposta><ocorrencias><ocorrencia><tipo>1</tipo><codigo>1234</codigo><descricao>Campo inv&#225;lido &amp; teste</descricao><localizacao>/eSocial/evt</localizacao></ocorrencia></ocorrencias></processamento></retornoEvento></eSocial></retornoEvento></evento>' +
        '</retornoEventos></retornoProcessamentoLoteEventos></eSocial></x></s:Body></s:Envelope>';
    const rc = E.lerRetornoConsulta(retCons);
    assert.equal(rc.ok, true); assert.equal(rc.eventos.length, 2);
    assert.equal(rc.eventos[0].nrRecibo, '1.1.0000000000000000001');
    assert.equal(rc.eventos[1].cdResposta, '401'); assert.equal(rc.eventos[1].ocorrencias[0].codigo, '1234');
    assert.equal(E.lerRetornoConsulta('<s:Envelope><s:Body><s:Fault><faultstring>Certificado invalido</faultstring></s:Fault></s:Body></s:Envelope>').descResposta, 'Certificado invalido');
    assert.equal(E.lerRetornoConsulta('<a><status><cdResposta>101</cdResposta></status></a>').emProcessamento, true);
});

test('assinatura do evento cobre o documento inteiro (Reference URI vazio, exigência do eSocial) e confere', opc, () => {
    const { SignedXml } = require('xml-crypto');
    const { DOMParser } = require('@xmldom/xmldom');
    const s1 = E.montarS1000({ cnpj: CNPJ, ambiente: 2, iniValid: '2025-07', classTrib: '01', indOptRegEletron: 0 });
    const xml = E.assinarEvento(s1.xml, s1.id, cred);
    assert.match(xml, /<Reference URI="">/);
    assert.ok(!/indOptRegEletron/.test(xml), 'empregador PJ não informa indOptRegEletron');
    assert.match(xml, /<\/evtInfoEmpregador><Signature /);
    const doc = new DOMParser().parseFromString(xml, 'text/xml');
    const assinatura = doc.getElementsByTagNameNS('http://www.w3.org/2000/09/xmldsig#', 'Signature')[0];
    const v = new SignedXml({ publicCert: cred.certPem });
    v.loadSignature(assinatura);
    assert.equal(v.checkSignature(xml), true);
});

test('S-1005 com FAP passa no XSD', opc, () => {
    const r = E.montarS1005({ cnpj: CNPJ, ambiente: 2, iniValid: '2025-07', cnaePrep: '7210000', fap: '1,0000' });
    valida('evtTabEstab', r);
    assert.match(r.xml, /<dadosEstab><cnaePrep>7210000<\/cnaePrep><aliqGilrat><fap>1.0000<\/fap><\/aliqGilrat><\/dadosEstab>/);
    assert.throws(() => E.montarS1005({ cnpj: CNPJ, iniValid: '2025-07', cnaePrep: '7210000', fap: '3' }), /FAP/);
});

test('pró-labore de sócio: S-1200 (categoria 723, infoComplem, sem matrícula) e S-1210 passam no XSD', opc, () => {
    const r = E.eventosProLabore({ cnpj: CNPJ, ambiente: 2, competencia: '2026-11', dataPagamento: '2026-12-05',
        itens: [{ cpf: T.cpf, nome: 'SOCIO TESTE', dtNascto: '1980-05-10', bruto: 5000, inss: 550, irrf: 0, liquido: 4450 },
                { cpf: '11144477735', nome: 'SEM NASCIMENTO', bruto: 1000, inss: 110, irrf: 0, liquido: 890 }] });
    assert.equal(r.eventos.length, 2);
    assert.ok(r.avisos.some((a) => /data de nascimento/.test(a)));
    const s1200 = r.eventos[0], s1210 = r.eventos[1];
    valida('evtRemun', s1200); valida('evtPgtos', s1210);
    assert.match(s1200.xml, /<infoComplem><nmTrab>SOCIO TESTE<\/nmTrab><dtNascto>1980-05-10<\/dtNascto><\/infoComplem><\/ideTrabalhador>/);
    assert.match(s1200.xml, /<codCateg>723<\/codCateg>/);
    assert.ok(!/<matricula>/.test(s1200.xml));
    assert.match(s1200.xml, /<codRubr>PROLAB<\/codRubr><ideTabRubr>TAB01<\/ideTabRubr><vrRubr>5000.00/);
    assert.ok(!/<codRubr>IRRF01/.test(s1200.xml));
    const pl = E.RUBRICAS_BASE.find((x) => x.cod === 'PROLAB');
    assert.deepEqual([pl.nat, pl.cp, pl.irrf, pl.fgts], ['3508', '11', '11', '00']);
});

test('S-1299 sem movimento: todos os indicadores N, passa no XSD', opc, () => {
    const r = E.montarS1299({ cnpj: CNPJ, ambiente: 2, perApur: '2027-01', temRemun: false, temPgtos: false });
    valida('evtFechaEvPer', r);
    assert.match(r.xml, /<infoFech><evtRemun>N<\/evtRemun><evtPgtos>N<\/evtPgtos><evtComProd>N<\/evtComProd><evtContratAvNP>N<\/evtContratAvNP><evtInfoComplPer>N<\/evtInfoComplPer><\/infoFech>/);
});

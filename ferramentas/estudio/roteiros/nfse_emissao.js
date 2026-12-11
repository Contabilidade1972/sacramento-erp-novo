const { base, d, cnpj } = require('../base');
const NF = require('../../../api/_nfse_nacional');
// Dados fictícios: o escritório "Contabilidade Modelo" emite pelo cliente "Estúdio Arquitetura Exemplo", que autorizou
const P = cnpj('56789123'), T = cnpj('91222444');
const dados = base();
dados.clientes_contratantes.push({ id: 3, razao_social: 'Estúdio Arquitetura Exemplo Ltda', nome_fantasia: 'Estúdio Arquitetura Exemplo', cnpj: P.fmt, status: 'Ativo', regime_tributario: 'Lucro Presumido' });
dados.vinculos_contador.push({ id: 2, contador_cliente_id: 2, empresa_cliente_id: 3, status: 'Ativo', pode_visualizar: true, pode_trocar_documentos: true, pode_contabilizar: true, pode_emitir_nf: true, pode_usar_certificado: true });
dados.certificados_digitais = [{ id: 'c3', cliente_id: 3, tipo: 'A1', status: 'ativo', validade_fim: d(240), pfx_path: '3/estudio.pfx', nome_titular: 'ESTUDIO ARQUITETURA EXEMPLO LTDA', cnpj_cpf_titular: P.num }];
const notaModelo = { aliquota_simples: 0, tomador: { documento: T.fmt, nome: 'CLINICA SAUDE E VIDA LTDA', email: 'financeiro@clinicaexemplo.com.br', cep: '30140-071', logradouro: 'AVENIDA DO CONTORNO', numero: '2200', complemento: '', bairro: 'FUNCIONARIOS' },
  servico: { codigo_trib_nac: '07.01.01', codigo_trib_mun: '001', cnbs: '', descricao: 'Projeto arquitetônico - parcela mensal - novembro', valor: 4800, iss_retido: false }, ibscbs: null, retencoes: {}, piscofins_propria: true };
dados.nfse_modelos = [{ id: 1, cliente_id: 3, nome: 'Parcela mensal — Clínica Saúde e Vida', nota: notaModelo, dia_recorrente: 5, ativo: true, ultima_emissao: d(-40) }];
let notas = [{ id: 1, numero: 18, criado_em: new Date(Date.now() - 36 * 86400000).toISOString(), tomador_nome: 'CLINICA SAUDE E VIDA LTDA', tomador_doc: T.num, valor: 4800, status: 'autorizada', ambiente: 'homologacao', chave_acesso: '31062005678912300019500000000001826110000000001', emitido_por: 'contabilidade' }];
module.exports = {
  arquivo: 'fis_nfse_emissao.mp4', titulo: 'Emissão de NFS-e (padrão nacional)', dados,
  sessao: { usuario: { cliente_id: 2, empresa_nome: 'Contabilidade Modelo Ltda' }, email: 'paula.souza@contabilidademodelo.com.br', nome: 'Paula Contadora' },
  apis: { '/api/nfse-nacional': (req) => {
    let b = {}; try { b = JSON.parse(req.postData() || '{}'); } catch (e) {}
    if (b.acao === 'listar') return { ok: true, ambiente: 'homologacao', notas: b.cliente_id === 3 ? notas : [] };
    if (b.acao === 'senhas_guardadas') return { ok: true, guardadas: b.cliente_id === 3 ? [{ certificado_id: 'c3', guardada_em: d(-30) }] : [] };
    if (b.acao === 'previa') { const n = b.nota; return { ok: true, ambiente: 'homologacao', serie: '1', numero_previsto: 19, versao: '1.02',
      prestador: { cnpj: P.num, razao_social: 'ESTUDIO ARQUITETURA EXEMPLO LTDA', inscricao_municipal: '0123456001' },
      tomador: { documento: T.num, nome: n.tomador.nome, endereco: 'AVENIDA DO CONTORNO, 2200, FUNCIONARIOS' },
      servico: { codigo_nacional: '070101', codigo_municipal: '001', nbs: '', descricao: n.servico.descricao, valor: n.servico.valor, iss_retido: false }, simples: null, ibscbs: null, xml: '<DPS versao="1.02">…</DPS>',
      federais: (function () { const t = NF.calcularTribFed(n.servico.valor, 'presumido', true, n.retencoes || {}, n.piscofins_propria !== false); return { regime: 'presumido', piscofins: t.piscofins, ret: t.ret, aliq: t.aliq, total_retido: t.totalRetido, valor_liquido: Math.round((n.servico.valor - t.totalRetido) * 100) / 100, avisos: t.avisos }; })() }; }
    if (b.acao === 'emitir') { const n = { id: 2, numero: 19, criado_em: new Date().toISOString(), tomador_nome: 'CLINICA SAUDE E VIDA LTDA', tomador_doc: T.num, valor: b.nota.servico.valor, status: 'autorizada', ambiente: 'homologacao', chave_acesso: '31062005678912300019500000000001926120000000002', emitido_por: 'contabilidade' }; notas = [n].concat(notas); return { ok: true, numero: 19, ambiente: 'homologacao', chave_acesso: n.chave_acesso }; }
    return { ok: true };
  } },
  passos: [
    { antes: async c => { await c.ir('fiscal_nfse_emissao.html'); await c.esperar(800); await c.cartao('Sacramento ERP · Vídeo-aula', 'Emissão de NFS-e', 'Nota de serviço no padrão nacional, pela empresa ou pela contabilidade'); },
      fala: 'Nesta aula, você vai emitir uma nota fiscal de serviço no padrão nacional. A empresa emite as próprias notas, e a contabilidade pode emitir pelos clientes que autorizarem.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(300); await c.escolher('#selEmitirPara', '3'); await c.page.evaluate(() => trocarEmitirPara()); await c.esperar(1500); },
      fala: 'Em Emitir a nota de, a contabilidade escolhe o cliente. A nota sai com os dados e o certificado dele.' },
    { acao: async c => { await c.destacar('#recorrentes', 1800); await c.esperar(1200); await c.clicar('#recorrentes a'); await c.esperar(1400); },
      fala: 'As notas recorrentes do mês aparecem aqui. Clique no modelo, e o tomador, o serviço e o valor são preenchidos.' },
    { acao: async c => { await c.digitar('#s_desc', 'Projeto arquitetônico - parcela mensal - dezembro'); },
      fala: 'Confira a descrição e o valor do mês.' },
    { acao: async c => { await c.page.evaluate(() => document.querySelector('#boxRet summary').scrollIntoView({ block: 'center' })); await c.esperar(400); await c.clicar('#boxRet summary'); await c.esperar(900); await c.clicar('#boxRet button'); await c.esperar(1500); },
      fala: 'Se a sua empresa é do Lucro Presumido ou do Lucro Real e o cliente é uma empresa, abra Retenções federais. Para serviço profissional, clique em Marcar IR um e meio por cento, mais PIS, Cofins e CSLL. As alíquotas da lei já vêm preenchidas.' },
    { acao: async c => { await c.mover('#selCert'); await c.destacar('#boxSenhaOk', 1800); await c.esperar(1400); },
      fala: 'O certificado do cliente já está escolhido, e a senha guardada não precisa ser digitada.' },
    { acao: async c => { await c.clicar('#btnPrevia'); await c.esperar(2200); },
      fala: 'Clique em Ver prévia da nota. Confira o prestador, o tomador, o serviço, cada retenção e o valor líquido a receber, antes de enviar.' },
    { acao: async c => { await c.clicar('#btnEmitir'); await c.esperar(2400); await c.page.locator('#tbNotas').scrollIntoViewIfNeeded(); await c.esperar(1500); },
      fala: 'Clique em Confirmar e pedir autorização. A nota aparece na lista, com a chave de acesso e a marca pela contabilidade.' },
    { acao: async c => { await c.page.evaluate(() => { const s = document.querySelector('#boxModelo summary'); s.scrollIntoView({ block: 'center' }); }); await c.esperar(500); await c.clicar('#boxModelo summary'); await c.digitar('#modNome', 'Consultoria trimestral — Clínica'); await c.digitar('#modDia', '10'); await c.esperar(500); },
      fala: 'Para não digitar de novo, abra Salvar estes dados como modelo, dê um nome e, se a nota for mensal, o dia de emitir.' },
    { acao: async c => { await c.cartao('Atenção', 'Emissão de NFS-e', 'A contabilidade só emite pelos clientes que deram as permissões "Emitir nota fiscal" e "Usar certificado digital".'); },
      fala: 'Atenção. A contabilidade só emite pelos clientes que deram as permissões Emitir nota fiscal e Usar certificado digital, em Quem Acessou Minha Empresa.', legenda: '' },
    { acao: async c => { await c.cartao('Atenção', 'Retenções federais', 'Empresa do Simples Nacional e tomador pessoa física não têm retenção de IR, PIS, Cofins e CSLL. Retenção de até R$ 10,00 é dispensada.'); },
      fala: 'Atenção. Empresa do Simples Nacional e cliente pessoa física não têm retenção de IR, PIS, Cofins e CSLL, e o sistema bloqueia. Retenção de até dez reais é dispensada pela lei, e o sistema tira sozinho.', legenda: '' }
  ]
};

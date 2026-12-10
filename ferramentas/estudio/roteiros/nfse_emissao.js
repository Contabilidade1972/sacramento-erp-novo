const { base, d, cnpj } = require('../base');
const crypto = require('crypto');
const SENHA_TESTE = crypto.randomBytes(6).toString('hex');
const T = cnpj('91222444');
const dados = Object.assign(base(), { certificados_digitais: [{ id: 'c1', cliente_id: 1, tipo: 'A1', status: 'ativo', titular: 'EMPRESA EXEMPLO COMERCIO E SERVICOS LTDA', cnpj: '12345678000195', validade_fim: d(240), nome_arquivo: 'empresa-exemplo.pfx', pfx_path: '1/empresa-exemplo.pfx', nome_titular: 'EMPRESA EXEMPLO COMERCIO E SERVICOS LTDA', cnpj_cpf_titular: '12345678000195' }] });
let notas = [{ numero: 41, criado_em: new Date(Date.now() - 6 * 86400000).toISOString(), tomador_nome: 'DISTRIBUIDORA HORIZONTE S.A.', valor: 6200, status: 'autorizada', ambiente: 'producao', chave_acesso: '31062001234567800019500000000004126110000000001' }];
module.exports = {
  arquivo: 'fis_nfse_emissao.mp4', titulo: 'Emissão de NFS-e (padrão nacional)', dados,
  cnpjs: { [T.num]: { razao_social: 'CLINICA SAUDE E VIDA LTDA', cep: '30140071', logradouro: 'AVENIDA DO CONTORNO', numero: '2200', bairro: 'FUNCIONARIOS', municipio: 'BELO HORIZONTE', uf: 'MG', email: '' } },
  apis: { '/api/nfse-nacional': (req) => {
    let b = {}; try { b = JSON.parse(req.postData() || '{}'); } catch (e) {}
    if (b.acao === 'listar') return { ok: true, ambiente: 'producao', notas };
    if (b.acao === 'emitir') { const n = { numero: 42, criado_em: new Date().toISOString(), tomador_nome: 'CLINICA SAUDE E VIDA LTDA', valor: 2750, status: 'autorizada', ambiente: 'producao', chave_acesso: '31062001234567800019500000000004226120000000002' }; notas = [n].concat(notas); return { ok: true, numero: 42, ambiente: 'producao', chave_acesso: n.chave_acesso }; }
    return { ok: true };
  } },
  passos: [
    { antes: async c => { await c.ir('fiscal_nfse_emissao.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Emissão de NFS-e', 'Nota de serviço no padrão nacional, direto do sistema'); },
      fala: 'Nesta aula, você vai emitir uma nota fiscal de serviço no padrão nacional.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.destacar('#faixaAmb', 1800); },
      fala: 'A faixa no topo mostra o ambiente. Em produção, a nota tem validade jurídica.' },
    { acao: async c => { await c.digitar('#t_doc', T.fmt); await c.page.locator('#t_doc').blur(); await c.esperar(1800); },
      fala: 'Digite o C P F ou o C N P J do tomador. Os dados vêm da Receita Federal.' },
    { acao: async c => { await c.digitar('#t_email', 'financeiro@clinicaexemplo.com.br'); },
      fala: 'Informe o e-mail do tomador, para ele receber a nota.' },
    { acao: async c => { await c.mover('#s_atalho'); await c.page.locator('#s_atalho').scrollIntoViewIfNeeded(); await c.escolher('#s_atalho', { index: 1 }); await c.esperar(800); },
      fala: 'Escolha o serviço. Use os atalhos dos serviços já testados, ou digite os códigos que a contabilidade passou.' },
    { acao: async c => { await c.digitar('#s_valor', '2.750,00'); await c.digitar('#s_aliq', '6'); await c.digitar('#s_desc', 'Consultoria em desenvolvimento de processos - dezembro'); },
      fala: 'Informe o valor, a alíquota total do Simples e a descrição do serviço.' },
    { acao: async c => { await c.destacar('#s_ret', 1300); },
      fala: 'Marque I S S retido só se o tomador for reter o imposto.' },
    { acao: async c => { await c.mover('#selCert'); await c.page.locator('#selCert').scrollIntoViewIfNeeded(); await c.esperar(400); await c.digitar('#senhaCert', SENHA_TESTE); },
      fala: 'Escolha o certificado A1 da empresa e digite a senha. A senha não fica guardada.' },
    { acao: async c => { await c.clicar('#btnEmitir'); await c.esperar(2600); },
      fala: 'Confira tudo e clique em Emitir N F S e. A nota é transmitida e, autorizada, aparece na lista com a chave de acesso.' },
    { acao: async c => { await c.page.locator('#tbNotas').scrollIntoViewIfNeeded(); await c.esperar(2000); },
      fala: 'Na lista, você baixa o P D F e o X M L, e pode cancelar uma nota, se precisar.' },
    { acao: async c => { await c.cartao('Atenção', 'Emissão de NFS-e', 'Confira os códigos de serviço e a alíquota com a contabilidade antes da primeira emissão.'); },
      fala: 'Atenção. Antes da primeira emissão, confira os códigos de serviço e a alíquota com a contabilidade.', legenda: '' }
  ]
};

const { base, d } = require('../base');
const { execSync } = require('child_process'); const crypto = require('crypto');
// Certificado autoassinado de exemplo criado na hora (nada fica no repositório)
const DIR = '/tmp/cert-escritorio', PFX = DIR + '/eCNPJ escritorio exemplo.pfx', SENHA_TESTE = crypto.randomBytes(6).toString('hex');
execSync(`mkdir -p "${DIR}" && cd "${DIR}" && rm -f *.pfx && openssl req -x509 -newkey rsa:2048 -keyout k.pem -out c.pem -days 365 -nodes -subj "/C=BR/CN=CONTABILIDADE MODELO LTDA:98765432000198" 2>/dev/null && openssl pkcs12 -export -legacy -inkey k.pem -in c.pem -out "${PFX}" -passout pass:${SENHA_TESTE} && rm -f k.pem c.pem`);
const dados = base();
let conf = null, uso = [];
module.exports = {
  arquivo: 'cont_integra_contador.mp4', titulo: 'Integração com a Receita (Integra Contador)', dados,
  sessao: { usuario: { cliente_id: 2, empresa_nome: 'Contabilidade Modelo Ltda' }, email: 'paula.souza@contabilidademodelo.com.br', nome: 'Paula Contadora' },
  rpcs: {
    integra_config_listar: () => conf ? [conf] : [],
    integra_uso_resumo: () => ({ chamadas: uso.length, gratuitas: uso.filter(u => u.gratuito).length, pagas: uso.filter(u => !u.gratuito).length, custo: uso.reduce((s, u) => s + u.custo_estimado, 0) }),
    integra_uso_listar: () => uso
  },
  apis: { '/api/integra-contador': (req) => {
    let b = {}; try { b = JSON.parse(req.postData() || '{}'); } catch (e) {}
    if (b.acao === 'salvar') { conf = { cnpj_contratante: '98765432000198', status: 'nova', validade: null }; return { ok: true }; }
    if (b.acao === 'testar') { conf.status = 'ativa'; conf.validade = d(365); conf.ultimo_teste_em = new Date().toISOString();
      uso = [{ criado_em: new Date().toISOString(), id_sistema: 'AUTENTICAPROCURADOR', id_servico: 'ENVIOXMLASSINADO81', contribuinte_cnpj: '98765432000198', gratuito: true, custo_estimado: 0, ok: true, mensagem: 'Teste de conexão' }];
      return { ok: true, validade: d(365) }; }
    return { ok: true };
  } },
  passos: [
    { antes: async c => { await c.ir('integracao_receita.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Integra Contador', 'O escritório ligado à Receita Federal pelo Serpro'); },
      fala: 'Nesta aula, a contabilidade vai ligar o escritório ao Integra Contador, do Serpro.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.page.evaluate(() => { const dd = document.querySelector('details'); if (dd) dd.open = true; }); await c.page.locator('details').scrollIntoViewIfNeeded(); await c.esperar(2600); },
      fala: 'Antes, contrate o Integra Contador na Loja Serpro, com o certificado do escritório, e copie a Consumer Key e a Consumer Secret. O passo a passo está aqui na tela.' },
    { acao: async c => { await c.page.evaluate(() => window.scrollTo(0, 0)); await c.esperar(400); await c.clicar('#btnNovo'); await c.esperar(1000); },
      fala: 'Depois, clique em Cadastrar credenciais.' },
    { acao: async c => { await c.digitar('#f_key', 'exemplo-consumer-key'); await c.digitar('#f_sec', 'exemplo-consumer-secret'); },
      fala: 'Cole a Consumer Key e a Consumer Secret.' },
    { acao: async c => { await c.page.locator('#f_pfx').setInputFiles(PFX); await c.mover('#f_pfx'); await c.digitar('#f_senha', SENHA_TESTE); },
      fala: 'Escolha o certificado e-CNPJ do escritório e digite a senha dele.' },
    { acao: async c => { await c.clicar('#btnSalvar'); await c.esperar(1800); },
      fala: 'Clique em Guardar com segurança. Tudo fica criptografado no servidor.' },
    { acao: async c => { await c.clicar('#corpo button.btn-mini:not(.alerta)'); await c.esperar(2400); },
      fala: 'Clique em Testar conexão. Se o Serpro aceitar, aparece a validade do certificado.' },
    { acao: async c => { await c.rolar(330); await c.esperar(2200); },
      fala: 'Aqui você acompanha as consultas do mês e o custo estimado. As gratuitas são sempre usadas primeiro.' },
    { acao: async c => { await c.cartao('Importante', 'Integra Contador', 'Cada cliente precisa autorizar o escritório no e-CAC (antiga procuração eletrônica).'); },
      fala: 'Importante. Cada cliente precisa autorizar o escritório no e-CAC, a antiga procuração eletrônica.', legenda: '' }
  ]
};

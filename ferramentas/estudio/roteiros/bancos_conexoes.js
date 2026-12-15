const { base, financeiro, d } = require('../base');
const fs = require('fs');
// Arquivos de exemplo criados na hora em /tmp (não são chaves reais e não ficam no repositório)
const DIR = '/tmp/inter-exemplo'; fs.mkdirSync(DIR, { recursive: true });
fs.writeFileSync(DIR + '/Inter_API_Certificado.crt', '-----BEGIN CERTIFICATE-----\nEXEMPLO-PARA-VIDEO-AULA\n-----END CERTIFICATE-----\n');
fs.writeFileSync(DIR + '/Inter_API_Chave.key', '-----BEGIN EXEMPLO-----\nARQUIVO-FICTICIO-PARA-VIDEO-AULA\n-----END EXEMPLO-----\n');
const dados = Object.assign(base(), financeiro());
let conexoes = [];
module.exports = {
  arquivo: 'fin_conexoes_bancarias.mp4', titulo: 'Conexões bancárias (Banco Inter)', dados,
  rpcs: { banco_conexoes_listar: () => conexoes },
  apis: { '/api/banco-conexao': (req) => {
    let b = {}; try { b = JSON.parse(req.postData() || '{}'); } catch (e) {}
    if (b.acao === 'salvar') { conexoes = [{ id: 1, apelido: b.apelido || 'Inter PJ', conta_corrente: b.conta_corrente, status: 'nova', validade: d(365), conta_id: null }]; return { ok: true }; }
    if (b.acao === 'testar') { conexoes[0].status = 'ativa'; conexoes[0].ultimo_teste_em = new Date().toISOString(); return { ok: true, data: d(0), saldo_disponivel: 18450.32 }; }
    if (b.acao === 'vincular') { conexoes[0].conta_id = b.conta_id; return { ok: true }; }
    if (b.acao === 'sincronizar') { conexoes[0].ultima_sync_em = new Date().toISOString(); return { ok: true, inicio: d(-30), fim: d(0), brutas: 14, novas: 11, ja_existiam: 3, ignoradas: 0 }; }
    return { ok: true };
  } },
  passos: [
    { antes: async c => { await c.ir('bancos_conexoes.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Conexões bancárias', 'Extrato do Banco Inter direto no sistema, sem arquivo OFX'); },
      fala: 'Nesta aula, você vai ligar a conta P J do Banco Inter ao sistema, para buscar o extrato automaticamente.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.destacar('.container', 500); await c.esperar(1400); },
      fala: 'A conexão é só de leitura: saldo e extrato. Ela nunca movimenta dinheiro.' },
    { acao: async c => { await c.clicar('#btnNovo'); await c.esperar(1200); },
      fala: 'Antes, no internet banking do Inter, crie a integração só com saldo e extrato, e baixe o certificado e a chave. Depois, clique em Nova conexão.' },
    { acao: async c => { await c.digitar('#f_apelido', 'Inter PJ'); await c.digitar('#f_cid', 'exemplo-client-id'); await c.digitar('#f_sec', 'exemplo-client-secret'); },
      fala: 'Dê um apelido e cole o Client I D e o Client Secret que o Inter mostrou.' },
    { acao: async c => { await c.page.locator('#f_crt').setInputFiles(DIR + '/Inter_API_Certificado.crt'); await c.mover('#f_crt'); await c.page.locator('#f_key').setInputFiles(DIR + '/Inter_API_Chave.key'); await c.mover('#f_key'); await c.esperar(600); },
      fala: 'Escolha o arquivo do certificado, ponto c r t, e o da chave, ponto key.' },
    { acao: async c => { await c.clicar('#btnSalvar'); await c.esperar(1800); },
      fala: 'Clique em Guardar com segurança. As chaves ficam criptografadas no servidor e nunca voltam para a tela.' },
    { acao: async c => { await c.clicar('#corpo button.btn-mini:not(.sucesso):not(.alerta)'); await c.esperar(2200); },
      fala: 'Clique em Testar. Se der certo, aparece o saldo do Inter.' },
    { acao: async c => { await c.escolher('#corpo select.form-control', { index: 1 }); await c.esperar(1300); },
      fala: 'Escolha em qual conta do sistema o extrato vai cair.' },
    { acao: async c => { await c.clicar('#corpo button.btn-mini.sucesso'); await c.esperar(2500); },
      fala: 'Escolha o período e clique em Buscar extrato. Os lançamentos que já existiam não são duplicados.' },
    { acao: async c => { await c.destacar('#corpo a.btn-mini', 1500); await c.clicar('#corpo a.btn-mini'); await c.esperar(1500); await c.legenda('Para ver ou imprimir o extrato, clique em Ver / imprimir extrato: a Conciliação abre já nessa conta.'); await c.destacar('#selectConta', 1500); await c.esperar(1300); },
      fala: 'Para ver ou imprimir o extrato, clique em Ver, imprimir extrato. A conciliação bancária abre já nessa conta, com o botão de imprimir.' },
    { acao: async c => { await c.cartao('Dica', 'Conexões bancárias', 'O certificado do Inter vale 1 ano. Perto do vencimento, cadastre o novo com o mesmo apelido.'); },
      fala: 'Dica. O certificado do Inter vale um ano. Perto do vencimento, gere um novo e cadastre com o mesmo apelido.', legenda: '' }
  ]
};

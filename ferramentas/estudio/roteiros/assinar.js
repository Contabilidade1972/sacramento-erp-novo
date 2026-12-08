const { base } = require('../base');
// Certificado autoassinado de exemplo, criado na hora em /tmp com senha aleatória (nada fica guardado no repositório)
const { execSync } = require('child_process'); const crypto = require('crypto');
const DIR = '/tmp/cert-exemplo', PFX = DIR + '/Certificado A1 de exemplo.pfx', SENHA_TESTE = crypto.randomBytes(6).toString('hex');
execSync(`mkdir -p ${DIR} && cd ${DIR} && rm -f *.pfx && openssl req -x509 -newkey rsa:2048 -keyout k.pem -out c.pem -days 365 -nodes -subj "/C=BR/O=ICP-Brasil/OU=Certificado de exemplo/CN=EMPRESA EXEMPLO COMERCIO E SERVICOS LTDA:12345678000195" 2>/dev/null && openssl pkcs12 -export -legacy -inkey k.pem -in c.pem -out "${PFX}" -passout pass:${SENHA_TESTE} -name "EMPRESA EXEMPLO" && rm -f k.pem c.pem`);
const dados = Object.assign(base(), { certificados_digitais: [], assinaturas_documentos: [] });
module.exports = {
  arquivo: 'sis_assinar_documento.mp4', titulo: 'Assinatura digital de documentos', dados,
  passos: [
    { antes: async c => { await c.ir('assinar_documento.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Assinatura digital', 'Assinar PDFs com o certificado A1 da empresa'); },
      fala: 'Nesta aula, você vai assinar um documento com o certificado digital A1.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(500); await c.destacar('.container', 600); await c.rolar(200); await c.esperar(1200); },
      fala: 'A assinatura é feita no seu próprio navegador. O documento não sai do computador, e a senha do certificado nunca é guardada.' },
    { acao: async c => { await c.mover('#arqDoc'); await c.page.locator('#arqDoc').setInputFiles('arquivos/Contrato de exemplo.pdf'); await c.esperar(900); },
      fala: 'Primeiro, escolha o documento. De preferência, um P D F.' },
    { acao: async c => { await c.escolher('#selCert', '__arquivo'); await c.esperar(500); await c.mover('#arqPfx'); await c.page.locator('#arqPfx').setInputFiles(PFX); await c.esperar(900); },
      fala: 'Depois, o certificado. Use o que está guardado no cofre da empresa, ou escolha o arquivo P F X.' },
    { acao: async c => { await c.digitar('#senhaPfx', SENHA_TESTE); },
      fala: 'Digite a senha do certificado.' },
    { acao: async c => { await c.destacar('#chkCarimbo', 1500); },
      fala: 'Marque esta opção para escrever, na última página, a linha Assinado digitalmente por.' },
    { acao: async c => { await c.clicar('#btnAssinar'); await c.esperar(3000); },
      fala: 'Clique em Assinar documento. O arquivo assinado é baixado para o seu computador.' },
    { acao: async c => { await c.page.locator('#tbodyHist').scrollIntoViewIfNeeded(); await c.esperar(1800); },
      fala: 'O registro fica guardado: quem assinou, quando, o nome do arquivo e a impressão digital do documento.' },
    { acao: async c => { await c.cartao('Atenção', 'Assinatura digital', 'Só certificado A1 (arquivo). Token e cartão A3 não funcionam direto no navegador.'); },
      fala: 'Atenção. Só funciona com certificado A1, em arquivo. Token e cartão, do tipo A3, não funcionam direto no navegador.', legenda: '' }
  ]
};

const { base, d } = require('../base');
const dados = base();
dados.certificados_digitais = [{ id: 1, cliente_id: 1, tipo: 'A1', titular_tipo: 'eCNPJ', nome_titular: 'EMPRESA EXEMPLO COMERCIO E SERVICOS LTDA', cnpj_cpf_titular: '12.345.678/0001-95', validade_inicio: d(-300), validade_fim: d(25), emissor: 'AC Exemplo RFB', status: 'ativo', local_guarda: 'Cofre do sistema' }];
module.exports = {
  arquivo: 'fis_certificados.mp4', titulo: 'Certificados Digitais', dados,
  passos: [
    { antes: async c => { await c.ir('certificados_digitais.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Certificados Digitais', 'Controle de validade e guarda dos certificados A1 e A3'); },
      fala: 'Nesta aula, você vai aprender a controlar os certificados digitais da empresa.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.rolar(500); await c.esperar(1300); },
      fala: 'Na lista, cada certificado mostra a validade. Os que vencem em breve aparecem em destaque, para renovar a tempo.' },
    { acao: async c => { await c.rolar(-900); await c.mover('#arqCert'); await c.destacar('#arqCert', 1800); },
      fala: 'Para o certificado A um, envie o arquivo. O sistema lê o titular e a validade sozinho e guarda o arquivo protegido no cofre.' },
    { acao: async c => { await c.escolher('#tipo', 'A3'); await c.escolher('#titular_tipo', 'eCPF'); },
      fala: 'Para o A três, que fica num cartão ou token, escolha o tipo e o titular.' },
    { acao: async c => { await c.digitar('#nome_titular', 'CARLOS PEREIRA'); await c.digitar('#cnpj_cpf_titular', '123.456.789-09'); },
      fala: 'Digite o nome e o C P F do titular.' },
    { acao: async c => { await c.mover('#validade_fim'); await c.page.locator('#validade_fim').fill(d(700)); await c.digitar('#local_guarda', 'Token na gaveta do diretor'); },
      fala: 'Informe a data de vencimento e onde o token está guardado.' },
    { acao: async c => { await c.clicar('#btnSalvar'); await c.esperar(1400); },
      fala: 'Clique em Salvar certificado.' },
    { acao: async c => { await c.escolher('#filtroSituacao', '30'); await c.esperar(900); },
      fala: 'O filtro de situação mostra os vencidos e os que vencem em trinta ou sessenta dias.' },
    { acao: async c => { await c.cartao('Dica', 'Certificados Digitais', 'Ligue os avisos no Portal: o sistema avisa antes de o certificado vencer.'); },
      fala: 'Dica. Ligue os avisos no Portal. O sistema avisa antes de o certificado vencer.', legenda: '' }
  ]
};

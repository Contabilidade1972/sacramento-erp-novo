const { base, cnpj, d } = require('../base');
const dados = Object.assign(base(), { cte_documentos: [] });
const R = cnpj('33444555'), D = cnpj('66777888');
module.exports = {
  arquivo: 'tra_cte.mp4', titulo: 'CT-e — Conhecimento de Transporte', dados,
  cnpjs: {
    [R.num]: { razao_social: 'INDUSTRIA DE EMBALAGENS MODELO LTDA', cep: '30140071', codigo_municipio_ibge: 3106200, logradouro: 'AVENIDA DO CONTORNO', numero: '1500', bairro: 'FUNCIONARIOS', municipio: 'BELO HORIZONTE', uf: 'MG' },
    [D.num]: { razao_social: 'SUPERMERCADOS EXEMPLO PAULISTA LTDA', cep: '01310100', codigo_municipio_ibge: 3550308, logradouro: 'AVENIDA PAULISTA', numero: '900', bairro: 'BELA VISTA', municipio: 'SAO PAULO', uf: 'SP' }
  },
  passos: [
    { antes: async c => { await c.ir('cte.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'CT-e', 'Registro dos conhecimentos de transporte da empresa'); },
      fala: 'Nesta aula, você vai registrar um C T e, o conhecimento de transporte.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.mover('[onclick="document.getElementById(\'fileXml\').click()"]'); await c.destacar('[onclick="document.getElementById(\'fileXml\').click()"]', 1800); },
      fala: 'O jeito mais rápido é importar o X M L que o emissor oficial gera. Pode escolher vários arquivos de uma vez, e o sistema preenche tudo.' },
    { acao: async c => { await c.rolar(250); await c.esperar(400); await c.destacar('#cte_numero', 900); await c.destacar('#cte_data', 700); await c.escolher('#cte_tomador', '0 - Remetente'); },
      fala: 'Para lançar à mão, o número e a data já vêm preenchidos. Escolha quem é o tomador, quem paga o frete.' },
    { acao: async c => { await c.digitar('#rem_cnpj', R.fmt); await c.clicar('[onclick="buscarRemetente()"]'); await c.esperar(1500); },
      fala: 'Digite o C N P J do remetente e clique na lupa. Os dados vêm da Receita Federal.' },
    { acao: async c => { await c.digitar('#dest_cnpj', D.fmt); await c.clicar('[onclick="buscarDestinatario()"]'); await c.esperar(1500); },
      fala: 'Faça o mesmo com o destinatário.' },
    { acao: async c => { await c.digitar('#prod_predominante', 'Embalagens plásticas'); await c.digitar('#val_frete', '3850'); await c.digitar('#val_carga', '96000'); },
      fala: 'Informe o produto predominante, o valor do frete e o valor da carga.' },
    { acao: async c => { await c.digitar('#veiculo_placa', 'ABC1D23'); await c.digitar('#peso_total', '8200'); },
      fala: 'A placa do veículo e o peso total.' },
    { acao: async c => { await c.mover('#cte_status'); await c.page.locator('#cte_status').scrollIntoViewIfNeeded(); await c.escolher('#cte_status', 'Autorizado'); await c.digitar('#cte_protocolo', '131260000123456'); },
      fala: 'Depois de autorizado no emissor oficial, mude o status para Autorizado e copie o protocolo da SEFAZ.' },
    { acao: async c => { await c.mover('[onclick="salvarCte()"]'); await c.page.locator('[onclick="salvarCte()"]').scrollIntoViewIfNeeded(); await c.clicar('[onclick="salvarCte()"]'); await c.esperar(2000); },
      fala: 'Clique em Salvar.' },
    { acao: async c => { await c.page.locator('#tbodyCtes').scrollIntoViewIfNeeded(); await c.esperar(2000); },
      fala: 'O C T e aparece na lista. Rascunhos podem ser editados pelo lápis.' },
    { acao: async c => { await c.digitar('#filtroCte', 'embalagens'); await c.esperar(900); await c.mover('#btnImprimirCtes'); await c.destacar('#btnImprimirCtes', 1400); },
      fala: 'Busque por número, cliente ou placa, filtre o status, e imprima o relatório de fretes.' },
    { acao: async c => { await c.cartao('Atenção', 'CT-e', 'Esta tela registra o CT-e. A emissão e a autorização são feitas no emissor oficial.'); },
      fala: 'Atenção. Esta tela registra o C T e para controle e contabilidade. A emissão e a autorização são feitas no emissor oficial.', legenda: '' }
  ]
};

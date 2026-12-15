const { base, d } = require('../base');
const dados = Object.assign(base(), { documentos_recebidos: [
  { id: 1, cliente_id: 1, tipo: 'NFS-e', chave_acesso: '31062001234567800019500000000101', numero: '101', data_emissao: d(-20), valor_total: 1800, emitente_nome: 'Empresa Exemplo Comércio e Serviços Ltda', emitente_cnpj: '12345678000195', destinatario_nome: 'Loja Bom Preço Ltda', status: 'recebido' },
  { id: 2, cliente_id: 1, tipo: 'NFS-e', chave_acesso: '31062001234567800019500000000102', numero: '102', data_emissao: d(-9), valor_total: 2350, emitente_nome: 'Empresa Exemplo Comércio e Serviços Ltda', emitente_cnpj: '12345678000195', destinatario_nome: 'Distribuidora Horizonte Ltda', status: 'recebido' }
] });
module.exports = {
  arquivo: 'cont_documentos_xml.mp4', titulo: 'Documentos XML: guardar e lançar notas', dados,
  rpcs: { fiscal_importar_notas: () => ({ importadas: 1 }) },
  passos: [
    { antes: async c => { await c.ir('documentos.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Documentos XML', 'Guarde as notas e lance no Fiscal de uma vez'); },
      fala: 'Nesta aula, você vai guardar o X M L de uma nota e lançar no Fiscal ao mesmo tempo.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.clicar('[onclick="abrirImportar()"]'); await c.esperar(700); },
      fala: 'Clique em Importar X M L.' },
    { acao: async c => { await c.mover('#arquivoXml'); await c.page.locator('#arquivoXml').setInputFiles('arquivos/NFe 4321 - Papelaria Central.xml'); await c.esperar(1800); await c.destacar('#infoXml', 1400); },
      fala: 'Escolha o arquivo. O sistema lê o número, a data, o valor, o emitente e o destinatário.' },
    { acao: async c => { await c.destacar('#boxFiscal', 1800); },
      fala: 'Ele já sabe se é compra ou venda, pelo C N P J da empresa. Deixe marcado Lançar também em Fiscal.' },
    { acao: async c => { await c.clicar('#btnSalvarXml'); await c.esperar(2400); },
      fala: 'Clique em Salvar. A mesma nota não entra duas vezes.' },
    { acao: async c => { await c.digitar('#filtroTexto', 'Papelaria'); await c.esperar(1200); await c.destacar('[onclick="imprimirDocumentos()"]', 1200); },
      fala: 'Use os filtros para achar uma nota e imprima o relatório quando precisar.' },
    { acao: async c => { await c.cartao('Dica', 'Documentos XML', 'Para muitas notas de uma vez, use Fiscal, Notas fiscais.'); },
      fala: 'Dica. Para muitas notas de uma vez, use Fiscal, Notas fiscais.', legenda: '' }
  ]
};

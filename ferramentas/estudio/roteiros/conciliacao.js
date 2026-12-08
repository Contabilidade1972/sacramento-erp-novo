const { base, financeiro, d } = require('../base');
const fs = require('fs');
const dados = Object.assign(base(), financeiro(), { extrato_ofx_importado: [] });
// Extrato OFX fictício do Banco do Brasil com os mesmos movimentos já lançados (e dois que ainda não foram)
const T = [
  [d(-50), 4800, 'PIX RECEBIDO LOJA BOM PRECO'], [d(-48), -2500, 'PAGTO BOLETO IMOBILIARIA CENTRAL'], [d(-40), -380, 'COMPRA CARTAO PAPELARIA CENTRAL'],
  [d(-35), 6200, 'TED RECEBIDA DISTRIBUIDORA HORIZONTE'], [d(-30), -290, 'DEB AUT TELECOM BRASIL'], [d(-20), 4800, 'PIX RECEBIDO LOJA BOM PRECO'],
  [d(-18), -2500, 'PAGTO BOLETO IMOBILIARIA CENTRAL'], [d(-12), -640, 'POSTO AVENIDA'], [d(-9), -45.9, 'TARIFA PACOTE SERVICOS'], [d(-5), 6200, 'TED RECEBIDA DISTRIBUIDORA HORIZONTE'],
  [d(-3), -18.5, 'IOF']
];
const dt = (s) => s.replace(/-/g, '') + '120000[-3:BRT]';
const ofx = 'OFXHEADER:100\nDATA:OFXSGML\nVERSION:102\nENCODING:USASCII\n\n<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><CURDEF>BRL<BANKACCTFROM><BANKID>001<ACCTID>12345-6</BANKACCTFROM><BANKTRANLIST>\n' +
  T.map((t, i) => `<STMTTRN><TRNTYPE>${t[1] < 0 ? 'DEBIT' : 'CREDIT'}<DTPOSTED>${dt(t[0])}<TRNAMT>${t[1].toFixed(2)}<FITID>EX${1000 + i}<MEMO>${t[2]}</STMTTRN>`).join('\n') +
  '\n</BANKTRANLIST><LEDGERBAL><BALAMT>24535.60<DTASOF>' + dt(d(0)) + '</LEDGERBAL></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>\n';
fs.writeFileSync(__dirname + '/../arquivos/Extrato Banco do Brasil - exemplo.ofx', ofx);
module.exports = {
  arquivo: 'fin_conciliacao_bancaria.mp4', titulo: 'Conciliação bancária (OFX)', dados,
  passos: [
    { antes: async c => { await c.ir('conciliacao.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Conciliação bancária', 'O extrato do banco conferido com os lançamentos do sistema'); },
      fala: 'Nesta aula, você vai conferir o extrato do banco com os lançamentos do sistema.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.escolher('#selectConta', { index: 1 }); },
      fala: 'Escolha a conta bancária.' },
    { acao: async c => { await c.mover('#arquivoOfx'); await c.page.locator('#arquivoOfx').setInputFiles('arquivos/Extrato Banco do Brasil - exemplo.ofx'); await c.esperar(700); },
      fala: 'Baixe o extrato no internet banking, no formato O F X, e escolha o arquivo aqui.' },
    { acao: async c => { await c.clicar('#btnImportar'); await c.esperar(2200); },
      fala: 'Clique em Processar O F X. Os movimentos entram como pendentes, e o saldo do banco é guardado para comparar. Importar o mesmo arquivo de novo não duplica nada.' },
    { acao: async c => { await c.clicar('[onclick="sugerirConciliacao()"]'); await c.esperar(2000); },
      fala: 'Clique em Sugerir conciliação automática. O sistema procura, para cada movimento, o lançamento com o mesmo valor e data parecida.' },
    { acao: async c => { await c.esperar(1800); },
      fala: 'Confira as sugestões. Desmarque as que não estiverem certas.' },
    { acao: async c => { await c.clicar('#btnAplicarSug'); await c.esperar(2200); },
      fala: 'Clique em Aplicar. Os movimentos conferidos ficam como conciliados.' },
    { acao: async c => { await c.escolher('#filtroStatus', 'Pendente'); await c.rolar(350); await c.esperar(2000); },
      fala: 'Filtre os pendentes. Sobram os que não têm lançamento no sistema, como tarifas e I O F. São eles a diferença do topo. Lance esses no Contas a Pagar.' },
    { acao: async c => { await c.cartao('Dica', 'Conciliação bancária', 'Com o Banco Inter, use Conexões Bancárias: o extrato chega sozinho, sem arquivo.'); },
      fala: 'Dica. Se a conta é do Banco Inter, use Conexões Bancárias. O extrato chega sozinho, sem arquivo.', legenda: '' }
  ]
};

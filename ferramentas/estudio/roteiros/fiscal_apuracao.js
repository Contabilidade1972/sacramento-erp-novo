const { base } = require('../base');
const F = require('../fiscal');
const m = new Date(); m.setDate(0); const mes = m.toISOString().slice(0, 7);
const hist = [], aps = [];
for (let k = 1; k <= 13; k++) {
  const x = new Date(m.getFullYear(), m.getMonth() - k, 15); const comp = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0');
  const v = 9000 + (k % 4) * 700;
  hist.push({ id: 200 + k, cliente_id: 1, modelo: 'nfse', direcao: 'saida', dedup: 'h' + k, numero: String(80 - k), serie: '1', data_emissao: comp + '-15', competencia: comp, emitente_cnpj: '12345678000195', emitente_nome: 'EMPRESA EXEMPLO COMERCIO E SERVICOS LTDA', parceiro_cnpj: '11222333000181', parceiro_nome: 'LOJA BOM PRECO LTDA', natureza: 'Serviços', valor_total: v, valor_servicos: v, valor_produtos: 0, valor_iss: 0, valor_icms: 0, valor_ibs: 0, valor_cbs: 0, situacao: 'autorizada' });
  if (k <= 12) { const nx = new Date(x.getFullYear(), x.getMonth() + 1, 20).toISOString().slice(0, 10); aps.push({ id: k, cliente_id: 1, competencia: comp, receita_mes: v, rbt12: 110000, valor_das: Math.round(v * 6) / 100, vencimento: nx, status: 'fechada', recibo: '0000000' + comp.replace('-', '') + '001', data_declaracao: nx, criado_em: nx + 'T10:00:00Z' }); }
}
const ini = new Date(m.getFullYear(), m.getMonth() - 13, 1).toISOString().slice(0, 10);
const dados = Object.assign(base(), { fiscal_notas: F.notas().concat(hist), fiscal_config: [{ cliente_id: 1, anexo_mercadorias: 'I', anexo_servicos: 'III', inicio_atividade: ini }], fiscal_apuracoes: aps });
module.exports = {
  arquivo: 'fis_apuracao_simples.mp4', titulo: 'Apuração do Simples Nacional', dados, rpcs: F.rpcs(),
  passos: [
    { antes: async c => { await c.ir('fiscal_apuracao.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Apuração do Simples Nacional', 'O cálculo do DAS do mês a partir das notas'); },
      fala: 'Nesta aula, você vai ver como o sistema calcula o Simples Nacional do mês.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.clicar("[onclick=\"mudarAba('cfg')\"]"); await c.esperar(1000); },
      fala: 'Primeiro, a contabilidade informa o enquadramento da empresa: em qual anexo do Simples entram as vendas e os serviços.' },
    { acao: async c => { await c.clicar("[onclick=\"mudarAba('apurar')\"]"); await c.mover('#apMes'); await c.page.locator('#apMes').fill(mes); await c.page.locator('#apMes').dispatchEvent('change'); await c.esperar(1300); },
      fala: 'Na aba Apurar o mês, escolha o mês da apuração.' },
    { acao: async c => { await c.rolar(300); await c.esperar(1800); },
      fala: 'O sistema soma as notas de venda do mês, busca a receita dos últimos doze meses e encontra a alíquota efetiva, como manda a lei.' },
    { acao: async c => { await c.destacar('#apDedS', 1500); await c.destacar('#apCompl', 1500); await c.mover('#apCompl'); },
      fala: 'Se houver cancelamentos ou receita de meses anteriores sem nota importada, informe aqui.' },
    { acao: async c => { await c.rolar(350); await c.esperar(1600); },
      fala: 'O resultado mostra o valor do D A S e quanto vai para cada tributo.' },
    { acao: async c => { await c.digitar('#apRecibo', '00000000202611001'); },
      fala: 'Depois de transmitir a declaração no portal do Simples, anote o número do recibo e a data da entrega.' },
    { acao: async c => { await c.clicar("[onclick=\"mudarAba('hist')\"]"); await c.esperar(1200); },
      fala: 'As apurações salvas ficam guardadas mês a mês, e o mês pode ser fechado para não mudar mais.' },
    { acao: async c => { await c.cartao('Importante', 'Apuração do Simples Nacional', 'A apuração é uma conferência. A declaração oficial é transmitida no PGDAS-D.'); },
      fala: 'Importante. Esta apuração é uma conferência. A declaração oficial continua sendo transmitida no portal do Simples Nacional.', legenda: '' }
  ]
};

const { base } = require('../base');
const F = require('../fiscal');
const m = new Date(); m.setDate(0); const mes = m.toISOString().slice(0, 7);
const hist = [], aps = [], fcomp = [], fitens = [], plab = [];
for (let k = 1; k <= 13; k++) {
  const x = new Date(m.getFullYear(), m.getMonth() - k, 15); const comp = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0');
  const v = 9000 + (k % 4) * 700;
  hist.push({ id: 200 + k, cliente_id: 1, modelo: 'nfse', direcao: 'saida', dedup: 'h' + k, numero: String(80 - k), serie: '1', data_emissao: comp + '-15', competencia: comp, emitente_cnpj: '12345678000195', emitente_nome: 'EMPRESA EXEMPLO COMERCIO E SERVICOS LTDA', parceiro_cnpj: '42111222000121', parceiro_nome: 'Padaria Pão Dourado Ltda', natureza: 'Serviços', cfop: '', valor_total: v, valor_produtos: 0, valor_servicos: v, situacao: 'autorizada', iss_retido: false });
  if (k <= 12) { const nx = new Date(x.getFullYear(), x.getMonth() + 1, 20).toISOString().slice(0, 10); aps.push({ id: k, cliente_id: 1, competencia: comp, receita_mes: v, rbt12: 110000, valor_das: Math.round(v * 6) / 100, vencimento: nx, status: 'fechada', detalhe: { entradas: { recibo: '000000002026' + String(k).padStart(5, '0') } } }); }
  fcomp.push({ id: 500 + k, cliente_id: 1, competencia: comp, status: 'fechada' });
  fitens.push({ id: 600 + k, cliente_id: 1, competencia_id: 500 + k, colaborador_id: 1, nome: 'Bruno Lima', proventos: 2600, fgts: 208 });
  plab.push({ id: 700 + k, cliente_id: 1, competencia: comp, competencia_iso: comp, nome: 'Ana Souza', valor_bruto: 1518 });
}
const notasMes = [{ id: 300, cliente_id: 1, modelo: 'nfe', direcao: 'saida', dedup: 'st1', numero: '512', serie: '1', data_emissao: mes + '-18', competencia: mes, emitente_cnpj: '12345678000195', emitente_nome: 'EMPRESA EXEMPLO COMERCIO E SERVICOS LTDA', parceiro_cnpj: '42555666000156', parceiro_nome: 'Oficina Avenida Ltda', natureza: 'Venda de mercadoria', cfop: '5405', valor_total: 3200, valor_produtos: 3200, valor_servicos: 0, situacao: 'autorizada', iss_retido: false }];
const ini = new Date(m.getFullYear(), m.getMonth() - 30, 1).toISOString().slice(0, 10);
const dados = Object.assign(base(), { fiscal_notas: F.notas().concat(hist, notasMes), fiscal_config: [{ cliente_id: 1, anexo_mercadorias: 'I', anexo_servicos: 'III', inicio_atividade: ini }], fiscal_apuracoes: aps,
  pgdasd_declaracoes: [], folha_competencias: fcomp, folha_itens: fitens, pro_labore: plab });
let oficiais = {};
const ap = { calcular: () => ({ ok: true, valores: oficiais, mensagens: [] }),
  transmitir: (db) => { db.pgdasd_declaracoes.push({ id: 2, cliente_id: 1, competencia: mes, operacao: 'transmissao', ok: true, numero_declaracao: '00000000' + mes.replace('-', '') + '001', tipo_declaracao: 1, valores: oficiais, criado_por: 'ana.souza@empresaexemplo.com.br', criado_em: new Date().toISOString(), tem_recibo: 'x' }); return { ok: true, numero_declaracao: '00000000' + mes.replace('-', '') + '001', data_transmissao: new Date().toISOString(), mensagens: [{ texto: 'A declaração foi transmitida com sucesso.' }] }; },
  gerar_das: (db) => { const tot = Object.values(oficiais).reduce((a, b) => a + b, 0); db.pgdasd_declaracoes.push({ id: 3, cliente_id: 1, competencia: mes, operacao: 'das', ok: true, numero_das: '07202634100012345', das_valor: tot, das_vencimento: '2026-12-21', criado_por: 'ana.souza@empresaexemplo.com.br', criado_em: new Date().toISOString(), tem_das: 'x' }); return { ok: true, numero_das: '07202634100012345', das_valor: tot, das_vencimento: '2026-12-21' }; } };
module.exports = {
  arquivo: 'fis_apuracao_simples.mp4', titulo: 'Apuração do Simples Nacional e PGDAS-D', dados, rpcs: F.rpcs(),
  apis: { '/api/pgdasd': (req) => { const b = JSON.parse(req.postData() || '{}'); const h = ap[b.operacao]; return h ? h(dados) : { ok: false, erro: 'x' }; } },
  passos: [
    { antes: async c => { await c.ir('fiscal_apuracao.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Apuração do Simples Nacional', 'Do cálculo do DAS à entrega do PGDAS-D'); },
      fala: 'Nesta aula, você vai calcular o Simples Nacional do mês e entregar a declaração direto para a Receita.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.mover('#apMes'); await c.page.locator('#apMes').fill(mes); await c.page.locator('#apMes').dispatchEvent('change'); await c.esperar(1200); await c.rolar(420); await c.esperar(900); },
      fala: 'Escolha o mês. O sistema separa as notas de venda por atividade, na mesma lista do PGDAS-D.' },
    { acao: async c => { await c.destacar('#tbParc tr:first-child', 2200); await c.esperar(900); },
      fala: 'Esta venda tem C F O P 5405: o I C M S já foi pago por substituição tributária, então ele sai do D A S.' },
    { acao: async c => { await c.mover('#btnPuxarFolha'); await c.clicar('#btnPuxarFolha'); await c.esperar(1500); },
      fala: 'Puxe a folha dos doze meses. Ela define o Fator R e é obrigatória na declaração.' },
    { acao: async c => { await c.rolar(620); await c.esperar(1500); await c.destacar('#tbCalc', 1800); },
      fala: 'A memória de cálculo mostra a faixa, a alíquota efetiva e os tributos que ficaram fora do D A S.' },
    { acao: async c => { await c.rolar(380); await c.esperar(900); await c.destacar('#tbTrib', 1800); },
      fala: 'E aqui está quanto vai para cada tributo, como manda a lei.' },
    { acao: async c => { oficiais = await c.page.evaluate(() => calc.tributos); await c.clicar('[onclick="salvarApuracao()"]'); await c.esperar(900); await c.rolar(500); await c.clicar('#btnConferir'); await c.esperar(1800); },
      fala: 'Salve a apuração e clique em Conferir com a Receita. A Receita calcula junto, sem entregar nada.' },
    { acao: async c => { await c.destacar('#resReceita', 1500); await c.clicar('#btnTransmitir'); await c.esperar(1900); },
      fala: 'Se os valores baterem, clique em Transmitir declaração. O número do recibo é guardado sozinho.' },
    { acao: async c => { await c.clicar('#btnGerarDas'); await c.esperar(1600); await c.destacar('#tbEnvios', 1600); },
      fala: 'Por fim, Gerar D A S baixa a guia. Recibo, declaração e guia ficam nesta lista.' },
    { acao: async c => { await c.cartao('Dica', 'Apuração do Simples Nacional', 'Cada operação com a Receita é cobrada pelo Serpro do escritório; o sistema pede confirmação antes.'); },
      fala: 'Dica. Cada operação com a Receita tem um custo pequeno, pago pelo escritório. O sistema sempre pede confirmação antes.', legenda: '' }
  ]
};

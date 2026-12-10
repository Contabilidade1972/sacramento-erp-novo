const { base } = require('../base');
const dados = base();
const agora = Date.now(), h = (x) => new Date(agora - x * 3600000).toISOString();
const L = [
  [1, 'UPDATE', 'contas_pagar', 'ana.souza@empresaexemplo.com.br', 'Alterado (valor, vencimento): Aluguel do escritório · R$ 2.650,00 · Pendente', '41'],
  [3, 'INSERT', 'contas_receber', 'joao.lima@empresaexemplo.com.br', 'Incluído: Consultoria mensal - Distribuidora Horizonte · R$ 6.200,00 · Pendente', '87'],
  [5, 'DELETE', 'contas_pagar', 'joao.lima@empresaexemplo.com.br', 'Excluído: Material de escritório · R$ 380,00 · Pendente', '39'],
  [8, 'UPDATE', 'colaboradores_rh', 'ana.souza@empresaexemplo.com.br', 'Alterado (salario): Mariana Costa Ribeiro · Ativo', '1'],
  [20, 'INSERT', 'produtos', 'joao.lima@empresaexemplo.com.br', 'Incluído: Açúcar cristal 1 kg', '3'],
  [26, 'UPDATE', 'contas_receber', 'ana.souza@empresaexemplo.com.br', 'Alterado (data_recebimento, status): Venda de serviços - Loja Bom Preço · R$ 4.800,00 · Recebido', '82'],
  [49, 'INSERT', 'parceiros', 'joao.lima@empresaexemplo.com.br', 'Incluído: Mercado Central Ltda', '15'],
  [73, 'UPDATE', 'contas_bancarias', 'ana.souza@empresaexemplo.com.br', 'Alterado (saldo_inicial): Banco do Brasil - Conta Corrente', '1'],
  [100, 'INSERT', 'transferencias', 'ana.souza@empresaexemplo.com.br', 'Incluído: Reforço do caixa · R$ 500,00', '2'],
  [150, 'DELETE', 'produtos', 'joao.lima@empresaexemplo.com.br', 'Excluído: Caneta esferográfica azul', '9']
];
dados.logs_auditoria = L.map((r, i) => ({ id: 100 - i, cliente_id: 1, created_at: h(r[0]), acao: r[1], modulo: r[2], usuario: r[3], detalhes: r[4], registro_id: r[5] }));
module.exports = {
  arquivo: 'sis_auditoria.mp4', titulo: 'Trilha de Auditoria', dados,
  passos: [
    { antes: async c => { await c.ir('auditoria_sistema.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Trilha de Auditoria', 'Quem incluiu, alterou ou excluiu, e quando'); },
      fala: 'Nesta aula, você vai descobrir quem incluiu, alterou ou excluiu um lançamento, e quando.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(500); await c.destacar('.kpi-grid', 2000); },
      fala: 'A trilha é gravada pelo servidor, no momento de cada operação. Ninguém consegue apagar nem alterar.' },
    { acao: async c => { await c.rolar(330); await c.esperar(2200); },
      fala: 'Cada linha mostra a data e a hora, o usuário, a ação, a tela e o que aconteceu. Nas alterações, aparece entre parênteses o campo que mudou.' },
    { acao: async c => { await c.rolar(-150); await c.escolher('#filtroAcao', 'DELETE'); await c.esperar(1700); },
      fala: 'Sumiu um lançamento? Filtre só as exclusões.' },
    { acao: async c => { await c.escolher('#filtroAcao', 'todos'); await c.escolher('#filtroModulo', 'contas_pagar'); await c.esperar(1700); },
      fala: 'Ou escolha a tela, por exemplo Contas a Pagar.' },
    { acao: async c => { await c.escolher('#filtroModulo', 'todos'); await c.digitar('#filtroTexto', 'aluguel'); await c.esperar(1600); },
      fala: 'E pesquise pelo nome, pelo valor ou pelo e-mail de quem fez.' },
    { acao: async c => { await c.clicar('[data-p="90"]'); await c.esperar(1200); await c.mover('#btnImprimir'); await c.destacar('#btnImprimir', 1300); },
      fala: 'Mude o período nos atalhos, e imprima o relatório quando precisar comprovar.' },
    { acao: async c => { await c.cartao('Dica', 'Trilha de Auditoria', '"Sistema" indica rotinas automáticas, como importações e integrações.'); },
      fala: 'Dica. Quando aparece Sistema como usuário, foi uma rotina automática, como uma importação.', legenda: '' }
  ]
};

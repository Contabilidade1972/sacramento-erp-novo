const { base, financeiro } = require('../base');
const dados = Object.assign(base(), financeiro(), { backup_config: [{ cliente_id: 1, ativo: false, frequencia: 'semanal', manter: 8 }] });
let arquivos = [{ name: '2026-12-01_03h00_empresa-1.zip', metadata: { size: 182344 } }, { name: '2026-11-24_03h00_empresa-1.zip', metadata: { size: 179012 } }];
module.exports = {
  arquivo: 'sis_backup.mp4', titulo: 'Backup dos dados', dados,
  storageList: { '1': () => arquivos },
  funcoes: { 'backup-automatico': () => { arquivos = [{ name: '2026-12-08_14h20_empresa-1.zip', metadata: { size: 185210 } }].concat(arquivos); return { ok: true, resultados: [{ registros: 1482, tabelas: 46, tamanho: 185210 }] }; } },
  passos: [
    { antes: async c => { await c.ir('backup_dados.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Backup dos dados', 'Uma cópia de tudo, no seu computador e no servidor'); },
      fala: 'Nesta aula, você vai fazer o backup dos dados da empresa.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.mover('#btnBackup'); await c.destacar('#btnBackup', 1200); },
      fala: 'Para ter uma cópia no seu computador, clique em Gerar backup agora.' },
    { acao: async c => { await c.clicar('#btnBackup'); await c.esperar(3500); },
      fala: 'O sistema lê todas as tabelas da empresa e baixa um arquivo compactado, com uma planilha por tabela e o arquivo completo para restaurar.' },
    { acao: async c => { await c.mover('#a1_ativo'); await c.page.locator('#a1_ativo').scrollIntoViewIfNeeded(); await c.esperar(400); await c.page.locator('#a1_ativo').check(); await c.escolher('#a1_freq', 'semanal'); },
      fala: 'Mais abaixo, ligue o backup automático no servidor e escolha a frequência. Semanal é um bom começo.' },
    { acao: async c => { await c.page.locator('#a1_manter').fill(''); await c.digitar('#a1_manter', '8'); await c.clicar('[onclick="salvarConfig(1)"]'); await c.esperar(1300); },
      fala: 'Diga quantas cópias guardar e clique em Salvar. As mais antigas são apagadas sozinhas.' },
    { acao: async c => { await c.clicar('#a1_agora'); await c.esperar(2500); },
      fala: 'Se quiser, clique em Executar agora para fazer a primeira cópia.' },
    { acao: async c => { await c.page.locator('#a1_lista').scrollIntoViewIfNeeded(); await c.esperar(1800); },
      fala: 'As cópias guardadas aparecem na lista, com o botão para baixar.' },
    { acao: async c => { await c.cartao('Atenção', 'Backup dos dados', 'O arquivo tem dados pessoais e financeiros. Guarde em local seguro e não envie por WhatsApp ou e-mail.'); },
      fala: 'Atenção. O arquivo tem dados pessoais e financeiros. Guarde em local seguro, e não envie por WhatsApp ou e-mail.', legenda: '' }
  ]
};

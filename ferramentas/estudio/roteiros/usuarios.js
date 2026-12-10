const { base } = require('../base');
const dados = base();
const lista = require('../base').rpcsBase().app_listar_usuarios.slice();
module.exports = {
  arquivo: 'sis_usuarios.mp4', titulo: 'Usuários e Permissões', dados,
  rpcs: {
    app_listar_usuarios: () => lista,
    app_admin_salvar_usuario: (a) => { lista.push({ email: a.p_email, perfil: a.p_perfil, acesso_total: a.p_acesso_total, modulos: a.p_modulos || [], cliente_id: 1, is_master: false }); return 'OK'; }
  },
  passos: [
    { antes: async c => { await c.ir('usuarios.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Usuários e Permissões', 'Quem entra no sistema e o que cada pessoa pode usar'); },
      fala: 'Nesta aula, você vai aprender a criar usuários e a definir o que cada um pode acessar.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(700); },
      fala: 'Esta tela é do administrador da empresa. Na lista aparecem as pessoas que já têm acesso, com o perfil de cada uma.' },
    { acao: async c => { await c.mover('#painelForm'); await c.destacar('#painelForm', 2000); },
      fala: 'Para dar acesso a alguém, use o quadro de cadastro, ao lado da lista.' },
    { acao: async c => { await c.digitar('#fEmail', 'paula.rocha@empresaexemplo.com.br'); },
      fala: 'Digite o e-mail da pessoa.' },
    { acao: async c => { await c.digitar('#fSenha', 'Provisoria#2026'); },
      fala: 'Crie uma senha provisória. No primeiro acesso, peça para a pessoa trocar pela chave, no topo da tela.' },
    { acao: async c => { await c.escolher('#fPerfil', 'Usuário'); },
      fala: 'Em perfil, escolha usuário. Administrador pode tudo, inclusive criar outros usuários.' },
    { acao: async c => { await c.escolher('#fAcesso', 'parcial'); await c.esperar(600); },
      fala: 'Em acesso, escolha parcial para liberar só alguns módulos.' },
    { acao: async c => { const ck = c.page.locator('.chk-modulo').filter({ visible: true }); await c.mover('.chk-modulo'); await ck.first().check(); await c.esperar(400); },
      fala: 'Marque os módulos que a pessoa pode usar. O que não estiver marcado fica escondido para ela.' },
    { acao: async c => { await c.clicar('#btnSalvar'); await c.esperar(1500); },
      fala: 'Clique em Salvar. Passe o e-mail e a senha provisória para a pessoa.' },
    { acao: async c => { await c.mover('[onclick^="editar("]'); },
      fala: 'Na lista, o lápis muda as permissões de quem já tem acesso.' },
    { acao: async c => { await c.mover('[onclick^="remover("]'); },
      fala: 'E este botão retira o acesso, quando a pessoa sair da empresa.' },
    { acao: async c => { await c.cartao('Segurança', 'Usuários e Permissões', 'Cada pessoa com o próprio login. Nunca compartilhe a sua senha.'); },
      fala: 'Por segurança, cada pessoa deve ter o próprio login. Assim o sistema registra quem fez cada lançamento.', legenda: '' }
  ]
};

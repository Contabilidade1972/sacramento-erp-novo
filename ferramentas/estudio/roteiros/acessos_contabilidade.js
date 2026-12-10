const { base, d } = require('../base');
const dados = base();
dados.acessos_contabilidade = [
  ['troca_empresa', '', -1], ['consulta_pagina', 'contas_pagar.html', -1], ['consulta_pagina', 'dre.html', -1], ['troca_empresa', '', -6], ['consulta_pagina', 'extrato_bancario.html', -6], ['consulta_pagina', 'contabilidade.html', -12]
].map((a, i) => ({ id: i + 1, contador_cliente_id: 2, empresa_cliente_id: 1, acao: a[0], pagina: a[1], usuario: 'mariana@contabilidademodelo.com.br', criado_em: d(a[2]) + 'T1' + i + ':15:00Z' }));
module.exports = {
  arquivo: 'cont_quem_acessou.mp4', titulo: 'Quem Acessou Minha Empresa', dados,
  rpcs: {
    vinculos_empresa: [{ id: 1, contador_cliente_id: 2, contador_nome: 'Contabilidade Modelo', status: 'Ativo', pode_visualizar: true, pode_trocar_documentos: true, pode_emitir_nf: false, pode_usar_certificado: false, pode_contabilizar: true, concedido_por: 'ana.souza@empresaexemplo.com.br', concedido_em: '2026-11-10T10:00:00Z', criado_em: '2026-11-10T10:00:00Z' }]
  },
  passos: [
    { antes: async c => { await c.ir('acessos_contabilidade.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Quem Acessou Minha Empresa', 'Permissões da contabilidade e registro de cada acesso'); },
      fala: 'Nesta aula, você vai ver o que a sua contabilidade pode fazer no sistema e quando ela acessou a sua empresa.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(600); await c.destacar('#boxModo', 2500); await c.mover('#boxModo'); },
      fala: 'Este quadro mostra quem lança a contabilidade e o fiscal. Por segurança, quem lança é a contabilidade. A empresa consulta tudo.' },
    { acao: async c => { await c.mover('#listaVinculos'); await c.rolar(250); await c.esperar(900); },
      fala: 'Abaixo, as permissões da contabilidade vinculada. Visualizar, trocar documentos, escriturar, emitir notas e usar o certificado.' },
    { acao: async c => { await c.esperar(1200); },
      fala: 'Visualizar e trocar documentos são escolhas do administrador da empresa. Escriturar é controlado pela contabilidade e pelo administrador do sistema.' },
    { acao: async c => { await c.rolar(700); await c.esperar(1000); },
      fala: 'Mais abaixo fica o registro de acessos. Cada vez que a contabilidade abre a sua empresa ou consulta uma tela, fica anotado aqui.' },
    { acao: async c => { await c.clicar("[onclick=\"setPeriodo('7')\"]"); await c.esperar(900); },
      fala: 'Escolha o período, como os últimos sete dias.' },
    { acao: async c => { await c.escolher('#fAcao', 'consulta_pagina'); await c.esperar(900); },
      fala: 'E filtre pelo tipo de acesso, como as telas consultadas.' },
    { acao: async c => { await c.rolar(-1500); await c.mover('[onclick="executarImpressao()"]'); await c.destacar('[onclick="executarImpressao()"]', 1800); },
      fala: 'Imprimir Registro de Acessos gera o documento para guardar. Esse registro não pode ser alterado nem apagado por ninguém.' },
    { acao: async c => { await c.cartao('Transparência', 'Quem Acessou Minha Empresa', 'Tudo registrado, conforme a Lei Geral de Proteção de Dados.'); },
      fala: 'Tudo fica registrado, com transparência, como pede a Lei Geral de Proteção de Dados.', legenda: '' }
  ]
};

const { base, cnpj } = require('../base');
const C1 = cnpj('22333444'), C2 = cnpj('77888111'), N = cnpj('44555777');
const dados = Object.assign(base(), { clientes_contabeis: [
  { id: 1, cliente_id: 2, cnpj: C1.fmt, razao_social: 'Padaria Pão Dourado Ltda', regime_tributario: 'Simples Nacional', cnae: '1091-1/02', cidade: 'Belo Horizonte - MG', status: 'Ativo' },
  { id: 2, cliente_id: 2, cnpj: C2.fmt, razao_social: 'Oficina Mecânica Avenida Ltda', regime_tributario: 'Lucro Presumido', cnae: '4520-0/01', cidade: 'Contagem - MG', status: 'Ativo' }
] });
module.exports = {
  arquivo: 'esc_carteira_clientes.mp4', titulo: 'Escritório contábil — carteira de clientes', dados,
  sessao: { usuario: { cliente_id: 2, empresa_nome: 'Contabilidade Modelo Ltda' }, email: 'paula.souza@contabilidademodelo.com.br', nome: 'Paula Contadora' },
  cnpjs: { [N.num]: { razao_social: 'MERCADINHO BOA VIZINHANCA LTDA', cnae_fiscal: 4712100, cnae_fiscal_descricao: 'Comércio varejista de mercadorias em geral', logradouro: 'RUA DAS FLORES', numero: '45', bairro: 'SANTA EFIGENIA', municipio: 'BELO HORIZONTE', uf: 'MG', opcao_pelo_simples: true } },
  passos: [
    { antes: async c => { await c.ir('gestao_escritorio.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Escritório contábil', 'Carteira de clientes da contabilidade'); },
      fala: 'Nesta aula, a contabilidade vai montar a carteira de clientes do escritório.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.digitar('#busca_cnpj', N.fmt); await c.clicar('[onclick="consultarCnpjAutomatico()"]'); await c.esperar(1800); },
      fala: 'Digite o C N P J do cliente e clique em Consultar. Os dados vêm da Receita Federal.' },
    { acao: async c => { await c.destacar('#cli_razao', 900); await c.destacar('#cli_regime', 1500); },
      fala: 'Confira a razão social e o regime tributário. Simples Nacional e M E I vêm da Receita. Lucro Presumido ou Real, escolha aqui.' },
    { acao: async c => { await c.clicar('[onclick="salvarClienteContabil()"]'); await c.esperar(1800); await c.rolar(400); await c.esperar(1500); },
      fala: 'Clique em Adicionar à Carteira. O cliente entra na lista do escritório.' },
    { acao: async c => { await c.rolar(-400); await c.clicar('button.aba-btn >> nth=1'); await c.esperar(1600); },
      fala: 'Os prazos e as obrigações de cada cliente ficam no Calendário Fiscal, com status e comprovante de entrega.' },
    { acao: async c => { await c.clicar('button.aba-btn >> nth=2'); await c.esperar(1600); },
      fala: 'E a troca de documentos com os clientes é feita em Documentos Contábeis, com o histórico de cada item.' },
    { acao: async c => { await c.cartao('Dica', 'Escritório contábil', 'Cliente que usa o Sacramento ERP? Peça a ele para liberar o acesso em Acessos da Contabilidade.'); },
      fala: 'Dica. Se o cliente também usa o Sacramento E R P, peça a ele para liberar o acesso da contabilidade. Assim você consulta e escritura direto na empresa dele.', legenda: '' }
  ]
};

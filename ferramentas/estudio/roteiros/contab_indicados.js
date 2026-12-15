const { base, d } = require('../base');
const crypto = require('crypto');
const senhaTeste = 'Prov' + crypto.randomBytes(4).toString('hex') + '7';
const lista = [
  { cliente_id: 21, nome: 'Oficina Avenida Ltda', cnpj: '42.555.666/0001-56', tipo: 'degustacao', situacao: 'degustacao', dias_restantes: 18, fim_degustacao: d(18), limite: 5, em_degustacao: 1 },
  { cliente_id: 22, nome: 'Padaria Pão Dourado Ltda', cnpj: '42.111.222/0001-21', tipo: 'licenciado', situacao: 'ativo', limite: 5, em_degustacao: 1 }
];
module.exports = {
  arquivo: 'cont_indicar_clientes.mp4', titulo: 'Contabilidade: cadastrar clientes indicados', dados: base(),
  rpcs: {
    contab_meus_indicados: () => lista,
    contab_indicar_cliente: a => { lista.unshift({ cliente_id: 23, nome: a.p_razao, cnpj: '42.777.888/0001-13', tipo: 'degustacao', situacao: 'degustacao', dias_restantes: 30, fim_degustacao: d(30), limite: 5, em_degustacao: 2 }); lista.forEach(l => l.em_degustacao = 2); return 23; },
    contab_vincular_usuario_indicado: () => 'OK'
  },
  passos: [
    { antes: async c => { await c.ir('contab_indicados.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'Clientes indicados', 'Para escritórios de contabilidade'); },
      fala: 'Nesta aula, o escritório de contabilidade cadastra um cliente para testar o sistema por trinta dias.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(400); await c.destacar('#painel', 1800); },
      fala: 'A lista mostra cada cliente indicado, a situação e quantos dias faltam da degustação.' },
    { acao: async c => { await c.clicar('#btnNovo'); await c.esperar(600); await c.digitar('#nCnpj', '42777888000113'); await c.digitar('#nRazao', 'Transportes Rápido Minas Ltda'); },
      fala: 'Clique em Cadastrar cliente. Digite o C N P J e a razão social.' },
    { acao: async c => { await c.digitar('#nTel', '(31) 3333-4000'); await c.digitar('#nEmail', 'adm@rapidominas.com.br'); await c.digitar('#nSenha', senhaTeste); },
      fala: 'Informe o e-mail de quem vai administrar e uma senha provisória, com letras e números.' },
    { acao: async c => { await c.clicar('#btnSalvarNovo'); await c.esperar(2400); },
      fala: 'Clique em Cadastrar. A degustação começa na hora, e o cliente já pode entrar.' },
    { acao: async c => { await c.destacar('[onclick="abrirAcesso(23)"]', 1500); },
      fala: 'Se faltar um acesso, use Criar acesso. No fim do teste, o cliente decide se licencia ou fica só com a Comunicação.' },
    { acao: async c => { await c.cartao('Dica', 'Clientes indicados', 'Peça ao cliente para trocar a senha provisória no primeiro acesso.'); },
      fala: 'Dica. Peça ao cliente para trocar a senha provisória no primeiro acesso.', legenda: '' }
  ]
};

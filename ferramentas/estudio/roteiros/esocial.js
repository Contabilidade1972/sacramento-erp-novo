const { base } = require('../base');
const E = require('/home/claude/sacramento-erp-novo/api/_esocial.js');
const dados = base();
Object.assign(dados.clientes_contratantes[0], { data_abertura: '2018-05-02', esocial_class_trib: '01' });
const CNPJ = '12345678000195';
const apis = {
  '/api/esocial': (req) => {
    let b = {}; try { b = JSON.parse(req.postData() || '{}'); } catch (e) {}
    if (b.acao === 'previa_s1000') { const r = E.montarS1000({ cnpj: CNPJ, ambiente: 2, iniValid: '2019-01', classTrib: b.class_trib || '01', indPorte: false, indOptRegEletron: 0 }); return { ok: true, ambiente: 'producao_restrita', evento: 'S-1000', id: r.id, razao_social: 'Empresa Exemplo Comércio e Serviços Ltda', xml: r.xml }; }
    if (b.acao === 'previa_s1010') { return { ok: true, ambiente: 'producao_restrita', evento: 'S-1010', eventos: E.RUBRICAS_BASE.slice(0, 8).map((r, i) => { const x = E.montarS1010({ cnpj: CNPJ, ambiente: 2, iniValid: '2019-01', seq: i + 1 }, r); return { rubrica: r.cod, descricao: r.dsc, id: x.id, xml: x.xml }; }) }; }
    if (b.acao === 'senhas_guardadas') return { ok: true, guardadas: [] };
    return { ok: true, envios: [] };
  }
};
module.exports = {
  arquivo: 'fis_esocial.mp4', titulo: 'eSocial', dados, apis, rpcs: { contab_pode: true },
  passos: [
    { antes: async c => { await c.ir('fiscal_esocial.html'); await c.cartao('Sacramento ERP · Vídeo-aula', 'eSocial', 'Prévia dos eventos e envio ao ambiente de testes do governo'); },
      fala: 'Nesta aula, você vai conhecer a tela do eSocial.', legenda: '' },
    { acao: async c => { await c.cartao(); await c.esperar(700); },
      fala: 'O eSocial recebe as informações do empregador, da folha e dos trabalhadores. Esta tela monta os eventos com os dados do sistema.' },
    { acao: async c => { await c.escolher('#classTrib', '01'); await c.clicar('#btnPrevia'); await c.esperar(1500); },
      fala: 'Escolha a classificação tributária e clique em Gerar prévia do S mil. É o evento com os dados da empresa.' },
    { acao: async c => { await c.rolar(300); await c.esperar(1500); },
      fala: 'O sistema mostra o arquivo X M L pronto, assinado depois com o certificado. Dá para copiar ou baixar.' },
    { acao: async c => { await c.clicar('#btnPrevia10'); await c.esperar(1500); await c.rolar(250); await c.esperar(1000); },
      fala: 'A prévia do S mil e dez traz a tabela de rubricas: salário, pró-labore, horas extras, férias e as demais verbas.' },
    { acao: async c => { await c.rolar(500); await c.mover('#fpComp'); await c.destacar('#btnPreviaFolha', 1500); await c.destacar('#btnPreviaResc', 1500); },
      fala: 'Mais abaixo, a folha do mês gera os eventos de remuneração, de pagamento e o fechamento. E as rescisões geram o S dois mil, duzentos e noventa e nove.' },
    { acao: async c => { await c.rolar(500); await c.mover('#tEvento'); await c.destacar('#tEvento', 1500); await c.destacar('#btnEnviarTeste', 1500); },
      fala: 'Por fim, o envio ao ambiente de testes do governo. Escolha o certificado e o evento, e envie. A resposta do eSocial aparece na lista de envios.' },
    { acao: async c => { await c.mover('#tGuardar'); await c.destacar('#tGuardar', 1800); },
      fala: 'A senha do certificado pode ser guardada protegida, para não precisar digitar toda vez.' },
    { acao: async c => { await c.cartao('Importante', 'eSocial', 'O envio é feito pela contabilidade. Empresa sem funcionários nem pró-labore também informa o mês sem movimento.'); },
      fala: 'Importante. O envio é feito pela contabilidade. Mesmo sem funcionários e sem pró-labore, a empresa informa o mês sem movimento.', legenda: '' }
  ]
};

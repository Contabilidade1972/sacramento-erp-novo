// POST /api/esocial  { acao: 'previa_s1000' | 'previa_s1010' | 'previa_s2200', cliente_id, class_trib? }
// Monta o XML do S-1000 (informacoes do empregador) para CONFERENCIA. Nada e enviado ao governo.
// enviar_restrita / consultar_restrita: envio real ao ambiente de TESTES (producao restrita), com o A1 do cofre e a senha digitada na hora.
const B = require('./_banco');
const E = require('./_esocial');
const N = require('./_nfse_nacional');

function resp(res, code, obj) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}
function lerCorpo(req) {
  return new Promise(function (resolve, reject) {
    if (req.body && typeof req.body === 'object') return resolve(req.body);
    let s = '';
    req.on('data', function (d) { s += d; if (s.length > 100000) { reject(new Error('Corpo grande demais.')); req.destroy(); } });
    req.on('end', function () { try { resolve(s ? JSON.parse(s) : {}); } catch (e) { reject(new Error('Pedido inválido.')); } });
    req.on('error', reject);
  });
}
const limpa = function (s) { return String(s == null ? '' : s).trim(); };
// Mês (AAAA-MM) do início da validade das tabelas: abertura da empresa (aceita AAAA-MM-DD ou DD/MM/AAAA),
// mas nunca antes do início do eSocial para o grupo do Simples/ME (eventos de tabela desde 01/2019).
function mesInicioValidade(abertura) {
  const t = limpa(abertura); let m = '';
  if (/^\d{4}-\d{2}/.test(t)) m = t.slice(0, 7);
  else { const b = t.match(/^(\d{2})\/(\d{2})\/(\d{4})/); if (b) m = b[3] + '-' + b[2]; }
  if (!m) return '';
  return m < '2019-01' ? '2019-01' : m;
}

const soDig = function (s) { return String(s == null ? '' : s).replace(/\D/g, ''); };
const msgSegura = function (e) { return String((e && e.message) || e || 'Erro').replace(/[A-Za-z0-9+\/=_-]{40,}/g, '***').slice(0, 300); };
async function baixarCofre(path) {
  const base = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) throw new Error('Servidor sem as chaves do Supabase.');
  const h = { apikey: key }; if (String(key).startsWith('eyJ')) h.Authorization = 'Bearer ' + key;
  const r = await fetch(base + '/storage/v1/object/cofre-certificados/' + path.split('/').map(encodeURIComponent).join('/'), { headers: h });
  if (!r.ok) throw new Error('Não encontrei o arquivo do certificado no cofre.');
  return Buffer.from(await r.arrayBuffer());
}
// Abre o A1 do cofre com a senha digitada agora (a senha nunca é gravada) e confere se é da empresa.
function aadSenha(certId, cid) { return 'cert-senha:' + certId + ':' + cid; }
async function guardarSenha(cid, certId, senha, quem) {
  await B.sbFetch('/rest/v1/certificados_senhas?on_conflict=certificado_id', { method: 'POST', service: true, prefer: 'resolution=merge-duplicates',
    body: { certificado_id: certId, cliente_id: cid, senha_cifrada: B.cifrar(senha, aadSenha(certId, cid)), guardada_por: quem, guardada_em: new Date().toISOString() } });
}
async function abrirCertificado(cid, certificadoId, senha, cnpjEmpresa) {
  const certId = parseInt(certificadoId, 10);
  if (!certId) throw new Error('Escolha o certificado.');
  let guardada = false;
  if (!senha) {
    // sem senha digitada: usa a guardada (criptografada) deste certificado, se houver
    const gs = await B.sbFetch('/rest/v1/certificados_senhas?certificado_id=eq.' + certId + '&cliente_id=eq.' + cid + '&select=senha_cifrada', { service: true });
    const g = Array.isArray(gs) ? gs[0] : null;
    if (!g) throw new Error('Digite a senha do certificado (ou guarde a senha dele uma vez).');
    try { senha = B.decifrar(g.senha_cifrada, aadSenha(certId, cid)); guardada = true; } catch (e) { throw new Error('Não consegui abrir a senha guardada. Digite a senha de novo e guarde outra vez.'); }
  }
  const cr = await B.sbFetch('/rest/v1/certificados_digitais?id=eq.' + certId + '&cliente_id=eq.' + cid + '&select=id,tipo,status,validade_fim,pfx_path', { service: true });
  const cert = Array.isArray(cr) ? cr[0] : null;
  if (!cert || !cert.pfx_path) throw new Error('Esse certificado não está guardado no cofre.');
  if (cert.tipo !== 'A1' || cert.status !== 'ativo') throw new Error('Use um certificado A1 ativo.');
  if (cert.validade_fim && new Date(cert.validade_fim + 'T23:59:59') < new Date()) throw new Error('Certificado vencido.');
  const pfx = await baixarCofre(cert.pfx_path);
  let aberto;
  try { aberto = N.abrirPfx(pfx, senha); } catch (e) {
    if (guardada) throw new Error('A senha guardada não abre mais este certificado. Digite a senha e guarde de novo.');
    // diagnóstico sem expor a senha: a leitura nativa do Node confirma se a senha confere com este arquivo
    let nativo = null;
    try { require('tls').createSecureContext({ pfx: pfx, passphrase: senha }); nativo = 'ok'; } catch (e2) { nativo = String(e2 && e2.message || e2); }
    const mac = /MAC could not be verified/i.test(String(e && e.message));
    if (nativo === 'ok') throw new Error('A senha confere, mas o formato deste arquivo .pfx não pôde ser lido pelo sistema (' + String(e && e.message || e).slice(0, 80) + '). Avise o suporte.');
    if (/unsupported/i.test(nativo) && !mac) throw new Error('Não consegui ler este arquivo .pfx (formato antigo ou danificado). Envie de novo o arquivo do certificado em Certificados Digitais.');
    throw new Error('A senha não abre o arquivo de certificado guardado no cofre (' + (pfx.length) + ' bytes, enviado em Certificados Digitais). Confira a senha ou envie de novo o arquivo .pfx correto.' + (/[^\x20-\x7e]/.test(senha) ? ' A senha tem acento ou caractere especial: confira se foi digitada igual.' : ''));
  }
  const cn = (aberto.cert.subject.getField('CN') || {}).value || ''; const m = cn.match(/:(\d{14})$/);
  if (!m || m[1].slice(0, 8) !== soDig(cnpjEmpresa).slice(0, 8)) throw new Error('O certificado não é desta empresa. Envio bloqueado por segurança.');
  return { keyPem: aberto.keyPem, certPem: aberto.certPem, cnpjCert: m[1], certId: certId, senhaGuardada: guardada, _senha: senha };
}


module.exports = async function (req, res) {
  try {
    if (req.method !== 'POST') return resp(res, 405, { ok: false, erro: 'Use POST.' });
    const auth = String(req.headers.authorization || '');
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    if (!token) return resp(res, 401, { ok: false, erro: 'Faça login novamente.' });
    const b = await lerCorpo(req);
    const acao = limpa(b.acao);
    const cid = parseInt(b.cliente_id, 10);
    if (!cid) return resp(res, 400, { ok: false, erro: 'Empresa não informada.' });
    if (!(await B.podeGerir(token, cid))) return resp(res, 403, { ok: false, erro: 'Somente o administrador da empresa pode gerar eventos do eSocial.' });
    // Envio, consulta e senha do certificado: só quem lança o fiscal (a contabilidade, o Master ou a empresa com contabilidade própria)
    if (['enviar_restrita', 'consultar_restrita', 'guardar_senha', 'esquecer_senha'].indexOf(acao) >= 0) {
      const pode = await B.sbFetch('/rest/v1/rpc/contab_pode', { method: 'POST', token: token, body: { p_cliente: cid } });
      if (pode !== true) return resp(res, 403, { ok: false, erro: 'O envio ao eSocial desta empresa é feito pela contabilidade. Peça à contabilidade ou ao administrador do sistema.' });
    }

    if (acao === 'previa_s1000') {
      const rows = await B.sbFetch('/rest/v1/clientes_contratantes?id=eq.' + cid + '&select=id,razao_social,cnpj,data_abertura', { service: true });
      const emp = Array.isArray(rows) ? rows[0] : null;
      if (!emp || !emp.cnpj) return resp(res, 404, { ok: false, erro: 'Empresa sem CNPJ cadastrado.' });
      const ini = mesInicioValidade(emp.data_abertura);
      if (!ini) return resp(res, 400, { ok: false, erro: 'Cadastre a data de abertura da empresa.' });
      const r = E.montarS1000({
        cnpj: emp.cnpj,
        ambiente: 2, // sempre producao restrita (testes) nesta etapa
        iniValid: ini,
        classTrib: limpa(b.class_trib) || limpa(emp.esocial_class_trib) || '01',
        indPorte: false, indOptRegEletron: 0
      });
      return resp(res, 200, { ok: true, ambiente: 'producao_restrita', evento: 'S-1000', id: r.id, razao_social: emp.razao_social, xml: r.xml });
    }
    if (acao === 'previa_s1010') {
      const rows = await B.sbFetch('/rest/v1/clientes_contratantes?id=eq.' + cid + '&select=id,razao_social,cnpj,data_abertura', { service: true });
      const emp = Array.isArray(rows) ? rows[0] : null;
      if (!emp || !emp.cnpj) return resp(res, 404, { ok: false, erro: 'Empresa sem CNPJ cadastrado.' });
      const ab = mesInicioValidade(emp.data_abertura);
      if (!ab) return resp(res, 400, { ok: false, erro: 'Cadastre a data de abertura da empresa.' });
      const eventos = E.RUBRICAS_BASE.map(function (r, i) {
        const x = E.montarS1010({ cnpj: emp.cnpj, ambiente: 2, iniValid: ab, seq: i + 1 }, r);
        return { rubrica: r.cod, descricao: r.dsc, id: x.id, xml: x.xml };
      });
      return resp(res, 200, { ok: true, ambiente: 'producao_restrita', evento: 'S-1010', razao_social: emp.razao_social, eventos: eventos });
    }
    if (acao === 'previa_s2200') {
      // Pre-visualizacao com dados FICTICIOS de teste (nenhuma pessoa real, nada e enviado).
      const rows = await B.sbFetch('/rest/v1/clientes_contratantes?id=eq.' + cid + '&select=id,razao_social,cnpj', { service: true });
      const emp = Array.isArray(rows) ? rows[0] : null;
      if (!emp || !emp.cnpj) return resp(res, 404, { ok: false, erro: 'Empresa sem CNPJ cadastrado.' });
      const a = E.montarS2200({ cnpj: emp.cnpj, ambiente: 2, seq: 1, trabalhador: E.TESTE_TRABALHADOR,
        vinculo: { matricula: 'TESTE001', dtAdm: '2026-12-16', cnpjSindicato: '00000000000191', cargo: 'ANALISTA DE TESTE', cbo: '252105', salario: 3000 } });
      const t = E.montarS2300({ cnpj: emp.cnpj, ambiente: 2, seq: 2, trabalhador: E.TESTE_TRABALHADOR, vinculo: { dtInicio: '2026-12-01', codCateg: '701' } });
      const e5 = E.montarS1005({ cnpj: emp.cnpj, ambiente: 2, seq: 4, iniValid: '2025-07', cnaePrep: '7210000' });
      const l0 = E.montarS1020({ cnpj: emp.cnpj, ambiente: 2, seq: 5, iniValid: '2025-07', codLotacao: 'LOT01', tpLotacao: '01', fpas: '515', codTercs: '0000' });
      const r = E.montarS1200({ cnpj: emp.cnpj, ambiente: 2, seq: 3, perApur: '2026-12', cpf: E.TESTE_TRABALHADOR.cpf, matricula: 'TESTE001', itens: [{ cod: 'SAL001', valor: 3000 }] });
      const pg = E.montarS1210({ cnpj: emp.cnpj, ambiente: 2, seq: 6, perApur: '2027-01', cpf: E.TESTE_TRABALHADOR.cpf,
        pagamentos: [{ dtPgto: '2027-01-07', tpPgto: 1, perRef: '2026-12', ideDmDev: 'DM001', vrLiq: 2765.40 }] });
      const fe = E.montarS1299({ cnpj: emp.cnpj, ambiente: 2, seq: 7, perApur: '2026-12', temRemun: true, temPgtos: false });
      const dl = E.montarS2299({ cnpj: emp.cnpj, ambiente: 2, seq: 8, cpf: E.TESTE_TRABALHADOR.cpf, matricula: 'TESTE001', motivo: 'sem_justa',
        dtDeslig: '2026-12-20', dtProjFimAPI: '2027-01-19', indSimples: 1,
        verbas: [{ cod: 'SAL', valor: 2000 }, { cod: 'AVI', valor: 3000 }, { cod: '13P', valor: 3000 }, { cod: 'FPR', valor: 3000 }, { cod: 'FPT', valor: 1000 }, { cod: 'INS', valor: 180 }] });
      return resp(res, 200, { ok: true, ambiente: 'producao_restrita', razao_social: emp.razao_social, eventos: [
        { rubrica: 'S-2200', descricao: 'Admissao (CLT) - dados ficticios de teste', id: a.id, xml: a.xml },
        { rubrica: 'S-2300', descricao: 'Trabalhador sem vinculo (autonomo) - dados ficticios de teste', id: t.id, xml: t.xml },
        { rubrica: 'S-1200', descricao: 'Remuneracao de 12/2026 (so salario) - dados ficticios de teste', id: r.id, xml: r.xml },
        { rubrica: 'S-1005', descricao: 'Estabelecimento (matriz) - CNAE 7210000 de teste, confirmar com a contabilidade', id: e5.id, xml: e5.xml },
        { rubrica: 'S-1020', descricao: 'Lotacao tributaria LOT01 - FPAS 515, terceiros 0000 (Simples), confirmar', id: l0.id, xml: l0.xml },
        { rubrica: 'S-1210', descricao: 'Pagamento em 07/01/2027 da folha de 12/2026 - dados ficticios de teste', id: pg.id, xml: pg.xml },
        { rubrica: 'S-1299', descricao: 'Fechamento da folha de 12/2026 - dados ficticios de teste', id: fe.id, xml: fe.xml },
        { rubrica: 'S-2299', descricao: 'Desligamento sem justa causa com aviso indenizado - dados ficticios de teste (incidencias das rubricas conforme a lei)', id: dl.id, xml: dl.xml } ] });
    }
    if (acao === 'previa_folha') {
      // Eventos S-1200, S-1210 e S-1299 com os dados REAIS da folha gravada (so previa: nada e enviado).
      const comp = limpa(b.competencia), dtPg = limpa(b.data_pagamento);
      if (!/^\d{4}-\d{2}$/.test(comp)) return resp(res, 400, { ok: false, erro: 'Informe a competência (mês da folha).' });
      const rows = await B.sbFetch('/rest/v1/clientes_contratantes?id=eq.' + cid + '&select=id,razao_social,cnpj', { service: true });
      const emp = Array.isArray(rows) ? rows[0] : null;
      if (!emp || !emp.cnpj) return resp(res, 404, { ok: false, erro: 'Empresa sem CNPJ cadastrado.' });
      const cps = await B.sbFetch('/rest/v1/folha_competencias?cliente_id=eq.' + cid + '&competencia=eq.' + encodeURIComponent(comp) + '&select=id,status,calculada_em', { service: true });
      const cp = Array.isArray(cps) ? cps[0] : null;
      if (!cp || !cp.calculada_em) return resp(res, 404, { ok: false, erro: 'A folha de ' + comp + ' ainda não foi calculada.' });
      const itens = await B.sbFetch('/rest/v1/folha_itens?competencia_id=eq.' + cp.id + '&cliente_id=eq.' + cid + '&select=colaborador_id,nome,cpf,liquido,detalhe', { service: true });
      const ids = (itens || []).map(function (x) { return x.colaborador_id; }).filter(Boolean);
      const cols = ids.length ? await B.sbFetch('/rest/v1/colaboradores_rh?cliente_id=eq.' + cid + '&id=in.(' + ids.join(',') + ')&select=id,matricula,categoria_esocial', { service: true }) : [];
      const porId = {}; (cols || []).forEach(function (c) { porId[c.id] = c; });
      const r = E.eventosDaFolha({ cnpj: emp.cnpj, ambiente: 2, competencia: comp, dataPagamento: dtPg, codLotacao: 'LOT01',
        itens: (itens || []).map(function (x) { const c = porId[x.colaborador_id] || {}; return { colaborador_id: x.colaborador_id, nome: x.nome, cpf: x.cpf, liquido: x.liquido, detalhe: x.detalhe || [], matricula: c.matricula, codCateg: c.categoria_esocial }; }) });
      if (cp.status !== 'fechada') r.avisos.unshift('A competência ' + comp + ' ainda não está fechada: os valores podem mudar.');
      return resp(res, 200, { ok: true, ambiente: 'producao_restrita', razao_social: emp.razao_social, eventos: r.eventos, avisos: r.avisos });
    }
    if (acao === 'previa_rescisoes') {
      // S-2299 com os dados REAIS das rescisões efetivadas no mês (so previa: nada e enviado).
      const comp = limpa(b.competencia);
      if (!/^\d{4}-\d{2}$/.test(comp)) return resp(res, 400, { ok: false, erro: 'Informe o mês dos desligamentos.' });
      const rows = await B.sbFetch('/rest/v1/clientes_contratantes?id=eq.' + cid + '&select=id,razao_social,cnpj', { service: true });
      const emp = Array.isArray(rows) ? rows[0] : null;
      if (!emp || !emp.cnpj) return resp(res, 404, { ok: false, erro: 'Empresa sem CNPJ cadastrado.' });
      const ano = Number(comp.slice(0, 4)), mes = Number(comp.slice(5, 7)), ult = new Date(ano, mes, 0).getDate();
      const rs = await B.sbFetch('/rest/v1/folha_rescisoes?cliente_id=eq.' + cid + '&data_desligamento=gte.' + comp + '-01&data_desligamento=lte.' + comp + '-' + String(ult).padStart(2, '0') + '&select=id,colaborador_id,nome,cpf,data_desligamento,motivo,aviso,dados&order=data_desligamento', { service: true });
      const lista = Array.isArray(rs) ? rs : [];
      if (!lista.length) return resp(res, 404, { ok: false, erro: 'Nenhuma rescisão efetivada em ' + comp + '.' });
      const ids = lista.map(function (x) { return x.colaborador_id; }).filter(Boolean);
      const cols = ids.length ? await B.sbFetch('/rest/v1/colaboradores_rh?cliente_id=eq.' + cid + '&id=in.(' + ids.join(',') + ')&select=id,matricula', { service: true }) : [];
      const porId = {}; (cols || []).forEach(function (c) { porId[c.id] = c; });
      const eventos = [], avisos = ['Empresa do Simples Nacional: o evento sai com indSimples = 1 (contribuição substituída). Se a empresa for do Anexo IV, troque para 2 antes de enviar.'];
      lista.forEach(function (x, i) {
        try {
          const r = E.eventoDaRescisao(x, porId[x.colaborador_id], { cnpj: emp.cnpj, ambiente: 2, seq: i + 1, indSimples: 1 });
          r.avisos.forEach(function (a) { avisos.push(a); });
          eventos.push({ rubrica: 'S-2299', descricao: 'Desligamento de ' + (x.nome || '') + ' em ' + String(x.data_desligamento).slice(0, 10).split('-').reverse().join('/'), id: r.evento.id, xml: r.evento.xml });
        } catch (e) { avisos.push((x.nome || 'Rescisão') + ': ' + String((e && e.message) || e)); }
      });
      return resp(res, 200, { ok: true, ambiente: 'producao_restrita', razao_social: emp.razao_social, eventos: eventos, avisos: avisos });
    }
    if (acao === 'senhas_guardadas') {
      const gs = await B.sbFetch('/rest/v1/certificados_senhas?cliente_id=eq.' + cid + '&select=certificado_id,guardada_por,guardada_em', { service: true });
      return resp(res, 200, { ok: true, guardadas: Array.isArray(gs) ? gs : [] });
    }
    if (acao === 'guardar_senha') {
      // confere a senha abrindo o arquivo do cofre e se ele é do titular cadastrado (CNPJ ou CPF); só então guarda, criptografada.
      // Assim a senha é digitada uma única vez por certificado, até o vencimento (igual aos sistemas contábeis com A1).
      if (!String(b.senha || '')) return resp(res, 400, { ok: false, erro: 'Digite a senha do certificado.' });
      const certId = parseInt(b.certificado_id, 10);
      if (!certId) return resp(res, 400, { ok: false, erro: 'Escolha o certificado.' });
      const cr = await B.sbFetch('/rest/v1/certificados_digitais?id=eq.' + certId + '&cliente_id=eq.' + cid + '&select=id,tipo,validade_fim,pfx_path,cnpj_cpf_titular', { service: true });
      const cert = Array.isArray(cr) ? cr[0] : null;
      if (!cert || !cert.pfx_path) return resp(res, 400, { ok: false, erro: 'Esse certificado não está guardado no cofre.' });
      if (cert.tipo !== 'A1') return resp(res, 400, { ok: false, erro: 'Só certificados A1 têm senha guardada.' });
      if (cert.validade_fim && new Date(cert.validade_fim + 'T23:59:59') < new Date()) return resp(res, 400, { ok: false, erro: 'Certificado vencido.' });
      let aberto;
      try { aberto = N.abrirPfx(await baixarCofre(cert.pfx_path), String(b.senha)); }
      catch (e) { return resp(res, 400, { ok: false, erro: 'A senha não abre o arquivo deste certificado. Confira a senha.' }); }
      const cn = (aberto.cert.subject.getField('CN') || {}).value || ''; const m = cn.match(/:(\d{11}|\d{14})$/);
      const docCad = soDig(cert.cnpj_cpf_titular);
      if (!m || (docCad && m[1] !== docCad)) return resp(res, 400, { ok: false, erro: 'O arquivo do cofre não é do titular cadastrado. Senha não guardada.' });
      await guardarSenha(cid, certId, String(b.senha), await B.emailDoToken(token));
      return resp(res, 200, { ok: true });
    }
    if (acao === 'esquecer_senha') {
      const certId = parseInt(b.certificado_id, 10);
      if (!certId) return resp(res, 400, { ok: false, erro: 'Escolha o certificado.' });
      await B.sbFetch('/rest/v1/certificados_senhas?certificado_id=eq.' + certId + '&cliente_id=eq.' + cid, { method: 'DELETE', service: true });
      return resp(res, 200, { ok: true });
    }
    if (acao === 'enviar_restrita' || acao === 'consultar_restrita') {
      // Envio REAL ao ambiente de TESTES do eSocial (produção restrita: sem efeito legal). Produção fica para depois.
      const rows = await B.sbFetch('/rest/v1/clientes_contratantes?id=eq.' + cid + '&select=id,razao_social,cnpj,data_abertura,cnae_principal,esocial_class_trib,esocial_fpas,esocial_cod_tercs,esocial_fap', { service: true });
      const emp = Array.isArray(rows) ? rows[0] : null;
      if (!emp || soDig(emp.cnpj).length !== 14) return resp(res, 404, { ok: false, erro: 'Empresa sem CNPJ cadastrado.' });
      let cred;
      try { cred = await abrirCertificado(cid, b.certificado_id, String(b.senha == null ? '' : b.senha), emp.cnpj); }
      catch (e) { return resp(res, 400, { ok: false, erro: msgSegura(e) }); }
      const quem = await B.emailDoToken(token);
      // senha digitada + pedido de guardar: só grava depois de a senha abrir o certificado e ele ser desta empresa
      if (b.guardar_senha === true && !cred.senhaGuardada) await guardarSenha(cid, cred.certId, cred._senha, quem);
      delete cred._senha;
      const url = E.WS.producao_restrita;

      if (acao === 'consultar_restrita') {
        const envioId = parseInt(b.envio_id, 10);
        const er = await B.sbFetch('/rest/v1/esocial_envios?id=eq.' + envioId + '&cliente_id=eq.' + cid + '&select=id,protocolo,eventos', { service: true });
        const env = Array.isArray(er) ? er[0] : null;
        if (!env || !env.protocolo) return resp(res, 404, { ok: false, erro: 'Envio não encontrado ou sem protocolo.' });
        let r;
        try { r = await E.postSoap(url.consulta, E.ACAO_CONS, E.montarConsultaLote(env.protocolo).soap, cred); }
        catch (e) { return resp(res, 502, { ok: false, erro: 'Não consegui falar com o eSocial: ' + msgSegura(e) }); }
        const ret = E.lerRetornoConsulta(r.texto);
        const status = ret.emProcessamento ? 'enviado' : (ret.ok && ret.eventos.every(function (x) { return x.cdResposta === '201' || x.cdResposta === '202'; }) ? 'processado' : 'erro');
        await B.sbFetch('/rest/v1/esocial_envios?id=eq.' + envioId + '&cliente_id=eq.' + cid, { method: 'PATCH', service: true,
          body: { status: status, cd_resposta: ret.cdResposta, desc_resposta: ret.descResposta, retorno: ret, consultado_em: new Date().toISOString() } });
        return resp(res, 200, { ok: true, status: status, retorno: ret, http: r.status });
      }

      // eventos de tabela do empregador (grupo 1), montados com os dados do cadastro
      const qual = limpa(b.evento);
      const ini = limpa(b.ini_valid) || mesInicioValidade(emp.data_abertura);
      if (!/^\d{4}-\d{2}$/.test(ini)) return resp(res, 400, { ok: false, erro: 'Informe o início da validade (mês/ano) ou cadastre a data de abertura da empresa.' });
      const quando = new Date();
      let evs = [];
      if (qual === 'S-1000') evs = [{ tipo: 'S-1000', descricao: 'Informações do empregador', ev: E.montarS1000({ cnpj: soDig(emp.cnpj), ambiente: 2, quando: quando, seq: 1, iniValid: ini, classTrib: limpa(b.class_trib) || '01', indPorte: false, indOptRegEletron: 0 }) }];
      else if (qual === 'S-1005') {
        const cnae = soDig(b.cnae || emp.cnae_principal);
        if (cnae.length !== 7) return resp(res, 400, { ok: false, erro: 'Informe o CNAE (7 dígitos) da atividade preponderante.' });
        evs = [{ tipo: 'S-1005', descricao: 'Estabelecimento (matriz)', ev: E.montarS1005({ cnpj: soDig(emp.cnpj), ambiente: 2, quando: quando, seq: 1, iniValid: ini, cnaePrep: cnae, fap: limpa(b.fap) || limpa(emp.esocial_fap) || null }) }]; // FAP só quando o eSocial não tem o da empresa (ocorrência 1801); se já tem, recusa (1737)
      } else if (qual === 'S-1020') evs = [{ tipo: 'S-1020', descricao: 'Lotação tributária LOT01', ev: E.montarS1020({ cnpj: soDig(emp.cnpj), ambiente: 2, quando: quando, seq: 1, iniValid: ini, codLotacao: 'LOT01', tpLotacao: '01', fpas: limpa(b.fpas) || limpa(emp.esocial_fpas) || '515', codTercs: limpa(b.cod_tercs) || limpa(emp.esocial_cod_tercs) || '0000' }) }];
      else if (qual === 'S-1010') {
        // só as rubricas que ainda não têm recibo no histórico desta empresa
        const hist = await B.sbFetch('/rest/v1/esocial_envios?cliente_id=eq.' + cid + '&ambiente=eq.producao_restrita&select=eventos,retorno', { service: true });
        const aceitas = {};
        (hist || []).forEach(function (h) {
          const okIds = {}; (((h.retorno || {}).eventos) || []).forEach(function (e) { if (e.nrRecibo) okIds[e.id] = true; });
          (h.eventos || []).forEach(function (e) { const m = /^Rubrica (\S+)/.exec(e.descricao || ''); if (m && okIds[e.id]) aceitas[m[1]] = true; });
        });
        const faltam = E.RUBRICAS_BASE.filter(function (r) { return !aceitas[r.cod]; });
        if (!faltam.length) return resp(res, 400, { ok: false, erro: 'Todas as rubricas já foram aceitas pelo eSocial nesta empresa.' });
        evs = faltam.map(function (r, i) { return { tipo: 'S-1010', descricao: 'Rubrica ' + r.cod, ev: E.montarS1010({ cnpj: soDig(emp.cnpj), ambiente: 2, quando: quando, seq: i + 1, iniValid: ini }, r) }; });
      }
      else if (qual === 'S-1299-SM') {
        // "sem movimento": S-1299 com todos os indicadores N. Vai na 1ª competência sem fato gerador e em janeiro de cada ano enquanto durar.
        const comp = limpa(b.competencia);
        if (!/^\d{4}-\d{2}$/.test(comp)) return resp(res, 400, { ok: false, erro: 'Informe a competência (mês) no quadro "Folha do mês".' });
        const pls = await B.sbFetch('/rest/v1/pro_labore?cliente_id=eq.' + cid + '&competencia_iso=eq.' + comp + '&select=id', { service: true });
        const fls = await B.sbFetch('/rest/v1/folha_competencias?cliente_id=eq.' + cid + '&competencia=eq.' + encodeURIComponent(comp) + '&select=id,calculada_em', { service: true });
        if ((Array.isArray(pls) && pls.length) || (Array.isArray(fls) && fls.some(function (f) { return f.calculada_em; })))
          return resp(res, 400, { ok: false, erro: 'Em ' + comp + ' há pró-labore ou folha registrados: a empresa TEM movimento. Envie "Remuneração e pagamentos do mês" e depois o "Fechamento do mês".' });
        evs = [{ tipo: 'S-1299', descricao: 'Fechamento sem movimento de ' + comp, ev: E.montarS1299({ cnpj: soDig(emp.cnpj), ambiente: 2, quando: quando, perApur: comp, seq: 1, temRemun: false, temPgtos: false }) }];
        return resp(res, 200, await enviarLote(3, evs));
      }
      else if (qual === 'S-1200' || qual === 'S-1299') {
        // eventos periódicos do mês (grupo 3): remuneração + pagamentos, ou o fechamento
        const comp = limpa(b.competencia), dtPg = limpa(b.data_pagamento);
        if (!/^\d{4}-\d{2}$/.test(comp)) return resp(res, 400, { ok: false, erro: 'Informe a competência (mês) no quadro "Folha do mês".' });
        if (qual === 'S-1299') {
          const perPg = /^\d{4}-\d{2}-\d{2}$/.test(dtPg) ? dtPg.slice(0, 7) : comp;
          evs = [{ tipo: 'S-1299', descricao: 'Fechamento de ' + comp, ev: E.montarS1299({ cnpj: soDig(emp.cnpj), ambiente: 2, quando: quando, perApur: comp, seq: 1, temRemun: true, temPgtos: perPg === comp }) }];
          if (perPg !== comp) evs.push({ tipo: 'S-1299', descricao: 'Fechamento de ' + perPg + ' (pagamentos)', ev: E.montarS1299({ cnpj: soDig(emp.cnpj), ambiente: 2, quando: quando, perApur: perPg, seq: 2, temRemun: false, temPgtos: true }) });
          // fechamentos de meses diferentes vão em lotes separados
          if (evs.length > 1) { const r2 = []; for (const x of evs) r2.push(await enviarLote(3, [x])); return resp(res, 200, resumoLotes(r2)); }
        } else {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(dtPg)) return resp(res, 400, { ok: false, erro: 'Informe a data do pagamento no quadro "Folha do mês".' });
          const avisos = []; let seq = 1;
          const nomesMes = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
          const pls = await B.sbFetch('/rest/v1/pro_labore?cliente_id=eq.' + cid + '&competencia_iso=eq.' + comp + '&select=socio_id,nome,cpf,valor_bruto,inss,irrf,liquido', { service: true });
          if (Array.isArray(pls) && pls.length) {
            const socs = await B.sbFetch('/rest/v1/socios?cliente_id=eq.' + cid + '&select=id,cpf,data_nascimento', { service: true });
            const nasc = {}; (socs || []).forEach(function (x) { nasc['id' + x.id] = x.data_nascimento; nasc['cpf' + soDig(x.cpf)] = x.data_nascimento; });
            const r = E.eventosProLabore({ cnpj: soDig(emp.cnpj), ambiente: 2, quando: quando, competencia: comp, dataPagamento: dtPg, seqInicial: seq,
              itens: pls.map(function (x) { return { cpf: x.cpf, nome: x.nome, dtNascto: nasc['id' + x.socio_id] || nasc['cpf' + soDig(x.cpf)], bruto: x.valor_bruto, inss: x.inss, irrf: x.irrf, liquido: x.liquido }; }) });
            r.avisos.forEach(function (a) { avisos.push(a); }); seq += r.eventos.length;
            r.eventos.forEach(function (x) { evs.push({ tipo: x.rubrica, descricao: x.descricao, ev: { id: x.id, xml: x.xml } }); });
          }
          const cps = await B.sbFetch('/rest/v1/folha_competencias?cliente_id=eq.' + cid + '&competencia=eq.' + encodeURIComponent(comp) + '&select=id,calculada_em', { service: true });
          const cp = Array.isArray(cps) ? cps[0] : null;
          if (cp && cp.calculada_em) {
            const itens = await B.sbFetch('/rest/v1/folha_itens?competencia_id=eq.' + cp.id + '&cliente_id=eq.' + cid + '&select=colaborador_id,nome,cpf,liquido,detalhe', { service: true });
            const ids = (itens || []).map(function (x) { return x.colaborador_id; }).filter(Boolean);
            const cols = ids.length ? await B.sbFetch('/rest/v1/colaboradores_rh?cliente_id=eq.' + cid + '&id=in.(' + ids.join(',') + ')&select=id,matricula,categoria_esocial', { service: true }) : [];
            const porId = {}; (cols || []).forEach(function (c) { porId[c.id] = c; });
            const r = E.eventosDaFolha({ cnpj: soDig(emp.cnpj), ambiente: 2, competencia: comp, dataPagamento: dtPg, codLotacao: 'LOT01',
              itens: (itens || []).map(function (x) { const c = porId[x.colaborador_id] || {}; return { colaborador_id: x.colaborador_id, nome: x.nome, cpf: x.cpf, liquido: x.liquido, detalhe: x.detalhe || [], matricula: c.matricula, codCateg: c.categoria_esocial }; }) });
            r.avisos.forEach(function (a) { avisos.push(a); });
            r.eventos.filter(function (x) { return x.rubrica !== 'S-1299'; }).forEach(function (x) { evs.push({ tipo: x.rubrica, descricao: x.descricao, ev: { id: x.id, xml: x.xml } }); });
          }
          if (!evs.length) return resp(res, 400, { ok: false, erro: 'Nada para enviar em ' + comp + ': registre o pró-labore (Folha/RH > Pró-labore) ou calcule a folha do mês.' + (avisos.length ? ' ' + avisos.join(' ') : '') });
          const res2 = []; for (let i = 0; i < evs.length; i += 50) res2.push(await enviarLote(3, evs.slice(i, i + 50)));
          const out = resumoLotes(res2); out.avisos = avisos; return resp(res, 200, out);
        }
      }
      else return resp(res, 400, { ok: false, erro: 'Escolha o evento.' });

      async function enviarLote(grupo, lista) {
        let lote;
        try {
          lote = E.montarLoteEnvio({ grupo: grupo, cnpjEmpregador: soDig(emp.cnpj), cnpjTransmissor: cred.cnpjCert,
            eventos: lista.map(function (x) { return { id: x.ev.id, xml: E.assinarEvento(x.ev.xml, x.ev.id, cred) }; }) });
        } catch (e) { return { ok: false, erro: msgSegura(e) }; }
        let r;
        try { r = await E.postSoap(url.envio, E.ACAO_ENVIO, lote.soap, cred); }
        catch (e) { return { ok: false, erro: 'Não consegui falar com o eSocial: ' + msgSegura(e) }; }
        const ret = E.lerRetornoEnvio(r.texto);
        const reg = await B.sbFetch('/rest/v1/esocial_envios', { method: 'POST', service: true, prefer: 'return=representation', body: {
          cliente_id: cid, ambiente: 'producao_restrita', grupo: grupo, protocolo: ret.protocolo, status: ret.ok ? 'enviado' : 'erro',
          cd_resposta: ret.cdResposta, desc_resposta: ret.descResposta, retorno: ret, criado_por: quem,
          eventos: lista.map(function (x) { return { tipo: x.tipo, id: x.ev.id, descricao: x.descricao }; }) } });
        const envio = Array.isArray(reg) ? reg[0] : reg;
        return { ok: ret.ok, envio_id: envio && envio.id, protocolo: ret.protocolo, retorno: ret, http: r.status,
          erro: ret.ok ? null : ('O eSocial recusou o lote: ' + (ret.descResposta || ('HTTP ' + r.status))) };
      }
      function resumoLotes(lista) {
        const ok = lista.every(function (x) { return x.ok; });
        return { ok: ok, lotes: lista, protocolo: lista.map(function (x) { return x.protocolo; }).filter(Boolean).join(', '),
          erro: ok ? null : lista.filter(function (x) { return !x.ok; }).map(function (x) { return x.erro; }).join(' | ') };
      }
      return resp(res, 200, await enviarLote(1, evs));
    }
    return resp(res, 400, { ok: false, erro: 'Ação desconhecida.' });
  } catch (e) {
    return resp(res, 500, { ok: false, erro: String((e && e.message) || e).slice(0, 300) });
  }
};

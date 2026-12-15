// POST /api/nfse-nacional  { acao: 'emitir' | 'consultar' | 'listar', cliente_id, certificado_id, senha, nota:{...} }
// Emite NFS-e pelo Emissor Publico Nacional (gratuito). A senha do certificado vem a cada pedido, e usada so na memoria e NUNCA guardada.
// Producao (nota com valor fiscal) exige DUAS chaves: a variavel NFSE_PRODUCAO_LIBERADA = "sim" no servidor
// E o campo "Ambiente de Emissao" = Producao nos Parametros Fiscais da empresa. Fora disso, vai para o ambiente de TESTES do governo.
const https = require('https');
const B = require('./_banco');
const N = require('./_nfse_nacional');
const X = require('../erp-xml-notas.js');

// Nota de PRODUÇÃO autorizada entra sozinha em Fiscal > Notas Fiscais (livros, apuração do Simples/Presumido/Real
// e exportação contábil), no mesmo formato da importação de XML. A identificação (dedup) é a mesma da importação,
// então importar o XML depois não duplica.
async function lancarNoFiscal(cid, cnpjEmpresa, xml, quem) {
  const lido = X.ler(xml, 'nfse.xml');
  if (!lido || lido.erro || !lido.notas || !lido.notas.length) throw new Error((lido && lido.erro) || 'XML sem nota.');
  const n = lido.notas[0];
  const dir = X.direcao(n, cnpjEmpresa) || 'saida';
  const f = X.paraFiscal(n, dir, 'Emitida pelo Sacramento ERP', xml);
  const reg = { cliente_id: cid, modelo: f.modelo, direcao: f.direcao, dedup: f.dedup, chave: f.chave || null, numero: f.numero, serie: f.serie, data_emissao: f.data_emissao,
    competencia: String(f.data_emissao).slice(0, 7), emitente_cnpj: f.emitente_cnpj, emitente_nome: String(f.emitente_nome || '').slice(0, 200),
    parceiro_cnpj: f.parceiro_cnpj, parceiro_nome: String(f.parceiro_nome || '').slice(0, 200), natureza: String(f.natureza || '').slice(0, 300), cfop: f.cfop || '',
    valor_total: f.valor_total || 0, valor_produtos: f.valor_produtos || 0, valor_servicos: f.valor_servicos || 0, valor_icms: 0, valor_ipi: 0, valor_pis: f.valor_pis || 0,
    valor_cofins: f.valor_cofins || 0, valor_iss: f.valor_iss || 0, valor_ibs: f.valor_ibs || 0, valor_cbs: f.valor_cbs || 0, iss_retido: !!f.iss_retido,
    situacao: 'autorizada', arquivo: f.arquivo, xml: xml, criado_por: quem };
  const ins = await B.sbFetch('/rest/v1/fiscal_notas?on_conflict=cliente_id,dedup', { method: 'POST', service: true, prefer: 'resolution=ignore-duplicates,return=representation', body: [reg] });
  const nota = Array.isArray(ins) && ins[0];
  if (nota && nota.id) {
    const itens = (f.itens || []).map(function (it, i) { return { nota_id: nota.id, cliente_id: cid, seq: i + 1, descricao: String(it.descricao || '').slice(0, 300), ncm: '', cfop: '', quantidade: it.quantidade || 1, valor_unitario: it.valor_unitario || 0, valor_total: it.valor_total || 0 }; });
    if (itens.length) await B.sbFetch('/rest/v1/fiscal_itens', { method: 'POST', service: true, prefer: 'return=minimal', body: itens });
  }
  try { await B.sbFetch('/rest/v1/contab_log', { method: 'POST', service: true, prefer: 'return=minimal', body: { cliente_id: cid, acao: 'fiscal:nfse_emitida', detalhe: { numero: f.numero, dedup: f.dedup, lancada: !!(nota && nota.id) }, usuario: quem } }); } catch (e) {}
  return { dedup: f.dedup, numero: f.numero, nova: !!(nota && nota.id) };
}
async function marcarCanceladaNoFiscal(cid, xml) {
  const lido = X.ler(xml || '', 'nfse.xml');
  const n = lido && lido.notas && lido.notas[0]; if (!n) return;
  await B.sbFetch('/rest/v1/fiscal_notas?cliente_id=eq.' + cid + '&dedup=eq.' + encodeURIComponent(n.dedup), { method: 'PATCH', service: true, prefer: 'return=minimal', body: { situacao: 'cancelada' } });
}

function resp(res, code, obj) { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(obj)); }
function lerCorpo(req) {
  return new Promise(function (resolve, reject) {
    if (req.body && typeof req.body === 'object') return resolve(req.body);
    let s = ''; req.on('data', function (d) { s += d; if (s.length > 100000) { reject(new Error('Corpo grande demais.')); req.destroy(); } });
    req.on('end', function () { try { resolve(s ? JSON.parse(s) : {}); } catch (e) { reject(new Error('Pedido inválido.')); } });
    req.on('error', reject);
  });
}
const limpa = function (s) { return String(s == null ? '' : s).trim(); };
const soDig = function (s) { return String(s == null ? '' : s).replace(/\D/g, ''); };
const msg = function (e) { return String((e && e.message) || e || 'Erro').replace(/[A-Za-z0-9+\/=_-]{40,}/g, '***').slice(0, 300); };

function ambienteAtual() { return process.env.NFSE_PRODUCAO_LIBERADA === 'sim' ? 'producao' : 'homologacao'; }
async function ambienteDaEmpresa(cid) {
  if (ambienteAtual() !== 'producao') return 'homologacao';
  try {
    const r = await B.sbFetch('/rest/v1/clientes_contratantes?id=eq.' + cid + '&select=ambiente_emissao', { service: true });
    const v = String((Array.isArray(r) && r[0] && r[0].ambiente_emissao) || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return v.indexOf('produc') === 0 ? 'producao' : 'homologacao';
  } catch (e) { return 'homologacao'; }
}

async function baixarCofre(path) {
  const base = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) throw new Error('Servidor sem as chaves do Supabase.');
  const h = { apikey: key }; if (String(key).startsWith('eyJ')) h.Authorization = 'Bearer ' + key;
  const r = await fetch(base + '/storage/v1/object/cofre-certificados/' + path.split('/').map(encodeURIComponent).join('/'), { headers: h });
  if (!r.ok) throw new Error('Não encontrei o arquivo do certificado no cofre.');
  return Buffer.from(await r.arrayBuffer());
}

// Senha do certificado guardada uma vez (criptografada), a mesma usada pelo eSocial
function aadSenha(certId, cid) { return 'cert-senha:' + certId + ':' + cid; }
async function senhaGuardada(cid, certId) {
  const gs = await B.sbFetch('/rest/v1/certificados_senhas?certificado_id=eq.' + certId + '&cliente_id=eq.' + cid + '&select=senha_cifrada', { service: true });
  const g = Array.isArray(gs) ? gs[0] : null;
  if (!g) return '';
  try { return B.decifrar(g.senha_cifrada, aadSenha(certId, cid)); } catch (e) { return ''; }
}
async function guardarSenha(cid, certId, senha, quem) {
  await B.sbFetch('/rest/v1/certificados_senhas?on_conflict=certificado_id', { method: 'POST', service: true, prefer: 'resolution=merge-duplicates',
    body: { certificado_id: certId, cliente_id: cid, senha_cifrada: B.cifrar(senha, aadSenha(certId, cid)), guardada_por: quem, guardada_em: new Date().toISOString() } });
}

// CEP -> codigo IBGE do municipio (API publica gratuita ViaCEP)
async function ibgeDoCep(cep) {
  const c = soDig(cep); if (c.length !== 8) return '';
  try { const r = await fetch('https://viacep.com.br/ws/' + c + '/json/'); const j = await r.json(); return j && j.ibge ? String(j.ibge) : ''; } catch (e) { return ''; }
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
    // Pode emitir: o administrador da própria empresa (ou o Master) ou a contabilidade vinculada com as
    // permissões "Emitir nota fiscal" e "Usar certificado digital" (função nfse_pode_emitir no banco).
    const daEmpresa = await B.podeGerir(token, cid);
    let pode = daEmpresa;
    if (!pode) { try { pode = (await B.sbFetch('/rest/v1/rpc/nfse_pode_emitir', { method: 'POST', token: token, body: { p_cliente: cid } })) === true; } catch (e) { pode = false; } }
    if (!pode) return resp(res, 403, { ok: false, erro: 'Sem permissão para emitir NFS-e desta empresa. O administrador da empresa emite, ou a contabilidade com as permissões "Emitir nota fiscal" e "Usar certificado digital".' });
    const amb = await ambienteDaEmpresa(cid);

    if (acao === 'listar') {
      const rows = await B.sbFetch('/rest/v1/nfse_nacional_emitidas?cliente_id=eq.' + cid + '&order=criado_em.desc&limit=100&select=id,ambiente,serie,numero,status,chave_acesso,tomador_nome,tomador_doc,valor,descricao,mensagem,criado_em,criado_por,emitido_por', { service: true });
      return resp(res, 200, { ok: true, ambiente: amb, notas: rows || [] });
    }
    if (acao === 'xml') {
      const nid = parseInt(b.nota_id, 10);
      const xr = await B.sbFetch('/rest/v1/nfse_nacional_emitidas?id=eq.' + (nid || 0) + '&cliente_id=eq.' + cid + '&select=id,numero,status,ambiente,chave_acesso,xml_nfse,mensagem', { service: true });
      const xn = Array.isArray(xr) ? xr[0] : null;
      if (!xn || !xn.xml_nfse) return resp(res, 404, { ok: false, erro: 'Nota sem XML guardado.' });
      return resp(res, 200, { ok: true, numero: xn.numero, status: xn.status, ambiente: xn.ambiente, chave: xn.chave_acesso, xml: xn.xml_nfse, motivo: xn.mensagem });
    }
    if (acao === 'senhas_guardadas') {
      const gs = await B.sbFetch('/rest/v1/certificados_senhas?cliente_id=eq.' + cid + '&select=certificado_id,guardada_em', { service: true });
      return resp(res, 200, { ok: true, guardadas: Array.isArray(gs) ? gs : [] });
    }
    if (acao !== 'emitir' && acao !== 'previa' && acao !== 'consultar' && acao !== 'parametros' && acao !== 'cancelar') return resp(res, 400, { ok: false, erro: 'Ação inválida.' });
    const previa = acao === 'previa';

    // ---- certificado do cofre + senha (digitada agora ou guardada uma vez, criptografada) ----
    const certId = parseInt(b.certificado_id, 10); let senha = String(b.senha == null ? '' : b.senha); let usouGuardada = false;
    if (!certId) return resp(res, 400, { ok: false, erro: 'Escolha o certificado.' });
    if (!senha && !previa) { senha = await senhaGuardada(cid, certId); usouGuardada = !!senha; }
    if (!senha && !previa) return resp(res, 400, { ok: false, erro: 'Digite a senha do certificado (ou marque para guardar a senha uma vez).' });
    const cr = await B.sbFetch('/rest/v1/certificados_digitais?id=eq.' + certId + '&cliente_id=eq.' + cid + '&select=id,tipo,status,validade_fim,pfx_path,cnpj_cpf_titular', { service: true });
    const cert = Array.isArray(cr) ? cr[0] : null;
    if (!cert || !cert.pfx_path) return resp(res, 400, { ok: false, erro: 'Esse certificado não está guardado no cofre.' });
    if (cert.tipo !== 'A1' || cert.status !== 'ativo') return resp(res, 400, { ok: false, erro: 'Use um certificado A1 ativo.' });
    if (cert.validade_fim && new Date(cert.validade_fim + 'T23:59:59') < new Date()) return resp(res, 400, { ok: false, erro: 'Certificado vencido.' });
    let aberto = null, cred = null;
    if (!previa) {
      const pfx = await baixarCofre(cert.pfx_path);
      try { aberto = N.abrirPfx(pfx, senha); } catch (e) { return resp(res, 400, { ok: false, erro: usouGuardada ? 'A senha guardada não abriu o certificado. Digite a senha de novo.' : 'Não consegui abrir o certificado. Confira a senha.' }); }
      cred = { pfx: pfx, senha: senha };
    }

    // ---- empresa emitente (dados do cadastro, nunca do navegador) ----
    const er = await B.sbFetch('/rest/v1/clientes_contratantes?id=eq.' + cid + '&select=cnpj,razao_social,inscricao_municipal,cep,email,telefone,regime_tributario', { service: true });
    const emp0 = Array.isArray(er) ? er[0] : null;
    // Parametros Fiscais (configuracoes_fiscais) e a fonte principal do prestador; o cadastro geral so completa o que faltar.
    const fr = await B.sbFetch('/rest/v1/configuracoes_fiscais?cliente_id=eq.' + cid + '&order=id.desc&limit=1&select=cnpj,inscricao_municipal,cep,email,regime_tributario', { service: true });
    const fis = Array.isArray(fr) && fr[0] ? fr[0] : {};
    const emp = emp0 ? Object.assign({}, emp0) : null;
    if (emp) Object.keys(fis).forEach(function (k) { if (String(fis[k] == null ? '' : fis[k]).trim() !== '') emp[k] = fis[k]; });
    if (!emp || soDig(emp.cnpj).length !== 14) return resp(res, 400, { ok: false, erro: 'Cadastro da empresa sem CNPJ. Preencha em Parâmetros Fiscais.' });
    if (!previa) {
      const cn = (aberto.cert.subject.getField('CN') || {}).value || ''; const m = cn.match(/:(\d{14})$/);
      if (!m || m[1] !== soDig(emp.cnpj)) return resp(res, 400, { ok: false, erro: 'O certificado não é do CNPJ desta empresa. Emissão bloqueada por segurança.' });
      // senha digitada + pedido de guardar: só grava depois de a senha abrir o certificado e ele ser desta empresa
      if (b.guardar_senha === true && !usouGuardada) { try { await guardarSenha(cid, certId, senha, await B.emailDoToken(token)); } catch (e) {} }
    }

    if (acao === 'parametros') {
      // Consulta oficial da parametrizacao do municipio (somente leitura). Testa os enderecos provaveis e devolve o status de cada um.
      const cMun = soDig(b.codigo_municipio) || await ibgeDoCep(emp.cep);
      const cServ = soDig(b.codigo_servico);
      const fim = '/parametros_municipais/' + cMun + '/' + (cServ ? cServ : 'convenio');
      const hosts = amb === 'producao' ? ['https://sefin.nfse.gov.br', 'https://adn.nfse.gov.br'] : ['https://sefin.producaorestrita.nfse.gov.br', 'https://adn.producaorestrita.nfse.gov.br'];
      const pref = ['/API/SefinNacional', '/SefinNacional', '', '/contribuintes', '/parametrizacao'];
      const tentativas = []; let achou = null;
      for (const h of hosts) { for (const p of pref) {
        if (achou) break;
        const u = new URL(h + p + fim);
        const rr = await new Promise(function (resolve) {
          const rq = https.request({ method: 'GET', hostname: u.hostname, path: u.pathname, port: 443, key: aberto.keyPem, cert: aberto.certPem, headers: { Accept: 'application/json' }, timeout: 15000 }, function (rs) {
            let t = ''; rs.on('data', function (x) { t += x; if (t.length > 2e6) rq.destroy(); });
            rs.on('end', function () { resolve({ status: rs.statusCode, texto: t.slice(0, 5000) }); });
          });
          rq.on('timeout', function () { rq.destroy(); }); rq.on('error', function (e) { resolve({ status: 0, texto: String(e.message || e).slice(0, 100) }); }); rq.end();
        });
        tentativas.push(h.replace('https://', '') + p + ' -> ' + rr.status);
        if (rr.status === 200) achou = { caminho: h + p + fim, retorno: rr.texto };
        else if (rr.status !== 404 && rr.status !== 0 && !/<html/i.test(rr.texto)) achou = { caminho: h + p + fim, status_http: rr.status, retorno: rr.texto };
      } }
      return resp(res, 200, { ok: !!achou, ambiente: amb, tentativas: tentativas, achou: achou });
    }

    if (acao === 'cancelar') {
      const notaId = parseInt(b.nota_id, 10);
      if (!notaId) return resp(res, 400, { ok: false, erro: 'Nota não informada.' });
      const nr = await B.sbFetch('/rest/v1/nfse_nacional_emitidas?id=eq.' + notaId + '&cliente_id=eq.' + cid + '&select=id,status,ambiente,chave_acesso,numero,xml_nfse', { service: true });
      const nota = Array.isArray(nr) ? nr[0] : null;
      if (!nota) return resp(res, 404, { ok: false, erro: 'Nota não encontrada nesta empresa.' });
      if (nota.status !== 'autorizada' || !nota.chave_acesso) return resp(res, 400, { ok: false, erro: 'Só dá para cancelar nota autorizada.' });
      // cancela no ambiente em que a nota foi emitida (nota de teste continua cancelável depois de a empresa ir para produção)
      const ambNota = nota.ambiente === 'producao' ? 'producao' : 'homologacao';
      if (ambNota === 'producao' && ambienteAtual() !== 'producao') return resp(res, 400, { ok: false, erro: 'A emissão em produção está desligada no servidor.' });
      let rc;
      try { rc = await N.cancelar(ambNota, { cnpjAutor: soDig(emp.cnpj), chave: nota.chave_acesso, codMotivo: limpa(b.cod_motivo) || '9', motivo: limpa(b.motivo), data: new Date() }, cred); }
      catch (e) { return resp(res, 400, { ok: false, erro: msg(e) }); }
      if (rc.ok) {
        try { await B.sbFetch('/rest/v1/nfse_nacional_emitidas?id=eq.' + notaId, { method: 'PATCH', service: true, prefer: 'return=minimal', body: { status: 'cancelada', mensagem: ('Cancelada: ' + limpa(b.motivo)).slice(0, 1000), retorno: String(rc.bruto || '').slice(0, 4000) } }); } catch (e) {}
        if (ambNota === 'producao') { try { await marcarCanceladaNoFiscal(cid, nota.xml_nfse); } catch (e) {} }
        return resp(res, 200, { ok: true, ambiente: ambNota, numero: nota.numero });
      }
      return resp(res, 422, { ok: false, erro: 'O Emissor Nacional não aceitou o cancelamento: ' + String(rc.mensagem || ('código ' + rc.status)).slice(0, 300) });
    }

    if (acao === 'consultar') {
      const chave = soDig(b.chave_acesso);
      if (chave.length < 40) return resp(res, 400, { ok: false, erro: 'Chave de acesso inválida.' });
      const r = await N.consultar(amb, chave, cred);
      return resp(res, 200, { ok: r.ok, ambiente: amb, chave_acesso: r.chaveAcesso, status_http: r.status, mensagem: r.mensagem });
    }

    // ---- emitir ----
    const n = b.nota || {}; const T = n.tomador || {}; const S = n.servico || {};
    const optante = /simples/i.test(String(emp.regime_tributario || ''));
    const regime = optante ? 'simples' : N.regimeDe(emp.regime_tributario);
    const codMun = await ibgeDoCep(emp.cep);
    if (!codMun) return resp(res, 400, { ok: false, erro: 'Não consegui descobrir o município da empresa pelo CEP cadastrado.' });
    const codMunTom = soDig(T.codigo_municipio) || await ibgeDoCep(T.cep);
    const serie = '1';
    // reserva o numero da DPS (indice unico impede duplicidade)
    const ult = await B.sbFetch('/rest/v1/nfse_nacional_emitidas?cliente_id=eq.' + cid + '&ambiente=eq.' + amb + '&serie=eq.' + serie + '&order=numero.desc&limit=1&select=numero', { service: true });
    const numero = (Array.isArray(ult) && ult[0] ? Number(ult[0].numero) : 0) + 1;
    const d = {
      ambiente: amb, serie: serie, numero: numero, dataEmissao: new Date(), optanteSimples: optante, aliquotaSimples: Number(n.aliquota_simples),
      prestador: { cnpj: emp.cnpj, inscricaoMunicipal: emp.inscricao_municipal, telefone: emp.telefone, email: emp.email, codigoMunicipio: codMun },
      tomador: { cpf: soDig(T.documento).length === 11 ? T.documento : '', cnpj: soDig(T.documento).length === 14 ? T.documento : '', nome: limpa(T.nome), codigoMunicipio: codMunTom, cep: T.cep, logradouro: limpa(T.logradouro), numero: limpa(T.numero), complemento: limpa(T.complemento), bairro: limpa(T.bairro), telefone: T.telefone, email: limpa(T.email) },
      servico: { codigoTribNac: S.codigo_trib_nac, codigoTribMun: limpa(S.codigo_trib_mun), descricao: limpa(S.descricao), valor: Number(S.valor), issRetido: !!S.iss_retido, cnbs: String(S.cnbs || '').replace(/\D/g, '') },
      ibscbs: n.ibscbs ? { cIndOp: soDig(n.ibscbs.cIndOp), CST: soDig(n.ibscbs.CST), cClassTrib: soDig(n.ibscbs.cClassTrib), indFinal: n.ibscbs.indFinal ? '1' : '0' } : null
    };
    d.tribFed = N.calcularTribFed(d.servico.valor, regime, soDig(T.documento).length === 14, n.retencoes || {}, n.piscofins_propria !== false);
    const erros = N.validar(d); if (erros.length) return resp(res, 400, { ok: false, erro: erros.join(' ') });
    if (previa) {
      // Prévia: monta a declaração como será enviada, sem assinar, sem enviar e sem reservar número
      let xml = '';
      try { xml = N.montarDpsXml(d).xml; } catch (e) { return resp(res, 400, { ok: false, erro: msg(e) }); }
      return resp(res, 200, { ok: true, ambiente: amb, numero_previsto: numero, serie: serie, versao: N.VERSAO_DPS,
        prestador: { cnpj: soDig(emp.cnpj), razao_social: emp.razao_social || '', inscricao_municipal: emp.inscricao_municipal || '', municipio_ibge: codMun, regime: emp.regime_tributario || '' },
        tomador: { documento: soDig(T.documento), nome: d.tomador.nome, email: d.tomador.email || '', municipio_ibge: codMunTom || '', endereco: [d.tomador.logradouro, d.tomador.numero, d.tomador.complemento, d.tomador.bairro].filter(Boolean).join(', ') },
        servico: { codigo_nacional: d.servico.codigoTribNac, codigo_municipal: d.servico.codigoTribMun, nbs: d.servico.cnbs, descricao: d.servico.descricao, valor: d.servico.valor, iss_retido: d.servico.issRetido },
        federais: { regime: regime, piscofins: d.tribFed.piscofins, ret: d.tribFed.ret, aliq: d.tribFed.aliq, total_retido: d.tribFed.totalRetido, iss_retido_nota: !!d.servico.issRetido, valor_liquido: Math.round((d.servico.valor - d.tribFed.totalRetido) * 100) / 100, avisos: d.tribFed.avisos },
        simples: optante ? Number(n.aliquota_simples) : null, ibscbs: d.ibscbs && d.ibscbs.CST ? d.ibscbs : null, xml: xml });
    }
    const email = await B.emailDoToken(token);
    const reg = { cliente_id: cid, ambiente: amb, serie: serie, numero: numero, status: 'processando', tomador_doc: soDig(T.documento), tomador_nome: d.tomador.nome, valor: d.servico.valor, descricao: d.servico.descricao, criado_por: email, emitido_por: daEmpresa ? 'empresa' : 'contabilidade' };
    let linha;
    try { linha = await B.sbFetch('/rest/v1/nfse_nacional_emitidas', { method: 'POST', service: true, prefer: 'return=representation', body: reg }); }
    catch (e) { return resp(res, 409, { ok: false, erro: 'Outra emissão estava em andamento. Tente novamente.' }); }
    const id = linha && linha[0] ? linha[0].id : null;
    let r;
    try { r = await N.emitir(d, cred); } catch (e) { r = { ok: false, mensagem: msg(e) }; }
    // E0120: o município não tem a inscrição municipal no cadastro nacional (CNC) -> a DPS não pode levar a IM.
    // A DPS recusada não é registrada, então reenvia o mesmo número uma vez, sem a IM.
    const codigos = function (x) { return (Array.isArray(x && x.erros) ? x.erros : []).map(function (e) { return String(e.Codigo || e.codigo || ''); }); };
    if (!r.ok && codigos(r).indexOf('E0120') > -1 && d.prestador && d.prestador.inscricaoMunicipal) {
      d.prestador.inscricaoMunicipal = '';
      try { r = await N.emitir(d, cred); } catch (e) { r = { ok: false, mensagem: msg(e) }; }
    }
    if (!r.ok && Array.isArray(r.erros) && r.erros.length) {
      r.mensagem = r.erros.map(function (e) { return (e.Codigo || e.codigo || '') + ' — ' + (e.Descricao || e.descricao || ''); }).join(' | ');
    }
    const upd = r.ok ? { status: 'autorizada', chave_acesso: r.chaveAcesso, xml_nfse: r.nfseXml, id_dps: r.idDps, mensagem: null }
      : { status: 'recusada', id_dps: r.idDps || null, mensagem: String(r.mensagem || 'Recusada.').slice(0, 1000), retorno: r.erros ? JSON.stringify(r.erros).slice(0, 4000) : null };
    if (id) { try { await B.sbFetch('/rest/v1/nfse_nacional_emitidas?id=eq.' + id, { method: 'PATCH', service: true, prefer: 'return=minimal', body: upd }); } catch (e) {} }
    let fiscal = null;
    if (r.ok && amb === 'producao' && r.nfseXml) {
      try { fiscal = await lancarNoFiscal(cid, emp.cnpj, r.nfseXml, email); } catch (e) { fiscal = { erro: msg(e) }; }
    }
    return resp(res, r.ok ? 200 : 422, { ok: r.ok, ambiente: amb, numero: numero, chave_acesso: r.chaveAcesso || null, erro: r.ok ? null : upd.mensagem, fiscal: fiscal });
  } catch (e) {
    return resp(res, 500, { ok: false, erro: msg(e) });
  }
};

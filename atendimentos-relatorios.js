/* Atendimentos Clínicos: cadastros (tipos, descrições, textos), logotipo, filtros e relatórios.
   Usa as variáveis e funções de atendimentos.html. */
let CATALOGO = [], ENVIOS = [], LOGO = '', editCat = null;

const itens = (tipo, publico) => CATALOGO.filter(c => c.tipo === tipo && c.ativo && (!publico || c.publico === publico));
const horas = min => { const h = Math.floor(min / 60), m = min % 60; return m ? (h ? h + 'h' + String(m).padStart(2, '0') : m + 'min') : h + 'h'; };
const modeloEscolhido = id => { const c = CATALOGO.find(x => x.id == ($(id) || {}).value); return c ? c.texto : ''; };
const mesBR = m => m ? m.split('-').reverse().join('/') : '';
const ST_ENVIO = { enviada: ['Aguardando nota', 'esp'], emitida: ['Nota emitida', 'ok'], devolvida: ['Cancelado / devolvido', 'ruim'] };

/* ---------- logotipo ---------- */
function mostrarLogo() { LOGO = CFG.logo || ''; previaLogo(); }
function previaLogo() { const i = $('c_logo_previa'); i.hidden = !LOGO; if (LOGO) i.src = LOGO; }

/* ---------- cadastros ---------- */
async function carregarCatalogo() {
  const r = await sb.from('atend_catalogo').select('*').or('cliente_id.is.null,cliente_id.eq.' + CID).order('nome'); if (falhou(r)) return;
  CATALOGO = r.data || [];
  $('listaServicos').innerHTML = itens('atendimento').map(c => '<option value="' + esc(c.nome) + '">' + esc(c.codigo ? 'TUSS ' + c.codigo : '') + '</option>').join('');
  $('listaDescricoes').innerHTML = itens('descricao').map(c => '<option value="' + esc(c.nome) + '">').join('');
  [['e_modelo', 'paciente', 'Texto do cadastro do paciente / padrão'], ['n_modelo', 'empresa', 'Texto do cadastro da empresa']].forEach(([id, pub, vazio]) => {
    const v = $(id).value; $(id).innerHTML = '<option value="">' + vazio + '</option>' + itens('texto', pub).map(c => '<option value="' + c.id + '">' + esc(c.nome) + '</option>').join(''); $(id).value = v;
  });
  listarCatalogo();
}
function camposCatalogo() {
  const t = $('k_tipo').value;
  document.querySelectorAll('.k-at').forEach(e => e.hidden = t !== 'atendimento');
  document.querySelectorAll('.k-tx').forEach(e => e.hidden = t !== 'texto');
}
function listarCatalogo() {
  const t = $('k_tipo').value, l = CATALOGO.filter(c => c.tipo === t);
  $('listaCat').innerHTML = l.length ? '<table><tr><th>Código</th><th>Nome</th><th>Origem</th><th></th></tr>' + l.map(c =>
    '<tr><td>' + esc(c.codigo) + '</td><td>' + esc(c.nome) + (c.texto ? '<br><span class="sub">' + esc(c.texto) + '</span>' : '') + (c.valor > 0 ? '<br><span class="sub">R$ ' + br(c.valor) + '</span>' : '') + '</td><td>' + (c.cliente_id ? 'Meu cadastro' : 'Padrão') + '</td><td class="acoes">' +
    (c.cliente_id ? '<button class="btn mini" data-catedit="' + c.id + '">Editar</button><button class="btn mini verm" data-catdel="' + c.id + '">Excluir</button>' : '<button class="btn mini cinza" data-catcopia="' + c.id + '">Copiar</button>') + '</td></tr>').join('') + '</table>' : '<div class="dica">Nada cadastrado.</div>';
}
function limparCatalogo() { editCat = null; ['k_nome', 'k_codigo', 'k_valor', 'k_texto'].forEach(i => $(i).value = ''); }

/* ---------- modelos de texto ao lado do campo (buscar, editar, novo, excluir) ---------- */
const semAcentos = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
function escolherModeloDoPaciente(p, pref = 'e', publico = 'paciente') {
  const s = $(pref + '_modelo'); if (s.dataset.paciente == p.id || !CATALOGO.length) return;
  s.dataset.paciente = p.id;
  const c = itens('texto', publico).find(x => semAcentos(x.nome).includes(semAcentos(p.nome)));
  s.value = c ? c.id : '';
}
function montarEditorModelo(pref, publico, refazer) {
  const sel = $(pref + '_modelo'), caixaSel = sel.parentElement;
  caixaSel.insertAdjacentHTML('afterbegin', '<input id="' + pref + '_busca" placeholder="Buscar modelo por nome ou texto" autocomplete="off" style="margin-bottom:6px">');
  caixaSel.insertAdjacentHTML('beforeend', '<div class="acoes" style="margin-top:6px"><button type="button" class="btn mini" id="' + pref + '_editar"><i class="fas fa-pen"></i> Editar modelo</button>' +
    '<button type="button" class="btn mini cinza" id="' + pref + '_novo"><i class="fas fa-plus"></i> Novo</button><button type="button" class="btn mini verm" id="' + pref + '_excluir"><i class="fas fa-trash"></i> Excluir</button></div>');
  caixaSel.closest('.grade').insertAdjacentHTML('afterend', '<div id="' + pref + '_editor" hidden style="margin-bottom:12px"><label>Nome do modelo</label><input id="' + pref + '_ed_nome" maxlength="120">' +
    '<label style="margin-top:8px">Texto do modelo (as palavras entre chaves são preenchidas sozinhas)</label><textarea id="' + pref + '_ed_texto" maxlength="1800" style="min-height:150px"></textarea>' +
    '<div class="acoes" style="margin-top:8px"><button type="button" class="btn verde" id="' + pref + '_ed_salvar"><i class="fas fa-check"></i> Salvar modelo</button><button type="button" class="btn cinza" id="' + pref + '_ed_fechar">Cancelar</button></div></div>');
  let editando = null;
  const atual = () => CATALOGO.find(x => x.id == sel.value);
  const abrir = (nome, texto, id) => { editando = id; $(pref + '_ed_nome').value = nome; $(pref + '_ed_texto').value = texto; $(pref + '_editor').hidden = false; };
  const fechar = () => { $(pref + '_editor').hidden = true; };
  $(pref + '_busca').oninput = () => {
    const q = semAcentos($(pref + '_busca').value);
    const achados = itens('texto', publico).filter(c => semAcentos(c.nome + ' ' + c.texto).includes(q));
    const v = sel.value, vazio = sel.options[0].outerHTML;
    sel.innerHTML = vazio + achados.map(c => '<option value="' + c.id + '">' + esc(c.nome) + '</option>').join('');
    sel.value = q && achados.length ? achados[0].id : v; fechar(); refazer();
  };
  $(pref + '_editar').onclick = () => {
    const c = atual(); if (!c) return aviso('Escolha um modelo na lista para editar, ou clique em Novo.', true);
    abrir(c.cliente_id ? c.nome : c.nome + ' (minha versão)', c.texto, c.cliente_id ? c.id : null);
  };
  $(pref + '_novo').onclick = () => abrir('', atual() ? atual().texto : '', null);
  $(pref + '_ed_fechar').onclick = fechar;
  $(pref + '_ed_salvar').onclick = async () => {
    const nome = $(pref + '_ed_nome').value.trim(), texto = $(pref + '_ed_texto').value.trim();
    if (!nome || !texto) return aviso('Preencha o nome e o texto do modelo.', true);
    const d = { cliente_id: CID, tipo: 'texto', publico, nome, texto };
    const r = editando ? await sb.from('atend_catalogo').update(d).eq('id', editando).eq('cliente_id', CID).select('id') : await sb.from('atend_catalogo').insert(d).select('id');
    if (r.error) return aviso(r.error.code === '23505' ? 'Já existe um modelo seu com esse nome.' : r.error.message, true);
    $(pref + '_busca').value = ''; await carregarCatalogo(); sel.value = r.data[0].id; fechar(); refazer(); aviso('Modelo salvo.');
  };
  $(pref + '_excluir').onclick = async () => {
    const c = atual(); if (!c || !c.cliente_id) return aviso('Escolha um modelo criado por você. Os modelos padrão não são excluídos.', true);
    if (!confirm('Excluir o modelo "' + c.nome + '"?')) return;
    if (falhou(await sb.from('atend_catalogo').delete().eq('id', c.id).eq('cliente_id', CID))) return;
    sel.value = ''; await carregarCatalogo(); fechar(); refazer();
  };
}

/* ---------- filtros e listas ---------- */
const faltaDado = p => !p.cpf || !p.data_nascimento || !p.resp_telefone || !p.plano_saude || !p.consentimento_em || !(p.valor_sessao > 0);
const marcados = classe => [...document.querySelectorAll('input.' + classe + ':checked')].map(i => +i.value);
const parcial = (lista, classe) => { const m = marcados(classe); return m.length ? lista.filter(x => m.includes(x.id)) : lista; };
const caixa = (classe, id) => '<input type="checkbox" class="' + classe + '" value="' + id + '">';
function opcoes(id, valores, vazio) {
  const v = $(id).value; $(id).innerHTML = '<option value="">' + vazio + '</option>' + [...new Set(valores.filter(Boolean))].sort().map(x => '<option>' + esc(x) + '</option>').join(''); $(id).value = v;
}
function filtrarPacientes() {
  const q = $('buscaPaciente').value.trim().toLowerCase(), a = $('fp_ativo').value, pl = $('fp_plano').value, c = $('fp_cidade').value, f = $('fp_falta').value;
  return PACIENTES.filter(p => (!q || (p.nome + ' ' + p.resp_nome).toLowerCase().includes(q)) && (!a || p.ativo === (a === '1')) && (!pl || p.plano_saude === pl) && (!c || p.municipio === c) && (!f || faltaDado(p)));
}
function filtrarEmpresas() {
  const q = $('fm_busca').value.trim().toLowerCase(), a = $('fm_ativo').value, c = $('fm_cidade').value;
  return EMPRESAS.filter(p => (!q || (p.nome + ' ' + fmtCNPJ(p.resp_cpf) + ' ' + p.resp_cpf).toLowerCase().includes(q)) && (!a || p.ativo === (a === '1')) && (!c || p.municipio === c));
}
function filtrarEnvios() {
  const de = $('fv_de').value, ate = $('fv_ate').value, n = $('fv_nome').value, t = $('fv_tipo').value, s = $('fv_status').value;
  return ENVIOS.filter(e => (!de || e.competencia >= de) && (!ate || e.competencia <= ate) && (!n || e.paciente_nome === n) && (!t || (e.tomador.tipo === 'empresa' ? 'empresa' : 'paciente') === t) && (!s || e.status === s));
}
listarPacientes = function () {
  opcoes('fp_plano', PACIENTES.map(p => p.plano_saude), 'Todos'); opcoes('fp_cidade', PACIENTES.map(p => p.municipio), 'Todas');
  const l = filtrarPacientes();
  $('listaPacientes').innerHTML = l.length ? '<table><tr><th></th><th>Paciente</th><th>Responsável</th><th>Plano</th><th>Valor/sessão</th><th></th></tr>' + l.map(p =>
    '<tr><td>' + caixa('sel-pac', p.id) + '</td><td>' + esc(p.nome) + (p.ativo ? '' : ' <span class="tag">inativo</span>') + (faltaDado(p) ? ' <span class="tag esp">faltam dados</span>' : '') + '</td><td>' + esc(p.resp_nome) + '<br><span class="sub">' + esc(fmtCPF(p.resp_cpf)) + '</span></td><td>' + esc(p.plano_saude) + '</td><td>R$ ' + br(p.valor_sessao) + '</td><td><button class="btn mini" data-editp="' + p.id + '">Abrir</button></td></tr>').join('') + '</table>' : '<div class="dica">Nenhum paciente encontrado.</div>';
};
const selecaoEmpresas = listarEmpresas;
listarEmpresas = function () {
  selecaoEmpresas();
  opcoes('fm_cidade', EMPRESAS.map(p => p.municipio), 'Todas');
  const l = filtrarEmpresas();
  $('listaEmpresas').innerHTML = l.length ? '<table><tr><th></th><th>Empresa</th><th>CNPJ</th><th>Valor usual</th><th></th></tr>' + l.map(p =>
    '<tr><td>' + caixa('sel-emp', p.id) + '</td><td>' + esc(p.nome) + (p.ativo ? '' : ' <span class="tag">inativa</span>') + '</td><td>' + esc(fmtCNPJ(p.resp_cpf)) + '</td><td>R$ ' + br(p.valor_sessao) + '</td><td><button class="btn mini" data-edite="' + p.id + '">Abrir</button></td></tr>').join('') + '</table>' : '<div class="dica">Nenhuma empresa encontrada.</div>';
};
carregarEnvios = async function () {
  const r = await sb.from('atend_remessas').select('*').eq('cliente_id', CID).order('enviado_em', { ascending: false }).limit(1000); if (falhou(r)) return;
  ENVIOS = r.data || []; listarEnvios();
};
function listarEnvios() {
  opcoes('fv_nome', ENVIOS.map(e => e.paciente_nome), 'Todos');
  const l = filtrarEnvios();
  $('listaEnvios').innerHTML = l.length ? '<table><tr><th></th><th>Mês</th><th>Paciente / Empresa</th><th>Sessões</th><th>Total</th><th>Situação</th><th></th></tr>' + l.map(e =>
    '<tr><td>' + caixa('sel-env', e.id) + '</td><td>' + mesBR(e.competencia) + '</td><td>' + esc(e.paciente_nome) + '</td><td>' + (e.tomador.tipo === 'empresa' ? '—' : e.quantidade) + '</td><td>R$ ' + br(e.valor_total) + '</td><td><span class="tag ' + ST_ENVIO[e.status][1] + '">' + ST_ENVIO[e.status][0] + '</span>' +
    (e.numero_nota && e.status === 'emitida' ? '<br><span class="sub">nº ' + esc(e.numero_nota) + '</span>' : '') + (e.motivo_devolucao ? '<br><span class="sub">' + esc(e.motivo_devolucao) + '</span>' : '') + '</td><td>' +
    (e.status === 'enviada' ? '<button class="btn mini verm" data-cancela="' + e.id + '">Cancelar envio</button>' : '') + '</td></tr>').join('') + '</table>' : '<div class="dica">Nenhum envio encontrado.</div>';
}

/* ---------- impressão e Excel ---------- */
function filtrosDe(pares) { return pares.filter(([, id]) => $(id).value).map(([rot, id]) => { const e = $(id); return [rot, e.tagName === 'SELECT' ? e.options[e.selectedIndex].text : e.type === 'month' ? mesBR(e.value) : e.value]; }); }
function imprimirRel(cfg) { if (!cfg.linhas.length) return aviso('Não há dados para este relatório.', true); cfg.logo = LOGO; ERPPrint.imprimir(cfg); }
function baixarCsv(nome, cfg) {
  if (!cfg.linhas.length) return aviso('Não há dados para exportar.', true);
  const cel = v => { let s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const csv = [cfg.colunas.map(c => c.t), ...cfg.linhas].map(l => l.map(cel).join(';')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })); a.download = nome + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function relPacientes() {
  const l = parcial(filtrarPacientes(), 'sel-pac');
  return { titulo: 'Relatório de Pacientes', codigo: 'PAC', orientacao: 'landscape',
    filtros: filtrosDe([['Busca', 'buscaPaciente'], ['Situação', 'fp_ativo'], ['Plano', 'fp_plano'], ['Cidade', 'fp_cidade'], ['Cadastro', 'fp_falta']]).concat(marcados('sel-pac').length ? [['Seleção', 'linhas marcadas']] : []),
    resumo: [['Pacientes', String(l.length)]],
    colunas: [{t:'Paciente', w:2}, {t:'Responsável', w:2}, {t:'CPF do responsável', w:1.3}, {t:'Telefone', w:1.2}, {t:'Plano', w:1.2}, {t:'Cidade', w:1.2}, {t:'Valor/sessão', w:1, a:'right'}],
    linhas: l.map(p => [p.nome, p.resp_nome, fmtCPF(p.resp_cpf), p.resp_telefone || '', p.plano_saude || '', p.municipio || '', br(p.valor_sessao)]) };
}
function relEmpresas() {
  const l = parcial(filtrarEmpresas(), 'sel-emp');
  return { titulo: 'Relatório de Empresas', codigo: 'EMP', orientacao: 'landscape',
    filtros: filtrosDe([['Busca', 'fm_busca'], ['Situação', 'fm_ativo'], ['Cidade', 'fm_cidade']]).concat(marcados('sel-emp').length ? [['Seleção', 'linhas marcadas']] : []),
    resumo: [['Empresas', String(l.length)]],
    colunas: [{t:'Razão social', w:2.6}, {t:'CNPJ', w:1.5}, {t:'E-mail', w:1.8}, {t:'Telefone', w:1.2}, {t:'Cidade', w:1.2}, {t:'Valor usual', w:1, a:'right'}],
    linhas: l.map(p => [p.nome, fmtCNPJ(p.resp_cpf), p.resp_email || '', p.resp_telefone || '', p.municipio || '', br(p.valor_sessao)]) };
}
function relEnvios() {
  const l = parcial(filtrarEnvios(), 'sel-env'), total = l.filter(e => e.status !== 'devolvida').reduce((t, e) => t + Number(e.valor_total), 0);
  return { titulo: 'Relatório de Envios para Nota', codigo: 'ENV', orientacao: 'landscape',
    filtros: filtrosDe([['De', 'fv_de'], ['Até', 'fv_ate'], ['Paciente / Empresa', 'fv_nome'], ['Tipo', 'fv_tipo'], ['Situação', 'fv_status']]).concat(marcados('sel-env').length ? [['Seleção', 'linhas marcadas']] : []),
    resumo: [['Envios', String(l.length)], ['Total (sem cancelados)', 'R$ ' + br(total)]],
    colunas: [{t:'Mês', w:.8}, {t:'Paciente / Empresa', w:2.6}, {t:'Sessões', w:.8}, {t:'Situação', w:1.4}, {t:'Nota nº', w:.8}, {t:'Valor (R$)', w:1, a:'right'}],
    linhas: l.map(e => [mesBR(e.competencia), e.paciente_nome, e.tomador.tipo === 'empresa' ? '' : String(e.quantidade), ST_ENVIO[e.status][0], e.numero_nota || '', br(e.valor_total)]) };
}
function relMes(formato) {
  const p = PACIENTES.find(x => x.id == $('e_paciente').value), l = sessoesEnvio;
  if (!p || !l.length) return { linhas: [] };
  const total = l.reduce((t, s) => t + Number(s.valor), 0), cod = n => (CATALOGO.find(c => c.tipo === 'atendimento' && c.nome === n && c.codigo) || {}).codigo || '';
  const min = s => { const m = h => +hm(h).slice(0, 2) * 60 + +hm(h).slice(3); return m(s.hora_fim) - m(s.hora_inicio); };
  const filtros = [['Paciente', p.nome], ['Mês', mesBR($('e_mes').value)]];
  if (formato === 'cliente' || formato === 'plano') filtros.push(['Responsável', p.resp_nome + ' · CPF ' + fmtCPF(p.resp_cpf)]);
  if (formato === 'plano') [['Plano', p.plano_saude], ['Carteirinha', p.carteirinha], ['CID', p.hipotese_cid], ['Nascimento', dataBR(p.data_nascimento)]].forEach(x => { if (x[1]) filtros.push(x); });
  const cfg = { codigo: 'ATM', filtros, resumo: [['Atendimentos', String(l.length)], ['Horas', horas(l.reduce((t, s) => t + min(s), 0))], ['Valor total', 'R$ ' + br(total)]],
    assinaturas: formato === 'cliente' || formato === 'plano' ? [(CFG.profissional || 'Profissional') + ' - ' + (CFG.registro_conselho || ''), 'Responsável pelo paciente'] : ['Conferido por'] };
  if (formato === 'resumido') {
    const nomes = [...new Set(l.map(s => s.servico))];
    Object.assign(cfg, { titulo: 'Resumo do Mês por Tipo de Atendimento', colunas: [{t:'Código TUSS', w:1}, {t:'Atendimento', w:3}, {t:'Quantidade', w:1}, {t:'Horas', w:1}, {t:'Valor (R$)', w:1, a:'right'}],
      linhas: nomes.map(n => { const g = l.filter(s => s.servico === n); return [cod(n), n, String(g.length), horas(g.reduce((t, s) => t + min(s), 0)), br(g.reduce((t, s) => t + Number(s.valor), 0))]; }), totais: ['TOTAL', '', String(l.length), '', br(total)] });
  } else {
    Object.assign(cfg, { titulo: formato === 'plano' ? 'Relatório de Atendimentos ao Plano de Saúde' : formato === 'cliente' ? 'Relatório de Atendimentos' : 'Conferência do Mês (detalhado)', orientacao: 'landscape',
      colunas: [{t:'Data', w:1}, {t:'Horário', w:1.1}, {t:'Duração', w:.8}, {t:'Código TUSS', w:1}, {t:'Atendimento', w:2.4}, {t:'Descrição', w:2.4}, {t:'Valor (R$)', w:1, a:'right'}],
      linhas: l.map(s => [dataBR(s.data), hm(s.hora_inicio) + ' às ' + hm(s.hora_fim), horas(min(s)), cod(s.servico), s.servico, s.descricao || '', br(s.valor)]), totais: ['TOTAL', '', '', '', '', '', br(total)] });
  }
  return cfg;
}

/* ---------- ligações ---------- */
async function iniciarExtras() {
  $('buscaPaciente').oninput = () => listarPacientes();
  ['fp_ativo', 'fp_plano', 'fp_cidade', 'fp_falta'].forEach(i => $(i).onchange = () => listarPacientes());
  $('fm_busca').oninput = () => listarEmpresas(); $('fm_ativo').onchange = $('fm_cidade').onchange = () => listarEmpresas();
  ['fv_de', 'fv_ate', 'fv_nome', 'fv_tipo', 'fv_status'].forEach(i => $(i).onchange = listarEnvios);
  $('e_modelo').onchange = () => { $('e_editor').hidden = true; prepararEnvio(); }; $('n_modelo').onchange = () => { $('n_editor').hidden = true; textoEmpresa(); };
  montarEditorModelo('e', 'paciente', () => prepararEnvio()); montarEditorModelo('n', 'empresa', () => textoEmpresa());
  $('bRelPac').onclick = () => imprimirRel(relPacientes()); $('bCsvPac').onclick = () => baixarCsv('pacientes', relPacientes());
  $('bRelEmp').onclick = () => imprimirRel(relEmpresas()); $('bCsvEmp').onclick = () => baixarCsv('empresas', relEmpresas());
  $('bRelEnv').onclick = () => imprimirRel(relEnvios()); $('bCsvEnv').onclick = () => baixarCsv('envios', relEnvios());
  $('bRelMes').onclick = () => imprimirRel(relMes($('e_formato').value)); $('bCsvMes').onclick = () => baixarCsv('atendimentos-do-mes', relMes('detalhado'));
  $('k_tipo').onchange = () => { limparCatalogo(); camposCatalogo(); listarCatalogo(); };
  $('bCatLimpar').onclick = limparCatalogo;
  $('fCat').onsubmit = async e => {
    e.preventDefault();
    const t = $('k_tipo').value;
    if (t === 'texto' && !$('k_texto').value.trim()) return aviso('Escreva o texto.', true);
    const d = { cliente_id: CID, tipo: t, publico: t === 'texto' ? $('k_publico').value : 'paciente', nome: $('k_nome').value.trim(),
      codigo: t === 'atendimento' ? $('k_codigo').value.trim() || null : null, valor: t === 'atendimento' ? num($('k_valor').value) : 0, texto: t === 'texto' ? $('k_texto').value.trim() : null };
    const r = editCat ? await sb.from('atend_catalogo').update(d).eq('id', editCat).eq('cliente_id', CID) : await sb.from('atend_catalogo').insert(d);
    if (r.error) return aviso(r.error.code === '23505' ? 'Já existe um item seu com esse nome.' : r.error.message, true);
    aviso('Cadastro salvo.'); limparCatalogo(); carregarCatalogo();
  };
  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.lista) { abrirAba('config'); $('k_tipo').value = b.dataset.lista; limparCatalogo(); camposCatalogo(); listarCatalogo(); $('tCat').scrollIntoView({ behavior: 'smooth' }); return; }
    const id = b.dataset.catedit || b.dataset.catcopia;
    if (id) {
      const c = CATALOGO.find(x => x.id == id); editCat = b.dataset.catedit ? c.id : null;
      $('k_nome').value = b.dataset.catedit ? c.nome : c.nome + ' (minha versão)'; $('k_codigo').value = c.codigo || ''; $('k_valor').value = c.valor > 0 ? br(c.valor) : ''; $('k_texto').value = c.texto || ''; $('k_publico').value = c.publico;
      $('tCat').scrollIntoView({ behavior: 'smooth' });
    }
    if (b.dataset.catdel && confirm('Excluir este item do cadastro?')) { if (!falhou(await sb.from('atend_catalogo').delete().eq('id', b.dataset.catdel).eq('cliente_id', CID))) carregarCatalogo(); }
  });
  $('c_logo').onchange = () => {
    const f = $('c_logo').files[0]; if (!f) return;
    const img = new Image();
    img.onload = () => { const k = Math.min(1, 400 / img.width, 200 / img.height), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); LOGO = c.toDataURL('image/png'); previaLogo(); URL.revokeObjectURL(img.src); aviso('Logotipo carregado. Clique em Salvar.'); };
    img.onerror = () => aviso('Não consegui ler essa imagem.', true);
    img.src = URL.createObjectURL(f);
  };
  $('bTiraLogo').onclick = () => { LOGO = ''; $('c_logo').value = ''; previaLogo(); };
  camposCatalogo();
  await carregarCatalogo();
}

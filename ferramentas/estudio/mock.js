// Estúdio de gravação do Sacramento ERP: serve as telas reais do sistema e simula o Supabase
// com dados fictícios em memória. Nada sai para a internet.
const fs = require('fs');
const path = require('path');

const ERP = '/home/claude/sacramento-erp-novo';
const ORIGEM = 'https://sacramento-erp-novo.vercel.app';
const NM = path.join(__dirname, 'node_modules');

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.mp4': 'video/mp4' };

function criarBanco(inicial) {
  const db = JSON.parse(JSON.stringify(inicial || {}));
  const seq = {};
  function prox(t) { const rows = db[t] || []; seq[t] = Math.max(seq[t] || 0, ...rows.map(r => +r.id || 0)) + 1; return seq[t]; }
  return { db, prox };
}

function valorFiltro(v) { if (v === 'null') return null; if (v === 'true') return true; if (v === 'false') return false; return v; }
function casa(row, col, expr) {
  const neg = expr.startsWith('not.'); if (neg) expr = expr.slice(4);
  const i = expr.indexOf('.'); const op = expr.slice(0, i); let val = expr.slice(i + 1); try { val = decodeURIComponent(val); } catch (e) {}
  const x = row[col];
  let r;
  switch (op) {
    case 'eq': r = String(x) === String(valorFiltro(val)) || (x === null && val === 'null'); break;
    case 'neq': r = String(x) !== String(val); break;
    case 'gt': r = x > val || +x > +val; break;
    case 'gte': r = x >= val || +x >= +val; break;
    case 'lt': r = x < val || +x < +val; break;
    case 'lte': r = x <= val || +x <= +val; break;
    case 'like': case 'ilike': { const re = new RegExp('^' + val.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/%/g, '.*') + '$', op === 'ilike' ? 'i' : ''); r = re.test(String(x == null ? '' : x)); break; }
    case 'in': { const l = val.replace(/^\(|\)$/g, '').split(',').map(s => s.replace(/^"|"$/g, '')); r = l.includes(String(x)); break; }
    case 'is': r = val === 'null' ? x == null : String(x) === val; break;
    case 'cs': r = true; break;
    default: r = true;
  }
  return neg ? !r : r;
}
const RESERVADOS = new Set(['select', 'order', 'limit', 'offset', 'or', 'and', 'on_conflict', 'columns']);
function filtrar(rows, sp) {
  return rows.filter(r => { for (const [k, v] of sp) { if (RESERVADOS.has(k)) continue; if (!casa(r, k, v)) return false; } return true; });
}
function ordenar(rows, ord) {
  if (!ord) return rows;
  const partes = ord.split(',').map(p => { const [c, dir] = p.split('.'); return [c, dir === 'desc' ? -1 : 1]; });
  return rows.slice().sort((a, b) => { for (const [c, d] of partes) { if (a[c] == b[c]) continue; if (a[c] == null) return 1; if (b[c] == null) return -1; return (a[c] > b[c] ? 1 : -1) * d; } return 0; });
}

function instalar(context, opts) {
  const banco = criarBanco(opts.dados);
  const rpcs = opts.rpcs || {};
  const log = opts.log || [];
  const user = { id: '00000000-0000-0000-0000-000000000001', email: opts.email || 'ana.souza@empresaexemplo.com.br', aud: 'authenticated', role: 'authenticated', user_metadata: { nome: opts.nome || 'Ana Souza' } };

  return context.route('**/*', async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    // bibliotecas de CDN servidas do disco
    if (u.hostname === 'cdn.jsdelivr.net' && u.pathname.includes('supabase-js')) return route.fulfill({ path: path.join(NM, '@supabase/supabase-js/dist/umd/supabase.js'), contentType: MIME['.js'] });
    if (u.hostname === 'cdn.jsdelivr.net') {
      const m = u.pathname.match(/^\/npm\/((?:@[^/@]+\/)?[^/@]+)(?:@[^/]+)?(\/.*)?$/);
      if (m) {
        let rel = m[2];
        if (!rel || rel === '/') { const pj = require(path.join(NM, m[1], 'package.json')); rel = '/' + (typeof pj.jsdelivr === 'string' ? pj.jsdelivr : (typeof pj.unpkg === 'string' ? pj.unpkg : pj.main || 'index.js')); }
        const f = path.join(NM, m[1], rel);
        if (fs.existsSync(f)) return route.fulfill({ path: f, contentType: MIME['.js'] });
        const f2 = f.replace(/\.min\.js$/, '.js');
        if (fs.existsSync(f2)) return route.fulfill({ path: f2, contentType: MIME['.js'] });
      }
    }
    if (u.hostname === 'cdnjs.cloudflare.com' && u.pathname.includes('jszip')) return route.fulfill({ path: path.join(NM, 'jszip/dist/jszip.min.js'), contentType: MIME['.js'] });
    if (u.hostname === 'cdnjs.cloudflare.com' && u.pathname.includes('font-awesome')) {
      const rel = u.pathname.split(/font-awesome\/[^/]+\//)[1] || 'css/all.min.css';
      return route.fulfill({ path: path.join(NM, '@fortawesome/fontawesome-free', rel), contentType: MIME[path.extname(rel)] || 'text/plain' });
    }
    if (u.hostname === 'fonts.googleapis.com') {
      const css = ['400', '500', '600', '700', '800'].map(w => fs.readFileSync(path.join(NM, '@fontsource/inter/' + w + '.css'), 'utf8').replace(/url\(\.\/files\//g, 'url(https://fonts.gstatic.com/files/')).join('\n');
      return route.fulfill({ body: css, contentType: 'text/css' });
    }
    if (u.hostname === 'fonts.gstatic.com') return route.fulfill({ path: path.join(NM, '@fontsource/inter/files', path.basename(u.pathname)), contentType: 'font/woff2' });
    // consultas públicas (Receita, CEP) com respostas fictícias
    if (u.hostname === 'brasilapi.com.br' || u.hostname === 'publica.cnpj.ws' || u.hostname === 'minhareceita.org') {
      const cnpj = (u.pathname.match(/\d{14}/) || ['00000000000000'])[0];
      const f = (opts.cnpjs || {})[cnpj] || { razao_social: 'FORNECEDOR MODELO DE SERVICOS LTDA', nome_fantasia: 'FORNECEDOR MODELO', cnae_fiscal: 6201501, cnae_fiscal_descricao: 'Desenvolvimento de programas de computador sob encomenda', cnaes_secundarios: [], descricao_situacao_cadastral: 'ATIVA', cep: '30130000', logradouro: 'AVENIDA AFONSO PENA', numero: '1000', complemento: 'SALA 501', bairro: 'CENTRO', municipio: 'BELO HORIZONTE', uf: 'MG', ddd_telefone_1: '3133334444', email: 'contato@fornecedormodelo.com.br', porte: 'MICRO EMPRESA', natureza_juridica: 'Sociedade Empresária Limitada', capital_social: 50000, data_inicio_atividade: '2015-03-10', codigo_municipio_ibge: 3106200, qsa: [] };
      return route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(Object.assign({ cnpj }, f)) });
    }
    if (u.hostname === 'viacep.com.br') return route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ cep: '30130-000', logradouro: 'Avenida Afonso Pena', complemento: '', bairro: 'Centro', localidade: 'Belo Horizonte', uf: 'MG', ibge: '3106200' }) });
    if (u.hostname === 'contabilidade1972.github.io') return route.fulfill({ status: 204, body: '' });

    if (u.origin === ORIGEM) {
      let p = decodeURIComponent(u.pathname); if (p === '/') p = '/index.html';
      const f = path.join(ERP, p);
      if (fs.existsSync(f) && fs.statSync(f).isFile()) return route.fulfill({ path: f, contentType: MIME[path.extname(f)] || 'application/octet-stream' });
      if (p.startsWith('/api/')) { log.push('API ' + p); const h = (opts.apis || {})[p]; return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(h ? h(req, banco.db) : { ok: true }) }); }
      return route.fulfill({ status: 404, body: 'nao encontrado' });
    }

    if (u.hostname.endsWith('supabase.co')) {
      const m = req.method();
      const json = (obj, status, headers) => route.fulfill({ status: status || 200, contentType: 'application/json', headers: Object.assign({ 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-expose-headers': 'content-range' }, headers || {}), body: obj === undefined ? '' : JSON.stringify(obj) });
      if (m === 'OPTIONS') return json(undefined, 204);
      if (u.pathname.startsWith('/auth/v1/user')) return json(user);
      if (u.pathname.startsWith('/auth/v1/token')) return json({ access_token: 'falso', token_type: 'bearer', expires_in: 360000, expires_at: Math.floor(Date.now() / 1000) + 360000, refresh_token: 'falso', user });
      if (u.pathname.startsWith('/auth/v1/signup')) { let b = {}; try { b = JSON.parse(req.postData() || '{}'); } catch (e) {} const nu = { id: '00000000-0000-0000-0000-0000000000' + String(Math.floor(Math.random() * 90) + 10), email: b.email, aud: 'authenticated', role: 'authenticated', confirmed_at: new Date().toISOString(), identities: [{ id: 'x' }], user_metadata: {} }; return json({ access_token: 'falso2', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'falso2', user: nu }); }
      if (u.pathname.startsWith('/auth/v1/')) return json({});
      if (u.pathname.startsWith('/storage/v1/')) {
        log.push('STORAGE ' + m + ' ' + u.pathname);
        if (u.pathname.includes('/list/')) { let b = {}; try { b = JSON.parse(req.postData() || '{}'); } catch (e) {} const l = (opts.storageList || {})[b.prefix || ''] || []; return json(typeof l === 'function' ? l() : l); }
        return json(m === 'GET' ? [] : { Key: 'ok', signedURL: '/x' });
      }
      const fnm = u.pathname.match(/^\/functions\/v1\/(.+)$/);
      if (fnm) { let b = {}; try { b = JSON.parse(req.postData() || '{}'); } catch (e) {} log.push('FUNC ' + fnm[1]); const h = (opts.funcoes || {})[fnm[1]]; return json(h ? h(b) : { ok: true }); }
      if (u.pathname.startsWith('/realtime/')) return route.abort();
      const rp = u.pathname.match(/^\/rest\/v1\/rpc\/(.+)$/);
      if (rp) {
        const fn = rp[1]; let args = {}; try { args = JSON.parse(req.postData() || '{}'); } catch (e) {}
        log.push('RPC ' + fn + ' ' + JSON.stringify(args).slice(0, 120));
        const h = rpcs[fn];
        let r = typeof h === 'function' ? h(args, banco.db) : (h !== undefined ? h : null);
        return json(r);
      }
      const tm = u.pathname.match(/^\/rest\/v1\/([^/]+)$/);
      if (tm) {
        const t = tm[1]; const db = banco.db; db[t] = db[t] || [];
        const sp = [...u.searchParams.entries()];
        if (m === 'GET' || m === 'HEAD') {
          let rows = ordenar(filtrar(db[t], sp), u.searchParams.get('order'));
          const total = rows.length;
          const rg = req.headers()['range']; let ini = +(u.searchParams.get('offset') || 0), lim = u.searchParams.get('limit');
          if (rg) { const [a, b] = rg.split('-').map(Number); ini = a; lim = b - a + 1; }
          rows = rows.slice(ini, lim != null ? ini + +lim : undefined);
          log.push('GET ' + t + ' -> ' + rows.length);
          const single = (req.headers()['accept'] || '').includes('vnd.pgrst.object');
          return json(single ? (rows[0] || null) : rows, 200, { 'content-range': (rows.length ? ini + '-' + (ini + rows.length - 1) : '*') + '/' + total });
        }
        let body = []; try { body = JSON.parse(req.postData() || '[]'); } catch (e) {}
        if (m === 'POST') {
          const lista = Array.isArray(body) ? body : [body];
          const onc = u.searchParams.get('on_conflict');
          const out = lista.map(r => {
            if (onc) { const ks = onc.split(','); const ex = db[t].find(x => ks.every(k => String(x[k]) === String(r[k]))); if (ex) { Object.assign(ex, r); return ex; } }
            const n = Object.assign({ id: banco.prox(t), criado_em: new Date().toISOString(), created_at: new Date().toISOString() }, r); db[t].push(n); return n;
          });
          log.push('INSERT ' + t + ' ' + out.length);
          return json(out, 201);
        }
        if (m === 'PATCH') { const rows = filtrar(db[t], sp); rows.forEach(r => Object.assign(r, body)); log.push('UPDATE ' + t + ' ' + rows.length); return json(rows); }
        if (m === 'DELETE') { const rows = filtrar(db[t], sp); db[t] = db[t].filter(r => !rows.includes(r)); log.push('DELETE ' + t + ' ' + rows.length); return json(rows); }
      }
      return json([]);
    }
    return route.abort();
  }).then(() => banco);
}

function sessaoFalsa(opts) {
  const ref = 'vcuhkvqrbkyulnnyqnbf';
  const user = { id: '00000000-0000-0000-0000-000000000001', email: opts.email || 'ana.souza@empresaexemplo.com.br', aud: 'authenticated', role: 'authenticated' };
  const sess = { access_token: 'falso', token_type: 'bearer', expires_in: 360000, expires_at: Math.floor(Date.now() / 1000) + 360000, refresh_token: 'falso', user };
  const usuario = Object.assign({ id: user.id, email: user.email, nome: opts.nome || 'Ana Souza', cliente_id: 1, perfil: 'Administrador', acesso_total: true, empresa_nome: 'Empresa Exemplo Ltda' }, opts.usuario || {});
  return { ref, sess, usuario };
}

module.exports = { instalar, sessaoFalsa, ORIGEM };

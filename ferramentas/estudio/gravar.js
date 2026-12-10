// Gravador de vídeo-aulas: narra cada passo (voz Piper, local), grava a tela real com dados fictícios
// e junta voz + vídeo já sincronizados. Uso: node gravar.js roteiros/centros_custo.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright-core');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { instalar, sessaoFalsa, ORIGEM } = require('./mock');

const VOZ = '/home/claude/voz/pt_BR-faber-medium.onnx';
const CHROME = '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const W = 1366, H = 768;

function narrar(texto, arq) {
  execFileSync('python3', ['-m', 'piper', '-m', VOZ, '-f', arq, '--length-scale', '1.05', '--sentence-silence', '0.25'], { input: texto });
  const d = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', arq]).toString().trim();
  return parseFloat(d);
}

// cursor visível, legenda e cartões
const OVERLAY = function ov() {
  if (window.__estudio) return;
  if (!document.documentElement || !document.body) { document.addEventListener('DOMContentLoaded', ov); return; }
  window.__estudio = true;
  const st = document.createElement('style');
  st.textContent = `#__cur{position:fixed;left:0;top:0;width:22px;height:22px;z-index:2147483647;pointer-events:none;transition:transform .05s}
  #__cur svg{filter:drop-shadow(0 1px 2px rgba(0,0,0,.5))}
  #__clk{position:fixed;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:3px solid #f59e0b;z-index:2147483646;pointer-events:none;opacity:0;transition:opacity .25s, transform .25s}
  #__leg{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);max-width:86%;background:rgba(15,23,42,.88);color:#fff;font:600 19px/1.35 Inter,Arial,sans-serif;padding:12px 22px;border-radius:12px;z-index:2147483645;pointer-events:none;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.35);opacity:0;transition:opacity .3s}
  #__card{position:fixed;inset:0;background:linear-gradient(135deg,#1e3a8a,#0f172a);color:#fff;z-index:2147483644;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Inter,Arial,sans-serif;text-align:center;opacity:0;pointer-events:none;transition:opacity .5s}
  #__card .k{font-size:18px;letter-spacing:.2em;text-transform:uppercase;color:#93c5fd;margin-bottom:14px}
  #__card .t{font-size:46px;font-weight:800;max-width:80%}
  #__card .s{font-size:22px;color:#cbd5e1;margin-top:16px;max-width:70%}
  .__alvo{outline:3px solid #f59e0b !important;outline-offset:3px !important;border-radius:8px;transition:outline .2s}`;
  document.documentElement.appendChild(st);
  const c = document.createElement('div'); c.id = '__cur';
  c.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24"><path d="M3 2l7 19 2.5-7.5L20 11z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  const k = document.createElement('div'); k.id = '__clk';
  const l = document.createElement('div'); l.id = '__leg';
  const cd = document.createElement('div'); cd.id = '__card';
  document.documentElement.append(c, k, l, cd);
  document.addEventListener('mousemove', e => { c.style.transform = `translate(${e.clientX - 3}px,${e.clientY - 2}px)`; }, true);
  document.addEventListener('mousedown', e => { k.style.left = e.clientX + 'px'; k.style.top = e.clientY + 'px'; k.style.opacity = 1; k.style.transform = 'scale(1.4)'; setTimeout(() => { k.style.opacity = 0; k.style.transform = 'scale(1)'; }, 350); }, true);
};

async function gravar(roteiroArq) {
  const R = require(path.resolve(roteiroArq));
  const nome = R.arquivo.replace(/\.mp4$/, '');
  const tmp = path.join(__dirname, 'tmp', nome); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });

  // 1) narração de cada passo
  const passos = R.passos.map((p, i) => { const arq = path.join(tmp, 'f' + i + '.wav'); return Object.assign({}, p, { wav: arq, dur: p.fala ? narrar(p.fala, arq) : 0 }); });

  // 2) gravação
  const b = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--hide-scrollbars', '--lang=pt-BR'], env: Object.assign({}, process.env, { LANG: 'pt_BR.UTF-8', LANGUAGE: 'pt_BR', LC_ALL: 'pt_BR.UTF-8' }) });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', recordVideo: { dir: tmp, size: { width: W, height: H } } });
  const log = [];
  const banco = await instalar(ctx, { dados: R.dados, rpcs: Object.assign({}, require('./base').rpcsBase(), R.rpcs || {}), log, apis: R.apis, cnpjs: R.cnpjs, storageList: R.storageList, funcoes: R.funcoes });
  const { ref, sess, usuario } = sessaoFalsa(R.sessao || {});
  await ctx.addInitScript(([ref, sess, usuario, tema]) => {
    localStorage.setItem('sb-' + ref + '-auth-token', JSON.stringify(sess)); localStorage.setItem('usuarioLogado', JSON.stringify(usuario)); localStorage.setItem('empresaSelecionada', String(usuario.cliente_id));
    if (tema) localStorage.setItem('tema', tema);
  }, [ref, sess, usuario, R.tema || null]);
  await ctx.addInitScript(OVERLAY);
  const t0 = Date.now();
  const page = await ctx.newPage();
  page.on('dialog', d => (R.dialogo === 'cancelar' ? d.dismiss() : d.accept(R.respostaPrompt || '')));
  const erros = []; page.on('pageerror', e => erros.push(e.message));

  const ctl = {
    page, banco,
    async ir(tela) { await page.goto(ORIGEM + '/' + tela, { waitUntil: 'load' }); await page.waitForTimeout(1500); await page.evaluate(OVERLAY); await page.mouse.move(W / 2, H / 2); },
    async mover(sel) {
      const el = page.locator(sel).filter({ visible: true }).first(); await el.scrollIntoViewIfNeeded({ timeout: 8000 });
      // se outra coisa (ex.: cabeçalho fixo) cobre o alvo, centraliza o alvo na tela
      const livre = await el.evaluate(e => { const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!t && (t === e || e.contains(t)); });
      const perto = await el.evaluate((e, H) => { const r = e.getBoundingClientRect(); return r.top < 95 || r.bottom > H - 120; }, H);
      if (!livre || perto) { await el.evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'smooth' })); await page.waitForTimeout(600); }
      const bx = await el.boundingBox();
      if (!bx) throw new Error('não achei ' + sel);
      await page.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2, { steps: 25 }); await page.waitForTimeout(150); return el;
    },
    async destacar(sel, ms) { await page.locator(sel).filter({ visible: true }).first().evaluate((e, ms) => { e.classList.add('__alvo'); setTimeout(() => e.classList.remove('__alvo'), ms); }, ms || 1800); },
    async clicar(sel) { await ctl.mover(sel); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(500); },
    async clicarJS(sel) { const el = await ctl.mover(sel); await el.evaluate(e => e.click()); await page.waitForTimeout(500); },
    async clicarSo(sel) { await ctl.mover(sel); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(400); },
    async digitar(sel, texto) { const el = await ctl.mover(sel); await el.click(); await el.fill(''); await page.keyboard.type(texto, { delay: 55 }); await page.waitForTimeout(200); },
    async escolher(sel, valor) { await ctl.mover(sel); await page.locator(sel).filter({ visible: true }).first().selectOption(valor); await page.waitForTimeout(300); },
    async rolar(y) { await page.mouse.wheel(0, y); await page.waitForTimeout(500); },
    async legenda(txt) { await page.evaluate(t => { const l = document.getElementById('__leg'); if (!l) return; l.textContent = t || ''; l.style.opacity = t ? 1 : 0; }, txt); },
    async cartao(k, t, s) { await page.evaluate(([k, t, s]) => { const c = document.getElementById('__card'); if (!c) return; const cur = document.getElementById('__cur'); if (cur) cur.style.opacity = t ? 0 : 1; if (!t) { c.style.opacity = 0; return; } c.innerHTML = '<div class="k">' + k + '</div><div class="t">' + t + '</div>' + (s ? '<div class="s">' + s + '</div>' : ''); c.style.opacity = 1; }, [k, t, s]); },
    async esperar(ms) { await page.waitForTimeout(ms); }
  };

  const marcas = [];
  for (let i = 0; i < passos.length; i++) {
    const p = passos[i];
    if (p.antes) await p.antes(ctl);                       // preparação sem narração (ex.: abrir a tela)
    const ini = Date.now();
    marcas.push((ini - t0) / 1000);
    await ctl.legenda(p.legenda === undefined ? p.fala : p.legenda);
    if (p.acao) { try { await p.acao(ctl); } catch (e) { throw new Error('Passo ' + i + ' (' + (p.fala || '').slice(0, 40) + '): ' + e.message.split('\n')[0]); } }
    const resto = p.dur * 1000 + (p.folga || 500) - (Date.now() - ini);
    if (resto > 0) await page.waitForTimeout(resto);
  }
  await ctl.legenda(''); await page.waitForTimeout(800);
  const total = (Date.now() - t0) / 1000;
  const vid = await page.video().path();
  await ctx.close(); await b.close();
  if (erros.length) console.log('ERROS NA TELA:', erros.slice(0, 5));

  // 3) junta voz e vídeo (cada fala começa exatamente no início do seu passo)
  const corte = Math.max(0, marcas[0] - 0.3);
  const ent = ['-y', '-v', 'error', '-ss', corte.toFixed(2), '-i', vid]; const fc = []; const lab = [];
  let k = 1;
  passos.forEach((p, i) => { if (!p.dur) return; ent.push('-i', p.wav); const d = Math.round((marcas[i] - corte + 0.15) * 1000); fc.push(`[${k}:a]aresample=48000,adelay=${d}|${d}[a${k}]`); lab.push(`[a${k}]`); k++; });
  fc.push(lab.join('') + `amix=inputs=${lab.length}:normalize=0,apad=whole_dur=${(total - corte).toFixed(2)},atrim=0:${(total - corte).toFixed(2)},loudnorm=I=-16:TP=-1.5[aout]`);
  const saida = path.join(__dirname, 'saida', R.arquivo); fs.mkdirSync(path.dirname(saida), { recursive: true });
  execFileSync('ffmpeg', ent.concat(['-filter_complex', fc.join(';'), '-map', '0:v', '-map', '[aout]', '-vf', 'scale=1920:1080:flags=lanczos,fps=30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '128k', '-shortest', saida]));
  const tam = fs.statSync(saida).size;
  console.log(`${R.arquivo}: ${(total - corte).toFixed(1)} s (cortados ${corte.toFixed(1)} s do início), ${(tam / 1e6).toFixed(1)} MB, ${passos.length} passos`);
  return { saida, total, log, erros, marcas };
}

module.exports = { gravar };
if (require.main === module) gravar(process.argv[2]).then(r => { if (process.env.LOG) console.log([...new Set(r.log)].join('\n')); }).catch(e => { console.error(e); process.exit(1); });

const { chromium } = require('/opt/npm-tools/node_modules/playwright-core');
const { instalar, sessaoFalsa, ORIGEM } = require('./mock');
const telas = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox', '--lang=pt-BR'] });
  for (const tela of telas) {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 768 }, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
    const log = []; const erros = [];
    await instalar(ctx, { dados: require('./base').base(), log });
    const { ref, sess, usuario } = sessaoFalsa({});
    await ctx.addInitScript(([ref, sess, usuario]) => { localStorage.setItem('sb-' + ref + '-auth-token', JSON.stringify(sess)); localStorage.setItem('usuarioLogado', JSON.stringify(usuario)); localStorage.setItem('empresaSelecionada', '1'); }, [ref, sess, usuario]);
    const p = await ctx.newPage();
    p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.dismiss());
    await p.goto(ORIGEM + '/' + tela); await p.waitForTimeout(3500);
    await p.screenshot({ path: 'desc_' + tela.replace('.html', '') + '.png' });
    console.log('=== ' + tela + ' url=' + p.url().split('/').pop());
    console.log([...new Set(log)].join('\n'));
    const dom = await p.evaluate(() => {
      const vis = e => !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length);
      const out = [];
      document.querySelectorAll('button,a.btn-acao,a.hub-card,[onclick]').forEach(e => { const t = (e.innerText || e.title || '').trim().replace(/\s+/g, ' ').slice(0, 40); out.push((vis(e) ? '' : '(oculto) ') + 'BTN ' + (e.id ? '#' + e.id + ' ' : '') + JSON.stringify(t) + ' ' + (e.getAttribute('onclick') || e.getAttribute('href') || '').slice(0, 60)); });
      document.querySelectorAll('input,select,textarea').forEach(e => { if (e.type === 'hidden') return; const lb = (e.labels && e.labels[0] ? e.labels[0].innerText : (e.closest('div') && e.closest('div').querySelector('label') ? e.closest('div').querySelector('label').innerText : '')).trim().slice(0, 40); out.push((vis(e) ? '' : '(oculto) ') + 'CAMPO #' + e.id + ' ' + e.tagName.toLowerCase() + (e.type ? ':' + e.type : '') + ' "' + lb + '"' + (e.tagName === 'SELECT' ? ' [' + [...e.options].slice(0, 6).map(o => o.value).join('|') + ']' : '')); });
      return [...new Set(out)].join('\n');
    });
    console.log(dom);
    if (erros.length) console.log('ERROS:', erros.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await b.close();
})();

// Garante que nenhuma tela do sistema fique sem ajuda: artigo de "como fazer" e entrada na busca.
// Se este teste falhar, escreva o artigo em ajuda-conteudo.js e o rótulo em ajuda-base.js antes de publicar.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..', '..');
// telas que só redirecionam para outra (não são telas de uso)
const IGNORAR = new Set(['fomento_contratos.html']);

function carregarAjuda() {
  const ctx = { window: {} };
  const fn = new Function('window', fs.readFileSync(path.join(RAIZ, 'ajuda-base.js'), 'utf8') + '\n' + fs.readFileSync(path.join(RAIZ, 'ajuda-conteudo.js'), 'utf8') + '\nreturn window.ERP_AJUDA;');
  return fn(ctx.window);
}
const telas = fs.readdirSync(RAIZ).filter(f => f.endsWith('.html') && !IGNORAR.has(f));
const ajuda = carregarAjuda();
const base = ajuda.filter(x => x.tipo === 'tela' || x.tipo === 'aba');
const artigos = ajuda.filter(x => x.tipo !== 'tela' && x.tipo !== 'aba');
const semAncora = u => String(u || '').split('#')[0].split('?')[0];

test('toda tela tem pelo menos um artigo de ajuda', () => {
  const faltam = telas.filter(t => t !== 'login.html' && !artigos.some(a => semAncora(a.url) === t));
  assert.deepStrictEqual(faltam, [], 'Telas sem artigo: ' + faltam.join(', '));
});

test('toda tela aparece na busca (ajuda-base.js)', () => {
  const faltam = telas.filter(t => t !== 'login.html' && !base.some(b => semAncora(b.url) === t));
  assert.deepStrictEqual(faltam, [], 'Telas fora da busca: ' + faltam.join(', '));
});

test('todo artigo e rótulo aponta para uma tela que existe', () => {
  const quebrados = ajuda.filter(x => x.url && !/^https?:/.test(x.url) && !fs.existsSync(path.join(RAIZ, semAncora(x.url)))).map(x => x.id + ' -> ' + x.url);
  assert.deepStrictEqual(quebrados, [], 'Links quebrados: ' + quebrados.join(', '));
});

test('todo artigo "como fazer" tem resumo, passos e palavras de busca', () => {
  const ruins = artigos.filter(a => a.tipo === 'como' && (!a.resumo || !Array.isArray(a.passos) || a.passos.length < 2 || !Array.isArray(a.palavras) || a.palavras.length < 3)).map(a => a.id);
  assert.deepStrictEqual(ruins, [], 'Artigos incompletos: ' + ruins.join(', '));
});

test('ids de artigo não se repetem', () => {
  const vistos = new Set(), rep = [];
  ajuda.forEach(x => { if (vistos.has(x.id)) rep.push(x.id); vistos.add(x.id); });
  assert.deepStrictEqual(rep, [], 'Ids repetidos: ' + rep.join(', '));
});

test('toda vídeo-aula indicada na ajuda existe no catálogo de tutoriais', () => {
  const tut = fs.readFileSync(path.join(RAIZ, 'tutoriais.html'), 'utf8');
  const faltam = artigos.filter(a => a.video && !tut.includes("arquivo:'" + a.video + "'")).map(a => a.id + ' -> ' + a.video);
  assert.deepStrictEqual(faltam, [], 'Vídeos fora do catálogo: ' + faltam.join(', '));
});

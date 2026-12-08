// Liga cada artigo da ajuda à vídeo-aula da sua tela (ferramentas/aulas-por-tela.json). Rodar após gravar aulas novas.
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const mapa = JSON.parse(fs.readFileSync(path.join(__dirname, 'aulas-por-tela.json'), 'utf8'));
global.window = {}; require(path.join(raiz, 'ajuda-conteudo.js'));
const a = window.ERP_AJUDA; let n = 0;
a.forEach(x => { const tela = String(x.url || '').split('#')[0].split('?')[0]; if (mapa[tela]) { if (x.video !== mapa[tela]) n++; x.video = mapa[tela]; } });
fs.writeFileSync(path.join(raiz, 'ajuda-conteudo.js'), '/* ajuda-conteudo.js — artigos redigidos e conferidos (como fazer, dúvidas, normas). ' + a.length + ' itens. */\n(window.ERP_AJUDA = window.ERP_AJUDA || []).push.apply(window.ERP_AJUDA, ' + JSON.stringify(a) + ');\n');
console.log(n + ' artigos ligados a vídeo-aulas');

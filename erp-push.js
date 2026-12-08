/* erp-push.js — botão "Avisos neste aparelho" (notificações do Sacramento ERP).
   Liga/desliga as notificações de vencimentos, certificados e obrigações neste celular ou computador.
   No iPhone/iPad só funciona com o Sacramento ERP instalado na tela de início (iOS 16.4 ou mais novo). */
(function () {
  'use strict';
  // conexão do Supabase da página: window.sb (erp-core) ou a variável global sb que algumas telas criam
  function sbc() {
    if (window.sb && window.sb.auth) return window.sb;
    try { if (typeof sb !== 'undefined' && sb && sb.auth) return sb; } catch (e) {}
    try { if (typeof window.getSb === 'function') { var c = window.getSb(); if (c && c.auth) return c; } } catch (e) {}
    return null;
  }
  // token válido: se o login estiver vencido ou perto de vencer (ex.: aba aberta há horas), renova antes de chamar o servidor
  async function token() {
    var c = sbc(); if (!c) return null;
    var s = await c.auth.getSession(), ses = s && s.data && s.data.session;
    if (!ses) return null;
    if (!ses.expires_at || ses.expires_at * 1000 < Date.now() + 60000) {
      try { var r = await c.auth.refreshSession(); ses = (r && r.data && r.data.session) || null; } catch (e) { ses = null; }
    }
    return ses && ses.access_token;
  }
  async function api(corpo) {
    var tk = await token(); if (!tk) throw new Error('Seu login venceu. Clique em Sair, entre de novo e ligue os avisos.');
    var r = await fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tk }, body: JSON.stringify(corpo) });
    if (r.status === 401) {   // login renovado no servidor mas recusado: tenta mais uma vez com token novo
      try { var rr = await sbc().auth.refreshSession(); var t2 = rr && rr.data && rr.data.session && rr.data.session.access_token; if (t2) r = await fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t2 }, body: JSON.stringify(corpo) }); } catch (e) {}
    }
    if (r.status === 401) throw new Error('Seu login venceu. Clique em Sair, entre de novo e ligue os avisos.');
    var j = null; try { j = await r.json(); } catch (e) {}
    if (!j) throw new Error('Erro ' + r.status); return j;
  }
  function b64ParaBytes(b64) { var p = '='.repeat((4 - b64.length % 4) % 4), s = atob((b64 + p).replace(/-/g, '+').replace(/_/g, '/')), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  function suportado() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && location.protocol === 'https:'; }
  function ehIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent); }
  function instalado() { return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; }
  function aviso(msg, erro) { if (typeof window.toast === 'function') window.toast(msg, erro ? 'error' : 'success'); else alert(msg); }
  function cid() { try { return typeof window.clienteIdAtual === 'function' ? window.clienteIdAtual() : (window.getClienteId ? window.getClienteId() : null); } catch (e) { return null; } }

  async function inscricaoAtual() { var reg = await navigator.serviceWorker.ready; return reg.pushManager.getSubscription(); }
  async function ligar() {
    if (!suportado()) { aviso(ehIOS() && !instalado() ? 'No iPhone, instale primeiro o Sacramento ERP na tela de início (Compartilhar > Adicionar à Tela de Início) e abra por lá.' : 'Este navegador não aceita notificações.', true); return false; }
    var perm = await Notification.requestPermission();
    if (perm !== 'granted') { aviso('As notificações foram bloqueadas. Libere nas configurações do navegador para este site.', true); return false; }
    await navigator.serviceWorker.register('/sw.js');
    var reg = await navigator.serviceWorker.ready;
    var k = await api({ acao: 'chave' }); if (!k.ok) throw new Error(k.erro || 'Sem chave.');
    var sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ParaBytes(k.chave) });
    var j = await api({ acao: 'inscrever', cliente_id: cid(), inscricao: sub.toJSON(), aparelho: navigator.userAgent.slice(0, 120) });
    if (!j.ok) throw new Error(j.erro || 'Falha ao ligar.');
    var t = await api({ acao: 'testar' });
    aviso(t.ok ? 'Avisos ligados neste aparelho. Mandei uma notificação de teste.' : 'Avisos ligados, mas o teste não chegou: ' + (t.erro || ''), !t.ok);
    return true;
  }
  async function desligar() {
    var sub = await inscricaoAtual(); if (!sub) return true;
    await api({ acao: 'cancelar', endpoint: sub.endpoint }); await sub.unsubscribe();
    aviso('Avisos desligados neste aparelho.'); return true;
  }
  async function estado() { if (!suportado()) return false; try { var sub = await inscricaoAtual(); if (!sub) return false; var j = await api({ acao: 'status', endpoint: sub.endpoint }); return !!j.ativo; } catch (e) { return false; } }

  async function montarBotao(alvo) {
    if (!alvo || document.getElementById('btnAvisosPush')) return;
    var b = document.createElement('button'); b.id = 'btnAvisosPush'; b.type = 'button';
    b.setAttribute('style', 'border:0;border-radius:999px;padding:7px 12px;font:700 12px Inter,Arial,sans-serif;cursor:pointer;display:inline-flex;gap:6px;align-items:center');
    async function pintar() {
      var on = await estado();
      b.innerHTML = on ? '<i class="fas fa-bell"></i> Avisos ligados' : '<i class="fas fa-bell-slash"></i> Ligar avisos neste aparelho';
      b.style.background = on ? '#059669' : '#fbbf24'; b.style.color = on ? '#fff' : '#0f172a';
      b.title = on ? 'Clique para desligar os avisos neste aparelho' : 'Receba vencimentos, certificados e obrigações como notificação';
      b.dataset.on = on ? '1' : '';
    }
    b.onclick = async function () {
      b.disabled = true;
      try { if (b.dataset.on) { if (confirm('Desligar os avisos neste aparelho?')) await desligar(); } else await ligar(); }
      catch (e) { aviso('Não foi possível: ' + (e.message || e), true); }
      b.disabled = false; await pintar();
    };
    alvo.appendChild(b); await pintar();
  }
  window.ERPPush = { ligar: ligar, desligar: desligar, estado: estado, montarBotao: montarBotao };
})();

/* Versão da página.
   O número vem do endereço deste arquivo (versao.js?v=N) e aparece no rodapé. versao.json traz o número da última publicação.
   Quando a publicação é mais nova que a página aberta, um aviso oferece atualizar com um toque. Serve para o aparelho que ficou
   com a página antiga: uma aba esquecida aberta ou o ícone da tela de início, que não tem botão de recarregar.
   O aviso nunca recarrega sozinho: um exercício aberto só se perde se a pessoa tocar em Atualizar. */
(function(){
'use strict';
var tag = document.currentScript, m = /[?&]v=(\d+)/.exec((tag && tag.getAttribute('src')) || ''), V = m ? +m[1] : 0;
var EVERY = 5 * 60000, last = 0, newer = 0, bar = null, foot = null;
function el(t, c, txt){ var e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; }
function button(c, txt, fn){ var b = el('button', c, txt); b.type = 'button'; b.addEventListener('click', fn); return b; }
// A new address is never in the cache of the device, so the page that comes is the published one.
function go(){ location.replace(location.pathname + '?v=' + newer + location.hash); }
function hide(){ if (bar && bar.parentNode) bar.parentNode.removeChild(bar); bar = null; }
function drawFoot(){
  var w = document.querySelector('.wrap'); if (!w || !V) return;
  if (!foot){ foot = el('p', 'bs-ver'); w.appendChild(foot); }
  foot.textContent = 'Versão ' + V;
  if (newer > V){ foot.appendChild(document.createTextNode(' · há uma mais nova:')); foot.appendChild(button('linkbtn', 'atualizar', go)); }
}
function show(n){
  if (!V || !(n > V) || n <= newer) return;
  newer = n; drawFoot(); hide();
  bar = el('div', 'bs-upd'); bar.setAttribute('role', 'status');
  bar.appendChild(el('span', '', 'Há uma versão nova desta página.'));
  bar.appendChild(button('btn primary', 'Atualizar', go));
  bar.appendChild(button('btn ghost', 'Agora não', hide));
  document.body.appendChild(bar);
}
function check(force){
  if (!V || !window.fetch || !/^https?:$/.test(location.protocol)) return;
  var now = Date.now(); if (!force && now - last < EVERY) return; last = now;
  fetch('versao.json?t=' + now, { cache: 'no-store' })
    .then(function(r){ return r.ok ? r.json() : null; })
    .then(function(j){ if (j && typeof j.v === 'number') show(j.v); })
    .catch(function(){});
}
window.BSV = { v: V, check: check, show: show };
drawFoot(); check();
document.addEventListener('visibilitychange', function(){ if (!document.hidden) check(); });
window.addEventListener('pageshow', function(e){ if (e.persisted) check(true); });
})();

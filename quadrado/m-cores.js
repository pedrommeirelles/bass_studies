/* Módulo 8: cores de acorde (maior, menor, 7M, 6 e 5+), tema anunciado para a aula seguinte.
   Respostas no registro: c:NÍVEL:QUALIDADE. No baixo: cB:QUALIDADE. */
(function(){
'use strict';
const QD = window.QD, T = QD.T, D = QD.D, U = QD.U, A = QD.A;
const QN = { M:'maior', m:'menor', M7:'7M', '6':'6', A:'5+' };
const HINT = {
  M:'tríade maior: aberta e estável',
  m:'tríade menor: a terça desce meio tom e o som fecha',
  M7:'tríade maior com a sétima maior por cima, meio tom abaixo da tônica',
  '6':'tríade maior com a sexta por cima, um tom acima da quinta',
  A:'tríade maior com a quinta meio tom acima: fica suspensa, pedindo movimento'
};
const LV = [ ['1','Maior ou menor', ['M','m']], ['2','Mais a sétima maior', ['M','m','M7']], ['3','Mais a sexta', ['M','m','M7','6']], ['4','Mais a quinta aumentada', ['M','m','M7','6','A']] ];
const ROOT = ['Dó','Réb','Ré','Mib','Mi','Fá','Fá#','Sol','Láb','Lá','Sib','Si'];
// Shape 1 of the chord dictionary, tonic on the Mi string at fret f (strings Mi Lá Ré Sol).
const SHAPE = { M7:f => [f, 'x', f + 1, f + 1], '6':f => [f, 'x', f - 1, f + 1], M:f => [f, f + 2, 'x', f + 1], m:f => [f, f + 2, 'x', f], A:f => [f, f + 3, 'x', f + 1] };
function rec(){ for (let i = 0; i < LV.length; i++) if (!D.passed('c:' + LV[i][0] + ':', 8)) return i; return LV.length - 1; }
function cur(){ const s = D.get().pf.cl; return (typeof s === 'number' && s >= 0 && s < LV.length) ? s : rec(); }
function name(pc, q){ return T.chordName({ n: ROOT[pc] }, q); }
// Block, arpeggio, block again. With cmp, the plain major triad comes first.
function spec(pc, q, cmp){
  const ch = []; let at = 0; const add = (v, d) => { ch.push({ at, dur:d, v }); at += d; };
  if (cmp){ add(A.block(pc, 'M'), 2); at += 0.5; }
  const v = A.block(pc, q); add(v, 2); v.forEach(m => { ch.push({ at, dur:0.5, one:m }); at += 0.5; }); add(v, 2);
  return { bpm:66, beats:at, chords:ch, drums:false, bass:0, count:false };
}
function head(onChange){
  const w = U.el('div', 'qd-lv'), r = rec(), c = cur();
  w.appendChild(U.el('label', 'small muted', 'Nível'));
  const s = U.el('select', 'qd-sel'); s.setAttribute('aria-label', 'Nível');
  LV.forEach((l, i) => { const o = U.el('option', '', (i + 1) + '. ' + l[1] + (i === r ? ' (recomendado)' : '')); o.value = String(i); s.appendChild(o); });
  s.value = String(c);
  s.addEventListener('change', () => { const i = +s.value; D.setPf({ cl: i === rec() ? null : i }); onChange(); });
  w.appendChild(s); return w;
}
function ask(h, li, next){
  const set = LV[li][2], q = T.pick(set), pc = T.rnd(12), id = 'c:' + LV[li][0] + ':' + q, t0 = Date.now();
  QD.cur = { id, type:'pick', ans:q };
  h.appendChild(U.el('p', 'qd-q', 'Que cor tem este acorde?'));
  const pb = U.playBtn('Ouvir de novo', () => spec(pc, q)); h.appendChild(pb);
  const w = U.el('div', 'qd-opts n' + set.length); h.appendChild(w);
  set.forEach(o => { const b = U.btn(QN[o], 'qd-opt', () => done(o, b)); b.dataset.a = o; w.appendChild(b); });
  function done(o, b){
    w.querySelectorAll('button').forEach(x => { x.disabled = true; if (x.dataset.a === q) x.classList.add('ok'); });
    const ok = o === q; if (!ok) b.classList.add('bad');
    D.grade(id, ok, Date.now() - t0, o, true);
    if (q !== 'M') h.appendChild(U.playBtn('Comparar com a tríade maior', () => spec(pc, q, true)));
    U.fb(h, ok, 'Era <b>' + name(pc, q) + '</b> (' + QN[q] + '): ' + HINT[q] + '.' + (ok ? '' : ' Você marcou ' + QN[o] + '.'), () => next(ok));
  }
  pb.click();
}
function sem(host, n, done){
  let i = 0, ok = 0; const top = U.el('div', ''), inner = U.el('div', 'qd-box'); host.appendChild(top); host.appendChild(inner);
  const step = () => {
    A.stop(); top.innerHTML = ''; inner.innerHTML = '';
    if (i >= n){ done({ n, ok }); return; }
    top.appendChild(head(step));
    inner.appendChild(U.el('div', 'qd-prog mono small muted', (i + 1) + ' de ' + n));
    ask(inner, cur(), r => { if (r) ok++; i++; step(); });
  };
  step();
}
function com(host, n, done){
  U.loop(host, n, (h, i, next) => {
    const q = T.pick(LV[3][2]), f = 5 + T.rnd(8), pc = (4 + f) % 12;
    QD.cur = { id:'cB:' + q, type:'rate' };
    h.appendChild(U.el('p', 'qd-q', 'No baixo: toque o acorde <b>' + name(pc, q) + '</b>'));
    h.appendChild(U.el('p', 'small', 'Tônica na corda Mi. Toque nota por nota dizendo o grau, depois as notas juntas. Cante a nota que dá a cor.'));
    const row = U.el('div', 'row'); row.appendChild(U.playBtn('Ouvir o acorde', () => spec(pc, q)));
    const rv = U.el('div', 'qd-reveal');
    row.appendChild(U.btn('Mostrar as casas', 'ghost', function(){ this.disabled = true; rv.appendChild(U.el('p', '', 'Casas (Mi Lá Ré Sol): <b class="mono">' + SHAPE[q](f).join(' ') + '</b>')); rv.appendChild(U.el('p', 'small muted', HINT[q] + '.')); }));
    h.appendChild(row); h.appendChild(rv);
    h.appendChild(U.el('p', 'small muted', 'Como saiu?'));
    h.appendChild(U.rate3(r => { D.rate('cB:' + q, r); next(r >= 2); }));
  }, done);
}
QD.reg({ id:'cores', n:'Cores de acorde', sub:'Maior, menor, 7M, 6 e 5+, de ouvido (tema da próxima aula)', sem, com, free:{ sem:10, com:5 }, levels: LV, rec, cur, shapes: SHAPE,
  status(){ const c = cur(), a = D.acc('c:' + LV[c][0] + ':', 20); return 'Nível ' + (c + 1) + ': ' + LV[c][1] + (a.n ? ' · ' + Math.round(a.p * 100) + '% nas últimas ' + a.n : ''); } });
})();

/* Módulo 3: as quatro sensações do quadrado, de ouvido.
   Níveis: 1 achar a casa; 2 uma função; 3 dois acordes; 4 loop de quatro compassos. "a" com baixo no áudio, "b" sem.
   Respostas no registro: s:NÍVEL:... No baixo: s:c. */
(function(){
'use strict';
const QD = window.QD, T = QD.T, D = QD.D, U = QD.U, A = QD.A;
const LV = [ ['1','Achar a casa'], ['2a','Uma função, com baixo'], ['2b','Uma função, sem baixo'], ['3a','Dois acordes, com baixo'], ['3b','Dois acordes, sem baixo'], ['4a','Loop de 4, com baixo'], ['4b','Loop de 4, sem baixo'] ];
const HOME = [ [1,6,4,5],[1,4,6,5],[1,4,1,5],[1,5,4,5] ];
function rec(){ for (let i = 0; i < LV.length; i++) if (!D.passed('s:' + LV[i][0] + ':', 8)) return i; return LV.length - 1; }
function cur(){ const s = D.get().pf.sl; return (typeof s === 'number' && s >= 0 && s < LV.length) ? s : rec(); }
function names(k, degs){ return degs.map(d => T.chordName(T.deg(k, d), T.TQ[d - 1])).join(' · '); }
function head(onChange){
  const w = U.el('div', 'qd-lv'), r = rec(), c = cur();
  w.appendChild(U.el('label', 'small muted', 'Nível'));
  const s = U.el('select', 'qd-sel'); s.setAttribute('aria-label', 'Nível');
  LV.forEach((l, i) => { const o = U.el('option', '', (i + 1) + '. ' + l[1] + (i === r ? ' (recomendado)' : '')); o.value = String(i); s.appendChild(o); });
  s.value = String(c);
  s.addEventListener('change', () => { const i = +s.value; D.setPf({ sl: i === rec() ? null : i }); onChange(); });
  w.appendChild(s); return w;
}
function q1(h, lv, next){
  const k = T.pick(T.KEYS), lp = T.pick(HOME), opts = T.shuf(T.SQ), id = 's:1:' + k.id, t0 = Date.now(); let sel = -1;
  QD.cur = { id, type:'home', ans: opts.indexOf(1) };
  h.appendChild(U.el('p', 'qd-q', 'A base toca duas voltas e para no ar. Cante a nota de descanso. Qual destas é a casa?'));
  const pb = U.playBtn('Ouvir a base', () => A.seq(k, lp, { bass:true, times:2, bpm:88 })); h.appendChild(pb);
  const w = U.el('div', 'qd-opts'); h.appendChild(w);
  const bs = opts.map((d, i) => { const b = U.btn('ABCD'[i], 'qd-opt', () => { sel = i; bs.forEach(x => x.classList.remove('sel')); b.classList.add('sel'); A.play(A.one(T.deg(k, d).pc)); go.disabled = false; }); b.dataset.i = i; w.appendChild(b); return b; });
  const go = U.btn('Esta é a casa', 'primary qd-ok', () => {
    const d = opts[sel], ok = d === 1; go.disabled = true; pb.disabled = true;
    bs.forEach((b, i) => { b.disabled = true; if (opts[i] === 1) b.classList.add('ok'); }); if (!ok) bs[sel].classList.add('bad');
    D.grade(id, ok, Date.now() - t0, d, true);
    A.play({ bpm:60, beats:3, chords:[{ at:0, dur:3, pc:k.pc, q:'M' }], drums:false, bass:1, count:false, comp:false });
    U.fb(h, ok, 'A casa era <b>' + k.n + '</b>. A base fez ' + lp.join(' ') + ' e parou no 5, que pede a volta.' + (ok ? '' : ' Você marcou o ' + d + ' (' + T.FN[d] + ').'), () => next(ok));
  });
  go.disabled = true; h.appendChild(go); pb.click();
}
function q2(h, lv, next){
  const bass = lv === '2a', k = T.pick(T.KEYS), d = T.pick(T.SQ), id = 's:' + lv + ':' + d, t0 = Date.now();
  QD.cur = { id, type:'fnN', ans:[d] };
  h.appendChild(U.el('p', 'qd-q', 'A cadência 1 4 5 1 fixa o tom. Que função tem o acorde que vem depois' + (bass ? '' : ' (sem o baixo)') + '?'));
  const pb = U.playBtn('Ouvir de novo', () => A.cadence(k, [d], { bass })); h.appendChild(pb);
  const pd = U.pad(a => {
    pd.lock(true); const ok = a === d; pd.mark(d, 'ok'); if (!ok) pd.mark(a, 'bad');
    D.grade(id, ok, Date.now() - t0, a, true);
    U.fb(h, ok, 'Era o <b>' + d + '</b>, ' + T.FN[d] + ' (' + T.FEEL[d] + '). Em ' + k.n + ' maior: ' + names(k, [d]) + '.', () => next(ok));
  });
  h.appendChild(pd); pb.click();
}
// Shared by levels 3 and 4: a row of slots filled from the T pad.
function row(h, k, want, id, labels, mk, text, next){
  const t0 = Date.now(), got = [], N = want.length;
  QD.cur = { id, type:'fnN', ans: want };
  h.appendChild(U.el('p', 'qd-q', text));
  const pb = U.playBtn('Ouvir de novo', mk); h.appendChild(pb);
  const sl = U.slots(labels); h.appendChild(sl);
  const pd = U.pad(x => { if (got.length >= N) return; got.push(x); sl.set(got.length - 1, String(x), 'on'); if (got.length === N) check(); }); h.appendChild(pd);
  const back = U.btn('Apagar', 'ghost', () => { if (!got.length || got.length >= N) return; got.pop(); sl.set(got.length, null, ''); }); h.appendChild(back);
  function check(){
    pd.lock(true); back.disabled = true; const ok = want.every((d, i) => got[i] === d);
    want.forEach((d, i) => sl.set(i, String(d), got[i] === d ? 'ok' : 'bad'));
    D.grade(id, ok, Date.now() - t0, got.join(''), true);
    U.fb(h, ok, 'Foi ' + want.join(' ') + '. Em ' + k.n + ' maior: ' + names(k, want) + '.' + (ok ? '' : ' Você marcou ' + got.join(' ') + '.'), () => next(ok));
  }
  pb.click();
}
function q3(h, lv, next){
  const bass = lv === '3a', k = T.pick(T.KEYS), a = T.pick(T.SQ), b = T.pick(T.SQ.filter(x => x !== a)), want = [a, b];
  row(h, k, want, 's:' + lv + ':' + a + b, ['1º','2º'], () => A.cadence(k, want, { bass }), 'Depois da cadência vêm dois acordes. De onde para onde' + (bass ? '' : ' (sem o baixo)') + '?', next);
}
function q4(h, lv, next){
  const bass = lv === '4a', k = T.pick(T.KEYS), lp = T.pick(T.LOOPS);
  row(h, k, lp, 's:' + lv + ':' + lp.join(''), ['1º','2º','3º','4º'], () => A.seq(k, lp, { bass, times:2 }), 'Quatro compassos, um acorde em cada, duas voltas' + (bass ? '' : ' (sem o baixo)') + '. Escreva os graus.', next);
}
const QS = { '1':q1, '2':q2, '3':q3, '4':q4 };
function sem(host, n, done){
  let i = 0, ok = 0; const top = U.el('div', ''), inner = U.el('div', 'qd-box'); host.appendChild(top); host.appendChild(inner);
  const step = () => {
    A.stop(); top.innerHTML = ''; inner.innerHTML = '';
    if (i >= n){ done({ n, ok }); return; }
    top.appendChild(head(step));
    inner.appendChild(U.el('div', 'qd-prog mono small muted', (i + 1) + ' de ' + n));
    const lv = LV[cur()][0]; QS[lv[0]](inner, lv, r => { if (r) ok++; i++; step(); });
  };
  step();
}
// With the bass: a bassless loop in a hidden key. Find the home, then play the roots.
function com(host, n, done){
  U.loop(host, n, (h, i, next) => {
    const k = T.pick(T.KEYS), lp = T.pick(T.LOOPS); let bass = false;
    QD.cur = { id:'s:c', type:'rate' };
    h.appendChild(U.el('p', 'qd-q', 'Base sem baixo, em tom sorteado. Ache a casa e toque as fundamentais.'));
    h.appendChild(U.el('p', 'small', 'Cace dentro do quadrado: achou o 1, os outros três estão no T ou no triângulo.'));
    const sl = U.slots(['1º','2º','3º','4º']); h.appendChild(sl);
    const row = U.el('div', 'row');
    row.appendChild(U.playBtn('Tocar a base', () => A.seq(k, lp, { loop:true, bass }), { onChord: c => sl.now(Math.round(c.at / 4)) }));
    const bb = U.btn('Baixo: desligado', '', () => { bass = !bass; bb.innerHTML = 'Baixo: ' + (bass ? 'ligado' : 'desligado'); bb.setAttribute('aria-pressed', bass ? 'true' : 'false'); A.setBass(bass); });
    bb.setAttribute('aria-pressed', 'false'); row.appendChild(bb); h.appendChild(row);
    const rv = U.el('div', 'qd-reveal'), r2 = U.el('div', 'row');
    r2.appendChild(U.btn('Revelar o tom', 'ghost', function(){ this.disabled = true; rv.appendChild(U.el('p', '', '<b>' + k.n + ' maior</b>: ' + T.sqText(k))); }));
    r2.appendChild(U.btn('Revelar os graus', 'ghost', function(){ this.disabled = true; lp.forEach((d, j) => sl.set(j, String(d), 'on')); }));
    h.appendChild(r2); h.appendChild(rv);
    h.appendChild(U.el('p', 'small muted', 'Ligar o baixo serve para conferir as suas fundamentais. Como saiu?'));
    h.appendChild(U.rate3(r => { D.rate('s:c', r); next(r >= 2); }, ['Com ajuda','Na 2ª volta','De primeira']));
  }, done);
}
QD.reg({ id:'sensacoes', n:'Sensações', sub:'Tônica, dominante, relativa e subdominante, de ouvido', sem, com, free:{ sem:10, com:4 }, levels: LV, rec, cur,
  status(){ const c = cur(), a = D.acc('s:' + LV[c][0] + ':', 20); return 'Nível ' + (c + 1) + ': ' + LV[c][1] + (a.n ? ' · ' + Math.round(a.p * 100) + '% nas últimas ' + a.n : ''); } });
})();

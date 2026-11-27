/* Módulo 4: tom menor. A casa passa para o 6 do mesmo quadrado; o triângulo menor (1 4 5 b6) parte da tônica menor.
   Níveis: 1 casa maior ou menor; 2 uma função no menor; 3 o 5 menor ou maior; 4 loop de quatro compassos ("a" com baixo no áudio, "b" sem).
   Respostas no registro: n:NÍVEL:... No baixo: nB:TOM. O tom é sempre o do quadrado, isto é, o relativo maior. */
(function(){
'use strict';
const QD = window.QD, T = QD.T, D = QD.D, U = QD.U, A = QD.A;
const LV = [ ['1','Casa maior ou menor'], ['2','Uma função no menor'], ['3','O 5 menor ou maior'], ['4a','Loop de 4, com baixo'], ['4b','Loop de 4, sem baixo'] ];
// Same square, two homes: loops that rest on the 1 and loops that rest on the 6. The last two of each start away from home.
const HOMES = { M:[ [1,5,6,4],[1,4,5,4],[1,6,4,5],[1,4,1,5],[6,4,5,1],[4,5,1,1] ], m:[ [6,4,1,5],[6,5,4,5],[6,4,5,6],[6,1,4,5],[4,5,6,6],[1,5,6,6] ] };
// Level 3: short phrases that reach the 5 and come home (minor degrees).
const PHR = [ [1,4,5,1],[1,6,5,1],[6,4,5,1] ];
// The guided session asks three questions a day, so a level is passed with three answers on each of two days.
const PASS = 3;
function rec(){ for (let i = 0; i < LV.length; i++) if (!D.passed('n:' + LV[i][0] + ':', PASS)) return i; return LV.length - 1; }
function cur(){ const s = D.get().pf.ml; return (typeof s === 'number' && s >= 0 && s < LV.length) ? s : rec(); }
const MN = k => T.mkey(k).n + ' menor';
function names(k, degs, nat){ return degs.map(d => T.chordName(T.mdeg(k, d), T.mq(d, nat))).join(' · '); }
function labs(degs){ return degs.map(d => T.MDL[d]).join(' '); }
function head(onChange){
  const w = U.el('div', 'qd-lv'), r = rec(), c = cur();
  w.appendChild(U.el('label', 'small muted', 'Nível'));
  const s = U.el('select', 'qd-sel'); s.setAttribute('aria-label', 'Nível');
  LV.forEach((l, i) => { const o = U.el('option', '', (i + 1) + '. ' + l[1] + (i === r ? ' (recomendado)' : '')); o.value = String(i); s.appendChild(o); });
  s.value = String(c);
  s.addEventListener('change', () => { const i = +s.value; D.setPf({ ml: i === rec() ? null : i }); onChange(); });
  w.appendChild(s); return w;
}
// Two big options, each with a second line. Marks right and wrong, then calls done(answer).
function two(h, opts, right, done){
  const w = U.el('div', 'qd-opts n2'); h.appendChild(w);
  opts.forEach(o => { const b = U.btn(o[1] + '<small>' + o[2] + '</small>', 'qd-opt qd-opt2', () => {
    w.querySelectorAll('button').forEach(x => { x.disabled = true; if (x.dataset.a === right) x.classList.add('ok'); });
    if (o[0] !== right) b.classList.add('bad'); done(o[0]);
  }); b.dataset.a = o[0]; w.appendChild(b); });
}
function q1(h, lv, next){
  const k = T.pick(T.KEYS), md = T.pick(['M','m']), lp = T.pick(HOMES[md]), c = md === 'M' ? 1 : 6, id = 'n:1:' + md, t0 = Date.now();
  QD.cur = { id, type:'pick', ans: md };
  h.appendChild(U.el('p', 'qd-q', 'Mesmo quadrado, duas casas possíveis. A base toca duas voltas e descansa: no 1 (maior) ou no 6 (menor)?'));
  const pb = U.playBtn('Ouvir a base', () => A.seq(k, lp.concat(lp, [c]), { bass:true, bpm:88 })); h.appendChild(pb);
  two(h, [['M','Maior','casa no 1'], ['m','Menor','casa no 6']], md, a => {
    const ok = a === md;
    D.grade(id, ok, Date.now() - t0, a, true);
    A.play({ bpm:60, beats:3, chords:[{ at:0, dur:3, pc: T.deg(k, c).pc, q: T.TQ[c - 1] }], drums:false, bass:1, count:false, comp:false });
    U.fb(h, ok, 'A base fez ' + lp.join(' ') + ' e descansou no ' + c + ': ' + (md === 'M' ? 'casa maior, <b>' + k.n + ' maior</b>.' : 'casa menor, <b>' + MN(k) + '</b>, que mora no quadrado de ' + k.n + '.') + ' Quadrado: ' + T.sqText(k) + '.', () => next(ok));
  });
  pb.click();
}
function q2(h, lv, next){
  const k = T.pick(T.KEYS), d = T.pick(T.MSQ), id = 'n:2:' + d, t0 = Date.now();
  QD.cur = { id, type:'fnN', ans:[d] };
  h.appendChild(U.el('p', 'qd-q', 'A cadência 1 4 5 1 fixa o tom menor. Que função tem o acorde que vem depois?'));
  const pb = U.playBtn('Ouvir de novo', () => A.cadence(k, [d], { minor:true, bass:true })); h.appendChild(pb);
  const pd = U.padM(a => {
    pd.lock(true); const ok = a === d; pd.mark(d, 'ok'); if (!ok) pd.mark(a, 'bad');
    D.grade(id, ok, Date.now() - t0, a, true);
    U.fb(h, ok, 'Era o <b>' + T.MDL[d] + '</b>, ' + T.MFN[d] + ' (' + T.MFEEL[d] + '). Em ' + MN(k) + ': ' + names(k, [d]) + '.', () => next(ok));
  });
  h.appendChild(pd); pb.click();
}
// Two short chords, then the 5 and the home held for a whole bar. With both, the minor 5 comes first and the major 5 after a breath.
function phrase(k, degs, nat, both){
  const ch = []; let at = 0;
  const add = n => degs.forEach((d, i) => { const dur = i < 2 ? 2 : 4; ch.push({ at, dur, pc: T.mdeg(k, d).pc, q: T.mq(d, n), d }); at += dur; });
  if (both){ add(true); at += 2; add(false); } else add(nat);
  return { bpm:80, beats:at, chords:ch, drums:false, bass:1, comp:false, count:false };
}
function q3(h, lv, next){
  const k = T.pick(T.KEYS), nat = T.rnd(2) === 1, degs = T.pick(PHR), want = nat ? 'm' : 'M', id = 'n:3:' + want, t0 = Date.now();
  QD.cur = { id, type:'pick', ans: want };
  h.appendChild(U.el('p', 'qd-q', 'Tom menor. Escute o 5, o acorde antes da volta para casa: ele veio menor ou maior?'));
  const pb = U.playBtn('Ouvir de novo', () => phrase(k, degs, nat)); h.appendChild(pb);
  two(h, [['m','5 menor','natural'], ['M','5 maior','harmônica']], want, a => {
    const ok = a === want, five = T.chordName(T.mdeg(k, 5), T.mq(5, nat));
    D.grade(id, ok, Date.now() - t0, a, true);
    h.appendChild(U.playBtn('Comparar: 5 menor, depois 5 maior', () => phrase(k, degs, nat, true)));
    U.fb(h, ok, 'Em ' + MN(k) + ', ' + labs(degs) + ': ' + names(k, degs, nat) + '. ' + (nat ? 'O 5 veio <b>menor</b> (' + five + '): é a menor natural, mais suave.' : 'O 5 veio <b>maior</b> (' + five + ', com ' + T.mlead(k).n + '): é a menor harmônica, o som das Arábias e do flamenco, e pede mais a volta.'), () => next(ok));
  });
  pb.click();
}
// A row of four slots filled from the triangle pad.
function q4(h, lv, next){
  const bass = lv === '4a', k = T.pick(T.KEYS), lp = T.pick(T.MLOOPS), id = 'n:' + lv + ':' + lp.join(''), t0 = Date.now(), got = [];
  QD.cur = { id, type:'fnN', ans: lp };
  h.appendChild(U.el('p', 'qd-q', 'Tom menor: quatro compassos, um acorde em cada, duas voltas' + (bass ? '' : ' (sem o baixo)') + '. Escreva os graus.'));
  const pb = U.playBtn('Ouvir de novo', () => A.seq(k, lp, { minor:true, bass, times:2 })); h.appendChild(pb);
  const sl = U.slots(['1º','2º','3º','4º']); h.appendChild(sl);
  const pd = U.padM(x => { if (got.length >= 4) return; got.push(x); sl.set(got.length - 1, T.MDL[x], 'on'); if (got.length === 4) check(); }); h.appendChild(pd);
  const back = U.btn('Apagar', 'ghost', () => { if (!got.length || got.length >= 4) return; got.pop(); sl.set(got.length, null, ''); }); h.appendChild(back);
  function check(){
    pd.lock(true); back.disabled = true; const ok = lp.every((d, i) => got[i] === d);
    lp.forEach((d, i) => sl.set(i, T.MDL[d], got[i] === d ? 'ok' : 'bad'));
    D.grade(id, ok, Date.now() - t0, got.join(''), true);
    U.fb(h, ok, 'Foi ' + labs(lp) + '. Em ' + MN(k) + ': ' + names(k, lp) + '.' + (ok ? '' : ' Você marcou ' + labs(got) + '.'), () => next(ok));
  }
  pb.click();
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
// With the bass: a bassless loop in a hidden minor key, the least practised keys first. Find the home, then play the roots.
function com(host, n, done){
  const q = D.get(), sc = k => ((q.st['nB:' + k.id] || {}).r || 0) + Math.random() * 0.9;
  const order = T.KEYS.slice().sort((a, b) => sc(a) - sc(b)), list = [];
  while (list.length < n) order.forEach(k => { if (list.length < n) list.push(k); });
  U.loop(host, n, (h, i, next) => {
    const k = list[i], lp = T.pick(T.MLOOPS), rid = 'nB:' + k.id; let bass = false;
    QD.cur = { id: rid, type:'rate' };
    h.appendChild(U.el('p', 'qd-q', 'Base sem baixo, em tom menor sorteado. Ache a casa e toque as fundamentais no triângulo menor.'));
    h.appendChild(U.el('p', 'small', 'Com o 1 na corda Mi, o 4 fica na mesma casa da corda de cima, o 5 duas casas à frente e o b6, três.'));
    const sl = U.slots(['1º','2º','3º','4º']); h.appendChild(sl);
    const row = U.el('div', 'row');
    row.appendChild(U.playBtn('Tocar a base', () => A.seq(k, lp, { minor:true, loop:true, bass }), { onChord: c => sl.now(Math.round(c.at / 4)) }));
    const bb = U.btn('Baixo: desligado', '', () => { bass = !bass; bb.innerHTML = 'Baixo: ' + (bass ? 'ligado' : 'desligado'); bb.setAttribute('aria-pressed', bass ? 'true' : 'false'); A.setBass(bass); });
    bb.setAttribute('aria-pressed', 'false'); row.appendChild(bb); h.appendChild(row);
    const rv = U.el('div', 'qd-reveal'), r2 = U.el('div', 'row');
    r2.appendChild(U.btn('Revelar o tom', 'ghost qd-rvk', function(){ this.disabled = true; rv.appendChild(U.el('p', '', '<b>' + MN(k) + '</b>: ' + T.msqText(k) + '. Mora no quadrado de ' + k.n + '.')); rv.appendChild(U.shapeNeck(k, 'ME')); }));
    r2.appendChild(U.btn('Revelar os graus', 'ghost qd-rvd', function(){ this.disabled = true; lp.forEach((d, j) => sl.set(j, T.MDL[d], 'on')); }));
    h.appendChild(r2); h.appendChild(rv);
    h.appendChild(U.el('p', 'small muted', 'Ligar o baixo serve para conferir as suas fundamentais. Como saiu?'));
    h.appendChild(U.rate3(r => { D.rate(rid, r); next(r >= 2); }, ['Com ajuda','Na 2ª volta','De primeira']));
  }, done);
}
QD.reg({ id:'menor', n:'Tom menor', sub:'A casa no 6 do quadrado e o triângulo menor (1 4 5 b6), de ouvido', sem, com, free:{ sem:10, com:4 }, levels: LV, rec, cur, homes: HOMES, phrases: PHR, phrase,
  status(){ const c = cur(), a = D.acc('n:' + LV[c][0] + ':', 20); return 'Nível ' + (c + 1) + ': ' + LV[c][1] + (a.n ? ' · ' + Math.round(a.p * 100) + '% nas últimas ' + a.n : ''); } });
})();

/* Módulo 1: decorar os 12 quadrados (1 5 6 4) e, no tom menor de cada um, o triângulo menor (1 5 b6 4).
   Itens: d:sq:TOM (as 4 notas), d:fn:TOM (nota → função), d:rel:TOM (relativa menor), d:tm:TOM (triângulo menor do relativo). No baixo: dB:TOM. */
(function(){
'use strict';
const QD = window.QD, T = QD.T, D = QD.D, U = QD.U, A = QD.A;
const KN = k => '<b>' + k.n + ' maior</b>';
const MN = k => '<b>' + T.mkey(k).n + ' menor</b>';
// Function and relative questions only open after the square of that key has been answered once.
function ids(){
  const q = D.get(), out = [];
  T.KEYS.forEach(k => { out.push('d:sq:' + k.id); const it = q.it['d:sq:' + k.id]; if (it && it.b >= 1) out.push('d:fn:' + k.id, 'd:rel:' + k.id); });
  return out;
}
// The minor triangle of the relative key opens after the relative question. It is a side list: one new item per round.
function mids(){
  const q = D.get(), on = id => (q.it[id] || {}).b >= 1;
  return T.KEYS.filter(k => on('d:sq:' + k.id) && on('d:rel:' + k.id)).map(k => 'd:tm:' + k.id);
}
function study(box, k, go, minor){
  box.appendChild(U.el('p', 'qd-q', minor ? 'Triângulo menor novo: ' + MN(k) : 'Quadrado novo: ' + KN(k)));
  box.appendChild(U.el('div', 'qd-sqshow', (minor ? T.msquare(k) : T.square(k)).map(x => '<div><i>' + x.l + ' · ' + (minor ? T.MFNS[x.d] : x.fn) + '</i><b>' + x.name + '</b></div>').join('')));
  box.appendChild(U.el('p', 'small muted', minor ? T.mkey(k).n + ' menor mora no quadrado de ' + k.n + ': a casa é o 6. Leia em voz alta na ordem 1 5 b6 4. O 5 costuma vir maior.' : 'Leia em voz alta na ordem 1 5 6 4. A relativa (6) é o único acorde menor.'));
  box.appendChild(U.playBtn(minor ? 'Ouvir 1 5 b6 4' : 'Ouvir 1 5 6 4', () => A.seq(k, [1,5,6,4], { minor, bass:true, count:false, drums:false, per:2, bpm:72 })));
  box.appendChild(U.btn('Agora de cabeça', 'primary qd-next qd-go', go));
}
// The four notes of the square or, with minor, of the minor triangle of its relative key.
function askSq(box, k, id, rep, next, minor){
  const sq = minor ? T.msquare(k) : T.square(k), want = sq.map(x => x.nt.pc), got = [], t0 = Date.now(), labs = sq.map(x => x.l);
  QD.cur = { id, type:'sq', ans: want };
  box.appendChild(U.el('p', 'qd-q', (minor ? 'Triângulo menor de ' + MN(k) : 'Quadrado de ' + KN(k)) + ': marque as notas na ordem ' + labs.join(' ')));
  const sl = U.slots(labs); box.appendChild(sl);
  const kb = U.notes(pc => { if (got.length >= 4) return; got.push(pc); sl.set(got.length - 1, T.PCN[pc].replace(/<i>.*<\/i>/, ''), 'on'); if (got.length === 4) check(); });
  box.appendChild(kb);
  const back = U.btn('Apagar', 'ghost', () => { if (!got.length || got.length >= 4) return; got.pop(); sl.set(got.length, null, ''); }); box.appendChild(back);
  function check(){
    kb.lock(true); back.disabled = true;
    const ms = Date.now() - t0, ok = got.every((pc, i) => pc === want[i]);
    sq.forEach((x, i) => sl.set(i, x.name, got[i] === want[i] ? 'ok' : 'bad'));
    D.grade(id, ok, ms, got.join('.'), rep && ok);
    U.fb(box, ok, (minor ? T.msqText(k) + '. A casa é o 6 do quadrado de ' + k.n + '. ' : T.sqText(k) + '. ') + (ok ? (ms < 7000 ? 'Saiu rápido.' : 'Certo, ainda devagar: a meta é responder sem pensar.') : 'Leia em voz alta antes de seguir.'), () => next(ok));
  }
}
function askFn(box, k, id, rep, next){
  const inSq = T.rnd(5) > 0, d = inSq ? T.pick(T.SQ) : T.pick([2,3,7]), nt = T.deg(k, d), want = inSq ? d : 0, t0 = Date.now();
  QD.cur = { id, type:'fn', ans: want };
  box.appendChild(U.el('p', 'qd-q', 'Em ' + KN(k) + ', a nota <b>' + nt.n + '</b> é…'));
  const pd = U.pad(a => done(a)); box.appendChild(pd);
  const out = U.btn('Fora do quadrado', 'qd-out', () => done(0)); box.appendChild(out);
  function done(a){
    pd.lock(true); out.disabled = true; const ok = a === want;
    if (want) pd.mark(want, 'ok'); else out.classList.add('ok');
    if (!ok){ if (a) pd.mark(a, 'bad'); else out.classList.add('bad'); }
    D.grade(id, ok, Date.now() - t0, a, rep && ok);
    U.fb(box, ok, (want ? nt.n + ' é o ' + want + ' (' + T.FN[want] + ') de ' + k.n + '.' : nt.n + ' é o ' + d + 'º grau de ' + k.n + ': está no tom, fora do quadrado.') + ' Quadrado: ' + T.sqText(k) + '.', () => next(ok));
  }
}
function askRel(box, k, id, rep, next){
  const rm = T.deg(k, 6), rev = T.rnd(2), t0 = Date.now();
  const opts = T.shuf([k].concat(T.shuf(T.KEYS.filter(x => x.id !== k.id)).slice(0, 3)));
  QD.cur = { id, type:'rel', ans: k.id };
  box.appendChild(U.el('p', 'qd-q', rev ? 'Qual é a relativa menor de ' + KN(k) + '?' : 'Música em <b>' + rm.n + ' menor</b>: você caça no quadrado de qual tom?'));
  const w = U.el('div', 'qd-opts'); box.appendChild(w);
  opts.forEach(o => { const b = U.btn(rev ? T.deg(o, 6).n + 'm' : o.n, 'qd-opt', () => done(o, b)); b.dataset.k = o.id; w.appendChild(b); });
  function done(o, b){
    w.querySelectorAll('button').forEach(x => { x.disabled = true; if (x.dataset.k === k.id) x.classList.add('ok'); });
    const ok = o.id === k.id; if (!ok) b.classList.add('bad');
    D.grade(id, ok, Date.now() - t0, o.id, rep && ok);
    U.fb(box, ok, rm.n + ' menor é o 6 de ' + k.n + ' maior. O quadrado é o mesmo (' + T.sqText(k) + '), com a casa no ' + rm.n + 'm.', () => next(ok));
  }
}
function sem(host, n, done){
  const base = D.queue(ids(), n, 3, mids()), list = [], seen = {};
  if (!base.length){ done({ n:0, ok:0 }); return; }
  while (list.length < n) base.forEach(id => { if (list.length < n) list.push(id); });
  U.loop(host, n, (h, i, next) => {
    const id = list[i], p = id.split(':'), k = T.KBY[p[2]], rep = !!seen[id], isNew = !rep && !D.get().it[id];
    const box = U.el('div', 'qd-box'); h.appendChild(box); seen[id] = 1;
    // A missed item comes back a few questions later in the same round.
    const nx = ok => { if (!ok){ list.splice(Math.min(list.length, i + 3), 0, id); list.length = n; } next(ok); };
    const notes = p[1] === 'sq' || p[1] === 'tm', minor = p[1] === 'tm';
    const ask = () => { box.innerHTML = ''; (notes ? askSq : p[1] === 'fn' ? askFn : askRel)(box, k, id, rep, nx, minor); };
    if (isNew && notes){ QD.cur = { id, type:'study' }; study(box, k, ask, minor); } else ask();
  }, done);
}
function com(host, n, done){
  const q = D.get(), known = T.KEYS.filter(k => q.it['d:sq:' + k.id]), src = known.length >= 2 ? known : T.KEYS.slice(0, 3);
  const sc = k => ((q.st['dB:' + k.id] || {}).r || 0) + Math.random() * 0.9;
  const order = src.slice().sort((a, b) => sc(a) - sc(b)), list = [];
  while (list.length < n) order.forEach(k => { if (list.length < n) list.push(k); });
  U.loop(host, n, (h, i, next) => {
    const k = list[i];
    QD.cur = { id:'dB:' + k.id, type:'rate' };
    h.appendChild(U.el('p', 'qd-q', 'No baixo: quadrado de ' + KN(k)));
    h.appendChild(U.el('p', 'small', 'Fale as notas e toque 1 5 6 4, indo e voltando, no T ou no triângulo. Só depois confira.'));
    const row = U.el('div', 'row');
    row.appendChild(U.playBtn('Ouvir a tônica', () => ({ bpm:60, beats:4, chords:[{ at:0, dur:4, pc:k.pc, q:'M' }], drums:false, bass:1, count:false, comp:false })));
    const rv = U.el('div', 'qd-reveal');
    row.appendChild(U.btn('Conferir', '', function(){ this.disabled = true; rv.innerHTML = '<p><b>' + T.sqText(k) + '</b></p><p class="small muted">' + T.SHAPES.TA.s + ': ' + T.shapeText(k, 'TA') + '</p><p class="small muted">' + T.SHAPES.TE.s + ': ' + T.shapeText(k, 'TE') + '</p>'; }));
    h.appendChild(row); h.appendChild(rv);
    h.appendChild(U.el('p', 'small muted', 'Como saiu?'));
    h.appendChild(U.rate3(r => { D.rate('dB:' + k.id, r); next(r >= 2); }));
  }, done);
}
QD.reg({ id:'decorar', n:'Decorar os quadrados', sub:'As 4 notas de cada tom, na ordem 1 5 6 4, e depois o triângulo menor (1 5 b6 4)', sem, com, free:{ sem:10, com:5 }, ids, mids,
  status(){ const q = D.get(), seen = T.KEYS.filter(k => q.it['d:sq:' + k.id]).length, firm = T.KEYS.filter(k => (q.it['d:sq:' + k.id] || {}).b >= 3).length, tm = T.KEYS.filter(k => q.it['d:tm:' + k.id]).length; return seen ? firm + ' de 12 firmes · ' + seen + ' de 12 apresentados' + (tm ? ' · ' + tm + ' de 12 no menor' : '') : 'Começa por Dó, Mi e Fá'; } });
})();

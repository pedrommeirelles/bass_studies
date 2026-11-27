/* Módulo 2: os desenhos do quadrado no braço (T e triângulo).
   Itens: h:TA:TOM, h:TD:TOM, h:TE:TOM. No baixo: hB:DESENHO:TOM. */
(function(){
'use strict';
const QD = window.QD, T = QD.T, D = QD.D, U = QD.U, A = QD.A;
const SID = ['TA','TE','TD'];
const HOW = {
  T:'No T, o 5 fica na mesma casa da tônica, na corda de baixo. O 6 fica duas casas à frente do 5 e o 4, duas casas atrás.',
  E:'No triângulo, o 4 fica na mesma casa da tônica, na corda de cima. O 5 fica duas casas à frente e o 6, quatro.'
};
function how(sid){ return T.SHAPES[sid].t ? HOW.T : HOW.E; }
function ids(){ const o = []; T.KEYS.forEach(k => SID.forEach(s => o.push('h:' + s + ':' + k.id))); return o; }
function title(k, sid){ return '<b>' + k.n + ' maior</b> · ' + T.SHAPES[sid].n; }
function study(box, k, sid, go){
  box.appendChild(U.el('p', 'qd-q', 'Desenho novo: ' + title(k, sid)));
  box.appendChild(U.shapeNeck(k, sid));
  box.appendChild(U.el('p', 'small muted', how(sid) + ' Corda Mi em cima, como você vê o braço.'));
  box.appendChild(U.btn('Agora de cabeça', 'primary qd-next qd-go', go));
}
function ask(box, k, sid, id, rep, next){
  const ps = T.shape(k, sid), f = ps[0].f, lo = Math.max(0, f - 3), want = [5,6,4], t0 = Date.now(); let i = 0, err = 0, over = false;
  const pos = d => ps.find(x => x.d === d);
  QD.cur = { id, type:'shape', ans: want.map(d => pos(d).si + ':' + pos(d).f) };
  box.appendChild(U.el('p', 'qd-q', title(k, sid)));
  const tip = U.el('p', 'small', ''); box.appendChild(tip);
  const nk = U.neck({ lo, hi: lo + 7, marks:[{ si: ps[0].si, f, l:'1', k:'r' }], onTap:(si, fr, c) => {
    if (over || (si === ps[0].si && fr === f)) return;
    const p = pos(want[i]);
    if (si === p.si && fr === p.f){ nk.set(si, fr, String(p.d), 'ok'); i++; if (i >= want.length) fin(); else say(); }
    else { err++; c.classList.add('qd-miss'); setTimeout(() => c.classList.remove('qd-miss'), 500); }
  } });
  box.appendChild(nk);
  const show = U.btn('Mostrar o desenho', 'ghost', () => { err++; for (; i < want.length; i++){ const p = pos(want[i]); nk.set(p.si, p.f, String(p.d), 's'); } fin(); });
  box.appendChild(show);
  function say(){ tip.innerHTML = 'Toque na casa do <b>' + want[i] + '</b> (' + T.FN[want[i]] + ').'; }
  function fin(){
    over = true; show.disabled = true; tip.innerHTML = ''; const ok = err === 0;
    D.grade(id, ok, Date.now() - t0, err, rep && ok);
    U.fb(box, ok, (ok ? '' : how(sid) + ' ') + T.shapeText(k, sid) + '.', () => next(ok));
  }
  say();
}
function sem(host, n, done){
  const base = D.queue(ids(), n, 3), list = [], seen = {};
  if (!base.length){ done({ n:0, ok:0 }); return; }
  while (list.length < n) base.forEach(id => { if (list.length < n) list.push(id); });
  U.loop(host, n, (h, i, next) => {
    const id = list[i], p = id.split(':'), k = T.KBY[p[2]], sid = p[1], rep = !!seen[id], isNew = !rep && !D.get().it[id];
    const box = U.el('div', 'qd-box'); h.appendChild(box); seen[id] = 1;
    const nx = ok => { if (!ok){ list.splice(Math.min(list.length, i + 3), 0, id); list.length = n; } next(ok); };
    const go = () => { box.innerHTML = ''; ask(box, k, sid, id, rep, nx); };
    if (isNew){ QD.cur = { id, type:'study' }; study(box, k, sid, go); } else go();
  }, done);
}
// With the bass: one key and one shape, a random row of degrees and a bassless backing to play it over.
function com(host, n, done){
  U.loop(host, n, (h, i, next) => {
    const q = D.get(), all = [];
    T.KEYS.forEach(k => SID.forEach(s => { if (q.it['h:' + s + ':' + k.id]) all.push([k, s]); }));
    const pool = all.length >= 3 ? all : T.KEYS.slice(0, 3).map(k => [k, SID[T.rnd(3)]]);
    const sc = x => ((q.st['hB:' + x[1] + ':' + x[0].id] || {}).r || 0) + Math.random() * 0.9;
    const pk = pool.slice().sort((a, b) => sc(a) - sc(b))[0], k = pk[0], sid = pk[1], lp = T.pick(T.LOOPS), rid = 'hB:' + sid + ':' + k.id;
    let bass = false;
    QD.cur = { id: rid, type:'rate' };
    h.appendChild(U.el('p', 'qd-q', 'No baixo: ' + title(k, sid)));
    h.appendChild(U.el('p', 'small', 'Toque 1 5 6 4 no desenho. Depois ligue a base e toque as fundamentais da sequência, uma por compasso.'));
    const sl = U.slots(['1º','2º','3º','4º']); lp.forEach((d, j) => sl.set(j, String(d), 'on')); h.appendChild(sl);
    const row = U.el('div', 'row');
    row.appendChild(U.playBtn('Tocar a base', () => A.seq(k, lp, { loop:true, bass }), { onChord: c => sl.now(Math.round(c.at / 4)) }));
    const bb = U.btn('Baixo: desligado', '', () => { bass = !bass; bb.innerHTML = 'Baixo: ' + (bass ? 'ligado' : 'desligado'); bb.setAttribute('aria-pressed', bass ? 'true' : 'false'); A.setBass(bass); });
    bb.setAttribute('aria-pressed', 'false'); row.appendChild(bb);
    const rv = U.el('div', 'qd-reveal');
    row.appendChild(U.btn('Mostrar o desenho', 'ghost', function(){ this.disabled = true; rv.appendChild(U.shapeNeck(k, sid)); rv.appendChild(U.el('p', 'small muted', T.shapeText(k, sid))); }));
    h.appendChild(row); h.appendChild(rv);
    h.appendChild(U.el('p', 'small muted', 'Como saiu?'));
    h.appendChild(U.rate3(r => { D.rate(rid, r); next(r >= 2); }));
  }, done);
}
QD.reg({ id:'desenhos', n:'Desenhos no braço', sub:'T (tônica nas cordas Lá e Ré) e triângulo (tônica na corda Mi)', sem, com, free:{ sem:9, com:4 },
  status(){ const q = D.get(), all = ids(), seen = all.filter(id => q.it[id]).length, firm = all.filter(id => (q.it[id] || {}).b >= 3).length; return seen ? firm + ' de 36 firmes · ' + seen + ' de 36 apresentados' : 'Três desenhos por tom'; } });
})();

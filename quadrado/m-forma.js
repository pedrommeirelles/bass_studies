/* Módulo 6: forma e previsão. Entender a música em graus, parte por parte, para não errar na mudança de parte.
   Gerador: parte A (um loop de T.LOOPS que abre na casa) e parte B (outro, que abre no 4 ou no 6), forma AAB ou AABA, tom sorteado.
   Três passos por música, sem o baixo: ditado da forma, previsão (a música para antes de uma troca) e memória (escrever de novo, sem ouvir).
   Respostas no registro: f:d:FORMA, f:p:TROCA (AA, AB, BA ou in, no meio de uma parte) e f:m:FORMA. No baixo: fB:FORMA.
   A resposta gravada começa sempre pela forma em graus: "AABA 1564|4516". */
(function(){
'use strict';
const QD = window.QD, T = QD.T, D = QD.D, U = QD.U, A = QD.A;
// The parts are items of the exits module (pure loops here): its chord names and audio events are reused, and a part can carry an exit.
const S = () => QD.mods.saidas;
const FORMS = ['AAB','AABA'], ORD = ['1º','2º','3º','4º'], BPM = 88;
// Part A opens at home, so the key is clear from the first bar. Part B opens away from it, on the 4 or on the 6,
// and is never the loop of part A started somewhere else: that would sound like part A shifted, not like another part.
const BS = T.LOOPS.filter(l => l[0] === 4 || l[0] === 6);
let PR = null;
function pairs(){
  if (!PR){ PR = []; S().pool.forEach(a => BS.forEach(b => { if ((a.join('') + a.join('')).indexOf(b.join('')) < 0) PR.push([a, b]); })); }
  return PR;
}
let lastP = null, lastK = '';
// A song: k (key), form, secs (its blocks), A and B (the parts), bpm, heard (the bars that have already sounded, by part and bar)
// and pos (where the music stopped last). o: { k, form, a, b, bpm }, with a and b as loops or as items of the exits module.
function gen(o){
  o = o || {}; const X = S(), lp = x => x && (x.lp || x).join(''), wa = lp(o.a), wb = lp(o.b);
  const fit = pairs().filter(p => (!wa || p[0].join('') === wa) && (!wb || p[1].join('') === wb)), list = fit.length ? fit : pairs();
  let pr, k;
  do { pr = T.pick(list); } while (list.length > 1 && pr === lastP);
  do { k = o.k || T.pick(T.KEYS); } while (!o.k && k.id === lastK);
  lastP = pr; lastK = k.id;
  const form = o.form || T.pick(FORMS), part = (x, l) => x && x.lp ? x : X.pure(l);
  return { k, form, secs: form.split(''), A: part(o.a, pr[0]), B: part(o.b, pr[1]), bpm: o.bpm || BPM, heard:{}, pos:0 };
}
// The song bar by bar: p (position), s (block), part, i (bar inside the part), d (degree of the loop), l (label)
// and key (part and bar: the unit that counts as heard).
function line(sg){ const out = []; sg.secs.forEach((pt, s) => sg[pt].labs.forEach((l, i) => out.push({ p: out.length, s, part: pt, i, d: sg[pt].lp[i], l, key: pt + i }))); return out; }
// Audio from bar `from` up to bar `to`, each event with its position in n. end: one more bar, of rest at home; loop: the form goes round, for playing along.
function spec(sg, o){
  o = o || {}; const X = S(), tl = line(sg), to = o.to == null ? tl.length : o.to, ch = []; let at = 0;
  for (let p = o.from || 0; p < to; p++){ X.evs(sg.k, sg[tl[p].part].bars[tl[p].i], at).forEach(e => { e.n = p; ch.push(e); }); at += 4; }
  if (o.end){ ch.push({ at, dur:4, pc: sg.k.pc, q:'M', d:1, n:-1 }); at += 4; }
  return { bpm: sg.bpm, beats: at, chords: ch, drums:true, bass: o.bass === false ? 0 : 1, loop: !!o.loop, times:1, count: o.count !== false };
}
// Where the music may stop after it starts at bar `from`: the bar that comes next has to have sounded already,
// in an earlier playback of the song (heard) or in the bars before the stop. So the entry of part B is never asked before part B was heard.
function stops(sg, from, heard){
  const tl = line(sg), seen = Object.assign({}, heard), out = []; from = from || 0;
  for (let p = from; p < tl.length; p++){ if (p > from && seen[tl[p].key]) out.push(p); seen[tl[p].key] = 1; }
  return out;
}
// The change a stop asks about: the repeat of A (AA), the entry of B (AB), the return to A (BA) or a bar in the middle of a part (in).
function kind(tl, p){ return tl[p].i ? 'in' : tl[p - 1].part + tl[p].part; }
// The real changes of part weigh most, then the repeat of a part; a bar in the middle of a part only comes now and then.
const WEIGHT = { AB:24, BA:24, in:1 };
function choose(tl, list){ const bag = []; list.forEach(p => { for (let j = WEIGHT[kind(tl, p)] || 12; j > 0; j--) bag.push(p); }); return T.pick(bag); }
// The next stop of a song: after the bar where the music stopped last or, when nothing from there on can be asked, from the top again.
function stop(sg){
  const tl = line(sg); let list = stops(sg, sg.pos, sg.heard);
  if (!list.length){ sg.pos = 0; list = stops(sg, 0, sg.heard); }
  return choose(tl, list);
}
const cifra = sg => 'A: ' + sg.A.labs.join(' ') + ' | B: ' + sg.B.labs.join(' ');
// The form as it goes to the log.
const tag = sg => sg.form + ' ' + sg.A.labs.join('') + '|' + sg.B.labs.join('');
// In the correction each part stays in one piece when the line breaks.
const two = (a, b) => '<span class="qd-nw">' + a.join(' ') + '</span> | <span class="qd-nw">' + b.join(' ') + '</span>';
const parts = (a, b) => two(['A:'].concat(a), ['B:'].concat(b));
function told(sg){ const X = S(); return 'Forma <b>' + sg.form + '</b>. ' + parts(sg.A.labs, sg.B.labs) + '. Em ' + sg.k.n + ' maior: ' + two(X.names(sg.k, sg.A), X.names(sg.k, sg.B)) + '.'; }
const mine = got => ' Você marcou ' + parts(got.slice(0, 4), got.slice(4)) + '.';
// The song as blocks of four bars. It shows where the music is. name() puts the letters on the blocks and show() also writes the degrees;
// show(false) takes the degrees away again and leaves the letters. ask(p, txt) marks one bar and may write in it.
function fmap(sg){
  const tl = line(sg), w = U.el('div', 'qd-form'), hs = [], cs = [];
  sg.secs.forEach(() => { const b = U.el('div', 'qd-blk'), h = U.el('i', '', '&nbsp;'), g = U.el('div', ''); hs.push(h); b.appendChild(h); b.appendChild(g); for (let i = 0; i < 4; i++){ const c = U.el('b', '', ''); cs.push(c); g.appendChild(c); } w.appendChild(b); });
  w.now = p => cs.forEach((c, j) => c.classList.toggle('now', j === p));
  w.name = () => hs.forEach((h, s) => { h.textContent = sg.secs[s]; });
  w.show = on => { if (on !== false) w.name(); cs.forEach((c, j) => { c.textContent = on === false ? '' : tl[j].l; c.classList.toggle('on', on !== false); }); };
  w.ask = (p, txt) => { cs[p].classList.add('ask'); if (txt) cs[p].textContent = txt; };
  return w;
}
// While a playback goes, the bars that sound count as heard and the map follows the music.
const hear = (sg, tl, mp) => c => { if (c.n >= 0) sg.heard[tl[c.n].key] = 1; mp.now(c.n); };
// Two rows of four bars, one for each part.
function rows2(){
  const w = U.el('div', 'qd-parts'), sl = {};
  ['A','B'].forEach(pt => { const r = U.el('div', 'qd-line'); r.appendChild(U.el('b', 'qd-pt', pt)); sl[pt] = U.slots(ORD); r.appendChild(sl[pt]); w.appendChild(r); });
  w.set = (j, txt, cls) => sl[j < 4 ? 'A' : 'B'].set(j % 4, txt, cls);
  w.cur = j => { sl.A.now(j < 4 ? j : -1); sl.B.now(j < 4 ? -1 : j - 4); };
  return w;
}
// Shared by the dictation and the memory step: the two rows are filled from the T pad, part A first, and corrected after the eighth tap.
function write(h, sg, id, t0, after){
  const want = sg.A.lp.concat(sg.B.lp), got = [], ln = rows2();
  QD.cur = { id, type:'fnN', ans: want, song: sg };
  h.appendChild(ln); ln.cur(0);
  const pd = U.pad(x => { if (got.length >= 8) return; got.push(x); ln.set(got.length - 1, String(x), 'on'); ln.cur(got.length); if (got.length === 8) check(); }); h.appendChild(pd);
  const back = U.btn('Apagar', 'ghost qd-del', () => { if (!got.length || got.length >= 8) return; got.pop(); ln.set(got.length, null, ''); ln.cur(got.length); }); h.appendChild(back);
  function check(){
    pd.lock(true); back.disabled = true; const ok = want.every((d, i) => got[i] === d);
    want.forEach((d, i) => ln.set(i, String(d), got[i] === d ? 'ok' : 'bad'));
    D.grade(id, ok, Date.now() - t0, tag(sg) + ' ' + got.slice(0, 4).join('') + '|' + got.slice(4).join(''), true);
    after(ok, got);
  }
}
// Step 1: the whole song, with a map that only shows where the music is.
function dict(h, sg, no, next){
  const tl = line(sg), mp = fmap(sg), t0 = Date.now();
  h.appendChild(U.el('p', 'qd-q', 'Ouça a música inteira: ela termina descansando na casa. Escreva os graus da parte A e da parte B.'));
  h.appendChild(U.el('p', 'small', 'Um acorde por compasso, em blocos de 4. A forma é AAB ou AABA: a parte A abre na casa e a parte B, no 4 ou no 6.'));
  const pb = U.playBtn('Ouvir a música', () => spec(sg, { end:true }), { onChord: hear(sg, tl, mp) }); h.appendChild(pb); h.appendChild(mp);
  write(h, sg, 'f:d:' + sg.form, t0, (ok, got) => { mp.show(); U.fb(h, ok, told(sg) + (ok ? '' : mine(got)), () => next(ok)); });
  pb.click();
}
const WHY = { AA:'ali a parte A repete', AB:'ali entra a parte B', BA:'ali a parte A volta' };
// Step 2: the music goes on from where it last stopped and stops before a change. Nothing on screen says where it is,
// and the pad only opens when the music has stopped by itself. The correction shows where the stop was and the bar that was asked,
// not the whole form: the memory step still has to be a test.
function pred(h, sg, no, next){
  const tl = line(sg), p = stop(sg), from = sg.pos, b = tl[p], kd = kind(tl, p), id = 'f:p:' + kd, mp = fmap(sg); let open = false, t0 = 0;
  QD.cur = { id, type:'next', ans:[b.d], at:p, song: sg };
  h.appendChild(U.el('p', 'qd-q', (from ? 'A música continua de onde parou' : 'A música toca desde o começo') + ' e para antes de uma troca. Qual vem agora?'));
  h.appendChild(U.el('p', 'small', 'Sem cifra na tela. Acompanhe de ouvido, contando os blocos de 4 compassos.'));
  const say = U.el('p', 'small muted qd-wait', '');
  const pb = U.btn('Ouvir de novo', 'qd-play', () => { if (pb.getAttribute('aria-pressed') === 'true') A.stop(); else go(); });
  pb.setAttribute('aria-pressed', 'false');
  const pd = U.pad(a => {
    pd.lock(true); A.stop(); const ok = a === b.d; pd.mark(b.d, 'ok'); if (!ok) pd.mark(a, 'bad');
    D.grade(id, ok, Date.now() - t0, tag(sg) + ' ' + (p + 1) + ':' + a, true);
    sg.pos = p; pb.remove(); say.remove(); mp.name(); mp.ask(p, b.l); h.appendChild(mp);
    h.appendChild(U.playBtn('Ouvir a troca', () => spec(sg, { from: p - 1, to: Math.min(tl.length, p + 2), count:false }), { onChord: hear(sg, tl, mp) }));
    const why = kd === 'in' ? ORD[b.i] + ' compasso da parte ' + b.part : WHY[kd] || 'ali começa a parte ' + b.part;
    U.fb(h, ok, 'Era o <b>' + b.d + '</b>' + (b.d === tl[p - 1].d ? ' de novo' : '') + ', ' + T.FN[b.d] + ': ' + why + '.' + (ok ? '' : ' Você marcou o ' + a + '.'), () => next(ok));
  });
  function ask(txt){ if (open) return; open = true; t0 = Date.now(); pd.lock(false); say.innerHTML = txt || '<b>Parou.</b> Qual vem agora?'; }
  function go(){
    let hit = false;
    const pl = A.play(spec(sg, { from, to: p }), { onChord: c => { sg.heard[tl[c.n].key] = 1; if (c.n === p - 1) hit = true; },
      onEnd: () => { pb.setAttribute('aria-pressed', 'false'); pb.innerHTML = 'Ouvir de novo'; if (hit) ask(); else if (!open) say.innerHTML = 'Parou antes da hora. Ouça até a música parar sozinha.'; } });
    // Without audio there is nothing to follow: the map shows where the stop is.
    if (!pl){ h.insertBefore(mp, pd); mp.ask(p, '?'); ask('Sem áudio: a parada está marcada no mapa.'); return; }
    pb.setAttribute('aria-pressed', 'true'); pb.innerHTML = 'Parar'; if (!open) say.innerHTML = 'Tocando. A resposta abre quando a música parar.';
  }
  h.appendChild(pb); h.appendChild(say); h.appendChild(pd); pd.lock(true);
  go();
}
// Step 3: the same two rows, with nothing to listen to.
function mem(h, sg, no, next){
  const tl = line(sg), mp = fmap(sg);
  h.appendChild(U.el('p', 'qd-q', 'Sem ouvir: escreva de novo a forma da música ' + no + '.'));
  h.appendChild(U.el('p', 'small', 'Primeiro a parte A, depois a parte B.'));
  write(h, sg, 'f:m:' + sg.form, Date.now(), (ok, got) => {
    mp.show(); h.appendChild(mp);
    h.appendChild(U.playBtn('Ouvir a música', () => spec(sg, { end:true }), { onChord: hear(sg, tl, mp) }));
    U.fb(h, ok, told(sg) + (ok ? '' : mine(got)), () => next(ok));
  });
}
// The steps of a round. Each song has its dictation, one to three predictions and its memory, which comes after other questions:
// with two songs or more, only after the next song has been heard.
function plan(n){
  if (n < 3) return ['d','p'].slice(0, Math.max(0, n)).map(t => ({ s:1, t }));
  const ns = Math.max(1, Math.round(n / 4)), out = [];
  for (let s = 1; s <= ns; s++){
    out.push({ s, t:'d' }); for (let j = Math.floor(n / ns) + (s <= n % ns ? 1 : 0) - 2; j > 0; j--) out.push({ s, t:'p' });
    if (s > 1) out.push({ s: s - 1, t:'m' });
  }
  out.push({ s: ns, t:'m' });
  return out;
}
const STEP = { d:['ditado', dict], p:['previsão', pred], m:['memória', mem] };
// The songs of a round take turns with the forms, starting from either one.
function sem(host, n, done){
  const steps = plan(n), songs = {}, f0 = T.rnd(FORMS.length); let i = 0, ok = 0;
  const step = () => {
    A.stop(); host.innerHTML = '';
    if (i >= steps.length){ done({ n, ok }); return; }
    const st = steps[i], sg = songs[st.s] || (songs[st.s] = gen({ form: FORMS[(f0 + st.s) % FORMS.length] })), box = U.el('div', 'qd-box'); host.appendChild(box);
    box.appendChild(U.el('div', 'qd-prog mono small muted', (i + 1) + ' de ' + n + ' · música ' + st.s + ' · ' + STEP[st.t][0]));
    STEP[st.t][1](box, sg, st.s, r => { if (r) ok++; i++; step(); });
  };
  step();
}
// With the bass: the form on screen for one turn of a bassless backing in a hidden key, then the whole song from memory.
// The form that was practised least comes first.
function com(host, n, done){
  const q = D.get(), sc = f => ((q.st['fB:' + f] || {}).r || 0) + Math.random() * 0.9;
  const order = FORMS.slice().sort((a, b) => sc(a) - sc(b)), list = [];
  while (list.length < n) order.forEach(f => { if (list.length < n) list.push(f); });
  U.loop(host, n, (h, i, next) => {
    const sg = gen({ form: list[i] }), rid = 'fB:' + sg.form, mp = fmap(sg), cf = U.el('p', 'qd-cif mono', ''); let bass = false, hid = false, auto = true, turns = 0;
    QD.cur = { id: rid, type:'rate', song: sg };
    h.appendChild(U.el('p', 'qd-q', 'No baixo: decore a forma, ouça uma volta e toque a música inteira sem a cifra.'));
    h.appendChild(U.el('p', 'small', 'Base sem baixo, em tom sorteado. Ache a casa na primeira volta: a parte A abre nela. Depois a cifra some.'));
    h.appendChild(cf); h.appendChild(mp);
    const hb = U.btn('', 'ghost qd-hide', () => { auto = false; hid = !hid; draw(); });
    const draw = () => { cf.innerHTML = hid ? 'A: · · · · | B: · · · ·' : cifra(sg); mp.show(!hid); hb.innerHTML = hid ? 'Mostrar a cifra' : 'Esconder a cifra'; };
    const row = U.el('div', 'row');
    // The second time the first bar comes round, the form leaves the screen.
    row.appendChild(U.playBtn('Tocar a base', () => { turns = 0; return spec(sg, { loop:true, bass }); }, { onChord: c => { mp.now(c.n); if (!c.at && ++turns === 2 && auto){ auto = false; hid = true; draw(); } } }));
    const bb = U.btn('Baixo: desligado', '', () => { bass = !bass; bb.innerHTML = 'Baixo: ' + (bass ? 'ligado' : 'desligado'); bb.setAttribute('aria-pressed', bass ? 'true' : 'false'); A.setBass(bass); });
    bb.setAttribute('aria-pressed', 'false'); row.appendChild(bb); h.appendChild(row);
    const rv = U.el('div', 'qd-reveal'), r2 = U.el('div', 'row');
    r2.appendChild(hb);
    r2.appendChild(U.btn('Revelar o tom', 'ghost qd-rvk', function(){ this.disabled = true; rv.appendChild(U.el('p', '', '<b>' + sg.k.n + ' maior</b>: ' + T.sqText(sg.k) + '.')); }));
    h.appendChild(r2); h.appendChild(rv);
    h.appendChild(U.el('p', 'small muted', 'Ligar o baixo serve para conferir as suas fundamentais. Como saiu?'));
    h.appendChild(U.rate3(r => { A.stop(); D.rate(rid, r, tag(sg)); next(r >= 2); }, ['Com ajuda','Na 2ª volta','De primeira']));
    draw();
  }, done);
}
const KD = [ ['d','Ditado da forma','ditado'], ['p','Previsão','previsão'], ['m','Memória da forma','memória'] ];
const WHERE = { AA:'a repetição da parte A', AB:'a entrada da parte B', BA:'a volta da parte A', in:'o meio de uma parte' };
// Lines for the ear table of the panel: one per step that already has answers, with the change or the form that is missed most.
function rows(){
  const out = [];
  KD.forEach(x => {
    const pre = 'f:' + x[0] + ':', a = D.acc(pre), miss = {}; if (!a.n) return;
    D.entries(pre).forEach(e => { if (!e[2]){ const id = e[1].slice(pre.length); miss[id] = (miss[id] || 0) + 1; } });
    const top = Object.keys(miss).sort((p, q) => miss[q] - miss[p])[0];
    out.push('<tr><td><b>' + x[1] + '</b></td><td class="mono">' + Math.round(100 * a.p) + '% de ' + a.n + '</td><td class="small muted">' + (top ? 'erra mais: ' + (WHERE[top] || 'forma ' + top) : '') + '</td></tr>');
  });
  return out.length ? '<tr><th colspan="3">Forma e previsão</th></tr>' + out.join('') : '';
}
// Summary for the rules card.
function rule(){
  const w = U.el('div', '');
  w.appendChild(U.el('p', '', '<b>Forma.</b> Entenda a música em graus, parte por parte, para não errar na mudança de parte: <span class="mono qd-nw">A: 1 5 6 4</span> | <span class="mono qd-nw">B: 4 5 1 6</span>. Nas músicas deste treino, a parte A abre na casa e a parte B abre no 4 ou no 6. AAB: a parte A duas vezes e depois a B. AABA: depois da B, a parte A volta.'));
  return w;
}
QD.reg({ id:'forma', n:'Forma e previsão', sub:'Parte A e parte B em graus: ditado, previsão da troca e memória', sem, com, free:{ sem:8, com:2 },
  forms: FORMS, pairs, gen, line, spec, stops, stop, kind, plan, cifra, tag, map: fmap, rows, rule,
  status(){ const s = KD.map(x => { const a = D.acc('f:' + x[0] + ':', 20); return a.n ? x[2] + ' ' + Math.round(a.p * 100) + '%' : ''; }).filter(Boolean).join(' · '); return s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Uma música, três passos: ditado, previsão e memória'; } });
})();

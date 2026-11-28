/* Módulo 7: músicas. O quadrado em música inteira: muitas seguidas, cada uma num tom, e músicas reais para caçar.
   Com o baixo, a maratona: músicas sintéticas do gerador de Forma e previsão, em tom sorteado, com saídas conforme o nível de Dentro ou fora.
   Sem o baixo, uma música real: ficha guiada (achar a casa, caçar no quadrado, marcar onde foge), com o som do YouTube e o gabarito de quadrado/songs.js.
   Registro: uB:TOM (maratona, avaliação por tom) e uM:NÍVEL (placar de uma maratona inteira); u:k:MÚSICA (a casa), u:x:MÚSICA (onde foge)
   e u:s:MÚSICA (avaliação com um toque, com a observação). */
(function(){
'use strict';
const QD = window.QD, T = QD.T, D = QD.D, U = QD.U, A = QD.A;
// Songs are built by the form module from items of the exits module: nothing is generated here.
const S = () => QD.mods.saidas, F = () => QD.mods.forma;
const ORD = ['1º','2º','3º','4º'], FULL = 10, BPMS = [80, 88, 96];
const low = s => s.charAt(0).toLowerCase() + s.slice(1);
const art = x => (x.g || 'o') + ' <b>' + low(x.n) + '</b>';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const fmtD = ts => { const d = new Date(ts); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };

/* ===================== Maratona ===================== */
// Exits follow the level of Dentro ou fora: at level 1 half of the songs stay in the square; at levels 2 and 3 every song has
// one exit of layers A and B; at level 4 the advanced exits come in too.
function pool(lv){ const X = S().exits; return { list: lv >= 3 ? X : X.filter(x => x.ly !== 'C'), pure: lv <= 0 ? 0.5 : 0 }; }
// One song in key k. Part A is a loop that opens at home, with or without an exit; part B, the form and the audio come from the form module.
function song(k, lv){ const p = pool(lv), it = Math.random() < p.pure ? S().pure() : S().gen(p.list); return F().gen({ k, a: it, bpm: T.pick(BPMS) }); }
// Each song of a round in its own key: the keys never played come first, then the ones with the lowest rating.
function keys(n){
  const q = D.get(), sc = {}, list = [];
  T.KEYS.forEach(k => { sc[k.id] = ((q.st['uB:' + k.id] || {}).r || 0) + Math.random() * 0.9; });
  const order = T.KEYS.slice().sort((a, b) => sc[a.id] - sc[b.id]);
  while (list.length < n) order.forEach(k => { if (list.length < n) list.push(k); });
  return list;
}
// What goes to the log with the rating: the form in degrees and, when part A leaves the square, the exit.
const note = sg => F().tag(sg) + (sg.A.x ? ' ' + sg.A.x : '');
const two = (a, b, sep) => '<span class="qd-nw">' + a.join(sep) + '</span> | <span class="qd-nw">' + b.join(sep) + '</span>';
function chart(sg){ const X = S(); return 'Forma <b>' + sg.form + '</b>. ' + two(['A:'].concat(sg.A.labs), ['B:'].concat(sg.B.labs), ' ') + '. Em ' + sg.k.n + ' maior: ' + two(X.names(sg.k, sg.A), X.names(sg.k, sg.B), ' · ') + '.'; }
function exitText(sg){
  const it = sg.A, x = S().by[it.x]; if (!x) return 'A música fica toda no quadrado: só 1, 5, 6 e 4.';
  const nm = S().names(sg.k, it);
  return 'A parte A sai do quadrado no ' + it.out.map(j => ORD[j]).join(' e no ') + ' compasso (<b>' + it.out.map(j => nm[j]).join(', ') + '</b>): é ' + art(x) + '. ' + x.feel;
}
// One song of the marathon: a bassless backing that goes round, nothing on screen but where the music is. Find the home, play along, rate with one tap.
function task(h, sg, next){
  const X = S(), k = sg.k, it = sg.A, rid = 'uB:' + k.id, mp = F().map(sg); let bass = false;
  QD.cur = { id: rid, type:'rate', song: sg };
  h.appendChild(U.el('p', 'qd-q', 'Base sem baixo, em tom sorteado. Ache a casa e acompanhe a música inteira, de ouvido.'));
  h.appendChild(U.el('p', 'small', 'Sem cifra: a parte A abre na casa e a forma é AAB ou AABA, em blocos de 4 compassos. Toque as fundamentais no T ou no triângulo. Se um acorde fugir do quadrado, cace por perto.'));
  h.appendChild(mp);
  const row = U.el('div', 'row');
  row.appendChild(U.playBtn('Tocar a base', () => F().spec(sg, { loop:true, bass }), { onChord: c => mp.now(c.n) }));
  const bb = U.btn('Baixo: desligado', '', () => { bass = !bass; bb.innerHTML = 'Baixo: ' + (bass ? 'ligado' : 'desligado'); bb.setAttribute('aria-pressed', bass ? 'true' : 'false'); A.setBass(bass); });
  bb.setAttribute('aria-pressed', 'false'); row.appendChild(bb); h.appendChild(row);
  const rv = U.el('div', 'qd-reveal'), r2 = U.el('div', 'row');
  r2.appendChild(U.btn('Revelar o tom', 'ghost qd-rvk', function(){ this.disabled = true; rv.insertBefore(U.el('p', '', '<b>' + k.n + ' maior</b>: ' + T.sqText(k) + '.'), rv.firstChild); }));
  // The chart names the blocks on the map and marks the bars of part A that leave the square.
  r2.appendChild(U.btn('Revelar a cifra', 'ghost qd-rvc', function(){
    this.disabled = true; mp.name(); sg.secs.forEach((pt, s) => { if (pt === 'A') it.out.forEach(j => mp.ask(4 * s + j)); });
    rv.appendChild(U.el('p', '', chart(sg))); rv.appendChild(U.el('p', '', exitText(sg)));
    const x = X.by[it.x]; if (!x || X.withBass.indexOf(x) < 0) return;
    const sp = X.spot(k, x.c), nk = U.shapeNeck(k, 'TA'); nk.set(sp.si, sp.f, sp.l, 'x');
    rv.appendChild(U.el('p', 'small muted', 'No T, a fundamental de fora fica ' + sp.txt + '.')); rv.appendChild(nk);
  }));
  h.appendChild(r2); h.appendChild(rv);
  h.appendChild(U.el('p', 'small muted', 'Ligar o baixo serve para conferir as suas fundamentais. Como saiu?'));
  h.appendChild(U.rate3(r => { A.stop(); D.rate(rid, r, note(sg)); next(r); }, ['Com ajuda','Na 2ª volta','De primeira']));
}
// The best score of a whole marathon so far, read from the log.
function best(){
  let b = null;
  D.entries('uM:').forEach(e => { const m = /^(\d+)\/(\d+)$/.exec(e[4] || ''); if (m && +m[2] && (!b || +m[1] / +m[2] > b.p / b.of)) b = { p: +m[1], of: +m[2], ts: e[0] }; });
  return b;
}
const HOW = ['', 'com ajuda', 'na 2ª volta', 'de primeira'];
// Scoreboard of a whole marathon: 1 to 3 points a song. The score goes to the log, so the next one can be compared with it.
function board(host, lv, res, t0, done){
  const X = S(), pts = res.reduce((s, x) => s + x.r, 0), of = 3 * res.length, old = best(), id = 'uM:' + (lv + 1), box = U.el('div', 'qd-box');
  D.grade(id, pts >= 2 * res.length, Date.now() - t0, pts + '/' + of, true);
  QD.cur = { id, type:'study' };
  host.appendChild(box);
  box.appendChild(U.el('p', 'qd-q', 'Placar da maratona: <b>' + pts + ' de ' + of + '</b>'));
  box.appendChild(U.el('p', 'small', [3, 2, 1].map(r => res.filter(x => x.r === r).length + ' ' + HOW[r]).join(' · ') + '. Saídas do nível ' + (lv + 1) + ' de Dentro ou fora.'));
  const list = U.el('div', 'qd-pls');
  res.forEach(x => { const e = X.by[x.sg.A.x]; list.appendChild(U.el('div', 'qd-pl', '<span class="gc p' + x.r + '"></span><b>' + x.sg.k.n + '</b><span>' + x.sg.form + ' · ' + (e ? low(e.n) : 'no quadrado') + '</span><i class="muted">' + HOW[x.r] + '</i>')); });
  box.appendChild(list);
  box.appendChild(U.el('p', 'small muted', !old ? 'Primeiro placar registrado.' : pts / of > old.p / old.of ? 'Novo recorde. O anterior era ' + old.p + ' de ' + old.of + ', em ' + fmtD(old.ts) + '.' : 'Seu melhor placar: ' + old.p + ' de ' + old.of + ', em ' + fmtD(old.ts) + '.'));
  box.appendChild(U.btn('Fechar o placar', 'primary qd-next qd-go', done));
}
// With the bass: n songs in a row, each in its own key. Ten make a whole marathon, which ends with the scoreboard;
// a shorter block (the guided session) is a stretch of it.
function com(host, n, done){
  const lv = S().cur(), ks = keys(n), res = [], t0 = Date.now(); let i = 0, ok = 0;
  const step = () => {
    A.stop(); host.innerHTML = '';
    if (i >= n){ if (n >= FULL) board(host, lv, res, t0, () => done({ n, ok })); else done({ n, ok }); return; }
    const sg = song(ks[i], lv), box = U.el('div', 'qd-box'); host.appendChild(box);
    box.appendChild(U.el('div', 'qd-prog mono small muted', 'música ' + (i + 1) + ' de ' + n));
    task(box, sg, r => { res.push({ sg, r }); if (r >= 2) ok++; i++; step(); });
  };
  step();
}

/* ===================== Músicas reais ===================== */
const SONGS = () => QD.songs || [];
const byId = id => SONGS().find(sg => sg.id === id);
// A chord of an answer key, written as in the bars of Dentro ou fora: the degree of the major key of the square, b or # in front of it,
// m or M after it when the quality is not the one of the degree, and the bass after a slash (2m, b7, 5m, 1/3, 5/7).
// It comes out in the chord format of the exits module, so that module names it in the key.
function chord(tok){
  const m = /^([b#]?)([1-7])([mM]?)(?:\/([b#]?)([1-7]))?$/.exec(tok); if (!m) return null;
  const acc = s => s === 'b' ? -1 : s === '#' ? 1 : 0, a = acc(m[1]), d = +m[2], c = { d, q: m[3] || (a ? 'M' : T.TQ[d - 1]), l: tok };
  if (a) c.a = a;
  if (m[5]){ c.b = { d: +m[5] }; if (acc(m[4])) c.b.a = acc(m[4]); }
  return c;
}
// Why a chord leaves the square, by the rule of Dentro ou fora: its root is not one of the four notes (root), it has a note
// outside the key (note) or the bass is not on the root (bass). Empty when it stays inside.
function why(k, c){
  const e = S().evs(k, [c], 0)[0], four = T.SQ.map(d => T.deg(k, d).pc), key = T.MAJ.map(s => T.mod(k.pc + s, 12));
  if (four.indexOf(e.pc) < 0) return 'root';
  if (A.voice(e.pc, e.q).some(m => key.indexOf(m % 12) < 0)) return 'note';
  return e.b != null && e.b !== e.pc ? 'bass' : '';
}
// The parts of a song: for each one, the rows of chords (a bar line in the text breaks the row) and whether it leaves the square.
function parse(sg){
  const k = T.KBY[sg.k];
  return sg.secs.map(([n, txt]) => {
    const rows = txt.split('|').map(r => r.trim().split(/\s+/).map(tok => { const c = chord(tok); return Object.assign(c, { why: why(k, c) }); }));
    return { n, rows, out: rows.some(r => r.some(c => c.why)) };
  });
}
// The exit of the catalogue of Dentro ou fora that a chord is, if it is one of the single-chord ones.
function exitOf(c){
  return S().exits.find(x => { const y = x.c; return y && !Array.isArray(y) && !y.ln && y.d === c.d && (y.a || 0) === (c.a || 0) && y.q === c.q && (y.b ? !!c.b && y.b.d === c.b.d : !c.b); });
}
// A minor song lives in the square of its relative major, with the home on the 6.
const homeNote = sg => { const k = T.KBY[sg.k]; return sg.home === 6 ? T.deg(k, 6) : k; };
const keyName = sg => homeNote(sg).n + (sg.home === 6 ? ' menor' : ' maior');
const cname = (k, c) => S().names(k, { bars:[[c]] })[0];
const dlab = c => (c.a < 0 ? 'b' : c.a > 0 ? '#' : '') + c.d;
function explain(k, c){
  const x = exitOf(c), head = '<b>' + c.l + '</b> (' + cname(k, c) + '): ';
  if (x) return head + low(x.n) + ', ' + x.o + ': ' + x.h + '.';
  if (c.why === 'bass') return head + 'o acorde é o ' + dlab(c) + ', mas o baixo toca o ' + dlab(c.b) + ' e não a fundamental.';
  return head + (c.why === 'root' ? 'a fundamental não é uma das quatro notas do quadrado.' : 'o acorde tem nota de fora do tom.');
}
// The next songs to hunt: the ones never rated first, in the order of the list, then the lowest ratings, then the oldest.
function queue(n){
  const q = D.get(), st = sg => q.st['u:s:' + sg.id], all = SONGS().slice(), list = [];
  all.sort((a, b) => { const x = st(a), y = st(b); return (x ? 1 : 0) - (y ? 1 : 0) || (x && y ? (x.r - y.r) || (x.t - y.t) : 0); });
  while (all.length && list.length < n) all.forEach(sg => { if (list.length < n) list.push(sg); });
  return list;
}
function lastNote(sg){ const l = D.entries('u:s:' + sg.id); for (let i = l.length - 1; i >= 0; i--){ const m = /^r\d (.+)$/.exec(l[i][4] || ''); if (m) return m[1]; } return ''; }
// The tapped note sounds, so the home can be found by singing, without the bass. Without audio the sheet works the same.
function sound(pc){ try { if (window.BS.taInit()) A.play(A.one(pc)); } catch(e){} }
// The answer key: each part in degrees, with the chords that leave the square marked, their names in the key and where the chart comes from.
function key(sg, secs){
  const k = T.KBY[sg.k], w = U.el('div', 'qd-key'), seen = {}, outs = [];
  secs.forEach(s => {
    const r = U.el('div', 'qd-ks'); r.appendChild(U.el('i', '', esc(s.n)));
    s.rows.forEach(row => { const ln = U.el('div', 'qd-kr'); row.forEach(c => { ln.appendChild(U.el('b', c.why ? 'out' : '', c.l)); if (c.why && !seen[c.l]){ seen[c.l] = 1; outs.push(c); } }); r.appendChild(ln); });
    r.appendChild(U.el('span', 'small muted', s.rows.map(row => row.map(c => cname(k, c)).join(' · ')).join(' | ')));
    w.appendChild(r);
  });
  w.appendChild(U.el('p', '', outs.length ? '<b>Onde foge.</b> ' + outs.map(c => explain(k, c)).join(' ') : '<b>Não foge:</b> só 1, 5, 6 e 4.'));
  if (sg.obs) w.appendChild(U.el('p', 'small', esc(sg.obs)));
  const src = U.el('p', 'small muted qd-src', 'Cifra: ' + esc(sg.src.c) + '. Gravação: ' + esc(sg.src.g) + '. ');
  if (sg.ref && sg.ref[0]){ const a = U.el('a', '', 'Ver a cifra'); a.href = sg.ref[0]; a.target = '_blank'; a.rel = 'noopener'; src.appendChild(a); }
  w.appendChild(src);
  return w;
}
// Guided sheet of one song. The marks on screen (the home and the parts that leave the square) are corrected by the answer key;
// the hunt itself is rated with one tap, and a note can go with it.
function ficha(h, sg, next){
  const k = T.KBY[sg.k], secs = parse(sg), hn = homeNote(sg), want = { home: hn.pc, out: secs.map(s => s.out ? 1 : 0) }, marks = secs.map(() => 0), t0 = Date.now(); let pick = -1;
  QD.cur = { id:'u:s:' + sg.id, type:'song', ans: want, song: sg };
  h.appendChild(U.el('p', 'qd-q', esc(sg.t) + ' <span class="muted">· ' + esc(sg.by) + (sg.yr ? ', ' + sg.yr : '') + '</span>'));
  const lk = U.el('a', 'btn qd-yt', 'Abrir no YouTube'); lk.href = 'https://www.youtube.com/watch?v=' + sg.yt; lk.target = '_blank'; lk.rel = 'noopener'; h.appendChild(lk);
  h.appendChild(U.el('p', '', '<b>1. Ache a casa.</b> Ouça até sentir onde a música descansa e cante essa nota. Ache a nota no baixo ou no teclado abaixo, que soa, e marque.'));
  const kb = U.notes((pc, b) => { pick = pc; kb.querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b)); sound(pc); go.disabled = false; });
  h.appendChild(kb);
  h.appendChild(U.el('p', '', '<b>2. Cace no quadrado.</b> Com a casa na mão, procure as outras fundamentais no T ou no triângulo: 5, 6 e 4. Se a casa soar menor, ela é o 6 do quadrado.'));
  h.appendChild(U.el('p', '', '<b>3. Marque onde foge.</b> Toque nas partes em que algum acorde sai do quadrado. Se nenhuma sair, não marque nada.'));
  const sw = U.el('div', 'qd-secs');
  const sb = secs.map((s, i) => { const b = U.btn(esc(s.n), 'qd-sec', () => { marks[i] = marks[i] ? 0 : 1; b.setAttribute('aria-pressed', marks[i] ? 'true' : 'false'); }); b.setAttribute('aria-pressed', 'false'); b.dataset.i = i; sw.appendChild(b); return b; });
  h.appendChild(sw);
  const go = U.btn('Ver o gabarito', 'primary qd-gab', () => {
    go.remove(); kb.lock(true); sb.forEach(b => { b.disabled = true; });
    const okH = pick === want.home, okX = marks.every((m, i) => m === want.out[i]), ms = Date.now() - t0, any = want.out.some(Boolean);
    kb.querySelectorAll('button').forEach(x => { x.classList.remove('sel'); const pc = +x.dataset.pc; if (pc === want.home) x.classList.add('ok'); else if (pc === pick) x.classList.add('bad'); });
    sb.forEach((b, i) => { b.classList.add(marks[i] === want.out[i] ? 'ok' : 'bad'); if (want.out[i]) b.innerHTML = esc(secs[i].n) + ' · foge'; });
    D.grade('u:k:' + sg.id, okH, ms, pick, true); D.grade('u:x:' + sg.id, okX, ms, marks.join(''), true);
    const where = sg.home === 6 ? '<b>' + keyName(sg) + '</b>, que mora no quadrado de ' + k.n + ': ' + T.sqText(k) + '. A casa é o 6.' : '<b>' + keyName(sg) + '</b>: ' + T.sqText(k) + '.';
    h.appendChild(U.el('div', 'qd-fb ' + (okH && okX ? 'ok' : 'bad'), '<b>' + (okH ? 'Achou a casa.' : 'A casa era ' + hn.n + '.') + '</b> ' + where + ' '
      + (okX ? (any ? 'Você marcou certo onde ela foge.' : 'Ela não foge do quadrado, como você marcou.') : any ? 'Onde foge: ' + secs.filter(x => x.out).map(x => esc(low(x.n))).join(', ') + '.' : 'Ela não foge do quadrado.')));
    h.appendChild(key(sg, secs));
    const old = lastNote(sg); if (old) h.appendChild(U.el('p', 'small muted qd-old', 'Sua observação anterior: ' + esc(old)));
    h.appendChild(U.el('p', 'small muted', 'Como foi a caça dos graus?'));
    const ob = U.el('input', 'qd-inp qd-obs'); ob.type = 'text'; ob.maxLength = 140; ob.placeholder = 'Observação, se quiser'; ob.setAttribute('aria-label', 'Observação'); h.appendChild(ob);
    h.appendChild(U.rate3(r => { D.rate('u:s:' + sg.id, r, ob.value.trim().replace(/\s+/g, ' ')); next(okH && okX); }));
  });
  go.disabled = true; h.appendChild(go);
}
// The suggested song comes first; any other one can be picked from the list.
function head(sg, hint, onChange){
  const w = U.el('div', 'qd-lv'); w.appendChild(U.el('label', 'small muted', 'Música'));
  const s = U.el('select', 'qd-sel'); s.setAttribute('aria-label', 'Música');
  SONGS().forEach(x => { const o = U.el('option', '', esc(x.by + ' · ' + x.t) + (x === hint ? ' (sugerida)' : '')); o.value = x.id; s.appendChild(o); });
  s.value = sg.id; s.addEventListener('change', () => onChange(s.value));
  w.appendChild(s); return w;
}
// Without the bass: n real songs, one sheet each. A song counts as right when the home and the parts that leave the square were both marked right.
function sem(host, n, done){
  const list = queue(n); if (!list.length){ done({ n:0, ok:0 }); return; }
  let i = 0, ok = 0, pick = null; const top = U.el('div', ''), inner = U.el('div', 'qd-box'); host.appendChild(top); host.appendChild(inner);
  const step = () => {
    A.stop(); top.innerHTML = ''; inner.innerHTML = '';
    if (i >= n){ done({ n, ok }); return; }
    const sg = pick || list[i];
    top.appendChild(head(sg, list[i], id => { pick = byId(id); step(); }));
    if (n > 1) inner.appendChild(U.el('div', 'qd-prog mono small muted', (i + 1) + ' de ' + n));
    ficha(inner, sg, r => { if (r) ok++; i++; pick = null; step(); });
  };
  step();
}
const KD = [ ['k','Achar a casa'], ['x','Marcar onde foge'] ];
// Lines for the ear table of the panel: the two marks of the song sheets, with the song that is missed most.
function rows(){
  const out = [];
  KD.forEach(x => {
    const pre = 'u:' + x[0] + ':', a = D.acc(pre), miss = {}; if (!a.n) return;
    D.entries(pre).forEach(e => { if (!e[2]){ const id = e[1].slice(pre.length); miss[id] = (miss[id] || 0) + 1; } });
    const sg = byId(Object.keys(miss).sort((p, q) => miss[q] - miss[p])[0]);
    out.push('<tr><td><b>' + x[1] + '</b></td><td class="mono">' + Math.round(100 * a.p) + '% de ' + a.n + '</td><td class="small muted">' + (sg ? 'erra mais: ' + esc(sg.t) : '') + '</td></tr>');
  });
  return out.length ? '<tr><th colspan="3">Músicas reais</th></tr>' + out.join('') : '';
}
// Summary for the rules card.
function rule(){
  const w = U.el('div', '');
  w.appendChild(U.el('p', '', '<b>Músicas.</b> A maratona imita o treino de tocar muitos hinos seguidos, cada um num tom, sem cifra: achar a casa depressa e acompanhar. Nas músicas reais, o gabarito só entra depois de conferido na cifra e na gravação: há música que soa fora do tom em que costuma vir cifrada.'));
  return w;
}
QD.reg({ id:'musicas', n:'Músicas', sub:'Com baixo: maratona de 10 bases, cada uma num tom. Sem baixo: uma música real para caçar no quadrado', sem, com, free:{ sem:1, com:FULL },
  full: FULL, pool, song, keys, note, best, chord, why, parse, exitOf, homeNote, keyName, queue, rows, rule,
  status(){
    const q = D.get(), b = best(), n = SONGS().length, got = SONGS().filter(sg => q.st['u:s:' + sg.id]).length, ks = T.KEYS.filter(k => q.st['uB:' + k.id]).length;
    const s = [b ? 'maratona: melhor placar ' + b.p + ' de ' + b.of : ks ? 'maratona: ' + ks + ' de 12 tons tocados' : '', got ? 'músicas reais: ' + got + ' de ' + n + ' caçadas' : ''].filter(Boolean).join(' · ');
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Maratona de ' + FULL + ' bases e ' + n + (n === 1 ? ' música real' : ' músicas reais') + ' para caçar';
  } });
})();

/* Progressões: as seis rodas da aula de 01/12/2026 (letras A a F), todas dentro do quadrado.
   Aqui ficam os dados, o áudio, as letras abertas, o sorteio, os níveis, a tabela de trocas, os desenhos no braço e a tela inicial da trilha.
   Os treinos de som estão em p-ouvido.js, a trilha com o baixo em p-baixo.js e a base de músicas em p-base.js.
   Registro (todo id desta trilha começa com p; os do quadrado nunca):
   p:t:TOM (passeio ouvido até o fim), p:q:NÍVEL:LETRA (que letra é; a resposta guardada é a letra marcada), p:g:LETRA (ditado de graus),
   p:m:M e p:m:m (maior ou menor), pS:LETRA (ouvir e cantar) e pA:LETRA (cantar antes de ouvir), os dois com o tom na observação,
   pF:LETRA (fundamentais e terças), pP:LETRA (pentas), pG:LETRA:TOM (girar os tons), pM:MÚSICA (tocar junto) e pB:LIÇÃO (curso de ouvido).
   Nada daqui entra na repetição espaçada do quadrado: as respostas vão para o registro com keep. */
(function(){
'use strict';
const QD = window.QD, T = QD.T, D = QD.D, U = QD.U, A = QD.A, B = () => window.BS;
const P = QD.P = {};
// One line per wheel: d, the degrees; h, where it rests (1, or 6 when it sounds minor). A new wheel only needs a new line here.
P.LET = [ { id:'A', d:[1,5,6,4], h:1 }, { id:'B', d:[1,4,5,1], h:1 }, { id:'C', d:[1,6,4,5], h:1 },
  { id:'D', d:[1,4,6,5], h:1 }, { id:'E', d:[6,4,1,5], h:6 }, { id:'F', d:[6,1,5,5], h:6 } ];
P.BY = {}; P.LET.forEach(l => { P.BY[l.id] = l; });
// Keys in the order of the cycle of fifths, as the lesson asked.
P.FIFTHS = ['C','G','D','A','E','B','F#','Db','Ab','Eb','Bb','F'].map(id => T.KBY[id]);
P.txt = l => l.d.join(' ');
P.names = (k, l) => l.d.map(d => T.chordName(T.deg(k, d), T.TQ[d - 1]));
P.frets = (k, l) => l.d.map(d => T.fretOf(0, T.deg(k, d).pc, 0));
P.where = (k, l) => l.h === 6 ? T.deg(k, 6).n + ' menor' : k.n + ' maior';
function wpick(list, w){ let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < list.length; i++){ r -= w[i]; if (r < 0) return list[i]; } return list[list.length - 1]; }
function ev(k, d, at, dur, x){ const nt = T.deg(k, d); return Object.assign({ at, dur, pc: nt.pc, q: T.TQ[d - 1], d }, x || {}); }

/* ===================== Áudio ===================== */
// The chords of a wheel carry w (it is the wheel, not the cadence), i (place in the wheel) and r (which turn), for the screen to follow.
// One wheel. o: { times (2), per (beats for each chord, 4), bpm, loop, bass (0 starts with the bass off; it can be switched while it plays),
// cad (1 4 5 1 and a bar of rest first), nb (no bass on the wheel), nk (no chords on the wheel), bg (bass gain), count }.
P.spec = function(k, l, o){
  o = o || {}; const per = o.per || 4, chords = []; let at = 0;
  if (o.cad){ [1,4,5,1].forEach((d, i) => chords.push(ev(k, d, i * 2, 2))); at = 12; }
  for (let r = 0; r < (o.loop ? 1 : (o.times || 2)); r++) l.d.forEach((d, i) => { chords.push(ev(k, d, at, per, { w:1, i, r, nb: o.nb ? 1 : 0, nk: o.nk ? 1 : 0 })); at += per; });
  return { bpm: o.bpm || 92, beats: at, chords, drums:true, bass: o.bass === 0 ? 0 : 1, bg: o.bg || 1, loop: !!o.loop, times:1, count: o.count != null ? !!o.count : !o.cad };
};
// Heard and sung: two turns with the bass, two without it, one more with it to check.
P.sing = function(k, l){
  const chords = []; let at = 0;
  [0,0,1,1,0].forEach((nb, r) => l.d.forEach((d, i) => { chords.push(ev(k, d, at, 4, { w:1, i, r, nb })); at += 4; }));
  return { bpm:92, beats: at, chords, drums:true, bass:1, loop:false, times:1, count:true };
};
// Sung before hearing: the cadence, a bar of rest, one turn with the drums alone (the turn to sing) and two turns of the wheel to check.
P.before = function(k, l){
  const chords = [1,4,5,1].map((d, i) => ev(k, d, i * 2, 2)); let at = 12;
  [1,0,0].forEach((mute, r) => l.d.forEach((d, i) => { chords.push(ev(k, d, at, 4, { w:1, i, r, nb: mute, nk: mute })); at += 4; }));
  return { bpm:92, beats: at, chords, drums:true, bass:1, loop:false, times:1, count:false };
};
// After a swap: the wheel that played and the one that was marked, one turn each, in the same key, with a bar of drums between them.
P.duo = function(k, a, b){
  const chords = []; let at = 0;
  [a, b].forEach((l, li) => { l.d.forEach((d, i) => { chords.push(ev(k, d, at, 4, { w:1, i, li })); at += 4; }); at += 4; });
  return { bpm:92, beats: at - 4, chords, drums:true, bass:1, loop:false, times:1, count:true };
};
// The tour: the six wheels in a row in the same key, two turns each and a bar of drums between them.
// It is long, so it is scheduled one wheel at a time (chunk); turning the keys goes one key at a time.
P.tour = function(k){
  const chords = []; let at = 0;
  P.LET.forEach((l, li) => { for (let r = 0; r < 2; r++) l.d.forEach((d, i) => { chords.push(ev(k, d, at, 4, { w:1, i, r, li })); at += 4; }); at += 4; });
  return { bpm:96, beats: at - 4, chords, drums:true, bass:1, loop:false, times:1, count:true, chunk:36 };
};
// Turning the keys: the same wheel through a list of keys, two turns in each, one after the other. ki: which key is playing.
P.turn = function(l, keys, o){
  o = o || {}; const chords = []; let at = 0;
  keys.forEach((k, ki) => { for (let r = 0; r < 2; r++) l.d.forEach((d, i) => { chords.push(ev(k, d, at, 4, { w:1, i, r, ki })); at += 4; }); });
  return { bpm: o.bpm || 88, beats: at, chords, drums:true, bass: o.bass ? 1 : 0, loop:false, times:1, count:true, chunk:32 };
};
// The octave third on the bass: the root on the Mi string, the third on the Sol string, and then the two together.
P.tenth = function(pc, minor){
  const r = T.STR[0].m + T.fretOf(0, pc, 1), t = r + (minor ? 15 : 16);
  return { bpm:72, beats:8, chords:[ { at:0, dur:2, bv:[r] }, { at:2, dur:2, bv:[t] }, { at:4, dur:4, bv:[r, t] } ], drums:false, bass:1, count:false, comp:false };
};
// The stretch of a song of the base, in its key: the wheel of its letter when it fits; otherwise its own degrees, a bar for each chord.
P.songSpec = function(s){
  const k = T.KBY[s.k];
  if (s.tp === 0 && P.BY[s.L]) return P.spec(k, P.BY[s.L], { times:2 });
  const M = QD.mods.musicas, X = QD.mods.saidas, toks = s.g.split(/\s+/).filter(t => t !== '|'), chords = []; let at = 0;
  for (let r = 0; r < (toks.length > 5 ? 1 : 2); r++) toks.forEach(tok => { X.evs(k, [M.chord(tok)], at).forEach(e => chords.push(e)); at += 4; });
  return { bpm:92, beats: at, chords, drums:true, bass:1, loop:false, times:1, count:true };
};

/* ===================== Letras abertas e a letra do dia ===================== */
// A letter is heard and sung first (pS); only then it goes to the questions. A and B are in from the start, so there is always a pair to ask.
P.rated = id => !!D.get().st['pS:' + id];
P.open = () => P.LET.filter((l, i) => i < 2 || P.rated(l.id)).map(l => l.id);
// The next letter to be heard and sung, or null when the six were.
P.next = () => { const l = P.LET.find(x => !P.rated(x.id)); return l ? l.id : null; };
// The day a letter was first heard and sung, from the log. Null when it never was.
function firstDay(id){ if (!P.rated(id)) return null; const e = D.entries('pS:' + id)[0]; return e ? D.dayN(e[0]) : 0; }
function keysOf(prefix, n){ return D.entries(prefix).slice(-n).map(e => String(e[4] || '').split(' ')[1]); }
// Sung before hearing in three keys in a row: the last three rounds of the letter went well, each in a different key.
P.sung = function(id){ const l = D.entries('pA:' + id).slice(-3); return l.length === 3 && l.every(e => e[2]) && new Set(keysOf('pA:' + id, 3)).size === 3; };
// By ear: at least five answers from level 3 up, nine in ten right among the last ten.
P.heard = function(id){ const l = D.get().log.filter(e => /^p:q:[345]:/.test(e[1]) && e[1].slice(6) === id).slice(-10); return l.length >= 5 && l.reduce((s, e) => s + e[2], 0) / l.length >= 0.9; };
P.known = id => P.heard(id) && P.sung(id);
// The open letter that needs a step the most: the first one the step has not seen; then the lowest rating, the oldest first.
P.weak = function(prefix, pool){
  const q = D.get(), op = pool || P.open(), fresh = op.filter(id => !q.st[prefix + id]);
  if (fresh.length) return fresh[0];
  return op.slice().sort((a, b) => (q.st[prefix + a].r - q.st[prefix + b].r) || (q.st[prefix + a].t - q.st[prefix + b].t))[0];
};
// What the ear session of today does. New letters come one a day (two on the first day: A and B) and are heard and sung.
// When the new letter of the day is done, or there is none left, it is a review: the weakest letter is sung before it is heard.
P.today = function(){
  const td = D.dayN(Date.now()), un = P.LET.filter(l => !P.rated(l.id)).map(l => l.id), days = P.LET.map(l => firstDay(l.id)).filter(d => d != null);
  const quota = days.some(d => d < td) ? 1 : 2, done = days.filter(d => d === td).length;
  if (un.length && done < quota) return { kind:'novo', ids: un.slice(0, quota - done) };
  const q = D.get(), sc = id => { const s = q.st['pA:' + id]; return (P.known(id) ? 10 : 0) + (s ? s.r + s.t / 1e14 : 0); };
  return { kind:'rever', ids: [P.LET.map(l => l.id).filter(P.rated).sort((a, b) => sc(a) - sc(b))[0]] };
};
// Keys for the rounds of one letter: the ones it was played in the least, in the order of the fifths (Dó on the first time).
P.keysFor = function(id, n, prefix){
  const cnt = {}; keysOf(prefix + id, 1e9).forEach(k => { if (k) cnt[k] = (cnt[k] || 0) + 1; });
  return P.FIFTHS.slice().sort((a, b) => (cnt[a.id] || 0) - (cnt[b.id] || 0)).slice(0, n);
};
// The rounds of a block: [letter, key]. Two letters share the rounds.
P.rounds = function(ids, n, prefix){
  const out = [], per = Math.ceil(n / ids.length);
  ids.forEach(id => P.keysFor(id, per, prefix).forEach(k => out.push([id, k])));
  return out.slice(0, n);
};
// Turning the keys: the letter with the fewest keys that came out, and the keys still to be turned, in the order of the fifths.
P.turnLetter = function(){
  const q = D.get(), n = id => P.FIFTHS.filter(k => { const s = q.st['pG:' + id + ':' + k.id]; return s && s.r >= 2; }).length;
  return P.open().slice().sort((a, b) => n(a) - n(b))[0];
};
P.turnKeys = function(id, n){
  const q = D.get(), r = k => { const s = q.st['pG:' + id + ':' + k.id]; return s ? s.r : 0; };
  return P.FIFTHS.map((k, i) => ({ k, i })).sort((a, b) => (r(a.k) - r(b.k)) || (a.i - b.i)).slice(0, n).sort((a, b) => a.i - b.i).map(x => x.k);
};
P.turned = id => P.FIFTHS.every(k => { const s = D.get().st['pG:' + id + ':' + k.id]; return s && s.r >= 2; });
// The letter of a session with the bass: the open one with the least done with the instrument in hand
// (the two steps on the neck, the keys that came out, a song played along).
P.bassLetter = function(){
  const q = D.get(), keys = id => P.FIFTHS.filter(k => { const s = q.st['pG:' + id + ':' + k.id]; return s && s.r >= 2; }).length;
  const sc = id => (q.st['pF:' + id] ? 1 : 0) + (q.st['pP:' + id] ? 1 : 0) + keys(id) / 12 + ((QD.pbase || []).some(s => s.L === id && q.st['pM:' + s.id]) ? 1 : 0);
  return P.open().slice().sort((a, b) => sc(a) - sc(b))[0];
};
// Inside a guided session with the bass, the four steps work on the letter of the session. Null in a free round.
P.sesL = function(){ const R = QD.state.run; return (R && !R.free && R.extra && R.extra.L) || null; };

/* ===================== Que letra é: níveis, sorteio e trocas ===================== */
P.LV = [ ['1','Pares de letras'], ['2','As letras abertas, em Dó, com o baixo na frente'], ['3','Tom sorteado, com cadência antes'], ['4','Só os acordes, sem o baixo'], ['5','Só o baixo, sem os acordes'] ];
// Ten answers a day let a level be passed with one mistake (nine in ten, on two different days).
P.PASS = 10;
P.rec = function(){ for (let i = 0; i < P.LV.length; i++) if (!D.passed('p:q:' + P.LV[i][0] + ':', P.PASS)) return i; return P.LV.length - 1; };
P.cur = function(){ const s = D.get().pf.pl; return (typeof s === 'number' && s >= 0 && s < P.LV.length) ? s : P.rec(); };
// Swaps: for each letter that played, how many times each letter was marked. last: only the latest answers.
P.swaps = function(last){
  const m = {};
  D.entries('p:q:').slice(-(last || 1e9)).forEach(e => { const L = e[1].split(':')[3], a = e[4]; if (!P.BY[L] || !P.BY[a]) return; const o = m[L] || (m[L] = {}); o[a] = (o[a] || 0) + 1; });
  return m;
};
P.pairW = (m, x, y) => ((m[x] || {})[y] || 0) + ((m[y] || {})[x] || 0);
// The letter another one is swapped with the most, or null.
P.worst = function(m, id){ let best = null, n = 0; P.LET.forEach(l => { if (l.id === id) return; const w = P.pairW(m, id, l.id); if (w > n){ n = w; best = l.id; } }); return best; };
P.TRICKY = ['B|D','C|D','A|E','E|F'];
// Next question. Level 1 draws a pair of open letters; from level 2 on, any open letter. The pairs swapped the most in the last
// forty answers come out more often. Never the same letter three times in a row. Levels 1 and 2 stay in Dó.
P.ask = function(lv, prev){
  const op = P.open(), m = P.swaps(40); let opts, L;
  if (lv === 0){
    const pairs = []; op.forEach((x, i) => op.slice(i + 1).forEach(y => pairs.push([x, y])));
    opts = wpick(pairs, pairs.map(p => 1 + 3 * P.pairW(m, p[0], p[1]) + (P.TRICKY.indexOf(p.join('|')) >= 0 ? 1 : 0))); L = T.pick(opts);
  } else {
    opts = op; L = wpick(op, op.map(id => 1 + op.reduce((s, o) => s + (o === id ? 0 : P.pairW(m, id, o)), 0)));
  }
  prev = prev || [];
  if (prev.length >= 2 && prev[prev.length - 1] === L && prev[prev.length - 2] === L) L = T.pick(opts.filter(x => x !== L));
  return { L, opts, lv, k: lv >= 2 ? T.pick(T.KEYS) : T.KBY.C };
};
P.qspec = q => P.spec(q.k, P.BY[q.L], { cad: q.lv >= 2, nb: q.lv === 3, nk: q.lv === 4, bg: q.lv <= 1 ? 1.5 : 1 });
// What to listen for when two letters get swapped: where they part.
P.tip = function(a, b){
  const x = P.BY[a], y = P.BY[b], n = x.d.length, home = d => d === 6 ? 'casa menor' : 'casa maior';
  for (let r = 1; r < n; r++) if (x.d.every((d, i) => y.d[(i + r) % n] === d)) return 'São a mesma roda em começos diferentes: a letra ' + a + ' começa no ' + x.d[0] + ' e a letra ' + b + ', no ' + y.d[0] + '. Ouça onde a música descansa.';
  let i = 0; while (i < n && x.d[i] === y.d[i]) i++;
  if (i === 0) return 'A letra ' + a + ' começa no ' + x.d[0] + ' (' + home(x.d[0]) + '); a letra ' + b + ', no ' + y.d[0] + ' (' + home(y.d[0]) + ').';
  if (x.d[n - 1] === y.d[n - 1] && x.d.slice().sort().join('') === y.d.slice().sort().join('')) return 'Os mesmos quatro acordes, com o miolo trocado: ' + x.d.slice(1, n - 1).join(' ') + ' na letra ' + a + ', ' + y.d.slice(1, n - 1).join(' ') + ' na letra ' + b + '.';
  return (i === 1 ? 'As duas começam no ' + x.d[0] + '.' : 'Iguais nos ' + ['', '', 'dois', 'três'][i] + ' primeiros acordes (' + x.d.slice(0, i).join(' ') + ').') + ' No ' + (i + 1) + 'º acorde, a letra ' + a + ' vai para o ' + x.d[i] + ' e a letra ' + b + ', para o ' + y.d[i] + '.';
};
// The chords and the frets on the Mi string of a row of degrees in a key, as p-base.js writes them out (a and c).
P.written = function(k, g){
  const M = QD.mods.musicas, X = QD.mods.saidas, a = [], c = [];
  g.split(/\s+/).forEach(tok => { if (tok === '|'){ a.push('|'); c.push('|'); return; } const ch = M.chord(tok); a.push(X.names(k, { bars:[[ch]] })[0]); c.push(String(T.fretOf(0, X.evs(k, [ch], 0)[0].pc, 0))); });
  return { a: a.join(' '), c: c.join(' ') };
};
// Songs that anchor a letter (marked N in the base).
P.anchors = id => (QD.pbase || []).filter(s => s.L === id && s.mk.indexOf('N') >= 0);
P.anchorTxt = id => P.anchors(id).map(s => s.t).join(' · ');
// The recording of a song: the video that was checked, when there is one; otherwise a search for the song.
P.ytUrl = s => s.yt ? 'https://www.youtube.com/watch?v=' + s.yt : 'https://www.youtube.com/results?search_query=' + encodeURIComponent(s.t + ' ' + s.by);
// The anchors of a letter, each one a link to its recording.
P.anchorHtml = id => P.anchors(id).map(s => '<a href="' + P.ytUrl(s) + '" target="_blank" rel="noopener">' + B().escapeHtml(s.t) + '</a>').join(' · ');
// The song to play along with: an anchor of an open letter not played yet; then the ones that fit, favourites first; then the lowest rating.
// skip: songs to leave out. L: only this letter (the letter of a session with the bass).
P.pickSong = function(skip, L){
  const q = D.get(), op = L ? [L] : P.open(), all = (QD.pbase || []).filter(s => s.tp === 0 && op.indexOf(s.L) >= 0 && (skip || []).indexOf(s.id) < 0);
  const un = all.filter(s => !q.st['pM:' + s.id]), rank = s => s.mk.indexOf('N') >= 0 ? 0 : s.mk.indexOf('G') >= 0 ? 1 : 2;
  if (un.length){ const best = Math.min.apply(null, un.map(rank)); return T.pick(un.filter(s => rank(s) === best)); }
  return all.slice().sort((a, b) => (q.st['pM:' + a.id].r - q.st['pM:' + b.id].r) || (q.st['pM:' + a.id].t - q.st['pM:' + b.id].t))[0] || null;
};

/* ===================== No braço ===================== */
// One chord on the Mi string with its octave third on the Sol string: one fret ahead when the chord is major, the same fret when it is minor.
P.pos = function(k, d){ const nt = T.deg(k, d), minor = T.TQ[d - 1] === 'm', f = T.fretOf(0, nt.pc, 0); return { d, nt, minor, f, g: f + (minor ? 0 : 1) }; };
// Pentatonic box of one chord, from the root on the Mi string: [string, fret, degree of the chord].
// Major: second finger on the root. Minor: first finger on the root. The third on the Sol string is the octave third of P.pos.
P.PIV = { '1':0, '2':2, 'b3':3, '3':4, '4':5, '5':7, '6':9, 'b7':10 };
P.penta = function(pc, minor){
  const f = T.fretOf(0, pc, minor ? 0 : 1);
  return minor ? [ [0,f,'1'],[0,f+3,'b3'],[1,f,'4'],[1,f+2,'5'],[2,f,'b7'],[2,f+2,'1'],[3,f,'b3'],[3,f+2,'4'] ]
    : [ [0,f,'1'],[0,f+2,'2'],[1,f-1,'3'],[1,f+2,'5'],[2,f-1,'6'],[2,f+2,'1'],[3,f-1,'2'],[3,f+1,'3'] ];
};

/* ===================== Sessões ===================== */
// By ear, without the bass: the tour, the letter of the day (heard and sung; sung before hearing on review days) and ten questions.
// With the bass, one letter from start to end: roots and octave thirds, the pentatonic of each chord, six keys and one song.
P.plan = function(mode){
  if (mode === 'com') return [ ['pfund','com',1], ['ppenta','com',1], ['pgirar','com',6], ['pmusica','com',1] ];
  const td = P.today();
  return [ ['ppasseio','sem',1], td.kind === 'novo' ? ['pouvir','sem', td.ids.length > 1 ? 4 : 3] : ['pcantar','sem',3], ['pletra','sem',P.PASS] ];
};
// What the home screen keeps between redraws: the filters of the song base, the open song and the strap button.
const UI = P.ui = { L:'A', fam:'', fav:false, sg:null, base:false, dvs:false, up:false };
function start(mode){
  const blocks = P.plan(mode).filter(b => QD.mods[b[0]] && QD.mods[b[0]][b[1]]).map(b => ({ m:b[0], mode:b[1], n:b[2] }));
  QD.run(blocks, mode, false, Object.assign({ sp:'p' }, mode === 'com' ? { L: P.bassLetter() } : {}, mode === 'com' && UI.up ? { up:1 } : {}));
}

/* ===================== Curso de ouvido (Rick Beato Ear Training) ===================== */
// The lessons that go with this trail, in order. One tap after each visit: 1 só ouvi, 2 pratiquei, 3 passei de 90%.
const BT = 'https://app.beatoeartraining.com/';
P.BEATO = [
  { id:'tri', ch:'Triads', n:'Major and Minor', u:'section/3/', why:'A cor de cada acorde do quadrado: maior ou menor.' },
  { id:'p1', ch:'Tonal Progressions', n:'Progressions #1', u:'section/5/52/listen/', why:'Os dois jeitos de chegar ao 1: vindo do 4 e vindo do 5.' },
  { id:'p2', ch:'Tonal Progressions', n:'Progressions #2', u:'section/5/48/listen/', why:'A letra B por extenso (1 4 5 1), contra a vizinha com o 2 menor.' },
  { id:'p3', ch:'Tonal Progressions', n:'Progressions #3', u:'section/5/49/listen/', why:'Terminar no 6 e começar no 6.' },
  { id:'p4', ch:'Tonal Progressions', n:'Permutation Trainer: The "4 chords"', u:'section/5/', why:'As ordens de 1, 4, 5 e 6: as letras A, C, D e E.' }
];
P.BR = ['só ouvi', 'pratiquei', 'passei de 90%'];
// Questions this trail left for the teacher. One tap sends each one to the list of doubts, which the two trails share.
P.DV = [
  'A letra F é 6 1 5 5, com dois compassos no 5? Em Árvore, em que parte esse loop aparece?',
  'Na letra B, é um compasso em cada acorde, voltando ao 1 no quarto?',
  'Te Devoro aparece na cifra como 1 6 4 2m 5. Conta como letra C?',
  'Quais desenhos de penta usar: o do dedo 2 na tônica e o que vai para a frente? Valem com a tônica na corda Lá?',
  'A terça oitavada fica sempre na corda Sol, com a fundamental na corda Mi? E com a fundamental na corda Lá?',
  'Em Lili e em Anjos, onde fica a casa?',
  'Das progressões com outros graus, quais vêm primeiro? Na base de músicas, o 2 menor é o que mais aparece.'
];
P.beatoNext = function(){ const q = D.get(); return P.BEATO.find(x => !(q.st['pB:' + x.id] && q.st['pB:' + x.id].r >= 3)) || null; };

/* ===================== Componentes ===================== */
// Runs n rounds. draw(h, i, next) draws one and calls next(ok) when it is over; top(el, redraw, i) may fill a strip above it (level, letter).
P.loop = function(host, n, draw, done, top){
  let i = 0, ok = 0; const tp = U.el('div', 'qd-top'), inner = U.el('div', 'qd-box'); host.appendChild(tp); host.appendChild(inner);
  const step = () => {
    A.stop(); tp.innerHTML = ''; inner.innerHTML = '';
    if (i >= n){ done({ n, ok }); return; }
    if (top) top(tp, step, i);
    inner.appendChild(U.el('div', 'qd-prog mono small muted', (i + 1) + ' de ' + n));
    draw(inner, i, r => { if (r) ok++; i++; step(); });
  };
  step();
};
// The four bars of a wheel in a key: the degree on top, the chord under it.
P.slots = function(k, l){ const sl = U.slots(l.d.map(String)); P.names(k, l).forEach((n, i) => sl.set(i, n, 'on')); return sl; };
// Rows of wheels in one key: the letter, its four degrees and the chords; with anchors, the songs that recall each one.
// mark(li, i) lights the row and the bar that are playing.
P.rows = function(k, ls, anchors){
  const w = U.el('div', 'qd-tour'), rows = ls.map(l => {
    const anc = anchors ? P.anchorTxt(l.id) : '';
    const r = U.el('div', 'qd-tr', '<b>' + l.id + '</b>' + l.d.map(d => '<span>' + d + '</span>').join('') + '<i>' + P.names(k, l).join(' ') + '</i>' + (anc ? '<small>' + esc(anc) + '</small>' : ''));
    r.dataset.l = l.id; w.appendChild(r); return r;
  });
  w.mark = (li, i) => rows.forEach((r, x) => { r.classList.toggle('now', x === li); r.querySelectorAll('span').forEach((sp, j) => sp.classList.toggle('now', x === li && j === i)); });
  return w;
};
// Chips to choose the letter of a round among the open ones (and one more, when given).
P.letterBar = function(cur, onPick, more){
  const w = U.el('div', 'chips qd-lbar'), ids = P.open(); if (more && ids.indexOf(more) < 0) ids.push(more);
  w.appendChild(U.el('span', 'small muted', 'Letra'));
  ids.forEach(id => { const b = B().chip(id, id === cur, () => onPick(id), 'sm'); b.dataset.l = id; w.appendChild(b); });
  return w;
};
// Several one-tap ratings saved at once: [id, rating, note]. Same record as D.rate, in a single write.
P.rateMany = function(list){
  const now = Date.now();
  D.mut(q => list.forEach(([id, r, note]) => { const o = q.st[id] || { n:0 }; q.st[id] = { r, n: (o.n || 0) + 1, t: now }; q.log.push([now, id, r >= 2 ? 1 : 0, 0, 'r' + r + (note ? ' ' + note : '')]); }));
};
// Bass switch for a base that is playing: it starts off, and turning it on is the way to check the roots.
P.bassBtn = function(){
  let on = false; const b = U.btn('Baixo: desligado', 'qd-bb', () => { on = !on; b.innerHTML = 'Baixo: ' + (on ? 'ligado' : 'desligado'); b.setAttribute('aria-pressed', on ? 'true' : 'false'); A.setBass(on); });
  b.setAttribute('aria-pressed', 'false'); b.on = () => on; return b;
};

/* ===================== Tela inicial ===================== */
const FAM = [ ['', 'todos'], ['reggae', 'reggae'], ['br', 'rock e pop do Brasil'], ['mpb', 'MPB, forró e axé'], ['fora', 'rock e pop de fora'], ['soul', 'soul e jazz'] ];
const TPN = ['Encaixam', 'Mesma roda, outro começo', 'Variações', 'Fora das seis letras'];
const MKN = { C:'muito conhecida', G:'do seu gosto', A:'citada na aula', S:'do set da banda', N:'âncora da letra' };
const R3 = ['travei', 'com esforço', 'fluente'];
const esc = s => B().escapeHtml(String(s == null ? '' : s));
const pct = a => a.n ? Math.round(100 * a.p) + '% de ' + a.n : 'sem respostas';
const qOf = id => D.get().log.filter(e => /^p:q:/.test(e[1]) && e[1].split(':')[3] === id);
function letStatus(id){
  if (!P.rated(id)){ const td = P.today(), i = P.LET.findIndex(l => l.id === id); return td.kind === 'novo' && td.ids.indexOf(id) >= 0 ? 'nova, entra hoje' : i < 2 ? 'nova' : 'abre depois da ' + P.LET[i - 1].id; }
  const a = qOf(id).slice(-20), ok = a.reduce((s, e) => s + e[2], 0);
  return (P.known(id) ? 'decorada' : 'aberta') + (a.length ? ' · de ouvido, ' + Math.round(100 * ok / a.length) + '% nas últimas ' + a.length : '') + (P.sung(id) ? ' · cantada em três tons' : '');
}
function cardTop(){
  const q = D.get(), td = P.today(), c = U.el('div', 'card');
  c.appendChild(U.el('h2', '', 'Progressões'));
  c.appendChild(U.el('p', 'qd-lead qd-plet', P.LET.map(l => '<span><b>' + l.id + '</b> ' + P.txt(l) + '</span>').join('')));
  const mine = q.ses.filter(s => s.sp === 'p'), last = mine.length ? mine[mine.length - 1] : null;
  const what = td.kind === 'novo' ? 'Hoje: ouvir e cantar ' + (td.ids.length > 1 ? 'as letras ' + td.ids.join(' e ') : 'a letra ' + td.ids[0]) + '.' : 'Hoje é revisão: cantar a letra ' + td.ids[0] + ' antes de ouvir.';
  c.appendChild(U.el('p', 'small muted qd-today', what + ' Letras nas perguntas: ' + P.open().join(', ') + '.' + (last ? ' Última sessão: ' + QD.sh.fmtD(last.ts) + '.' : '')));
  const two = U.el('div', 'qd-two');
  two.appendChild(U.btn('Sessão de ouvido<small>10 min · sem o baixo</small>', 'primary qd-big', () => start('sem')));
  two.appendChild(U.btn('Sessão com baixo<small>20 min · letra ' + P.bassLetter() + '</small>', 'qd-big', () => start('com')));
  c.appendChild(two);
  const ups = mine.filter(s => s.up), row = U.el('div', 'row');
  const ch = B().chip('Em pé, com a correia', UI.up, () => { UI.up = !UI.up; ch.setAttribute('aria-pressed', UI.up ? 'true' : 'false'); }, 'sm qd-up'); row.appendChild(ch);
  row.appendChild(U.el('span', 'small muted', ups.length ? 'Última sessão em pé: ' + QD.sh.fmtD(ups[ups.length - 1].ts) + '.' : 'Marque antes da sessão com baixo. Uma por semana em pé.'));
  c.appendChild(row);
  return c;
}
function cardLetters(){
  const c = U.el('div', 'card'); c.appendChild(U.el('h2', '', 'As seis letras'));
  P.LET.forEach(l => {
    const row = U.el('div', 'qd-mod qd-let'); row.dataset.l = l.id;
    const anc = P.anchorHtml(l.id);
    row.appendChild(U.el('div', 'qd-mod-t', '<div class="st"><b class="qd-lt">' + l.id + '</b> ' + P.txt(l) + ' <span class="small muted">em Dó: ' + P.names(T.KBY.C, l).join(' ') + '</span></div>' + (anc ? '<div class="meta qd-anc">' + anc + '</div>' : '') + '<div class="small qd-stat">' + letStatus(l.id) + '</div>'));
    const bs = U.el('div', 'qd-mod-b'); bs.appendChild(U.playBtn('Ouvir', () => P.spec(T.KBY.C, l, { times:2 }))); row.appendChild(bs); c.appendChild(row);
  });
  return c;
}
function cardMods(){
  const c = U.el('div', 'card qd-pmods'); c.appendChild(U.el('h2', '', 'Treinos')); let grp = '';
  QD.porder.forEach(id => {
    const m = QD.mods[id], g = m.sem ? 'De ouvido, sem o baixo' : 'Com o baixo na mão', row = U.el('div', 'qd-mod'); row.dataset.m = id;
    if (g !== grp){ grp = g; c.appendChild(U.el('div', 'qd-bh small muted', g)); }
    row.appendChild(U.el('div', 'qd-mod-t', '<div class="st">' + m.n + '</div><div class="meta">' + m.sub + '</div><div class="small qd-stat">' + (m.status ? m.status() : '') + '</div>'));
    const bs = U.el('div', 'qd-mod-b');
    if (m.sem) bs.appendChild(U.btn('Treinar', '', () => QD.startFree(id, 'sem', { sp:'p' })));
    if (m.com) bs.appendChild(U.btn('Tocar', '', () => QD.startFree(id, 'com', Object.assign({ sp:'p' }, UI.up ? { up:1 } : {}))));
    row.appendChild(bs); c.appendChild(row);
  });
  return c;
}
// The ear map: two questions tell the letters apart. Built from the data: where each wheel starts and where the bass goes next;
// the letters that share both are told apart at the first chord where they differ. Then the tips of the treacherous pairs.
P.mapHtml = function(){
  const grp = []; P.LET.forEach(l => { const g = grp.find(x => x[0].d[0] === l.d[0] && x[0].d[1] === l.d[1]); if (g) g.push(l); else grp.push([l]); });
  const rows = grp.map(g => {
    let i = 2; while (g.length > 1 && i < g[0].d.length && g.every(l => l.d[i] === g[0].d[i])) i++;
    return '<tr><td><b>' + g[0].d[0] + '</b> ' + (g[0].d[0] === 6 ? 'casa menor' : 'casa maior') + '</td><td><b>' + g[0].d[1] + '</b></td><td><b>' + g.map(l => l.id).join(' ou ') + '</b></td><td class="small muted">'
      + (g.length > 1 ? 'o ' + (i + 1) + 'º acorde decide: ' + g.map(l => l.d[i] + ' é ' + l.id).join('; ') : P.txt(g[0])) + '</td></tr>';
  }).join('');
  return '<p><b>1.</b> A roda começa na casa maior (1) ou na casa menor (6)?</p><p><b>2.</b> Para onde o baixo vai no segundo acorde?</p>'
    + '<div class="t-tbl"><table><tr><th>Começa no</th><th>2º acorde</th><th>Letra</th><th></th></tr>' + rows + '</table></div>'
    + P.TRICKY.map(t => t.split('|')).map(([a, b]) => '<p class="small"><b>' + a + ' e ' + b + '.</b> ' + P.tip(a, b) + '</p>').join('')
    + '<p class="small muted">Do nível 3 em diante, a cadência 1 4 5 1 vem antes de cada pergunta para fixar a casa: sem ela, as rodas iguais em começos diferentes não se separam.</p>';
};
function cardMap(){ const d = U.el('details', 'card qd-rules qd-map'); d.appendChild(U.el('summary', '', 'Mapa de ouvido: duas perguntas')); d.appendChild(U.el('div', 'qd-rules-b', P.mapHtml())); return d; }
function cardBeato(){
  const q = D.get(), c = U.el('div', 'card qd-beato'), nx = P.beatoNext();
  c.appendChild(U.el('h2', '', 'Beato de hoje'));
  const done = P.BEATO.filter(x => q.st['pB:' + x.id] && q.st['pB:' + x.id].r >= 3).length;
  if (!nx){ c.appendChild(U.el('p', '', 'As ' + P.BEATO.length + ' lições desta trilha passaram de 90%. Siga pelo capítulo Tonal Progressions.')); return c; }
  const s = q.st['pB:' + nx.id];
  c.appendChild(U.el('p', '', '<b>' + esc(nx.ch) + ': ' + esc(nx.n) + '</b>'));
  c.appendChild(U.el('p', 'small', esc(nx.why) + ' Ouça primeiro (Listen). Depois, Practice até passar de 90%.'));
  const lk = U.el('a', 'btn qd-yt qd-bt', 'Abrir no Rick Beato Ear Training'); lk.href = BT + nx.u; lk.target = '_blank'; lk.rel = 'noopener'; c.appendChild(lk);
  c.appendChild(U.el('p', 'small muted', (s ? 'Marcada em ' + QD.sh.fmtD(s.t) + ': ' + P.BR[s.r - 1] + '. ' : '') + done + ' de ' + P.BEATO.length + ' lições fechadas. Como foi hoje?'));
  c.appendChild(U.rate3(r => { D.rate('pB:' + nx.id, r); QD.home(); }, ['Só ouvi','Pratiquei','Passei de 90%']));
  return c;
}
// One song of the base as a card: where it rests, the degrees, the chords, the frets on the Mi string and the source.
// onRate adds the one-tap rating; o.bare leaves out the title and the link to the recording, when the screen already has them.
P.songCard = function(s, onRate, o){
  o = o || {}; const q = D.get(), w = U.el('div', 'qd-sg'), st = q.st['pM:' + s.id], mk = s.mk.split('').map(x => MKN[x]).filter(Boolean).join(' · ');
  if (!o.bare) w.appendChild(U.el('p', '', '<b>' + esc(s.t) + '</b>, ' + esc(s.by) + ' <span class="small muted">· ' + esc(s.est) + '</span>'));
  w.appendChild(U.el('p', 'small', '<span class="qd-seal' + (s.v ? ' ok' : '') + '">' + (s.v ? 'conferida na gravação' : 'pela cifra') + '</span> Tom: <b>' + esc(s.tom) + '</b>' + (s.casa === 6 ? ' (a casa é o 6 do quadrado)' : '') + (mk ? ' · ' + mk : '')));
  w.appendChild(U.el('p', '', esc(s.onde.charAt(0).toUpperCase() + s.onde.slice(1)) + ': <b class="mono qd-gr">' + esc(s.g) + '</b>'));
  w.appendChild(U.el('p', 'small', 'Acordes: ' + esc(s.a) + '<br>Casas na corda Mi: <span class="mono">' + esc(s.c) + '</span>'));
  if (s.muda) w.appendChild(U.el('p', 'small', 'O que muda: ' + esc(s.muda) + '.' + (s.fora ? ' De fora do quadrado: <b>' + esc(s.fora) + '</b>.' : '')));
  if (s.obs) w.appendChild(U.el('p', 'small muted', esc(s.obs)));
  w.appendChild(U.el('p', 'small muted qd-src', 'Leitura: ' + esc(s.conf) + '.' + (s.vg ? ' Na gravação: ' + esc(s.vg) + '.' : ' O tom e a duração de cada acorde ainda não foram ouvidos na gravação.')));
  const row = U.el('div', 'row');
  if (QD.mods.musicas && QD.mods.saidas) row.appendChild(U.playBtn(s.tp === 0 ? 'Ouvir a letra ' + s.L + ' neste tom' : 'Ouvir estes graus neste tom', () => P.songSpec(s)));
  const lk = U.el('a', 'btn qd-yt', 'Ver a cifra'); lk.href = s.u; lk.target = '_blank'; lk.rel = 'noopener'; row.appendChild(lk);
  if (!o.bare) row.appendChild(P.ytLink(s));
  w.appendChild(row);
  if (onRate){ w.appendChild(U.el('p', 'small muted', (st ? 'Última vez: ' + R3[st.r - 1] + ', em ' + QD.sh.fmtD(st.t) + '. ' : '') + 'Ache a casa, cante o caminho e toque junto com a gravação. Como saiu?')); w.appendChild(U.rate3(onRate)); }
  return w;
};
P.ytLink = function(s){ const a = U.el('a', 'btn qd-yt', s.yt ? 'Abrir no YouTube' : 'Procurar no YouTube'); a.href = P.ytUrl(s); a.target = '_blank'; a.rel = 'noopener'; return a; };
function cardBase(){
  const q = D.get(), all = QD.pbase || [], d0 = U.el('details', 'card qd-rules qd-base'), c = U.el('div', 'qd-rules-b');
  d0.open = !!UI.base; d0.addEventListener('toggle', () => { UI.base = d0.open; if (!d0.open) A.stop(); });
  d0.appendChild(U.el('summary', '', 'Base de músicas: ' + all.filter(s => s.L !== 'X').length + ' por letra e ' + all.filter(s => s.L === 'X').length + ' para caçar'));
  c.appendChild(U.el('p', 'small muted', 'Todas foram lidas em graus na cifra. "Conferida" quer dizer que o tom e a roda também foram ouvidos na gravação: são ' + all.filter(s => s.v).length + ' até agora.'));
  const redraw = fn => () => { fn(); UI.sg = null; QD.home(); };
  const ls = U.el('div', 'chips qd-bl');
  P.LET.map(l => l.id).concat(['X']).forEach(id => { const b = B().chip(id === 'X' ? 'caça' : id, UI.L === id, redraw(() => { UI.L = id; }), 'sm'); b.dataset.l = id; ls.appendChild(b); });
  c.appendChild(ls);
  const fs = U.el('div', 'chips qd-bf');
  FAM.forEach(f => { const b = B().chip(f[1], UI.fam === f[0], redraw(() => { UI.fam = f[0]; }), 'sm'); b.dataset.f = f[0]; fs.appendChild(b); });
  fs.appendChild(B().chip('do meu gosto', UI.fav, redraw(() => { UI.fav = !UI.fav; }), 'sm qd-fav'));
  c.appendChild(fs);
  const list = all.filter(s => s.L === UI.L && (!UI.fam || s.fam === UI.fam) && (!UI.fav || s.mk.indexOf('G') >= 0));
  if (!list.length) c.appendChild(U.el('p', 'small muted', 'Nenhuma música com este filtro nesta letra.'));
  const rate = s => r => { D.rate('pM:' + s.id, r); QD.home(); };
  let tp = -1;
  list.forEach(s => {
    if (s.tp !== tp){ tp = s.tp; c.appendChild(U.el('div', 'qd-bh small muted', TPN[tp])); }
    const st = q.st['pM:' + s.id], d = U.el('details', 'qd-song'); d.dataset.s = s.id;
    d.appendChild(U.el('summary', '', '<span class="gc ' + (st ? 'p' + st.r : '') + '"></span><span class="qd-sn"><b>' + esc(s.t) + '</b> <span class="small muted">' + esc(s.by) + '</span>'
      + (s.mk.indexOf('N') >= 0 ? ' <span class="qd-tag">âncora</span>' : '') + (s.v ? ' <span class="qd-tag ok">conferida</span>' : '') + (s.tp ? '<small class="mono">' + esc(s.g) + '</small>' : '') + '</span><span class="small qd-sgr">' + esc(s.tom) + '</span>'));
    if (UI.sg === s.id){ d.open = true; d.appendChild(P.songCard(s, rate(s))); }
    d.addEventListener('toggle', () => { if (d.open){ UI.sg = s.id; if (!d.querySelector('.qd-sg')) d.appendChild(P.songCard(s, rate(s))); } else if (UI.sg === s.id){ UI.sg = null; A.stop(); } });
    c.appendChild(d);
  });
  d0.appendChild(c); return d0;
}
function cardPanel(){
  const q = D.get(), c = U.el('div', 'card qd-ppanel'), m = P.swaps(), lv = P.cur(), all = QD.pbase || [];
  c.appendChild(U.el('h2', '', 'Painel das progressões'));
  c.appendChild(U.el('p', 'small', 'Que letra é: nível ' + (lv + 1) + ' de ' + P.LV.length + ' (' + P.LV[lv][1].charAt(0).toLowerCase() + P.LV[lv][1].slice(1) + ').'));
  const rows = P.LET.map(l => {
    const a = qOf(l.id), ok = a.reduce((s, e) => s + e[2], 0), w = P.worst(m, l.id);
    return '<tr><td><b>' + l.id + '</b> ' + P.txt(l) + '</td><td class="mono">' + (a.length ? Math.round(100 * ok / a.length) + '% de ' + a.length : 'sem respostas') + '</td><td class="small muted">' + [P.known(l.id) ? 'decorada' : '', w ? 'troca mais com a ' + w : ''].filter(Boolean).join(' · ') + '</td></tr>';
  }).join('');
  c.appendChild(U.el('div', 't-tbl', '<table><tr><th>Letra, de ouvido</th><th>Acerto</th><th></th></tr>' + rows
    + '<tr><td>Ditado de graus</td><td class="mono">' + pct(D.acc('p:g:')) + '</td><td></td></tr><tr><td>Maior ou menor</td><td class="mono">' + pct(D.acc('p:m:')) + '</td><td></td></tr></table>'));
  // Swap table: the row is the letter that played, the column is the letter that was marked.
  if (Object.keys(m).length) c.appendChild(U.el('div', 'qd-swap', '<div class="small muted">Tabela de trocas: na linha, a letra que tocou; na coluna, a que você marcou.</div><div class="qd-sw"><div class="gh"></div>' + P.LET.map(l => '<div class="gh">' + l.id + '</div>').join('')
    + P.LET.map(x => '<div class="gk">' + x.id + '</div>' + P.LET.map(y => { const n = (m[x.id] || {})[y.id] || 0; return '<div class="qd-sc' + (n ? (x.id === y.id ? ' ok' : ' bad') : '') + '">' + (n || '') + '</div>'; }).join('')).join('') + '</div>'));
  else c.appendChild(U.el('p', 'small muted', 'A tabela de trocas e a evolução por semana aparecem depois das primeiras respostas de "Que letra é?".'));
  const wk = QD.sh.weeks(id => /^p:[qgm]:/.test(id)); if (wk) c.appendChild(wk);
  // Letter by key: the table the lesson asked to go through, filled by "Girar os tons".
  const cnt = P.LET.reduce((s, l) => s + P.FIFTHS.filter(k => q.st['pG:' + l.id + ':' + k.id]).length, 0);
  c.appendChild(U.el('div', 'small muted', 'Grade letra × tom, com o baixo: ' + cnt + ' de ' + (P.LET.length * 12) + ' casas tocadas.'));
  c.appendChild(U.el('div', 'qd-lk', '<div class="gh"></div>' + P.FIFTHS.map(k => '<div class="gh">' + k.n + '</div>').join('') + P.LET.map(l => '<div class="gk">' + l.id + '</div>' + P.FIFTHS.map(k => { const s = q.st['pG:' + l.id + ':' + k.id]; return '<div class="gc ' + (s ? 'p' + s.r : '') + '"></div>'; }).join('')).join('')));
  c.appendChild(U.el('div', 'fb-legend small muted', '<span class="gc p1"></span> começou <span class="gc p2"></span> firmando <span class="gc p3"></span> firme'));
  const played = all.filter(s => q.st['pM:' + s.id]);
  c.appendChild(U.el('p', 'small muted', 'Músicas tocadas junto: ' + P.LET.map(l => l.id + ' ' + played.filter(s => s.L === l.id).length).join(' · ') + '. Com o selo "conferida": ' + played.filter(s => s.v).length + '.'));
  c.appendChild(U.el('p', 'small muted', 'Beato: ' + P.BEATO.map(x => { const s = q.st['pB:' + x.id]; return esc(x.n) + ' (' + (s ? P.BR[s.r - 1] : 'falta') + ')'; }).join(' · ') + '.'));
  const mine = q.ses.filter(s => s.sp === 'p');
  if (mine.length) c.appendChild(U.el('p', 'small muted', mine.length + (mine.length === 1 ? ' sessão desta trilha, ' : ' sessões desta trilha, ') + mine.reduce((s, x) => s + (x.min || 0), 0) + ' min no total. Em pé, com a correia: ' + mine.filter(s => s.up).length + '.'));
  return c;
}
// The doubts card of the tab, with the questions of this trail that were not written down yet.
function cardDoubts(){
  const c = QD.sh.doubts(), q = D.get(), left = P.DV.filter(x => !q.dv.some(d => d.x === x));
  if (!left.length) return c;
  const d = U.el('details', 'qd-more qd-dvs'); d.open = !!UI.dvs; d.addEventListener('toggle', () => { UI.dvs = d.open; });
  d.appendChild(U.el('summary', '', 'Dúvidas que esta trilha deixou: ' + left.length));
  left.forEach(x => {
    const row = U.el('div', 'qd-dv'), tx = U.el('div', 'qd-dv-x'); tx.textContent = x; row.appendChild(tx);
    row.appendChild(U.btn('Anotar', 'small qd-dva', () => { const now = Date.now(); D.mut(qq => { qq.dv.push({ ts: now, x, done:false, t: now }); }); QD.home(); }));
    d.appendChild(row);
  });
  c.appendChild(d); return c;
}
function cardRules(){
  const d = U.el('details', 'card qd-rules'); d.appendChild(U.el('summary', '', 'Regras da aula de 01/12'));
  const b = U.el('div', 'qd-rules-b');
  b.appendChild(U.el('div', '', '<p><b>Seis rodas.</b> Todas ficam dentro do quadrado: 1, 4 e 5 são maiores; o 6 é menor. Decore o som de cada uma e cante o caminho do baixo antes de tocar.</p>'
    + '<p><b>Na corda Mi.</b> Toque cada fundamental na corda Mi, com a terça oitavada na corda Sol: uma casa à frente no acorde maior, na mesma casa no menor.</p>'
    + '<p><b>Uma penta por acorde.</b> Penta maior no 1, no 4 e no 5; penta menor no 6. O baixista pensa acorde por acorde.</p>'
    + '<p><b>Todos os tons.</b> De quinta em quinta e depois sorteados, cantando a tônica nova: "Mi na letra A, Mi na letra B".</p>'
    + '<p><b>Letras E e F.</b> Começam no 6: a casa é menor e mora no quadrado do relativo maior. Lá menor mora no quadrado de Dó.</p>'
    + '<p><b>Tirar muita música.</b> Achar a casa, reconhecer a roda e tocar junto com a gravação.</p>'));
  b.appendChild(U.el('div', 't-tbl', '<table><tr><th>Letra</th><th>Graus</th><th>Em Dó</th><th>Corda Mi</th></tr>' + P.LET.map(l => '<tr><td><b>' + l.id + '</b></td><td class="mono">' + P.txt(l) + '</td><td>' + P.names(T.KBY.C, l).join(' ') + '</td><td class="mono">' + P.frets(T.KBY.C, l).join(' ') + '</td></tr>').join('') + '</table>'));
  b.appendChild(U.el('div', 't-tbl', '<table><tr><th>Tom</th><th>1</th><th>4</th><th>5</th><th>6</th></tr>' + P.FIFTHS.map(k => '<tr><td><b>' + k.n + '</b></td>' + [1,4,5,6].map(d => { const p = P.pos(k, d); return '<td>' + T.chordName(p.nt, T.TQ[d - 1]) + ' <span class="small muted">' + p.f + '</span></td>'; }).join('') + '</tr>').join('') + '</table>'));
  b.appendChild(U.el('p', 'small muted', 'O número ao lado de cada acorde é a casa da fundamental na corda Mi (0 é a corda solta). A terça oitavada fica na corda Sol: uma casa à frente nos maiores, na mesma casa no 6.'));
  d.appendChild(b); return d;
}
P.home = function(r){ [cardTop(), cardLetters(), cardMap(), cardMods(), cardBeato(), cardPanel(), cardBase(), cardDoubts(), cardRules()].forEach(c => r.appendChild(c)); };
P.start = start; P.wpick = wpick; P.ev = ev; P.FAM = FAM; P.letStatus = letStatus;
})();

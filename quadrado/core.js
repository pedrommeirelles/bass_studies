/* Quadrado mágico: núcleo da aba.
   Teoria, dados, áudio e componentes. Cada módulo de exercício fica em quadrado/m-*.js e se registra com QD.reg().
   A ponte com o app principal é window.BS, definida no fim do script de index.html. */
(function(){
'use strict';
const QD = window.QD = { ver:1, mods:{}, order:[], porder:[], cur:null };
const B = () => window.BS;
function mod(n, m){ return ((n % m) + m) % m; }
function isO(x){ return !!x && typeof x === 'object' && !Array.isArray(x); }
function rnd(n){ return Math.floor(Math.random() * n); }
function pick(a){ return a[rnd(a.length)]; }
function shuf(a){ a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = rnd(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

/* ===================== Teoria ===================== */
// Notes are spelled by letter, so every key gets its own sharps or flats.
const LET = ['Dó','Ré','Mi','Fá','Sol','Lá','Si'], LPC = [0,2,4,5,7,9,11], ACC = { '-2':'bb', '-1':'b', '0':'', '1':'#', '2':'##' };
const MAJ = [0,2,4,5,7,9,11];
function note(L, pc){ pc = mod(pc, 12); let a = mod(pc - LPC[L], 12); if (a > 6) a -= 12; return { L, pc, n: LET[L] + (ACC[a] != null ? ACC[a] : '?') }; }
// Study order: the three keys recited in the lesson first, then the rest.
const KEYS = [ ['C',0,0],['E',2,4],['F',3,5],['G',4,7],['D',1,2],['A',5,9],['B',6,11],['Bb',6,10],['Eb',2,3],['Ab',5,8],['Db',1,1],['F#',3,6] ]
  .map(([id, L, pc]) => ({ id, L, pc, n: note(L, pc).n }));
const KBY = {}; KEYS.forEach(k => { KBY[k.id] = k; });
function deg(k, d){ return note((k.L + d - 1) % 7, k.pc + MAJ[d - 1]); }
const TQ = ['M','m','m','M','M','m','d'];
const QSUF = { M:'', m:'m', d:'dim', A:'5+', M7:'7M', m7:'m7', '7':'7', '6':'6', d7:'°7', h7:'m7(b5)' };
function chordName(nt, q){ return nt.n + (QSUF[q] || ''); }
// The square, in the order it is recited: 1 5 6 4.
const SQ = [1,5,6,4];
const FN = { 1:'tônica', 5:'dominante', 6:'relativa', 4:'subdominante' };
const FNS = { 1:'tônica', 5:'dominante', 6:'relativa', 4:'subdom.' };
const FEEL = { 1:'chegou em casa', 5:'pede a volta para casa', 4:'casa da sogra: dá para ficar, mas não para sempre', 6:'relativa: o terreno da tônica, com cor menor' };
function square(k){ return SQ.map(d => { const nt = deg(k, d); return { d, l: String(d), nt, q: TQ[d - 1], name: chordName(nt, TQ[d - 1]), fn: FN[d] }; }); }
function sqText(k){ return square(k).map(x => x.name).join(' · '); }
// Minor key: it lives in the square of its relative major, with the home on the 6. Every minor function takes that major key (k).
// Degrees are counted from the minor tonic, so 3, 6 and 7 are flat: i = 6, iv = 2, v = 3, bVI = 4, bIII = 1, bVII = 5.
const MDL = { 1:'1', 2:'2', 3:'b3', 4:'4', 5:'5', 6:'b6', 7:'b7' };
function mkey(k){ const nt = deg(k, 6); return { id: k.id, L: nt.L, pc: nt.pc, n: nt.n }; }
function mdeg(k, d){ return deg(k, (d + 4) % 7 + 1); }
// The 5 usually comes major (harmonic minor); nat keeps it minor.
function mq(d, nat){ return d === 5 && !nat ? 'M' : TQ[(d + 4) % 7]; }
// Leading tone: the third of the major 5.
function mlead(k){ const nt = deg(k, 5); return note(nt.L, nt.pc + 1); }
// The minor triangle, in the order it is recited: 1 5 b6 4.
const MSQ = [1,5,6,4];
const MFN = { 1:'tônica menor', 5:'dominante', 6:'sexta menor', 4:'subdominante menor' };
const MFNS = { 1:'tônica', 5:'dominante', 6:'6ª menor', 4:'subdom.' };
const MFEEL = { 1:'a casa, com cor menor', 5:'pede a volta para casa', 6:'acorde maior, meio tom acima do 5', 4:'a casa da sogra do tom menor' };
function msquare(k, nat){ return MSQ.map(d => { const nt = mdeg(k, d), q = mq(d, nat); return { d, l: MDL[d], nt, q, name: chordName(nt, q), fn: MFN[d] }; }); }
function msqText(k, nat){ return msquare(k, nat).map(x => x.name).join(' · '); }
const PCN = ['Dó','Dó#<i>Réb</i>','Ré','Ré#<i>Mib</i>','Mi','Fá','Fá#<i>Solb</i>','Sol','Sol#<i>Láb</i>','Lá','Lá#<i>Sib</i>','Si'];

// Four strings, low to high. On screen the Mi string is drawn on top, as the player sees the neck.
const STR = [ { id:'E', n:'Mi', m:28 }, { id:'A', n:'Lá', m:33 }, { id:'D', n:'Ré', m:38 }, { id:'G', n:'Sol', m:43 } ];
function fretOf(si, pc, min){ let f = mod(pc - STR[si].m, 12); while (f < (min || 0)) f += 12; return f; }
const SHAPES = {
  TA:{ n:'T, tônica na corda Lá', s:'T (corda Lá)', si:1, t:1 },
  TD:{ n:'T, tônica na corda Ré', s:'T (corda Ré)', si:2, t:1 },
  TE:{ n:'Triângulo, tônica na corda Mi', s:'Triângulo', si:0, t:0 },
  // Minor key of the same square (m): the T of the relative read from the 6, and the minor triangle.
  RA:{ n:'T do relativo na corda Lá, casa no 6', s:'T do relativo (corda Lá)', si:1, t:1, m:1 },
  RD:{ n:'T do relativo na corda Ré, casa no 6', s:'T do relativo (corda Ré)', si:2, t:1, m:1 },
  ME:{ n:'Triângulo menor, tônica na corda Mi', s:'Triângulo menor', si:0, t:0, m:1 }
};
// T: 4 5 6 on the string below the tonic (5 on the same fret). Triangle: 4 5 6 on the string above (4 on the same fret).
// Minor triangle: 4 5 b6 on the string above the minor tonic (4 on the same fret, b6 one fret after the 5).
// The first position is always the home: the 1, or the 6 when the T of the relative is read in the minor key (6 4 1 5).
function shape(k, sid){
  const sh = SHAPES[sid]; let out;
  if (sh.t){ const f = fretOf(sh.si, k.pc, 2); out = [ { d:1, si:sh.si, f }, { d:5, si:sh.si - 1, f }, { d:6, si:sh.si - 1, f:f + 2 }, { d:4, si:sh.si - 1, f:f - 2 } ]; if (sh.m) out = [out[2], out[3], out[0], out[1]]; }
  else if (sh.m){ const f = fretOf(0, k.pc + 9, 0); return [ { d:1, si:0, f }, { d:5, si:1, f:f + 2 }, { d:6, si:1, f:f + 3 }, { d:4, si:1, f } ].map(p => Object.assign(p, { l: MDL[p.d], nt: mdeg(k, p.d) })); }
  else { const f = fretOf(0, k.pc, 0); out = [ { d:1, si:0, f }, { d:5, si:1, f:f + 2 }, { d:6, si:1, f:f + 4 }, { d:4, si:1, f } ]; }
  return out.map(p => Object.assign(p, { l: String(p.d), nt: deg(k, p.d) }));
}
// First fret of the 8-fret window that shows a shape: three frets before its 1.
function shapeLo(ps){ return Math.max(0, ps.find(p => p.d === 1).f - 3); }
function shapeText(k, sid){ return shape(k, sid).map(p => p.l + ' ' + p.nt.n + ' (' + STR[p.si].n + ', casa ' + p.f + ')').join(' · '); }
// Four-bar loops that stay inside the square (pop schemas and their rotations).
const LOOPS = [ [1,5,6,4],[5,6,4,1],[6,4,1,5],[4,1,5,6],[1,6,4,5],[6,4,5,1],[4,5,1,6],[5,1,6,4],[1,4,5,4],[1,4,6,5],[1,4,1,5],[4,5,6,1],[6,5,4,5],[1,5,4,5],[1,6,5,4],[4,1,6,5] ];
// Four-bar loops in the minor key, inside the minor triangle (6 stands for the b6).
const MLOOPS = [ [1,4,5,1],[1,6,4,5],[1,4,6,5],[1,6,5,1],[1,4,1,5],[1,5,6,4],[1,6,5,5],[4,5,1,1],[6,5,1,1],[4,1,5,1],[6,4,5,1],[1,4,5,6] ];
QD.T = { LET, MAJ, KEYS, KBY, note, deg, TQ, SQ, FN, FNS, FEEL, square, sqText, chordName, PCN, STR, SHAPES, shape, shapeLo, shapeText, fretOf, LOOPS,
  MDL, MSQ, MFN, MFNS, MFEEL, mkey, mdeg, mq, mlead, msquare, msqText, MLOOPS, mod, rnd, pick, shuf };

/* ===================== Dados ===================== */
// it: spaced-repetition items; st: one-tap ratings; log: answers; ses: sessions; dv: questions for the teacher; pf: preferences.
const CAP_LOG = 3000, CAP_SES = 400, CAP_DV = 200, IV = [0,1,2,4,8,16];
QD.empty = function(){ return { v:1, it:{}, st:{}, log:[], ses:[], dv:[], pf:{ t:0 }, rz:0 }; };
QD.norm = function(q){
  q = isO(q) ? q : {};
  const rz = +q.rz || 0;
  const map = m => { const o = {}; if (isO(m)) Object.keys(m).forEach(k => { const v = m[k]; if (isO(v) && (+v.t || 0) > rz) o[k] = v; }); return o; };
  const log = Array.isArray(q.log) ? q.log.filter(e => Array.isArray(e) && e.length >= 3 && typeof e[0] === 'number' && typeof e[1] === 'string' && e[0] > rz) : [];
  const ses = Array.isArray(q.ses) ? q.ses.filter(s => isO(s) && typeof s.ts === 'number' && s.ts > rz) : [];
  const dv = Array.isArray(q.dv) ? q.dv.filter(s => isO(s) && typeof s.ts === 'number' && typeof s.x === 'string') : [];
  return { v:1, it: map(q.it), st: map(q.st), log: log.slice(-CAP_LOG), ses: ses.slice(-CAP_SES), dv: dv.slice(-CAP_DV), pf: isO(q.pf) ? q.pf : { t:0 }, rz };
};
// Merge of two devices: newest record per item wins, answers and sessions are unions.
QD.merge = function(a, b){
  a = QD.norm(a); b = QD.norm(b);
  const rz = Math.max(a.rz, b.rz);
  const pk = (x, y) => { const o = {}; [x, y].forEach(m => Object.keys(m).forEach(k => { const v = m[k]; if ((+v.t || 0) <= rz) return; if (!o[k] || (+v.t || 0) > (+o[k].t || 0)) o[k] = v; })); return o; };
  const lm = new Map(); a.log.concat(b.log).forEach(e => { if (e[0] > rz) lm.set(e[0] + '|' + e[1], e); });
  const sm = new Map(); a.ses.concat(b.ses).forEach(s => { if (s.ts > rz) sm.set(s.ts, s); });
  const dm = new Map(); a.dv.concat(b.dv).forEach(s => { const o = dm.get(s.ts); if (!o || (+s.t || 0) > (+o.t || 0)) dm.set(s.ts, s); });
  const byTs = (p, q) => p.ts - q.ts;
  return { v:1, it: pk(a.it, b.it), st: pk(a.st, b.st), log: Array.from(lm.values()).sort((p, q) => p[0] - q[0]).slice(-CAP_LOG),
    ses: Array.from(sm.values()).sort(byTs).slice(-CAP_SES), dv: Array.from(dm.values()).sort(byTs).slice(-CAP_DV),
    pf: (+b.pf.t || 0) > (+a.pf.t || 0) ? b.pf : a.pf, rz };
};
function qd(){ const x = B(); return (x && x.S.data.quad) || QD.empty(); }
function mut(fn){ B().commit(d => { d.quad = QD.norm(d.quad); fn(d.quad); }); }
function dayN(ts){ const d = ts == null ? new Date() : new Date(ts); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }
// One answer: moves the item between boxes (unless keep) and adds a line to the log.
function grade(id, ok, ms, ans, keep){
  const now = Date.now();
  mut(q => {
    if (!keep){
      const it = q.it[id] || { b:0, n:0, r:0 }; it.n = (it.n || 0) + 1;
      if (ok){ it.r = (it.r || 0) + 1; it.b = Math.min(5, (it.b || 0) + 1); } else it.b = Math.max(0, (it.b || 0) - 2);
      it.d = dayN(now) + (ok ? IV[it.b] : 0); it.t = now; q.it[id] = it;
    }
    const e = [now, id, ok ? 1 : 0, Math.round(ms || 0)]; if (ans != null) e.push(String(ans)); q.log.push(e);
  });
}
// One-tap rating with the bass in hand: 1 travei, 2 com esforço, 3 fluente. note: what was played, kept in the log after the rating.
function rate(id, r, note){ const now = Date.now(); mut(q => { const o = q.st[id] || { n:0 }; q.st[id] = { r, n: (o.n || 0) + 1, t: now }; q.log.push([now, id, r >= 2 ? 1 : 0, 0, 'r' + r + (note ? ' ' + note : '')]); }); }
// Next items to ask: overdue first (weakest box first), then a few new ones in study order, then the weakest of the rest.
// side: a second list (the minor-key items) that shares the overdue and the rest, but takes only one of the new places
// per round while the main list still has new items, so the main list keeps its pace.
function queue(ids, n, maxNew, side){
  const q = qd(), td = dayN(), due = [], fresh = [], sfresh = [], rest = [];
  const put = (id, nw) => { const it = q.it[id]; if (!it) nw.push(id); else if ((it.d || 0) <= td) due.push(id); else rest.push(id); };
  ids.forEach(id => put(id, fresh)); (side || []).forEach(id => put(id, sfresh));
  due.sort((x, y) => (q.it[x].b - q.it[y].b) || (q.it[x].d - q.it[y].d));
  rest.sort((x, y) => (q.it[x].b - q.it[y].b) || (q.it[x].t - q.it[y].t));
  const out = due.slice(0, n), cap = Math.max(0, Math.min(maxNew == null ? 3 : maxNew, n - out.length));
  const ns = Math.min(sfresh.length, fresh.length ? (cap >= 2 ? 1 : 0) : cap), nm = Math.min(fresh.length, cap - ns);
  fresh.slice(0, nm).forEach(id => out.push(id)); sfresh.slice(0, cap - nm).forEach(id => out.push(id));
  for (let i = 0; out.length < n && i < rest.length; i++) out.push(rest[i]);
  return out;
}
function entries(prefix){ return qd().log.filter(e => e[1].indexOf(prefix) === 0); }
function acc(prefix, last){ const l = entries(prefix).slice(-(last || 1e9)); const ok = l.reduce((s, e) => s + e[2], 0); return { n: l.length, ok, p: l.length ? ok / l.length : 0 }; }
// A level counts as passed when two different days have at least `min` answers each at 90% or more.
function passed(prefix, min){
  const by = {}; entries(prefix).forEach(e => { const d = dayN(e[0]); const o = by[d] || (by[d] = { n:0, ok:0 }); o.n++; o.ok += e[2]; });
  return Object.keys(by).filter(d => by[d].n >= (min || 8) && by[d].ok / by[d].n >= 0.9).length >= 2;
}
function dueCount(){ const q = qd(), td = dayN(); return Object.keys(q.it).filter(id => (q.it[id].d || 0) <= td).length; }
function setPf(patch){ mut(q => { q.pf = Object.assign({}, q.pf, patch, { t: Date.now() }); }); }
QD.D = { get: qd, mut, grade, rate, queue, dayN, entries, acc, passed, dueCount, setPf, IV };

/* ===================== Áudio ===================== */
// Chord events: { at, dur (beats), pc, q, b (bass pc), nb (no bass), nk (no keys), one (single MIDI note), v (explicit MIDI notes),
// bv (explicit MIDI notes on the bass voice) }.
const QI = { M:[0,4,7], m:[0,3,7], d:[0,3,6], A:[0,4,8], M7:[0,4,7,11], m7:[0,3,7,10], '7':[0,4,7,10], '6':[0,4,7,9], d7:[0,3,6,9], h7:[0,3,6,10] };
function band(pc, lo){ return lo + mod(pc - lo, 12); }
// Each pitch class keeps a fixed register, so common tones stay put and the root is not always the lowest key.
function voice(rootPc, q){ return QI[q].map(i => band(rootPc + i, 55)).sort((a, b) => a - b); }
function bassM(pc){ return band(pc, 31); }
// Root position, close: the colour of a chord is easier to hear than in the spread voicing.
function block(pc, q, lo){ const r = band(pc, lo || 48); return QI[q].map(i => r + i); }
function vBass(ctx, t, m, dur, vel, bus){
  const X = B(), f = X.mtof(m);
  const g = ctx.createGain(); X.taEnv(g.gain, t, vel, dur, 0.3, 0.6, 0.08);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.7;
  lp.frequency.setValueAtTime(Math.min(2400, f * 10), t); lp.frequency.exponentialRampToValueAtTime(Math.max(260, f * 3), t + 0.25);
  const o1 = ctx.createOscillator(); o1.type = 'triangle'; o1.frequency.value = f;
  const o2 = ctx.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = f; const g2 = ctx.createGain(); g2.gain.value = 0.35;
  const o3 = ctx.createOscillator(); o3.type = 'sine'; o3.frequency.value = f * 2; const g3 = ctx.createGain(); g3.gain.value = 0.3;
  o1.connect(lp); o2.connect(g2); g2.connect(lp); o3.connect(g3); g3.connect(lp); lp.connect(g); g.connect(bus);
  const end = t + dur + 0.6; [o1, o2, o3].forEach(o => { o.start(t); o.stop(end); });
}
function drums(t, spb, bus){
  const X = B();
  for (let i = 0; i < 8; i++) X.taHat(t + i * spb / 2, i % 2 ? 0.07 : 0.12, bus);
  X.taKick(t, 0.5, bus); X.taKick(t + 2 * spb, 0.42, bus); X.taKick(t + 2.5 * spb, 0.2, bus);
  X.taSnare(t + spb, 0.26, bus); X.taSnare(t + 3 * spb, 0.26, bus);
}
// The bass is always scheduled on its own bus, so it can be switched on and off while a loop plays.
function sched(sp, ts, spb, p){
  const X = B(), ctx = X.TA.ctx;
  sp.chords.forEach(c => {
    const t = ts + c.at * spb, len = c.dur * spb;
    if (c.q){
      const v = c.nk ? [] : voice(c.pc, c.q);
      v.forEach(m => X.taKeys(t, m, Math.max(0.3, len - 0.06), 0.07, p.bus));
      if (sp.comp !== false && c.dur >= 4) for (let k = 2; k < c.dur; k += 2) v.forEach(m => X.taKeys(t + k * spb, m, 0.9 * spb, 0.04, p.bus));
      if (!c.nb){ const bm = bassM(c.b != null ? c.b : c.pc); for (let k = 0; k < c.dur; k += 2) vBass(ctx, t + k * spb, bm, Math.min(1.7, c.dur - k) * spb, k ? 0.2 : 0.26, p.bbus); }
    }
    if (c.v) c.v.forEach(m => X.taKeys(t, m, Math.max(0.3, len - 0.06), 0.09, p.bus));
    if (c.bv) c.bv.forEach(m => vBass(ctx, t, m, Math.max(0.3, len - 0.06), 0.26, p.bbus));
    if (c.one != null) X.taKeys(t, c.one, Math.max(0.3, len - 0.05), 0.16, p.bus);
    if (p.onChord) p.timers.push(setTimeout(() => { if (!p.stopped) p.onChord(c); }, Math.max(0, (t - ctx.currentTime) * 1000)));
  });
  if (sp.drums) for (let b = 0; b * 4 < sp.beats; b++) drums(ts + b * 4 * spb, spb, p.bus);
}
const AU = { cur:null };
function stop(){
  const p = AU.cur; if (!p) return;
  AU.cur = null; p.stopped = true; p.timers.forEach(clearTimeout);
  try { const now = B().TA.ctx.currentTime; p.bus.gain.cancelScheduledValues(now); p.bus.gain.setValueAtTime(p.bus.gain.value, now); p.bus.gain.linearRampToValueAtTime(0, now + 0.08); setTimeout(() => { try { p.bus.disconnect(); } catch(e){} }, 400); } catch(e){}
  if (p.onEnd) p.onEnd();
}
// A long base cut into stretches of sp.chunk beats (a whole number of bars), each one with its own chords counted from zero.
function slices(sp){
  const out = [];
  for (let from = 0; from < sp.beats; from += sp.chunk){
    const to = Math.min(sp.beats, from + sp.chunk);
    out.push(Object.assign({}, sp, { beats: to - from, chords: sp.chords.filter(c => c.at >= from && c.at < to).map(c => Object.assign({}, c, { at: c.at - from })) }));
  }
  return out;
}
// sp: { bpm, beats, chords, drums, bass (0/1), bg (bass gain, 1 when absent), loop, times, count, comp, chunk }.
// chunk: the base is scheduled a stretch at a time, a little before each stretch starts, so that minutes of music
// do not create thousands of audio nodes at once.
function play(sp, o){
  const X = B(), ctx = X.taInit(); if (!ctx){ X.toast('Este navegador não toca áudio.'); return null; }
  X.taStop(); stop();
  const bus = ctx.createGain(); bus.gain.value = 1; bus.connect(X.TA.master);
  const bbus = ctx.createGain(); bbus.gain.value = sp.bass ? (sp.bg || 1) : 0; bbus.connect(bus);
  const spb = 60 / sp.bpm, p = { bus, bbus, timers:[], stopped:false, onChord: o && o.onChord, onEnd: o && o.onEnd, sp };
  AU.cur = p;
  let t0 = ctx.currentTime + 0.12;
  if (sp.count){ for (let i = 0; i < 4; i++) X.taHat(t0 + i * spb, i ? 0.2 : 0.32, bus); t0 += 4 * spb; }
  const dur = sp.beats * spb, parts = sp.chunk > 0 && sp.beats > sp.chunk ? slices(sp) : [sp]; let rep = 0;
  const cycle = ts => {
    if (p.stopped) return;
    let at = 0;
    parts.forEach((pc, j) => {
      const t = ts + at * spb; at += pc.beats;
      if (!j) sched(pc, t, spb, p);
      else p.timers.push(setTimeout(() => { if (!p.stopped) sched(pc, t, spb, p); }, Math.max(0, (t - ctx.currentTime - 1.5) * 1000)));
    });
    rep++;
    if (sp.loop || rep < (sp.times || 1)) p.timers.push(setTimeout(() => cycle(ts + dur), Math.max(0, (ts + dur - ctx.currentTime - 0.3) * 1000)));
    else p.timers.push(setTimeout(() => { if (AU.cur === p) stop(); }, Math.max(0, (ts + dur - ctx.currentTime) * 1000 + 500)));
  };
  cycle(t0); return p;
}
function setBass(on){ const p = AU.cur; if (!p) return; try { const now = B().TA.ctx.currentTime; p.bbus.gain.cancelScheduledValues(now); p.bbus.gain.setTargetAtTime(on ? (p.sp.bg || 1) : 0, now, 0.03); } catch(e){} p.sp.bass = on ? 1 : 0; }
function ch(k, d, at, dur, o){ const nt = deg(k, d); return Object.assign({ at, dur, pc: nt.pc, q: TQ[d - 1], d }, o || {}); }
// Same, with the degree counted from the minor tonic of the square.
function mch(k, d, at, dur, nat, o){ const nt = mdeg(k, d); return Object.assign({ at, dur, pc: nt.pc, q: mq(d, nat), d }, o || {}); }
// A row of degrees, one chord every `per` beats. With minor, the degrees are read in the minor key (nat: minor 5).
function seq(k, degs, o){
  o = o || {}; const per = o.per || 4; let at = 0;
  const chords = degs.map(d => { const c = o.minor ? mch(k, d, at, per, o.nat) : ch(k, d, at, per); at += per; return c; });
  return { bpm: o.bpm || 84, beats: at, chords, drums: o.drums !== false, bass: o.bass ? 1 : 0, loop: !!o.loop, times: o.times || 1, count: o.count !== false };
}
// 1 4 5 1 to set the key, a short breath, then the chords under test (bass optional on those).
// With minor it is i iv V i, always with the major 5; nat only reaches the chords under test.
function cadence(k, then, o){
  o = o || {}; const chords = [1,4,5,1].map((d, i) => o.minor ? mch(k, d, i * 2, 2) : ch(k, d, i * 2, 2)); let at = 10;
  (then || []).forEach(d => { const x = { test:1, nb: o.bass ? 0 : 1 }; chords.push(o.minor ? mch(k, d, at, 4, o.nat, x) : ch(k, d, at, 4, x)); at += 4; });
  return { bpm: o.bpm || 80, beats: at, chords, drums:false, bass:1, comp:false, count:false };
}
function one(pc, o){ o = o || {}; return { bpm:60, beats: o.beats || 2, chords:[{ at:0, dur: o.beats || 2, one: band(pc, o.lo || 48) }], drums:false, bass:0, count:false }; }
QD.A = { play, stop, sched, slices, seq, cadence, one, voice, block, bassM, setBass, playing: () => !!AU.cur };

/* ===================== Componentes ===================== */
function el(tag, cls, html){ const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function btn(label, cls, fn){ const b = el('button', 'btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; b.addEventListener('click', fn); return b; }
// Answer pad drawn as the T: 4 5 6 on top, 1 under the 5.
// With minor it is drawn as the minor triangle: 1 on top, 4 5 b6 under it (the 4 under the 1). The b6 answers as 6.
function pad(onPick, minor){
  const w = el('div', 'qd-pad' + (minor ? ' qd-padm' : '')), bs = {};
  (minor ? [1,4,5,6] : [4,5,6,1]).forEach(d => { const b = el('button', 'qd-k qd-k' + d, '<b>' + (minor ? MDL[d] : d) + '</b><span>' + (minor ? MFNS : FNS)[d] + '</span>'); b.type = 'button'; b.dataset.d = d; b.addEventListener('click', () => onPick(d, b)); bs[d] = b; w.appendChild(b); });
  w.mark = (d, cls) => { if (bs[d]) bs[d].classList.add(cls); };
  w.clear = () => Object.keys(bs).forEach(d => { bs[d].className = 'qd-k qd-k' + d; });
  w.lock = v => Object.keys(bs).forEach(d => { bs[d].disabled = !!v; });
  return w;
}
function padM(onPick){ return pad(onPick, true); }
function notes(onPick){
  const w = el('div', 'qd-notes');
  for (let pc = 0; pc < 12; pc++){ const b = el('button', 'qd-n' + ([1,3,6,8,10].indexOf(pc) >= 0 ? ' acc' : ''), PCN[pc]); b.type = 'button'; b.dataset.pc = pc; b.addEventListener('click', () => onPick(pc, b)); w.appendChild(b); }
  w.lock = v => w.querySelectorAll('button').forEach(b => { b.disabled = !!v; });
  return w;
}
function slots(labels){
  const w = el('div', 'qd-slots');
  const cs = labels.map(l => { const c = el('div', 'qd-slot', '<i>' + l + '</i><b>&nbsp;</b>'); w.appendChild(c); return c; });
  w.set = (i, txt, cls) => { cs[i].querySelector('b').innerHTML = txt == null ? '&nbsp;' : txt; cs[i].className = 'qd-slot' + (cls ? ' ' + cls : ''); };
  w.now = i => cs.forEach((c, j) => c.classList.toggle('now', j === i));
  return w;
}
// Neck with the Mi string on top. o: { lo, hi, marks:[{si,f,l,k}], onTap(si,f) }.
function neck(o){
  const lo = o.lo, hi = o.hi, w = el('div', 'fb-wrap'), g = el('div', 'fb qd-neck');
  g.style.gridTemplateColumns = 'var(--qd-cell,34px) repeat(' + (hi - lo + 1) + ',var(--qd-cell,34px))';
  g.appendChild(el('div', 'hd'));
  for (let f = lo; f <= hi; f++) g.appendChild(el('div', 'hd' + ([3,5,7,9,12,15,17].indexOf(f) >= 0 ? ' mark' : ''), String(f)));
  const cells = {};
  STR.forEach((s, si) => {
    g.appendChild(el('div', 'lab', s.n));
    for (let f = lo; f <= hi; f++){
      const c = el(o.onTap ? 'button' : 'div', 'fr off' + (f === 0 ? ' nut' : ''), '·');
      if (o.onTap){ c.type = 'button'; c.dataset.p = si + ':' + f; c.setAttribute('aria-label', 'corda ' + s.n + ', casa ' + f); c.addEventListener('click', () => o.onTap(si, f, c)); }
      cells[si + ':' + f] = c; g.appendChild(c);
    }
  });
  w.appendChild(g);
  w.set = (si, f, l, k) => { const c = cells[si + ':' + f]; if (!c) return; c.className = 'fr nt qd-m-' + (k || 's') + (f === 0 ? ' nut' : ''); c.textContent = l; };
  (o.marks || []).forEach(m => w.set(m.si, m.f, m.l, m.k));
  return w;
}
function shapeNeck(k, sid, o){ const ps = shape(k, sid), lo = shapeLo(ps); return neck(Object.assign({ lo, hi: lo + 7, marks: ps.map((p, i) => ({ si:p.si, f:p.f, l:p.l, k: i ? 's' : 'r' })) }, o || {})); }
function rate3(fn, labels){ const w = el('div', 'qd-rate'); (labels || ['Travei','Com esforço','Fluente']).forEach((l, i) => { const b = btn(l, 'qd-r' + (i + 1), () => fn(i + 1)); b.dataset.r = i + 1; w.appendChild(b); }); return w; }
function fb(host, ok, html, next){
  host.appendChild(el('div', 'qd-fb ' + (ok ? 'ok' : 'bad'), '<b>' + (ok ? 'Certo.' : 'Não foi.') + '</b> ' + html));
  const b = btn('Próxima', 'primary qd-next', next); host.appendChild(b); try { b.focus({ preventScroll:true }); } catch(e){}
}
// Runs n steps; mk(host, i, next) draws one and calls next(ok) when it is over.
function loop(host, n, mk, done){
  let i = 0, ok = 0;
  const step = () => { if (i >= n){ done({ n, ok }); return; } host.innerHTML = ''; host.appendChild(el('div', 'qd-prog mono small muted', (i + 1) + ' de ' + n)); mk(host, i, r => { if (r) ok++; i++; step(); }); };
  step();
}
function playBtn(label, mk, o){
  const b = btn(label, 'qd-play', () => { if (b.getAttribute('aria-pressed') === 'true'){ stop(); return; } const p = play(mk(), { onEnd: () => { b.setAttribute('aria-pressed', 'false'); b.innerHTML = label; }, onChord: o && o.onChord }); if (p){ b.setAttribute('aria-pressed', 'true'); b.innerHTML = 'Parar'; } });
  b.setAttribute('aria-pressed', 'false'); return b;
}
QD.U = { el, btn, pad, padM, notes, slots, neck, shapeNeck, rate3, fb, loop, playBtn };
// The home screen lists the modules in course order, whatever order the files load in. Unknown ids go last.
const ORD = ['decorar','desenhos','sensacoes','menor','saidas','forma','musicas','cores'];
function ordOf(id){ const i = ORD.indexOf(id); return i < 0 ? ORD.length : i; }
// A module of the progressions trail (sp:'p') goes to its own list, in load order, and stays out of the square's home, sessions and panel.
QD.reg = function(m){ QD.mods[m.id] = m; const o = m.sp === 'p' ? QD.porder : QD.order; if (o.indexOf(m.id) < 0) o.push(m.id); QD.order.sort((a, b) => ordOf(a) - ordOf(b)); };

/* ===================== Casca da aba ===================== */
const ST = { view:'home', run:null, clock:null };
// Guided sessions: 28 questions without the bass (15 min) and 12 tasks with it (25 min).
// Ten questions in Sensações let a level be passed with one mistake a day (90%). Tom menor and Dentro ou fora get three each
// and pass a level with three right answers a day (PASS in those modules). Forma e previsão gets three: one song, with its
// dictation, one prediction and its memory. With the bass, a whole song takes the place of one of the loops of Sensações,
// and one song of the marathon (Músicas), which brings an exit of the same level, the place of one of the loops of Dentro ou fora.
const PLANS = { sem:[ ['decorar','sem',5], ['desenhos','sem',4], ['sensacoes','sem',10], ['menor','sem',3], ['saidas','sem',3], ['forma','sem',3] ],
  com:[ ['decorar','com',3], ['desenhos','com',3], ['sensacoes','com',1], ['menor','com',2], ['saidas','com',1], ['forma','com',1], ['musicas','com',1] ] };
function root(){ return document.getElementById('qd-root'); }
function fmtD(ts){ const d = new Date(ts); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); }
function stopClock(){ if (ST.clock){ clearInterval(ST.clock); ST.clock = null; } }
function startClock(node, t0){ stopClock(); const up = () => { const s = Math.floor((Date.now() - t0) / 1000); node.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }; up(); ST.clock = setInterval(up, 1000); }

// Two trails share this engine and its single root, each one in a tab of its own: the square (tab quadrado, q) and the progressions
// (tab progressoes, p, in p-core.js). The root lives in the panel of the trail on screen, and QD.onTab moves it when the tab changes.
const TABS = { quadrado:'q', progressoes:'p' };
function panelOf(sp){ return document.getElementById(sp === 'p' ? 'tab-progressoes' : 'tab-quadrado'); }
function space(){ const r = root(); return r && r.parentNode && r.parentNode.id === 'tab-progressoes' ? 'p' : 'q'; }
function home(){
  const r = root(); if (!r || !B()) return;
  ST.view = 'home'; ST.run = null; stop(); stopClock(); r.innerHTML = '';
  if (space() === 'p'){
    if (QD.P) QD.P.home(r); else r.appendChild(el('div', 'card', '<h2>Progressões</h2><p>A trilha não carregou. Recarregue a página.</p>'));
    return;
  }
  const q = qd(), due = dueCount(), mine = q.ses.filter(s => !s.sp), last = mine.length ? mine[mine.length - 1] : null;
  const c1 = el('div', 'card');
  c1.appendChild(el('h2', '', 'Quadrado mágico'));
  c1.appendChild(el('p', 'qd-lead', '<b>1</b> tônica · <b>5</b> dominante · <b>6</b> relativa · <b>4</b> subdominante'));
  c1.appendChild(el('p', 'small muted', (due ? 'Para rever hoje: ' + due + (due === 1 ? ' item' : ' itens') + '.' : (Object.keys(q.it).length ? 'Nada vencido hoje. A sessão puxa o que está mais fraco.' : 'Comece pela sessão sem baixo: ela apresenta os primeiros quadrados.')) + (last ? ' Última sessão: ' + fmtD(last.ts) + '.' : '')));
  const two = el('div', 'qd-two');
  two.appendChild(btn('Sessão sem baixo<small>15 min · ouvido e toque na tela</small>', 'primary qd-big', () => startPlan('sem')));
  two.appendChild(btn('Sessão com baixo<small>25 min · com o instrumento</small>', 'qd-big', () => startPlan('com')));
  c1.appendChild(two); r.appendChild(c1);

  const c2 = el('div', 'card'); c2.appendChild(el('h2', '', 'Módulos'));
  QD.order.forEach(id => {
    const m = QD.mods[id], row = el('div', 'qd-mod'); row.dataset.m = id;
    row.appendChild(el('div', 'qd-mod-t', '<div class="st">' + m.n + '</div><div class="meta">' + m.sub + '</div><div class="small qd-stat">' + (m.status ? m.status() : '') + '</div>'));
    const bs = el('div', 'qd-mod-b');
    if (m.sem) bs.appendChild(btn('Sem baixo', '', () => startFree(id, 'sem')));
    if (m.com) bs.appendChild(btn('Com baixo', '', () => startFree(id, 'com')));
    row.appendChild(bs); c2.appendChild(row);
  });
  r.appendChild(c2);
  r.appendChild(panel()); r.appendChild(doubts()); r.appendChild(rules());
}
function startPlan(mode){ run(PLANS[mode].filter(b => QD.mods[b[0]] && QD.mods[b[0]][b[1]]).map(([m, md, n]) => ({ m, mode: md, n })), mode, false); }
function startFree(m, mode, extra){ run([{ m, mode, n: (QD.mods[m].free && QD.mods[m].free[mode]) || 10 }], mode, true, extra); }
// extra: fields that go into the saved session as they are (the progressions trail marks its sessions with sp:'p').
function run(blocks, mode, free, extra){ ST.view = 'run'; ST.run = { blocks, i:0, mode, free, extra, t0: Date.now(), res:[], saved:false }; step(); }
function saveSes(){
  const R = ST.run; if (!R || R.saved || !R.res.some(x => x.n > 0)) return; R.saved = true;
  mut(q => { q.ses.push(Object.assign({ ts: R.t0, mode: R.mode, min: Math.max(1, Math.round((Date.now() - R.t0) / 60000)), res: R.res, t: Date.now() }, R.extra || {})); });
}
function step(){
  const R = ST.run, r = root(); stop(); r.innerHTML = '';
  if (R.i >= R.blocks.length){ finish(); return; }
  const b = R.blocks[R.i], m = QD.mods[b.m];
  const bar = el('div', 'qd-bar');
  bar.appendChild(btn('‹ Sair', 'ghost qd-exit', () => { saveSes(); home(); }));
  bar.appendChild(el('div', 'qd-bar-t', '<b>' + m.n + '</b><span>' + (b.mode === 'com' ? 'com o baixo' : 'sem o baixo') + (R.blocks.length > 1 ? ' · bloco ' + (R.i + 1) + ' de ' + R.blocks.length : '') + '</span>'));
  const ck = el('div', 'qd-clock mono', '0:00'); bar.appendChild(ck); r.appendChild(bar);
  const host = el('div', 'card qd-host'); r.appendChild(host);
  if (R.blocks.length > 1) r.appendChild(btn('Pular este bloco', 'ghost qd-skip', () => { R.res.push({ m: b.m, n:0, ok:0 }); R.i++; step(); }));
  R.ck = ck; startClock(ck, R.t0);
  m[b.mode](host, b.n, res => { R.res.push({ m: b.m, n: res.n, ok: res.ok }); R.i++; step(); });
  try { r.scrollIntoView({ block:'start' }); } catch(e){}
}
function finish(){
  const R = ST.run, r = root(); R.over = true; saveSes(); stopClock(); stop(); r.innerHTML = '';
  const c = el('div', 'card'); c.appendChild(el('h2', '', R.free ? 'Rodada registrada' : 'Sessão registrada'));
  const min = Math.max(1, Math.round((Date.now() - R.t0) / 60000));
  c.appendChild(el('p', 'small muted', min + ' min · ' + (R.mode === 'com' ? 'com o baixo' : 'sem o baixo')));
  // unit: what the count of a module means, when it is neither right answers nor the one-tap rating with the bass.
  R.res.forEach(x => { if (x.n) c.appendChild(el('p', '', '<b>' + QD.mods[x.m].n + ':</b> ' + x.ok + ' de ' + x.n + ' ' + (QD.mods[x.m].unit || (R.mode === 'com' ? 'com esforço ou fluente' : 'certas')))); });
  c.appendChild(el('p', 'small muted', 'Queda de um dia para o outro é parte do processo: olhe a evolução por semana, no painel.'));
  const row = el('div', 'row');
  if (R.free) row.appendChild(btn('Mais uma rodada', 'primary', () => run(R.blocks.map(b => ({ m:b.m, mode:b.mode, n:b.n })), R.mode, true, R.extra)));
  row.appendChild(btn('Voltar', (R.free ? '' : 'primary ') + 'qd-back', home)); c.appendChild(row); r.appendChild(c);
}

function boxCls(it){ if (!it) return ''; const b = it.b || 0; return b >= 4 ? 'p3' : b >= 2 ? 'p2' : 'p1'; }
// Accuracy by week, last six weeks, of the answers whose id passes the test. Null when there is none.
// Each trail shows its own: the ids of the progressions start with p, the ones of the square never do.
function weeks(test){
  const wk = {}; qd().log.forEach(e => { if (!test(e[1])) return; const w = Math.floor((dayN(e[0]) + 3) / 7); const o = wk[w] || (wk[w] = { n:0, ok:0 }); o.n++; o.ok += e[2]; });
  const ws = Object.keys(wk).map(Number).sort((a, b) => a - b).slice(-6); if (!ws.length) return null;
  return el('div', 'qd-weeks', ws.map(w => { const o = wk[w], p = Math.round(100 * o.ok / o.n); return '<div class="qd-wk"><div class="bar"><i style="height:' + Math.max(6, p) + '%"></i></div><b class="mono">' + p + '%</b><span class="small muted">' + fmtD((w * 7 - 3) * 86400000 + 43200000) + '</span><span class="small muted">' + o.n + ' resp.</span></div>'; }).join(''));
}
// Coverage grid: one row per key, the box of each item prefix and the one-tap rating with the bass.
function cover(q, heads, lab, pre, st){
  return '<div class="qd-grid"><div class="gh"></div>' + heads.map(x => '<div class="gh">' + x + '</div>').join('') + KEYS.map(k => { const s = q.st[st + k.id]; return '<div class="gk">' + lab(k) + '</div>' + pre.map(p => '<div class="gc ' + boxCls(q.it[p + k.id]) + '"></div>').join('') + '<div class="gc ' + (s ? 'p' + s.r : '') + '"></div>'; }).join('') + '</div>';
}
function panel(){
  const q = qd(), c = el('div', 'card'); c.appendChild(el('h2', '', 'Painel'));
  c.appendChild(el('div', '', cover(q, ['Quadrado','T Lá','T Ré','Triâng.','No baixo'], k => k.n, ['d:sq:','h:TA:','h:TD:','h:TE:'], 'dB:') + '<div class="fb-legend small muted"><span class="gc p1"></span> começou <span class="gc p2"></span> firmando <span class="gc p3"></span> firme</div>'));
  // Minor keys: notes of the minor triangle, the T of the relative on each string, the minor triangle on the neck, the bass rating.
  const mp = ['d:tm:','h:RA:','h:RD:','h:ME:'], ms = KEYS.filter(k => q.st['nB:' + k.id] || mp.some(p => q.it[p + k.id])).length;
  c.appendChild(el('details', 'qd-more', '<summary>Tons menores' + (ms ? ': ' + ms + ' de 12 começados' : '') + '</summary>' + cover(q, ['Notas','T Lá','T Ré','Triâng.','No baixo'], k => mkey(k).n + 'm', mp, 'nB:')));
  const earRows = (re, lab, fn) => [1,4,5,6].map(d => { const l = q.log.filter(e => re.test(e[1]) && e[1].slice(-1) === String(d)); const ok = l.reduce((s, e) => s + e[2], 0); const miss = {}; l.forEach(e => { if (!e[2] && e[4]) miss[e[4]] = (miss[e[4]] || 0) + 1; }); const top = Object.keys(miss).sort((x, y) => miss[y] - miss[x])[0]; return '<tr><td><b>' + lab(d) + '</b> ' + fn[d] + '</td><td class="mono">' + (l.length ? Math.round(100 * ok / l.length) + '% de ' + l.length : 'sem respostas') + '</td><td class="small muted">' + (top ? 'confunde mais com o ' + lab(top) : '') + '</td></tr>'; }).join('');
  // The minor rows only show up after the first answers in the minor key.
  const a3 = acc('n:3:'), aM = acc('n:3:M'), am = acc('n:3:m'), has2 = q.log.some(e => /^n:2:/.test(e[1]));
  const minor = (has2 || a3.n ? '<tr><th colspan="3">No tom menor</th></tr>' : '') + (has2 ? earRows(/^n:2:/, d => MDL[d] || d, MFNS) : '')
    + (a3.n ? '<tr><td><b>5</b> menor ou maior</td><td class="mono">' + Math.round(100 * a3.p) + '% de ' + a3.n + '</td><td class="small muted">' + (aM.n && am.n && aM.p !== am.p ? 'erra mais o 5 ' + (aM.p < am.p ? 'maior' : 'menor') : '') + '</td></tr>' : '');
  // A module may add its own lines to this table with rows().
  const more = QD.order.map(id => QD.mods[id].rows ? QD.mods[id].rows() : '').join('');
  c.appendChild(el('div', 't-tbl', '<table><tr><th>Função de ouvido</th><th>Acerto</th><th></th></tr>' + earRows(/^s:2[ab]:/, String, FN) + minor + more + '</table>'));
  c.appendChild(weeks(id => id.charAt(0) !== 'p') || el('p', 'small muted', 'A evolução por semana aparece aqui depois das primeiras respostas.'));
  const mine = q.ses.filter(s => !s.sp), ns = mine.length; if (ns) c.appendChild(el('p', 'small muted', ns + (ns === 1 ? ' sessão registrada' : ' sessões registradas') + ', ' + mine.reduce((s, x) => s + (x.min || 0), 0) + ' min no total.'));
  return c;
}
function doubts(){
  const c = el('div', 'card'); c.appendChild(el('h2', '', 'Dúvidas para o Maca'));
  const row = el('div', 'qd-dv-in'), inp = el('input', 'qd-inp'); inp.type = 'text'; inp.maxLength = 240; inp.placeholder = 'Anote na hora em que aparecer'; inp.setAttribute('aria-label', 'Nova dúvida');
  const add = () => { const x = inp.value.trim(); if (!x) return; const now = Date.now(); mut(q => { q.dv.push({ ts: now, x, done:false, t: now }); }); home(); };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); add(); } });
  row.appendChild(inp); row.appendChild(btn('Anotar', '', add)); c.appendChild(row);
  const list = qd().dv.filter(d => !d.del).slice().reverse();
  list.forEach(d => {
    const li = el('div', 'qd-dv' + (d.done ? ' done' : ''));
    const set = patch => { mut(q => { q.dv = q.dv.map(o => o.ts === d.ts ? Object.assign({}, o, patch, { t: Date.now() }) : o); }); home(); };
    li.appendChild(btn(d.done ? '✓' : '○', 'ghost qd-dv-ck', () => set({ done: !d.done })));
    const tx = el('div', 'qd-dv-x'); tx.textContent = d.x; tx.appendChild(el('span', 'small muted', ' · ' + fmtD(d.ts))); li.appendChild(tx);
    li.appendChild(btn('Apagar', 'ghost small', () => set({ del:true })));
    c.appendChild(li);
  });
  if (!list.length) c.appendChild(el('p', 'small muted', 'Elas ficam aqui, sincronizadas, para levar à próxima aula.'));
  return c;
}
function rules(){
  const d = el('details', 'card qd-rules');
  d.appendChild(el('summary', '', 'Regras da aula de 24/11'));
  const b = el('div', 'qd-rules-b');
  b.appendChild(el('div', '', '<p><b>O quadrado.</b> Quatro acordes dão a base do tom: <b>1</b> tônica (a casa), <b>5</b> dominante (pede a volta), <b>6</b> relativa e <b>4</b> subdominante (a casa da sogra). Recite sempre na ordem 1 5 6 4.</p><p><b>Como caçar uma música.</b> Sinta onde ela descansa: é a tônica. Procure as outras notas dentro do quadrado. O que sair dele, o ouvido acusa na hora.</p><p><b>No braço.</b> Tônica na corda Lá ou Ré: desenho em T, com 4, 5 e 6 na corda de baixo (o 5 na mesma casa). Tônica na corda Mi: triângulo, com 4, 5 e 6 na corda de cima (o 4 na mesma casa).</p>'));
  const two = el('div', 'qd-two');
  const a = el('div', ''); a.appendChild(el('div', 'small muted', 'T em Dó')); a.appendChild(shapeNeck(KBY.C, 'TA')); two.appendChild(a);
  const t = el('div', ''); t.appendChild(el('div', 'small muted', 'Triângulo em Sol')); t.appendChild(shapeNeck(KBY.G, 'TE')); two.appendChild(t);
  b.appendChild(two);
  b.appendChild(el('div', '', '<p><b>Tom menor.</b> Use o quadrado do relativo maior: a casa passa a ser o 6 e a ordem vira 6 4 1 5. Dó# menor mora no quadrado de Mi.</p><p><b>Triângulo menor.</b> Tônica menor na corda Mi: o 4 fica na mesma casa, na corda de cima, o 5 duas casas à frente e o b6, três, fechadinho. Em Lá menor: Lá, Ré, Mi, Fá. O 5 costuma vir maior: é o som das Arábias, de flamenco.</p>'));
  const mn = el('div', 'qd-two');
  const m1 = el('div', ''); m1.appendChild(el('div', 'small muted', 'Triângulo menor em Lá menor')); m1.appendChild(shapeNeck(KBY.C, 'ME')); mn.appendChild(m1);
  const m2 = el('div', ''); m2.appendChild(el('div', 'small muted', 'T de Dó com a casa no 6: Lá menor')); m2.appendChild(shapeNeck(KBY.C, 'RA')); mn.appendChild(m2);
  b.appendChild(mn);
  b.appendChild(el('div', '', '<p><b>Trocas.</b> O 1 e o 4 podem dar lugar aos seus relativos (o 1 pelo 6, o 4 pelo 2) sem sair do tom.</p>'));
  b.appendChild(el('div', 't-tbl', '<table><tr><th>Tom</th><th>1</th><th>5</th><th>6</th><th>4</th></tr>' + KEYS.map(k => '<tr><td><b>' + k.n + '</b></td>' + square(k).map(x => '<td>' + x.name + '</td>').join('') + '</tr>').join('') + '</table>'));
  b.appendChild(el('div', 't-tbl', '<table><tr><th>Tom menor (1)</th><th>5</th><th>b6</th><th>4</th><th>Quadrado de</th></tr>' + KEYS.map(k => '<tr>' + msquare(k).map((x, i) => '<td>' + (i ? x.name : '<b>' + x.name + '</b>') + '</td>').join('') + '<td class="muted">' + k.n + '</td></tr>').join('') + '</table>'));
  // A module may close the card with a section of its own, built by rule().
  QD.order.forEach(id => { if (QD.mods[id].rule) b.appendChild(QD.mods[id].rule()); });
  d.appendChild(b); return d;
}
// An exercise open in one trail is not thrown away by a tap on the tab of the other: that tab shows this card, and the person chooses.
function busyOff(){ Array.prototype.forEach.call(document.querySelectorAll('.qd-busy'), n => { n.parentNode.removeChild(n); }); }
function busy(pn, sp){
  const c = el('div', 'card qd-busy'), there = sp === 'p' ? 'quadrado' : 'progressoes';
  c.appendChild(el('h2', '', sp === 'p' ? 'Progressões' : 'Quadrado mágico'));
  c.appendChild(el('p', '', 'Há um exercício aberto na aba ' + (sp === 'p' ? 'Quadrado' : 'Progressões') + '. O que já foi respondido está guardado.'));
  const row = el('div', 'row');
  row.appendChild(btn('Voltar para ele', 'primary qd-busy-back', () => B().showTab(there)));
  row.appendChild(btn('Sair dele e abrir esta aba', 'qd-busy-go', () => { saveSes(); busyOff(); pn.appendChild(root()); home(); }));
  c.appendChild(row); pn.appendChild(c);
}
QD.onTab = function(id, prev){
  const now = TABS[id], r = root();
  if (TABS[prev] && prev !== id){ stop(); stopClock(); }
  busyOff();
  if (!now || !r) return;
  const pn = panelOf(now); if (!pn) return;
  if (r.parentNode !== pn){
    if (ST.view === 'run' && ST.run && !ST.run.over){ busy(pn, now); return; }
    pn.appendChild(r); home(); return;
  }
  if (ST.view === 'home') home(); else if (ST.run && ST.run.ck && r.contains(ST.run.ck)) startClock(ST.run.ck, ST.run.t0);
};
// Called when saved data changes (another device, a reset): refreshes the summary, never an exercise in progress.
QD.onData = function(){
  const x = B(), r = root(), sp = x && TABS[x.S.ui.tab]; if (!sp || !r || ST.view !== 'home' || r.parentNode !== panelOf(sp)) return;
  const a = document.activeElement; if (a && a.tagName === 'INPUT' && r.contains(a)) return; home();
};
QD.home = home; QD.state = ST; QD.plans = PLANS; QD.run = run; QD.startFree = startFree; QD.sh = { root, fmtD, doubts, boxCls, weeks };
})();

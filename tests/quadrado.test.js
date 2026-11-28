// Testes de lógica da aba Quadrado (sem navegador). Rodar: node tests/quadrado.test.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
global.window = global;
// Same files and order as index.html loads them.
const FILES = Array.from(fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').matchAll(/<script src="quadrado\/([\w-]+\.js)\?v=\d+"><\/script>/g)).map(m => m[1]);
assert.strictEqual(FILES[0], 'core.js');
assert.deepStrictEqual(FILES.slice().sort(), fs.readdirSync(path.join(__dirname, '..', 'quadrado')).filter(f => /\.js$/.test(f)).sort(), 'todo arquivo de quadrado/ precisa estar em index.html');
FILES.forEach(f => vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'quadrado', f), 'utf8'), { filename: f }));
const QD = global.QD, T = QD.T, D = QD.D, A = QD.A;
const store = { data:{ quad: QD.empty() }, ui:{ tab:'quadrado' } };
global.BS = { S: store, commit(fn){ const d = JSON.parse(JSON.stringify(store.data)); fn(d); d.quad = QD.norm(d.quad); store.data = d; } };
const reset = () => { store.data = { quad: QD.empty() }; };
const canon = o => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v)) ? Object.keys(v).sort().reduce((r, x) => { r[x] = v[x]; return r; }, {}) : v);
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok  ' + name); };

t('os 12 quadrados, na ordem 1 5 6 4', () => {
  const want = { C:'Dó Sol Lám Fá', E:'Mi Si Dó#m Lá', F:'Fá Dó Rém Sib', G:'Sol Ré Mim Dó', D:'Ré Lá Sim Sol', A:'Lá Mi Fá#m Ré', B:'Si Fá# Sol#m Mi',
    Bb:'Sib Fá Solm Mib', Eb:'Mib Sib Dóm Láb', Ab:'Láb Mib Fám Réb', Db:'Réb Láb Sibm Solb', 'F#':'Fá# Dó# Ré#m Si' };
  assert.strictEqual(T.KEYS.length, 12);
  assert.strictEqual(new Set(T.KEYS.map(k => k.pc)).size, 12);
  T.KEYS.forEach(k => assert.strictEqual(T.square(k).map(x => x.name).join(' '), want[k.id], k.id));
  assert.deepStrictEqual(T.KEYS.slice(0, 3).map(k => k.id), ['C','E','F']);
});
t('desenhos: T e triângulo caem nas notas certas', () => {
  T.KEYS.forEach(k => Object.keys(T.SHAPES).filter(sid => !T.SHAPES[sid].m).forEach(sid => {
    const ps = T.shape(k, sid), by = {}; ps.forEach(p => { by[p.d] = p; assert.strictEqual((T.STR[p.si].m + p.f) % 12, p.nt.pc, k.id + ' ' + sid + ' ' + p.d); assert.ok(p.f >= 0 && p.f <= 17 && p.si >= 0 && p.si <= 3); });
    assert.deepStrictEqual(ps.map(p => p.d), [1,5,6,4]);
    if (T.SHAPES[sid].t){ assert.strictEqual(by[5].si, by[1].si - 1); assert.strictEqual(by[5].f, by[1].f); assert.strictEqual(by[6].f, by[1].f + 2); assert.strictEqual(by[4].f, by[1].f - 2); }
    else { assert.strictEqual(by[1].si, 0); assert.strictEqual(by[4].si, 1); assert.strictEqual(by[4].f, by[1].f); assert.strictEqual(by[5].f, by[1].f + 2); assert.strictEqual(by[6].f, by[1].f + 4); }
    // the tonic is the lowest note of the triangle and the highest of the T
    const m = p => T.STR[p.si].m + p.f; [4,5,6].forEach(d => assert.ok(T.SHAPES[sid].t ? m(by[d]) < m(by[1]) : m(by[d]) > m(by[1])));
  }));
  assert.deepStrictEqual(T.shape(T.KBY.C, 'TA').map(p => p.si + ':' + p.f), ['1:3','0:3','0:5','0:1']);
  assert.deepStrictEqual(T.shape(T.KBY.G, 'TE').map(p => p.si + ':' + p.f), ['0:3','1:5','1:7','1:3']);
  assert.deepStrictEqual(T.shape(T.KBY.A, 'TA').map(p => p.f), [12,12,14,10]);
});
t('loops ficam dentro do quadrado', () => {
  T.LOOPS.forEach(l => { assert.strictEqual(l.length, 4); l.forEach(d => assert.ok(T.SQ.indexOf(d) >= 0)); assert.ok(new Set(l).size >= 3); });
  assert.strictEqual(new Set(T.LOOPS.map(l => l.join(''))).size, T.LOOPS.length);
});
t('áudio: vozes, cadência e sequência', () => {
  for (let pc = 0; pc < 12; pc++){
    assert.deepStrictEqual(A.voice(pc, 'M').map(m => m % 12).sort((a, b) => a - b), [pc, (pc + 4) % 12, (pc + 7) % 12].sort((a, b) => a - b));
    A.voice(pc, 'm7').forEach(m => assert.ok(m >= 55 && m <= 66));
    assert.ok(A.bassM(pc) >= 31 && A.bassM(pc) <= 42 && A.bassM(pc) % 12 === pc);
  }
  const s = A.seq(T.KBY.E, [6,4,1,5], { bass:true, times:2 });
  assert.strictEqual(s.beats, 16); assert.deepStrictEqual(s.chords.map(c => c.q), ['m','M','M','M']); assert.deepStrictEqual(s.chords.map(c => c.pc), [1,9,4,11]);
  const c = A.cadence(T.KBY.C, [6], { bass:false });
  assert.deepStrictEqual(c.chords.map(x => x.d), [1,4,5,1,6]); assert.strictEqual(c.chords[4].nb, 1); assert.strictEqual(c.chords[4].at, 10); assert.strictEqual(c.beats, 14);
  assert.strictEqual(A.cadence(T.KBY.C, [5,1], { bass:true }).chords[5].nb, 0);
});
t('cores de acorde: voz em posição fundamental e desenhos', () => {
  assert.deepStrictEqual(A.block(0, 'M7'), [48, 52, 55, 59]); assert.deepStrictEqual(A.block(7, 'A'), [55, 59, 63]); assert.deepStrictEqual(A.block(9, '6').map(m => m % 12), [9, 1, 4, 6]);
  const sh = QD.mods.cores.shapes, pc = (si, f) => (T.STR[si].m + f) % 12, f = 8, iv = { M7:[0,11,4], '6':[0,9,4], M:[0,7,4], m:[0,7,3], A:[0,8,4] };
  Object.keys(sh).forEach(q => { const got = sh[q](f).map((x, si) => x === 'x' ? null : (pc(si, x) - pc(0, f) + 12) % 12).filter(x => x != null); assert.deepStrictEqual(got, iv[q], q); });
  assert.deepStrictEqual(sh['6'](15), [15, 'x', 14, 16]); assert.deepStrictEqual(sh.A(15), [15, 18, 'x', 16]);
  QD.mods.cores.levels.forEach((l, i) => assert.strictEqual(l[2].length, i + 2));
});
t('tom menor: 12 tons com grafia correta, a partir do relativo', () => {
  const want = { C:'Lám Mi Fá Rém', E:'Dó#m Sol# Lá Fá#m', F:'Rém Lá Sib Solm', G:'Mim Si Dó Lám', D:'Sim Fá# Sol Mim', A:'Fá#m Dó# Ré Sim', B:'Sol#m Ré# Mi Dó#m',
    Bb:'Solm Ré Mib Dóm', Eb:'Dóm Sol Láb Fám', Ab:'Fám Dó Réb Sibm', Db:'Sibm Fá Solb Mibm', 'F#':'Ré#m Lá# Si Sol#m' };
  const lead = { C:'Sol#', E:'Si#', F:'Dó#', G:'Ré#', D:'Lá#', A:'Mi#', B:'Fá##', Bb:'Fá#', Eb:'Si', Ab:'Mi', Db:'Lá', 'F#':'Dó##' };
  T.KEYS.forEach(k => {
    const mk = T.mkey(k), sq = T.msquare(k);
    assert.strictEqual(sq.map(x => x.name).join(' '), want[k.id], k.id);
    assert.strictEqual(T.mlead(k).n, lead[k.id], k.id);
    assert.strictEqual(mk.pc, (k.pc + 9) % 12); assert.strictEqual(mk.n, T.deg(k, 6).n);
    // i = 6, ii = 7, bIII = 1, iv = 2, v = 3, bVI = 4, bVII = 5 of the relative major
    [[1,6],[2,7],[3,1],[4,2],[5,3],[6,4],[7,5]].forEach(([m, M]) => assert.deepStrictEqual(T.mdeg(k, m), T.deg(k, M)));
    assert.strictEqual(new Set([1,2,3,4,5,6,7].map(d => T.mdeg(k, d).L)).size, 7, 'cada nota com a sua letra');
    // from the minor tonic: fifth, minor sixth and fourth; the major 5 carries the leading tone
    assert.deepStrictEqual(sq.map(x => (x.nt.pc - mk.pc + 12) % 12), [0,7,8,5]); assert.deepStrictEqual(sq.map(x => x.q), ['m','M','M','m']);
    assert.strictEqual(T.mlead(k).pc, (sq[1].nt.pc + 4) % 12); assert.strictEqual((T.mlead(k).pc + 1) % 12, mk.pc);
    assert.strictEqual(T.msquare(k, true)[1].q, 'm');
  });
  assert.strictEqual(new Set(T.KEYS.map(k => T.mkey(k).pc)).size, 12);
  assert.deepStrictEqual(T.msquare(T.KBY.C).map(x => x.l), ['1','5','b6','4']);
  assert.strictEqual(T.msqText(T.KBY.C, true), 'Lám · Mim · Fá · Rém');
  assert.deepStrictEqual([1,2,3,4,5,6,7].map(d => T.mq(d, true)), ['m','d','M','m','m','M','M']);
  assert.strictEqual(T.mq(5), 'M');
});
t('desenhos no menor: triângulo menor e T do relativo com a casa no 6', () => {
  const m = p => T.STR[p.si].m + p.f;
  T.KEYS.forEach(k => {
    const mk = T.mkey(k), ps = T.shape(k, 'ME'), by = {}; ps.forEach(p => { by[p.d] = p; assert.strictEqual(m(p) % 12, p.nt.pc, k.id + ' ME ' + p.d); });
    assert.deepStrictEqual(ps.map(p => p.l), ['1','5','b6','4']);
    assert.strictEqual(by[1].si, 0); assert.strictEqual(by[1].nt.pc, mk.pc); assert.ok(by[1].f >= 0 && by[1].f <= 11);
    [4,5,6].forEach(d => assert.strictEqual(by[d].si, 1));
    assert.strictEqual(by[4].f, by[1].f); assert.strictEqual(by[5].f, by[1].f + 2); assert.strictEqual(by[6].f, by[1].f + 3);
    assert.deepStrictEqual([4,5,6].map(d => m(by[d]) - m(by[1])), [5,7,8], 'quarta, quinta e sexta menor acima da tônica');
    ['RA','RD'].forEach(sid => {
      const r = T.shape(k, sid), key = p => p.d + '@' + p.si + ':' + p.f;
      assert.deepStrictEqual(r.map(p => p.l), ['6','4','1','5']);
      assert.deepStrictEqual(r.map(key).sort(), T.shape(k, sid === 'RA' ? 'TA' : 'TD').map(key).sort(), 'as mesmas casas do T do relativo');
      assert.strictEqual(r[0].nt.n, mk.n); assert.strictEqual(m(r[0]) % 12, mk.pc); assert.strictEqual(r[0].si, T.SHAPES[sid].si - 1);
    });
    // every shape fits the 8-fret window drawn on screen
    Object.keys(T.SHAPES).forEach(sid => { const s = T.shape(k, sid), lo = T.shapeLo(s); s.forEach(p => assert.ok(p.f >= lo && p.f <= lo + 7 && p.f <= 17, k.id + ' ' + sid)); });
  });
  assert.deepStrictEqual(T.shape(T.KBY.C, 'ME').map(p => p.si + ':' + p.f), ['0:5','1:7','1:8','1:5']);
  assert.deepStrictEqual(T.shape(T.KBY.C, 'ME').map(p => p.nt.n), ['Lá','Mi','Fá','Ré']);
  assert.deepStrictEqual(T.shape(T.KBY.C, 'RA').map(p => p.si + ':' + p.f), ['0:5','0:1','1:3','0:3']);
  assert.deepStrictEqual(T.shape(T.KBY.G, 'ME').map(p => p.f), [0,2,3,0]);
  assert.strictEqual(T.shapeText(T.KBY.C, 'ME'), '1 Lá (Mi, casa 5) · 5 Mi (Lá, casa 7) · b6 Fá (Lá, casa 8) · 4 Ré (Lá, casa 5)');
  assert.strictEqual(T.shapeText(T.KBY.C, 'TA'), '1 Dó (Lá, casa 3) · 5 Sol (Mi, casa 3) · 6 Lá (Mi, casa 5) · 4 Fá (Mi, casa 1)');
});
t('áudio no menor: sequência, cadência i iv V i e frases do 5', () => {
  const s = A.seq(T.KBY.C, [1,4,5,6], { minor:true, bass:true });
  assert.deepStrictEqual(s.chords.map(c => c.pc), [9,2,4,5]); assert.deepStrictEqual(s.chords.map(c => c.q), ['m','m','M','M']); assert.strictEqual(s.bass, 1);
  assert.deepStrictEqual(A.seq(T.KBY.C, [1,4,5,6], { minor:true, nat:true }).chords.map(c => c.q), ['m','m','m','M']);
  assert.deepStrictEqual(A.seq(T.KBY.C, [1,4,5,6]).chords.map(c => c.pc), [0,5,7,9], 'sem minor, os graus continuam os do tom maior');
  const c = A.cadence(T.KBY.E, [6], { minor:true, bass:true });
  assert.deepStrictEqual(c.chords.map(x => x.pc), [1,6,8,1,9]); assert.deepStrictEqual(c.chords.map(x => x.q), ['m','m','M','m','M']);
  assert.strictEqual(c.chords[4].nb, 0); assert.strictEqual(c.chords[4].at, 10); assert.strictEqual(c.beats, 14);
  const n = A.cadence(T.KBY.E, [5], { minor:true, nat:true });
  assert.strictEqual(n.chords[2].q, 'M', 'a cadência mantém o 5 maior'); assert.strictEqual(n.chords[4].q, 'm'); assert.strictEqual(n.chords[4].nb, 1);
  const M = QD.mods.menor;
  M.phrases.forEach(p => { assert.strictEqual(p.length, 4); assert.deepStrictEqual(p.slice(2), [5,1]); p.forEach(d => assert.ok(T.MSQ.indexOf(d) >= 0)); });
  const ph = M.phrase(T.KBY.C, [1,6,5,1], false), nat = M.phrase(T.KBY.C, [1,6,5,1], true), both = M.phrase(T.KBY.C, [1,6,5,1], true, true);
  assert.deepStrictEqual(ph.chords.map(x => x.q), ['m','M','M','m']); assert.deepStrictEqual(nat.chords.map(x => x.q), ['m','M','m','m']);
  assert.deepStrictEqual(ph.chords.map(x => x.pc), [9,5,4,9]); assert.deepStrictEqual(ph.chords.map(x => x.at), [0,2,4,8]); assert.strictEqual(ph.beats, 12);
  assert.deepStrictEqual(both.chords.map(x => x.q), ['m','M','m','m','m','M','M','m']); assert.strictEqual(both.chords[4].at, 14); assert.strictEqual(both.beats, 26);
});
t('tom menor: loops, casas do nível 1 e critério de avanço', () => {
  T.MLOOPS.forEach(l => { assert.strictEqual(l.length, 4); l.forEach(d => assert.ok(T.MSQ.indexOf(d) >= 0)); assert.ok(new Set(l).size >= 3); assert.ok(l.indexOf(1) >= 0, 'todo loop passa pela casa'); });
  assert.strictEqual(new Set(T.MLOOPS.map(l => l.join(''))).size, T.MLOOPS.length);
  const M = QD.mods.menor, H = M.homes;
  ['M','m'].forEach(md => {
    H[md].forEach(l => { assert.strictEqual(l.length, 4); l.forEach(d => assert.ok(T.SQ.indexOf(d) >= 0, 'fica no quadrado')); assert.ok(l.indexOf(md === 'M' ? 1 : 6) >= 0); });
    assert.strictEqual(new Set(H[md].map(l => l.join(''))).size, H[md].length);
  });
  assert.strictEqual(H.M.length, H.m.length);
  assert.ok(!H.M.some(l => H.m.some(x => x.join('') === l.join(''))), 'nenhum loop serve às duas casas');
  assert.ok(H.M.some(l => l[0] !== 1) && H.m.some(l => l[0] !== 6), 'há loops que começam fora da casa');
  reset();
  assert.deepStrictEqual(M.levels.map(l => l[0]), ['1','2','3','4a','4b']); assert.strictEqual(M.rec(), 0);
  const day = 86400000, now = Date.now();
  // the guided session asks three a day: three right answers on each of two days pass the level
  assert.strictEqual(QD.plans.sem.find(b => b[0] === 'menor')[2], 3);
  BS.commit(d => { for (let k = 0; k < 2; k++) for (let i = 0; i < 2; i++) d.quad.log.push([now - k * day - i * 1000, 'n:1:' + (i % 2 ? 'M' : 'm'), 1, 900, 'm']); });
  assert.strictEqual(M.rec(), 0, 'duas por dia não bastam');
  BS.commit(d => { for (let k = 0; k < 2; k++) d.quad.log.push([now - k * day - 2000, 'n:1:m', 1, 900, 'm']); });
  assert.strictEqual(M.rec(), 1, 'três certas em dois dias passam o nível');
  BS.commit(d => { for (let i = 0; i < 3; i++) d.quad.log.push([now - i * 1000 - 5, 'n:2:5', 1, 900, '5']); });
  assert.strictEqual(M.rec(), 1, 'um dia só não passa');
  D.setPf({ ml: 4 }); assert.strictEqual(M.cur(), 4); D.setPf({ ml: null }); assert.strictEqual(M.cur(), 1);
  assert.ok(/^Nível 2: Uma função no menor · 100% nas últimas 3$/.test(M.status()), M.status());
  reset();
});
t('tom menor em Decorar e em Desenhos: abre depois do maior, um novo por rodada', () => {
  reset();
  const dec = QD.mods.decorar, des = QD.mods.desenhos;
  assert.strictEqual(dec.ids().length, 12); assert.strictEqual(des.ids().length, 36); assert.deepStrictEqual(dec.mids(), []); assert.deepStrictEqual(des.mids(), []);
  assert.strictEqual(des.mids(true).length, 36); assert.strictEqual(new Set(des.ids().concat(des.mids(true))).size, 72);
  D.grade('d:sq:C', true, 1000, 'x'); assert.deepStrictEqual(dec.ids().slice(0, 4), ['d:sq:C','d:fn:C','d:rel:C','d:sq:E']); assert.deepStrictEqual(dec.mids(), []);
  D.grade('d:rel:C', true, 1000, 'C'); assert.deepStrictEqual(dec.mids(), ['d:tm:C']);
  D.grade('d:sq:C', false, 1000, 'x'); assert.deepStrictEqual(dec.mids(), [], 'errar o quadrado fecha o triângulo menor até ele voltar');
  D.grade('h:TE:C', true, 1000, 0); assert.deepStrictEqual(des.mids(), ['h:ME:C']);
  D.grade('h:TA:C', true, 1000, 0); D.grade('h:TD:C', true, 1000, 0); assert.deepStrictEqual(des.mids(), ['h:RA:C','h:ME:C','h:RD:C']);
  D.grade('h:TE:C', false, 1000, 2); assert.deepStrictEqual(des.mids(), ['h:RA:C','h:RD:C'], 'errar o desenho maior fecha o menor até ele voltar');
  // the round keeps three new items: two from the main list and one from the minor side list
  reset();
  assert.deepStrictEqual(D.queue(['a','b','c','d'], 6, 3, ['x','y']), ['a','b','x']);
  assert.deepStrictEqual(D.queue(['a','b','c','d'], 6, 3, []), ['a','b','c']);
  assert.deepStrictEqual(D.queue(['a'], 6, 3, ['x','y','z']), ['a','x','y']);
  assert.deepStrictEqual(D.queue([], 6, 3, ['x','y','z','w']), ['x','y','z'], 'sem novos na lista principal, o menor ocupa as três vagas');
  assert.deepStrictEqual(D.queue(['a','b'], 6, 1, ['x']), ['a'], 'com uma vaga só, ela é da lista principal');
  D.grade('x', false, 1000, 0); D.grade('a', true, 1000, 0);
  assert.deepStrictEqual(D.queue(['a','b','c'], 3, 3, ['x','y']), ['x','b','y'], 'vencido primeiro, de qualquer das listas');
  assert.deepStrictEqual(D.queue(['a','b','c'], 6, 3, ['x','y']), ['x','b','c','y','a']);
  reset();
});
t('saídas: catálogo, lugares típicos e loops que abrem na casa', () => {
  const S = QD.mods.saidas, by = S.by;
  assert.deepStrictEqual(S.exits.map(x => x.id), ['2m','3m','1t','II','bVII','v','iv','bVI','bIII','III','s4','s6','s2','dim','dec','l7','ped']);
  assert.strictEqual(S.exits.map(x => x.ly).join(''), 'AAABBBBBBBCCCCCCC');
  // the generator starts from the loops of T.LOOPS that open at home
  assert.strictEqual(S.pool.length, 7); S.pool.forEach(l => { assert.ok(T.LOOPS.indexOf(l) >= 0); assert.strictEqual(l[0], 1); });
  S.exits.forEach(x => {
    assert.ok(x.items.length >= 1, x.id + ' tem lugar em algum loop');
    assert.strictEqual(new Set(x.items.map(it => it.labs.join(' '))).size, x.items.length, x.id + ' sem repetidos');
    assert.ok(by[x.near] && x.near !== x.id && (by[x.near].ly === 'C') === (x.ly === 'C'), x.id + ' tem vizinha nas mesmas camadas');
    assert.ok(x.n && x.s && x.o && x.h && x.feel && ['root','note','bass'].indexOf(x.why) >= 0, x.id);
    x.items.forEach(it => {
      assert.ok(S.pool.indexOf(it.lp) >= 0); assert.strictEqual(it.x, x.id);
      assert.strictEqual(it.labs[0], '1', 'a casa abre o loop'); assert.deepStrictEqual(it.bars[0], [{ d:1, q:'M' }]);
      assert.ok(it.bar >= 1 && it.bar <= 3 && it.out[0] === it.bar && it.out.every(j => j >= 1 && j <= 3));
      it.bars.forEach((b, j) => {
        if (it.out.indexOf(j) >= 0){ assert.notStrictEqual(it.labs[j], String(it.lp[j])); return; }
        assert.deepStrictEqual(b, [{ d: it.lp[j], q: T.TQ[it.lp[j] - 1] }]); assert.strictEqual(it.labs[j], String(it.lp[j]));
      });
      // layers A and B change one bar; two of the advanced exits take two
      assert.strictEqual(it.out.length, x.id === 's2' || x.id === 'ped' ? 2 : 1);
    });
  });
  // the typical place of each exit, as heard in the lesson
  const pv = it => it.lp[(it.bar + 3) % 4], nx = it => it.lp[(it.bar + 1) % 4], at = it => it.lp[it.bar];
  by['2m'].items.forEach(it => assert.strictEqual(at(it), 4, '2 menor no lugar do 4'));
  by.III.items.forEach(it => assert.strictEqual(nx(it), 6, '3 maior antes do 6'));
  by.bVII.items.forEach(it => assert.ok([1, 4].indexOf(nx(it)) >= 0, 'b7 maior antes do 1 ou do 4'));
  by.iv.items.forEach(it => assert.strictEqual(pv(it), 4, '4 menor depois do 4'));
  by.II.items.forEach(it => { assert.strictEqual(nx(it), 5, '2 maior antes do 5'); assert.notStrictEqual(pv(it), 5); });
  by.v.items.forEach(it => assert.strictEqual(at(it), 5, '5 menor no lugar do 5'));
  ['1t','bIII','s4','dec'].forEach(id => by[id].items.forEach(it => assert.strictEqual(nx(it), 4, id + ' antes do 4')));
  by.s6.items.forEach(it => assert.strictEqual(nx(it), 6, '2-5 para o 6 antes do 6'));
  by.s2.items.forEach(it => { assert.strictEqual(it.lp[it.bar + 1], 4); assert.strictEqual(it.labs[it.bar + 1], '2m'); });
  by.l7.items.forEach(it => assert.strictEqual(at(it), 6, 'a linha de sétimas é sobre o 6'));
  by.dim.items.forEach(it => assert.strictEqual(nx(it), it.labs[it.bar] === '#5°' ? 6 : 5, 'diminuto meio tom abaixo do acorde seguinte'));
  assert.deepStrictEqual(Array.from(new Set(by.dim.items.map(it => it.labs[it.bar]))), ['#5°','#4°']);
  by.ped.items.forEach(it => { assert.deepStrictEqual(it.out, [1, 2]); assert.ok(it.lp[1] !== 1 && it.lp[2] !== 1); });
  // exits that lean to the flat side keep the dominant in another bar, so the key stays clear
  ['bVII','v','bIII','s4','s2'].forEach(id => by[id].items.forEach(it => assert.ok(it.lp.some((d, j) => d === 5 && it.out.indexOf(j) < 0), id + ' deixa um 5 no loop')));
  assert.deepStrictEqual(by.II.items.map(it => it.labs.join(' ')), ['1 6 2M 5','1 2M 5 4','1 4 2M 5']);
  assert.deepStrictEqual(by.iv.items.map(it => it.labs.join(' ')), ['1 6 4 4m','1 4 4m 5','1 5 4 4m']);
  assert.deepStrictEqual(by.III.items.map(it => it.labs.join(' ')), ['1 3M 6 4','1 3M 6 5']);
  assert.deepStrictEqual(by.v.items.map(it => it.labs.join(' ')), ['1 5m 4 5']);
  assert.deepStrictEqual(by.ped.items[2].labs, ['1','4/1','5/1','4']);
  assert.strictEqual(S.all.length, S.exits.reduce((s, x) => s + x.items.length, 0));
  assert.deepStrictEqual(S.withBass.map(x => x.id), ['2m','3m','II','bVII','bVI','bIII','III'], 'no baixo, só saídas com a fundamental fora do quadrado');
  // four options: the answer, its neighbour and two more of the same layers, in the order of the catalogue
  const ids = S.exits.map(x => x.id);
  S.exits.forEach(x => { for (let i = 0; i < 20; i++){ const set = S.exits.filter(y => (y.ly === 'C') === (x.ly === 'C')), c = S.choices(x.id, set).map(y => y.id);
    assert.strictEqual(new Set(c).size, 4); assert.ok(c.indexOf(x.id) >= 0 && c.indexOf(x.near) >= 0); assert.ok(c.every(id => (by[id].ly === 'C') === (x.ly === 'C')));
    assert.deepStrictEqual(c, c.slice().sort((a, b) => ids.indexOf(a) - ids.indexOf(b))); } });
  // the generator does not ask the same exit twice in a row
  const AB = S.exits.filter(x => x.ly !== 'C'); let prev = '';
  for (let i = 0; i < 200; i++){ const it = S.gen(AB); assert.ok(it.x !== prev && by[it.x].ly !== 'C' && by[it.x].items.indexOf(it) >= 0); prev = it.x; }
  assert.deepStrictEqual(S.pure([1,5,6,4]), { lp:[1,5,6,4], x:null, bar:-1, out:[], bars:[[{ d:1, q:'M' }],[{ d:5, q:'M' }],[{ d:6, q:'m' }],[{ d:4, q:'M' }]], labs:['1','5','6','4'] });
});
t('saídas: toda saída tem nota fora do quadrado ou baixo fora da fundamental, nos 12 tons', () => {
  const S = QD.mods.saidas, IN = { root:false, note:false, bass:false };
  T.KEYS.forEach(k => {
    const four = new Set(T.SQ.map(d => T.deg(k, d).pc)), key = new Set();
    T.SQ.forEach(d => A.voice(T.deg(k, d).pc, T.TQ[d - 1]).forEach(m => key.add(m % 12)));
    assert.strictEqual(key.size, 7, 'as notas dos quatro acordes do quadrado são as sete do tom');
    // what takes a bar out of the square: a root that is not one of its four notes, a note outside its chords, or a bass that is not on the root
    const why = evs => {
      const ch = evs.filter(e => e.q), tones = []; ch.forEach(e => A.voice(e.pc, e.q).forEach(m => tones.push(m % 12))); evs.forEach(e => { if (e.one != null) tones.push(e.one % 12); });
      return { root: ch.some(e => !four.has(e.pc)), note: tones.some(pc => !key.has(pc)), bass: ch.some(e => e.b != null && e.b !== e.pc) };
    };
    S.all.forEach(it => it.bars.forEach((b, j) => {
      const w = why(S.evs(k, b, 0)), tag = k.id + ', ' + it.labs.join(' ') + ', compasso ' + (j + 1);
      if (it.out.indexOf(j) < 0){ assert.deepStrictEqual(w, IN, tag + ' fica no quadrado'); return; }
      assert.ok(w.root || w.note || w.bass, tag + ' sai do quadrado');
      if (j === it.bar) assert.ok(w[S.by[it.x].why], tag + ' sai por ' + S.by[it.x].why);
    }));
    // a loop with no exit never leaves, and neither does the rest at home
    S.pool.forEach(lp => S.pure(lp).bars.forEach(b => assert.deepStrictEqual(why(S.evs(k, b, 0)), IN)));
    S.all.forEach(it => { const sp = S.spec(k, it), end = sp.chords[sp.chords.length - 1]; assert.deepStrictEqual(why([end]), IN); assert.strictEqual(end.pc, k.pc); assert.strictEqual(end.at, 32); });
  });
});
t('saídas: nomes dos acordes nos 12 tons, com grafia correta', () => {
  const S = QD.mods.saidas, by = S.by;
  const nm = (k, it) => it.out.map(j => S.names(k, it)[j]).join(' | '), first = (k, id) => nm(k, by[id].items[0]);
  // 2m, 3m, baixo na terça, 2 maior, b7, 5 menor, 4 menor, b6, b3, 3 maior
  const AB = { C:'Rém Mim Dó/Mi Ré Sib Solm Fám Láb Mib Mi', E:'Fá#m Sol#m Mi/Sol# Fá# Ré Sim Lám Dó Sol Sol#', F:'Solm Lám Fá/Lá Sol Mib Dóm Sibm Réb Láb Lá',
    G:'Lám Sim Sol/Si Lá Fá Rém Dóm Mib Sib Si', D:'Mim Fá#m Ré/Fá# Mi Dó Lám Solm Sib Fá Fá#', A:'Sim Dó#m Lá/Dó# Si Sol Mim Rém Fá Dó Dó#',
    B:'Dó#m Ré#m Si/Ré# Dó# Lá Fá#m Mim Sol Ré Ré#', Bb:'Dóm Rém Sib/Ré Dó Láb Fám Mibm Solb Réb Ré', Eb:'Fám Solm Mib/Sol Fá Réb Sibm Lábm Dób Solb Sol',
    Ab:'Sibm Dóm Láb/Dó Sib Solb Mibm Rébm Fáb Dób Dó', Db:'Mibm Fám Réb/Fá Mib Dób Lábm Solbm Sibb Fáb Fá', 'F#':'Sol#m Lá#m Fá#/Lá# Sol# Mi Dó#m Sim Ré Lá Lá#' };
  // 2-5 para o 4, para o 6 e para o 2 (com o 2 menor que chega), diminuto antes do 6 e antes do 5, cadência deceptiva
  const CC = { C:'Solm7 Dó7 · Sim7(b5) Mi7 · Mim7(b5) Lá7 | Rém · Sol#°7 · Fá#°7 · Mi7', E:'Sim7 Mi7 · Ré#m7(b5) Sol#7 · Sol#m7(b5) Dó#7 | Fá#m · Si#°7 · Lá#°7 · Sol#7',
    F:'Dóm7 Fá7 · Mim7(b5) Lá7 · Lám7(b5) Ré7 | Solm · Dó#°7 · Si°7 · Lá7', G:'Rém7 Sol7 · Fá#m7(b5) Si7 · Sim7(b5) Mi7 | Lám · Ré#°7 · Dó#°7 · Si7',
    D:'Lám7 Ré7 · Dó#m7(b5) Fá#7 · Fá#m7(b5) Si7 | Mim · Lá#°7 · Sol#°7 · Fá#7', A:'Mim7 Lá7 · Sol#m7(b5) Dó#7 · Dó#m7(b5) Fá#7 | Sim · Mi#°7 · Ré#°7 · Dó#7',
    B:'Fá#m7 Si7 · Lá#m7(b5) Ré#7 · Ré#m7(b5) Sol#7 | Dó#m · Fá##°7 · Mi#°7 · Ré#7', Bb:'Fám7 Sib7 · Lám7(b5) Ré7 · Rém7(b5) Sol7 | Dóm · Fá#°7 · Mi°7 · Ré7',
    Eb:'Sibm7 Mib7 · Rém7(b5) Sol7 · Solm7(b5) Dó7 | Fám · Si°7 · Lá°7 · Sol7', Ab:'Mibm7 Láb7 · Solm7(b5) Dó7 · Dóm7(b5) Fá7 | Sibm · Mi°7 · Ré°7 · Dó7',
    Db:'Lábm7 Réb7 · Dóm7(b5) Fá7 · Fám7(b5) Sib7 | Mibm · Lá°7 · Sol°7 · Fá7', 'F#':'Dó#m7 Fá#7 · Mi#m7(b5) Lá#7 · Lá#m7(b5) Ré#7 | Sol#m · Dó##°7 · Si#°7 · Lá#7' };
  const lines = { C:'Lám: Lá, Sol#, Sol, Fá#', E:'Dó#m: Dó#, Si#, Si, Lá#', Db:'Sibm: Sib, Lá, Láb, Sol', 'F#':'Ré#m: Ré#, Dó##, Dó#, Si#' };
  T.KEYS.forEach(k => {
    assert.strictEqual(['2m','3m','1t','II','bVII','v','iv','bVI','bIII','III'].map(id => first(k, id)).join(' '), AB[k.id], k.id);
    const d4 = by.dim.items.find(it => it.labs.indexOf('#4°') >= 0);
    assert.strictEqual([first(k, 's4'), first(k, 's6'), first(k, 's2'), first(k, 'dim'), nm(k, d4), first(k, 'dec')].join(' · '), CC[k.id], k.id);
    // every place of an exit gives the same chord, and the roots keep the letter of their degree
    S.exits.filter(x => !x.rules).forEach(x => assert.strictEqual(new Set(x.items.map(it => S.names(k, it)[it.bar])).size, 1, x.id));
    const let7 = d => T.LET[(k.L + d - 1) % 7];
    [['2m',2],['3m',3],['II',2],['bVII',7],['v',5],['iv',4],['bVI',6],['bIII',3],['III',3],['dec',3]].forEach(([id, d]) => assert.ok(first(k, id).indexOf(let7(d)) === 0, k.id + ' ' + id));
    assert.strictEqual(first(k, 'ped'), S.names(k, by.ped.items[0]).slice(1, 3).join(' | ')); assert.ok(first(k, 'ped').split(' | ').every(n => n.endsWith('/' + k.n)));
    if (lines[k.id]) assert.strictEqual(S.eg(k, by.l7), lines[k.id]);
  });
  const C = T.KBY.C;
  assert.deepStrictEqual(S.names(C, by.bVII.items[0]), ['Dó','Sol','Sib','Fá']); assert.deepStrictEqual(S.names(C, by.s2.items[1]), ['Dó','Mim7(b5) Lá7','Rém','Sol']);
  assert.strictEqual(first(C, 'ped'), 'Sol/Dó | Lám/Dó'); assert.strictEqual(S.eg(C, by.dim), 'Sol#°7 ou Fá#°7'); assert.strictEqual(S.eg(C, by.s2), 'Mim7(b5) Lá7, Rém'); assert.strictEqual(S.eg(C, by['1t']), 'Dó/Mi');
  // labels on the slots are the same in every key
  assert.deepStrictEqual(S.exits.map(x => x.items[0].labs[x.items[0].bar]), ['2m','3m','1/3','2M','b7','5m','4m','b6','b3','3M','2-5','2-5','2-5','#5°','3(7)','linha','5/1']);
});
t('saídas: base em duas voltas, comparação, loop para tocar junto e braço', () => {
  const S = QD.mods.saidas, by = S.by, C = T.KBY.C, it = by.bVII.items[0];
  assert.deepStrictEqual(it.labs, ['1','5','b7','4']);
  const sp = S.spec(C, it);
  assert.strictEqual(sp.beats, 36); assert.strictEqual(sp.bass, 1); assert.strictEqual(sp.bpm, 88); assert.ok(sp.drums && sp.count && !sp.loop);
  assert.deepStrictEqual(sp.chords.map(c => c.pc), [0,7,10,5, 0,7,10,5, 0]); assert.deepStrictEqual(sp.chords.map(c => c.at), [0,4,8,12,16,20,24,28,32]);
  assert.ok(sp.chords.every(c => c.q === 'M' && c.dur === 4 && c.b == null));
  // comparing: the first turn stays in the square, the second one leaves
  const cmp = S.spec(C, it, { cmp:true });
  assert.deepStrictEqual(cmp.chords.map(c => c.pc), [0,7,9,5, 0,7,10,5, 0]); assert.strictEqual(cmp.chords[2].q, 'm'); assert.strictEqual(cmp.beats, 36);
  const lp = S.spec(C, it, { loop:true, bass:false });
  assert.strictEqual(lp.beats, 16); assert.ok(lp.loop); assert.strictEqual(lp.bass, 0); assert.strictEqual(lp.bpm, 84); assert.deepStrictEqual(lp.chords.map(c => c.pc), [0,7,10,5]);
  // inversion and pedal: the chord stays and the bass goes somewhere else
  assert.deepStrictEqual(by['1t'].items[0].labs, ['1','5','1/3','4']);
  assert.deepStrictEqual(S.evs(T.KBY.E, by['1t'].items[0].bars[2], 8), [{ at:8, dur:4, pc:4, q:'M', d:1, b:8 }]);
  assert.deepStrictEqual(S.spec(C, by.ped.items[2], { loop:true }).chords.map(c => [c.pc, c.b == null ? -1 : c.b]), [[0,-1],[5,0],[7,0],[5,-1]]);
  // the two chords of a secondary 2-5 share the bar
  assert.deepStrictEqual(by.s2.items[1].labs, ['1','2-5','2m','5']);
  assert.deepStrictEqual(S.spec(C, by.s2.items[1], { loop:true }).chords.map(c => [c.at, c.dur, c.pc, c.q]), [[0,4,0,'M'],[4,2,4,'h7'],[6,2,9,'7'],[8,4,2,'m'],[12,4,7,'M']]);
  assert.deepStrictEqual(S.evs(C, by.s4.items[0].bars[2], 0).map(c => [c.pc, c.q]), [[7,'m7'],[0,'7']]);
  assert.deepStrictEqual(S.evs(C, by.dim.items[0].bars[1], 0).map(c => [c.pc, c.q]), [[8,'d7']]); assert.deepStrictEqual(S.evs(C, by.dec.items[0].bars[2], 0).map(c => [c.pc, c.q]), [[4,'7']]);
  // line of sevenths: the 6 stays and a voice above it goes down by half steps, one note a beat
  const l7 = S.evs(C, by.l7.items[0].bars[2], 8);
  assert.deepStrictEqual(l7[0], { at:8, dur:4, pc:9, q:'m', d:6 }); assert.deepStrictEqual(l7.slice(1).map(e => [e.at, e.dur, e.one]), [[8,1,69],[9,1,68],[10,1,67],[11,1,66]]);
  T.KEYS.forEach(k => { const top = S.evs(k, by.l7.items[0].bars[2], 0)[1].one; assert.ok(top >= 67 && top <= 78 && top % 12 === T.deg(k, 6).pc); });
  // on the neck: the outside root next to the T, inside the window that is drawn
  T.KEYS.forEach(k => {
    const ps = T.shape(k, 'TA'), lo = T.shapeLo(ps);
    S.withBass.forEach(x => {
      const p = S.spot(k, x.c);
      assert.strictEqual((T.STR[p.si].m + p.f) % 12, p.nt.pc, k.id + ' ' + x.id); assert.strictEqual(p.nt.n, S.names(k, x.items[0])[x.items[0].bar].replace(/m$/, ''));
      assert.ok(p.f >= lo && p.f <= lo + 7 && p.si <= 1, 'cabe na janela do desenho'); assert.ok(!ps.some(q => q.si === p.si && q.f === p.f), 'não cai em cima de uma nota do quadrado');
    });
  });
  const tx = (k, id) => { const p = S.spot(k, by[id].c); return p.l + ' ' + p.nt.n + ' ' + p.si + ':' + p.f + ' ' + p.txt; };
  assert.strictEqual(tx(C, '2m'), '2 Ré 1:5 duas casas à frente do 1, na corda Lá'); assert.strictEqual(tx(C, 'II'), tx(C, '2m'));
  assert.strictEqual(tx(C, 'III'), '3 Mi 0:0 uma casa atrás do 4, na corda Mi');
  assert.strictEqual(tx(C, 'bIII'), 'b3 Mib 1:6 três casas à frente do 1, na corda Lá');
  assert.strictEqual(tx(C, 'bVI'), 'b6 Láb 0:4 uma casa à frente do 5, na corda Mi');
  assert.strictEqual(tx(C, 'bVII'), 'b7 Sib 0:6 uma casa à frente do 6, na corda Mi');
  // in Si the T sits by the nut: no room behind the 4, so the 3 goes up the Lá string
  assert.strictEqual(tx(T.KBY.B, '3m'), '3 Ré# 1:6 quatro casas à frente do 1, na corda Lá');
});
t('saídas: níveis, critério de avanço e linhas do painel', () => {
  reset();
  const S = QD.mods.saidas;
  assert.deepStrictEqual(S.levels.map(l => l[0]), ['1','2','3','4']); assert.strictEqual(S.rec(), 0); assert.strictEqual(S.cur(), 0); assert.strictEqual(S.rows(), '');
  assert.strictEqual(S.status(), 'Nível 1: Dentro ou fora');
  // the guided session asks three a day: three right answers on each of two days pass the level
  assert.strictEqual(QD.plans.sem.find(b => b[0] === 'saidas')[2], 3);
  const day = 86400000, now = Date.now();
  BS.commit(d => { for (let i = 0; i < 3; i++) d.quad.log.push([now - 1000 - i, 'x:1:' + ['in','bVII','2m'][i], 1, 900, i ? 'out' : 'in']); });
  assert.strictEqual(S.rec(), 0, 'um dia só não passa');
  BS.commit(d => { for (let i = 0; i < 3; i++) d.quad.log.push([now - day - i, 'x:1:' + ['in','iv','1t'][i], 1, 900, i ? 'out' : 'in']); });
  assert.strictEqual(S.rec(), 1, 'três certas em dois dias passam o nível');
  assert.strictEqual(S.status(), 'Nível 2: Em que compasso');
  D.setPf({ xl: 3 }); assert.strictEqual(S.cur(), 3); assert.strictEqual(S.status(), 'Nível 4: Saídas avançadas'); D.setPf({ xl: null }); assert.strictEqual(S.cur(), 1);
  BS.commit(d => { d.quad.log.push([now - 90, 'x:2:iv', 1, 900, '4'], [now - 80, 'x:2:iv', 0, 900, '2'], [now - 70, 'x:1:2m', 0, 900, 'in'], [now - 60, 'x:3:bVI', 0, 900, 'iv'], [now - 50, 'x:1:in', 0, 900, 'out'], [now - 40, 'x:1:2m', 0, 900, 'in']); });
  assert.strictEqual(S.rec(), 0, 'com erros no dia, o nível deixa de contar como passado');
  const rows = S.rows().split('</tr>').filter(Boolean).map(r => r.replace(/<\/t[dh]>/g, '|').replace(/<[^>]+>/g, ''));
  assert.deepStrictEqual(rows, ['Saídas do quadrado|', 'Dentro ou fora|67% de 9|passa batido: 2 menor|', 'Em que compasso|50% de 2|erra mais: 4 menor|', 'Que saída foi|0% de 1|erra mais: b6 maior|']);
  reset();
  BS.commit(d => { d.quad.log.push([now - 50, 'x:1:in', 0, 900, 'out'], [now - 40, 'x:1:in', 1, 900, 'in']); });
  assert.ok(S.rows().indexOf('acusa saída onde não houve') > 0);
  reset();
});
t('forma: parte A, parte B e a música compasso a compasso', () => {
  const F = QD.mods.forma, S = QD.mods.saidas, pr = F.pairs(), rot = (a, r) => a.slice(r).concat(a.slice(0, r));
  assert.deepStrictEqual(F.forms, ['AAB','AABA']);
  // part A is a loop of T.LOOPS that opens at home; part B is another one, that opens on the 4 or on the 6
  pr.forEach(([a, b]) => {
    assert.ok(S.pool.indexOf(a) >= 0 && a[0] === 1); assert.ok(T.LOOPS.indexOf(b) >= 0 && (b[0] === 4 || b[0] === 6));
    for (let r = 0; r < 4; r++) assert.notDeepStrictEqual(rot(a, r), b, 'a parte B nunca é o loop da parte A começado em outro compasso');
  });
  assert.strictEqual(new Set(pr.map(p => p.join('|'))).size, pr.length);
  const bs = T.LOOPS.filter(l => l[0] === 4 || l[0] === 6), out = [];
  S.pool.forEach(a => bs.forEach(b => { if (!pr.some(p => p[0] === a && p[1] === b)) out.push(a.join('') + ' ' + b.join('')); }));
  assert.strictEqual(bs.length, 7); assert.strictEqual(pr.length, 44);
  assert.deepStrictEqual(out, ['1564 6415','1564 4156','1645 6451','1645 4516','1654 4165'], 'só ficam de fora os pares em que B é A girado');
  assert.ok(pr.some(p => p.join('|') === '1,5,6,4|4,5,1,6'), 'o exemplo do guia: A: 1 5 6 4 | B: 4 5 1 6');
  assert.strictEqual(new Set(pr.map(p => p[0])).size, 7); assert.strictEqual(new Set(pr.map(p => p[1])).size, 7);
  T.KEYS.forEach(k => pr.forEach(([a, b]) => F.forms.forEach(form => {
    const sg = F.gen({ k, form, a, b }), tl = F.line(sg);
    assert.strictEqual(sg.k, k); assert.strictEqual(sg.form, form); assert.deepStrictEqual(sg.secs, form.split('')); assert.strictEqual(sg.bpm, 88); assert.deepStrictEqual(sg.heard, {}); assert.strictEqual(sg.pos, 0);
    // the parts come in the item format of the exits module
    assert.deepStrictEqual(sg.A, S.pure(a)); assert.deepStrictEqual(sg.B, S.pure(b)); assert.strictEqual(sg.A.lp, a); assert.strictEqual(sg.B.lp, b);
    assert.strictEqual(tl.length, 4 * form.length);
    tl.forEach((x, p) => { const s = Math.floor(p / 4), i = p % 4, pt = form[s], d = (pt === 'A' ? a : b)[i]; assert.deepStrictEqual(x, { p, s, part: pt, i, d, l: String(d), key: pt + i }); });
    // the form in degrees, as it is shown and as it goes to the log
    assert.strictEqual(F.cifra(sg), 'A: ' + a.join(' ') + ' | B: ' + b.join(' ')); assert.strictEqual(F.tag(sg), form + ' ' + a.join('') + '|' + b.join(''));
  })));
  const eg = F.gen({ k: T.KBY.C, form:'AABA', a:[1,5,6,4], b:[4,5,1,6] });
  assert.strictEqual(F.cifra(eg), 'A: 1 5 6 4 | B: 4 5 1 6'); assert.strictEqual(F.tag(eg), 'AABA 1564|4516');
  assert.strictEqual(F.line(eg).map(x => x.d).join(''), '1564156445161564'); assert.strictEqual(F.line(eg).map(x => x.part).join(''), 'AAAAAAAABBBBAAAA');
  // random songs: a pair of the list, never the same key or the same pair twice in a row, both forms and both openings of part B
  let pk = '', pp = ''; const fs2 = new Set(), bo = new Set();
  for (let i = 0; i < 400; i++){
    const sg = F.gen(), id = sg.A.lp.join('') + sg.B.lp.join('');
    assert.ok(pr.some(p => p[0] === sg.A.lp && p[1] === sg.B.lp) && T.KEYS.indexOf(sg.k) >= 0); assert.ok(sg.k.id !== pk && id !== pp);
    pk = sg.k.id; pp = id; fs2.add(sg.form); bo.add(sg.B.lp[0]);
  }
  assert.strictEqual(fs2.size, 2); assert.strictEqual(bo.size, 2);
  // a part may carry an exit of the exits module: its labels and its chords go into the song
  const it = S.by.bVII.items[0], ex = F.gen({ k: T.KBY.C, form:'AAB', a: it });
  assert.strictEqual(ex.A, it); assert.ok(pr.some(p => p[0] === it.lp && p[1] === ex.B.lp)); assert.strictEqual(F.cifra(ex).indexOf('A: 1 5 b7 4 | B: '), 0);
  assert.deepStrictEqual(F.spec(ex).chords.slice(0, 8).map(c => c.pc), [0,7,10,5, 0,7,10,5]);
});
t('forma: áudio da música inteira, de um trecho e da base em loop', () => {
  const F = QD.mods.forma, sg = F.gen({ k: T.KBY.C, form:'AABA', a:[1,5,6,4], b:[4,5,1,6] });
  // the whole song once, after the count-in, and a bar of rest at home that is not part of the form
  const sp = F.spec(sg, { end:true });
  assert.strictEqual(sp.beats, 68); assert.strictEqual(sp.bpm, 88); assert.strictEqual(sp.bass, 1); assert.strictEqual(sp.times, 1); assert.ok(sp.drums && sp.count && !sp.loop);
  assert.deepStrictEqual(sp.chords.map(c => c.pc), [0,7,9,5, 0,7,9,5, 5,7,0,9, 0,7,9,5, 0]);
  assert.strictEqual(sp.chords.map(c => c.q).join(''), 'MMmMMMmMMMMmMMmMM');
  assert.deepStrictEqual(sp.chords.map(c => c.n), [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,-1]);
  sp.chords.forEach((c, j) => { assert.strictEqual(c.at, 4 * j); assert.strictEqual(c.dur, 4); assert.ok(c.b == null); });
  assert.strictEqual(F.spec(sg).beats, 64); assert.strictEqual(F.spec(sg).chords.length, 16);
  // a stretch: from the bar where the music stopped last up to the next stop
  const seg = F.spec(sg, { from: 8, to: 12 });
  assert.strictEqual(seg.beats, 16); assert.ok(seg.count && !seg.loop); assert.deepStrictEqual(seg.chords.map(c => [c.at, c.n, c.pc]), [[0,8,5],[4,9,7],[8,10,0],[12,11,9]]);
  // the change, heard after the answer: one bar before the stop and two from it on, without the count-in
  const tr = F.spec(sg, { from: 7, to: 10, count:false });
  assert.strictEqual(tr.count, false); assert.deepStrictEqual(tr.chords.map(c => [c.n, c.d]), [[7,4],[8,4],[9,5]]);
  // playing along: the form goes round, without the bass and without the rest
  const lp = F.spec(F.gen({ k: T.KBY.E, form:'AAB', a:[1,4,1,5], b:[6,5,4,5] }), { loop:true, bass:false });
  assert.strictEqual(lp.beats, 48); assert.ok(lp.loop); assert.strictEqual(lp.bass, 0); assert.deepStrictEqual(lp.chords.map(c => c.d), [1,4,1,5, 1,4,1,5, 6,5,4,5]); assert.ok(lp.chords.every(c => c.n >= 0));
  // in every key the chords are the ones of the square, each with the quality of its degree
  const degs = [1,6,4,5, 1,6,4,5, 4,1,5,6];
  T.KEYS.forEach(k => F.spec(F.gen({ k, form:'AAB', a:[1,6,4,5], b:[4,1,5,6] })).chords.forEach((c, j) => { assert.strictEqual(c.pc, T.deg(k, degs[j]).pc); assert.strictEqual(c.q, T.TQ[degs[j] - 1]); assert.strictEqual(c.d, degs[j]); }));
  assert.strictEqual(F.spec(F.gen({ bpm: 96 })).bpm, 96);
});
t('forma: a previsão nunca pergunta um compasso que ainda não foi ouvido', () => {
  const F = QD.mods.forma, ALL = ['A0','A1','A2','A3','B0','B1','B2','B3'], set = l => { const o = {}; l.forEach(x => { o[x] = 1; }); return o; };
  const cases = [[], ALL.slice(0, 4), ALL.slice(4), ALL, ['A0','B0'], ['A3','B1','B2']];
  F.pairs().forEach(([a, b]) => F.forms.forEach(form => {
    const sg = F.gen({ form, a, b }), tl = F.line(sg), n = tl.length;
    cases.forEach(c => { for (let from = 0; from < n; from++){
      const heard = set(c), got = F.stops(sg, from, heard);
      assert.deepStrictEqual(heard, set(c), 'a lista do que foi ouvido não é alterada');
      // a stop is fair when the bar that comes next has sounded: in an earlier playback, or between the start and the stop
      const fair = p => c.indexOf(tl[p].key) >= 0 || tl.slice(from, p).some(x => x.key === tl[p].key);
      for (let p = 0; p < n; p++) assert.strictEqual(got.indexOf(p) >= 0, p > from && fair(p), form + ' [' + c.join(' ') + '] de ' + from + ' até ' + p);
    } });
    // first listening, from the top: the repeat of part A and, in AABA, its return. Never a bar of part B.
    assert.deepStrictEqual(F.stops(sg, 0, {}), form === 'AAB' ? [4,5,6,7] : [4,5,6,7,12,13,14,15]);
    assert.deepStrictEqual(F.stops(sg, 0), F.stops(sg, 0, {}));
    // the entry of part B waits until part B has been heard
    assert.ok(F.stops(sg, 0, set(ALL.slice(0, 4))).every(p => tl[p].part === 'A')); assert.ok(F.stops(sg, 0, set(['B0'])).indexOf(8) >= 0);
    // with the whole song heard, every bar after the first may be asked
    assert.deepStrictEqual(F.stops(sg, 0, set(ALL)), tl.slice(1).map(x => x.p));
    assert.deepStrictEqual(F.stops(sg, n - 1, set(ALL)), [], 'depois do último compasso não há o que perguntar');
    assert.strictEqual(F.kind(tl, 4), 'AA'); assert.strictEqual(F.kind(tl, 8), 'AB'); if (form === 'AABA') assert.strictEqual(F.kind(tl, 12), 'BA');
    [1,2,3,5,7,9,11].forEach(p => assert.strictEqual(F.kind(tl, p), 'in'));
  }));
  // a round as on screen: each stop is chosen from what has been heard, the music plays up to it and the next stretch goes on from there
  let asked = 0, edge = 0, chg = 0;
  for (let r = 0; r < 600; r++){
    const sg = F.gen(), tl = F.line(sg); if (r % 2) ALL.forEach(x => { sg.heard[x] = 1; });   // half of the songs were heard whole in the dictation
    for (let q = 0; q < 6; q++){
      const before = sg.pos, p = F.stop(sg), from = sg.pos;
      assert.ok(from === before || from === 0); assert.ok(p > from && p < tl.length);
      if (!(r % 2) && !q) assert.ok(tl[p].part === 'A' && p >= 4, 'sem ter ouvido a música, só a repetição e a volta da parte A');
      for (let j = from; j < p; j++) sg.heard[tl[j].key] = 1;
      assert.ok(sg.heard[tl[p].key], 'o compasso perguntado já soou');
      if (r % 2 && !from){ asked++; if (!tl[p].i) edge++; if (F.kind(tl, p) === 'AB' || F.kind(tl, p) === 'BA') chg++; }
      sg.pos = p;
    }
  }
  // most stops come where a part ends, and the real changes (A to B, B to A) more often than the repeat of part A
  assert.ok(asked >= 300 && edge > asked * 0.65 && chg > edge - chg, [asked, edge, chg].join(' '));
});
t('forma: passos da rodada, com a memória depois de outras perguntas', () => {
  const F = QD.mods.forma, txt = n => F.plan(n).map(x => x.t + x.s).join(' ');
  assert.deepStrictEqual([0, 1, 2, 3, 4, 5].map(txt), ['', 'd1', 'd1 p1', 'd1 p1 m1', 'd1 p1 p1 m1', 'd1 p1 p1 p1 m1']);
  assert.strictEqual(txt(6), 'd1 p1 d2 p2 m1 m2'); assert.strictEqual(txt(8), 'd1 p1 p1 d2 p2 p2 m1 m2'); assert.strictEqual(txt(10), 'd1 p1 p1 d2 p2 m1 d3 p3 m2 m3');
  for (let n = 3; n <= 40; n++){
    const pl = F.plan(n), songs = Array.from(new Set(pl.map(x => x.s)));
    assert.strictEqual(pl.length, n); assert.deepStrictEqual(songs, songs.map((s, i) => i + 1));
    songs.forEach(s => {
      // each song: the dictation, one to three predictions and the memory
      assert.ok(/^dp{1,3}m$/.test(pl.filter(x => x.s === s).map(x => x.t).join('')), n + ', música ' + s);
      const iM = pl.findIndex(x => x.s === s && x.t === 'm'), mid = pl.slice(pl.findIndex(x => x.s === s && x.t === 'd') + 1, iM);
      assert.ok(mid.length >= 1, 'a memória vem depois de outras perguntas');
      // with another song after it, that one is heard before this one is written again
      if (s < songs.length) assert.ok(mid.some(x => x.s === s + 1 && x.t === 'd') && mid.some(x => x.s === s + 1 && x.t === 'p'), n + ', música ' + s);
    });
  }
  // the guided session asks three: one whole song. A free round has two songs.
  assert.strictEqual(QD.plans.sem.find(b => b[0] === 'forma')[2], 3); assert.strictEqual(QD.plans.com.find(b => b[0] === 'forma')[2], 1);
  assert.strictEqual(txt(F.free.sem), 'd1 p1 p1 d2 p2 p2 m1 m2'); assert.strictEqual(F.free.com, 2);
});
t('forma: a forma vai junto no registro da avaliação; linhas do painel e resumo', () => {
  reset();
  const F = QD.mods.forma;
  assert.strictEqual(F.rows(), ''); assert.strictEqual(F.status(), 'Uma música, três passos: ditado, previsão e memória');
  // with the bass, the one-tap rating keeps what was played after the rating
  D.rate('fB:AABA', 3, 'AABA 1564|4516');
  assert.deepStrictEqual(D.get().log[0].slice(1), ['fB:AABA', 1, 0, 'r3 AABA 1564|4516']); assert.deepStrictEqual([D.get().st['fB:AABA'].r, D.get().st['fB:AABA'].n], [3, 1]);
  D.rate('fB:AABA', 1, 'AABA 1645|6545'); assert.deepStrictEqual(D.get().log[1].slice(1), ['fB:AABA', 0, 0, 'r1 AABA 1645|6545']); assert.strictEqual(D.get().st['fB:AABA'].n, 2);
  D.rate('dB:C', 2); assert.strictEqual(D.get().log[2][4], 'r2', 'sem nota, a avaliação continua como era');
  assert.strictEqual(F.rows(), '', 'a avaliação no baixo não entra na tabela de ouvido');
  const now = Date.now();
  BS.commit(d => { d.quad.log.push([now - 90, 'f:d:AABA', 1, 900, 'AABA 1564|4516 1564|4516'], [now - 80, 'f:d:AAB', 0, 900, 'AAB 1645|6545 1645|6445'], [now - 70, 'f:p:AB', 0, 900, 'AAB 1645|6545 9:1'],
    [now - 60, 'f:p:AB', 0, 900, 'AABA 1564|4516 9:1'], [now - 50, 'f:p:AA', 1, 900, 'AABA 1564|4516 5:1'], [now - 40, 'f:p:in', 0, 900, 'AABA 1564|4516 11:5'], [now - 30, 'f:m:AABA', 1, 900, 'AABA 1564|4516 1564|4516']); });
  const rows = F.rows().split('</tr>').filter(Boolean).map(r => r.replace(/<\/t[dh]>/g, '|').replace(/<[^>]+>/g, ''));
  assert.deepStrictEqual(rows, ['Forma e previsão|', 'Ditado da forma|50% de 2|erra mais: forma AAB|', 'Previsão|25% de 4|erra mais: a entrada da parte B|', 'Memória da forma|100% de 1||']);
  assert.strictEqual(F.status(), 'Ditado 50% · previsão 25% · memória 100%');
  reset();
  BS.commit(d => { d.quad.log.push([now - 20, 'f:p:BA', 0, 900, 'AABA 1564|4516 13:4'], [now - 10, 'f:p:AA', 0, 900, 'AABA 1564|4516 5:5'], [now - 5, 'f:p:BA', 0, 900, 'AABA 1564|4516 13:5']); });
  assert.ok(F.rows().indexOf('erra mais: a volta da parte A') > 0); assert.strictEqual(F.status(), 'Previsão 0%');
  reset();
});
t('dados: caixas, fila e critério de avanço', () => {
  reset();
  D.grade('d:sq:C', true, 3000, '0.7.9.5');
  let it = D.get().it['d:sq:C']; assert.strictEqual(it.b, 1); assert.strictEqual(it.d, D.dayN() + 1);
  D.grade('d:sq:C', true, 3000, 'x', true); assert.strictEqual(D.get().it['d:sq:C'].b, 1, 'keep não mexe na caixa');
  D.grade('d:sq:C', false, 3000, 'x'); it = D.get().it['d:sq:C']; assert.strictEqual(it.b, 0); assert.strictEqual(it.d, D.dayN());
  assert.strictEqual(D.get().log.length, 3);
  assert.deepStrictEqual(D.queue(['d:sq:C','d:sq:E','d:sq:F','d:sq:G','d:sq:D'], 8, 3), ['d:sq:C','d:sq:E','d:sq:F','d:sq:G']);
  D.rate('dB:C', 3); assert.strictEqual(D.get().st['dB:C'].r, 3);
  assert.strictEqual(D.passed('s:2a:', 8), false);
  const day = 86400000, now = Date.now();
  BS.commit(d => { for (let k = 0; k < 2; k++) for (let i = 0; i < 10; i++) d.quad.log.push([now - k * day - i * 1000, 's:2a:5', 1, 900, '5']); });
  assert.strictEqual(D.passed('s:2a:', 8), true); assert.strictEqual(D.passed('s:2b:', 8), false);
  assert.strictEqual(D.acc('s:2a:', 20).p, 1);
});
t('dados: normalização e mescla entre aparelhos', () => {
  assert.deepStrictEqual(QD.norm(null), QD.empty()); assert.deepStrictEqual(QD.norm({ it:'x', log:[1, ['a'], [5, 'id', 1]], ses:[{}], dv:[{ ts:1 }] }).log, [[5, 'id', 1]]);
  const a = QD.norm({ it:{ x:{ b:1, t:10 }, y:{ b:2, t:5 } }, log:[[10, 'x', 1, 0]], ses:[{ ts:10, t:10 }], dv:[{ ts:1, x:'a', t:1 }], pf:{ sl:2, t:3 } });
  const b = QD.norm({ it:{ x:{ b:3, t:20 }, z:{ b:1, t:7 } }, log:[[10, 'x', 1, 0], [20, 'x', 1, 0]], ses:[{ ts:20, t:20 }], dv:[{ ts:1, x:'a', done:true, t:9 }], pf:{ sl:4, t:9 } });
  const m = QD.merge(a, b);
  assert.strictEqual(m.it.x.b, 3); assert.ok(m.it.y && m.it.z); assert.strictEqual(m.log.length, 2); assert.strictEqual(m.ses.length, 2); assert.strictEqual(m.dv[0].done, true); assert.strictEqual(m.pf.sl, 4);
  assert.strictEqual(canon(QD.merge(a, b)), canon(QD.merge(b, a))); assert.strictEqual(canon(QD.merge(a, a)), canon(a)); assert.strictEqual(canon(QD.merge(m, a)), canon(m));
  const r = QD.merge(a, { rz:15 }); assert.ok(!r.it.x && !r.log.length && !r.ses.length, 'zerar num aparelho apaga o que veio antes');
});
t('módulos registrados com os dois modos', () => {
  // course order on the home screen, even though m-menor.js, m-saidas.js and m-forma.js load after m-cores.js
  assert.deepStrictEqual(QD.order, ['decorar','desenhos','sensacoes','menor','saidas','forma','cores']);
  assert.ok(FILES.indexOf('m-menor.js') > FILES.indexOf('m-cores.js') && FILES.indexOf('m-forma.js') === FILES.length - 1 && FILES.indexOf('m-saidas.js') < FILES.indexOf('m-forma.js'));
  // guided sessions keep their size: 28 questions without the bass, 12 tasks with it
  assert.deepStrictEqual(Object.keys(QD.plans).map(p => QD.plans[p].reduce((s, b) => s + b[2], 0)), [28, 12]);
  assert.deepStrictEqual(QD.plans.sem.map(b => b[0]), ['decorar','desenhos','sensacoes','menor','saidas','forma']); assert.deepStrictEqual(QD.plans.com.map(b => b[0]), QD.plans.sem.map(b => b[0]));
  // Sensações keeps ten questions, so a level there still passes with one mistake a day; Forma e previsão gets one whole song
  assert.deepStrictEqual(QD.plans.sem.map(b => b[2]), [5, 4, 10, 3, 3, 3]); assert.deepStrictEqual(QD.plans.com.map(b => b[2]), [3, 3, 1, 2, 2, 1]);
  QD.order.forEach(id => { const m = QD.mods[id]; assert.ok(m.n && m.sub && typeof m.sem === 'function' && typeof m.com === 'function' && typeof m.status === 'function'); });
  Object.keys(QD.plans).forEach(p => QD.plans[p].forEach(b => assert.ok(QD.mods[b[0]] && QD.mods[b[0]][b[1]], b[0])));
});
console.log('\n' + n + ' grupos de teste passaram.');

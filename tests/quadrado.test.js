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
t('músicas reais: todo gabarito tem fonte, tom e acordes que o módulo sabe ler', () => {
  const M = QD.mods.musicas, S = QD.mods.saidas, L = QD.songs;
  assert.ok(Array.isArray(L) && L.length >= 5); assert.strictEqual(new Set(L.map(sg => sg.id)).size, L.length);
  L.forEach(sg => {
    const k = T.KBY[sg.k]; assert.ok(k, sg.id + ' tem tom'); assert.ok(sg.home === 1 || sg.home === 6, sg.id);
    assert.ok(/^[a-z]{3,5}$/.test(sg.id) && sg.t && sg.by && sg.yr > 1900 && /^[\w-]{11}$/.test(sg.yt), sg.id);
    // no song without its sources: the chart and the check against the recording
    assert.ok(sg.src && typeof sg.src.c === 'string' && sg.src.c.length > 10 && typeof sg.src.g === 'string' && sg.src.g.length > 10, sg.id + ' sem fonte registrada');
    assert.ok(Array.isArray(sg.ref) && sg.ref.length >= 1 && sg.ref.every(u => /^https:\/\/[\w.-]+\/\S+$/.test(u)), sg.id + ' sem endereço da cifra');
    assert.ok(sg.src.g.indexOf(M.keyName(sg)) >= 0 || sg.src.g.indexOf('notas de ' + M.keyName(sg)) >= 0, sg.id + ': a conferência com a gravação diz o tom');
    assert.ok(sg.secs.length >= 1 && new Set(sg.secs.map(x => x[0])).size === sg.secs.length);
    sg.secs.forEach(([n, txt]) => txt.split('|').forEach(r => r.trim().split(/\s+/).forEach(tok => assert.ok(M.chord(tok), sg.id + ': acorde ' + tok))));
    const ps = M.parse(sg), four = new Set(T.SQ.map(d => T.deg(k, d).pc)), key = new Set(T.MAJ.map(x => (k.pc + x) % 12));
    assert.deepStrictEqual(ps.map(x => x.n), sg.secs.map(x => x[0]));
    ps.forEach(x => {
      assert.strictEqual(x.out, x.rows.some(r => r.some(c => c.why)));
      x.rows.forEach(r => r.forEach(c => {
        // the same rule as Dentro ou fora: root outside the four notes, a note outside the key or the bass away from the root
        const e = S.evs(k, [c], 0)[0], root = !four.has(e.pc), nt = A.voice(e.pc, e.q).some(m => !key.has(m % 12)), bass = e.b != null && e.b !== e.pc;
        assert.strictEqual(!!c.why, root || nt || bass, sg.id + ' ' + c.l); if (c.why) assert.ok({ root, note: nt, bass }[c.why], sg.id + ' ' + c.l);
        assert.ok(c.d >= 1 && c.d <= 7 && c.l && S.names(k, { bars:[[c]] })[0]);
      }));
    });
    // the home is the 1 of the square or, in a minor song, its 6; every song passes through it
    const hn = M.homeNote(sg); assert.strictEqual(hn.pc, T.deg(k, sg.home).pc); assert.strictEqual(M.keyName(sg), hn.n + (sg.home === 6 ? ' menor' : ' maior'));
    assert.ok(ps.some(x => x.rows.some(r => r.some(c => c.d === sg.home && !c.a))), sg.id + ' passa pela casa');
  });
  assert.ok(!/[\u2013\u2014]/.test(JSON.stringify(L)), 'sem travessões nos textos');
  // the answer keys, read in the key of each song
  const by = {}; L.forEach(sg => { by[sg.id] = sg; });
  const names = id => M.parse(by[id]).map(x => x.rows.map(r => r.map(c => S.names(T.KBY[by[id].k], { bars:[[c]] })[0]).join(' ')).join(' | '));
  const outs = id => M.parse(by[id]).map(x => x.out ? 1 : 0), exits = id => { const o = []; M.parse(by[id]).forEach(x => x.rows.forEach(r => r.forEach(c => { if (c.why) o.push(c.l + ':' + c.why + ':' + ((M.exitOf(c) || {}).id || '')); }))); return Array.from(new Set(o)); };
  assert.deepStrictEqual(names('wowy'), ['Ré Lá Sim Sol']); assert.deepStrictEqual(outs('wowy'), [0]); assert.strictEqual(M.keyName(by.wowy), 'Ré maior');
  assert.deepStrictEqual(names('wwc'), ['Ré Sim Sol Ré | Lá Sim Sol Ré', 'Ré Sim Sol Ré | Lá Sim Sol Ré | Ré Mim Sim Mim | Lá Sim Sol Ré', 'Sol']); assert.deepStrictEqual(outs('wwc'), [0, 1, 0]); assert.deepStrictEqual(exits('wwc'), ['2m:root:2m']);
  assert.deepStrictEqual(names('sbm'), ['Lá Fá#m Ré Mi']); assert.deepStrictEqual(outs('sbm'), [0]);
  assert.deepStrictEqual(names('dsb')[0], 'Mi Si Dó#m Lá | Mi Si Sol#m Lá'); assert.deepStrictEqual(outs('dsb'), [1, 0]); assert.deepStrictEqual(exits('dsb'), ['3m:root:3m']);
  assert.deepStrictEqual(names('tmh'), ['Lá Fá#m Mi Ré Lá', 'Lá Mi Fá#m Ré | Lá Mi Ré Lá', 'Fá#m Mi Lá | Ré Lá Mi | Fá#m Sol Ré Lá | Mi']); assert.deepStrictEqual(outs('tmh'), [0, 0, 1]); assert.deepStrictEqual(exits('tmh'), ['b7:root:bVII']);
  // a minor song lives in the square of its relative major, with the home on the 6; here the bass leaves the root on the last chord
  assert.deepStrictEqual(names('zom'), ['Mim Dó Sol Ré/Fá#']); assert.deepStrictEqual(outs('zom'), [1]); assert.deepStrictEqual(exits('zom'), ['5/7:bass:']);
  assert.strictEqual(M.keyName(by.zom), 'Mi menor'); assert.strictEqual(M.homeNote(by.zom).n, 'Mi'); assert.strictEqual(by.zom.k, 'G');
  // the chart is usually written in Sol; the recording sounds half a step below
  assert.deepStrictEqual(names('koh'), ['Fá# Dó# Si', 'Fá# Dó# Sol#m | Fá# Dó# Si']); assert.deepStrictEqual(outs('koh'), [0, 1]); assert.strictEqual(M.keyName(by.koh), 'Fá# maior');
});
t('músicas reais: acordes do gabarito no formato das saídas, nos 12 tons', () => {
  const M = QD.mods.musicas, S = QD.mods.saidas;
  assert.deepStrictEqual(M.chord('2m'), { d:2, q:'m', l:'2m' }); assert.deepStrictEqual(M.chord('6'), { d:6, q:'m', l:'6' }); assert.deepStrictEqual(M.chord('3M'), { d:3, q:'M', l:'3M' });
  assert.deepStrictEqual(M.chord('b7'), { d:7, q:'M', l:'b7', a:-1 }); assert.deepStrictEqual(M.chord('1/3'), { d:1, q:'M', l:'1/3', b:{ d:3 } }); assert.deepStrictEqual(M.chord('4/b7'), { d:4, q:'M', l:'4/b7', b:{ d:7, a:-1 } });
  assert.strictEqual(M.chord('7').q, 'd'); assert.strictEqual(M.chord('#4').a, 1);
  ['', 'x', '8', '0', '2-5', 'm2', '1/', '1/8', '1 5'].forEach(tok => assert.strictEqual(M.chord(tok), null, tok));
  T.KEYS.forEach(k => {
    // the four chords of the square never leave it
    T.SQ.forEach(d => assert.strictEqual(M.why(k, M.chord(String(d))), '', k.id + ' ' + d));
    // every single-chord exit of the catalogue is read from its own label, with the same reason and the same name
    S.exits.filter(x => x.ly !== 'C').forEach(x => {
      const c = M.chord(x.s); assert.ok(c, x.id); assert.strictEqual(M.exitOf(c), x, x.id); assert.strictEqual(M.why(k, c), x.why, k.id + ' ' + x.id);
      assert.strictEqual(S.names(k, { bars:[[c]] })[0], S.names(k, x.items[0])[x.items[0].bar], k.id + ' ' + x.id);
    });
    // a bass away from the root that is not in the catalogue still counts, and has no exit to its name
    const inv = M.chord('5/7'); assert.strictEqual(M.why(k, inv), 'bass'); assert.strictEqual(M.exitOf(inv), undefined);
    assert.strictEqual(M.why(k, M.chord('6M')), 'note'); assert.strictEqual(M.why(k, M.chord('7')), 'root');
  });
  assert.strictEqual(S.names(T.KBY.G, { bars:[[M.chord('5/7')]] })[0], 'Ré/Fá#'); assert.strictEqual(S.names(T.KBY.Eb, { bars:[[M.chord('b7')]] })[0], 'Réb');
});
t('músicas: maratona com saídas conforme o nível, um tom por música e o placar', () => {
  reset();
  const M = QD.mods.musicas, S = QD.mods.saidas, F = QD.mods.forma, AB = S.exits.filter(x => x.ly !== 'C'), CC = S.exits.filter(x => x.ly === 'C');
  assert.strictEqual(M.full, 10); assert.deepStrictEqual(M.free, { sem:1, com:10 });
  // level 1: half of the songs stay in the square; levels 2 and 3: always an exit of layers A and B; level 4: the advanced ones too
  assert.deepStrictEqual([0, 1, 2, 3].map(lv => [M.pool(lv).list.length, M.pool(lv).pure]), [[10, 0.5], [10, 0], [10, 0], [17, 0]]);
  assert.deepStrictEqual(M.pool(0).list, AB); assert.deepStrictEqual(M.pool(3).list, S.exits);
  const seen = [0, 1, 2, 3].map(() => ({ pure:0, ab:0, c:0, forms:new Set(), bpm:new Set() }));
  T.KEYS.forEach(k => [0, 1, 2, 3].forEach(lv => { for (let i = 0; i < 40; i++){
    const sg = M.song(k, lv), x = sg.A.x && S.by[sg.A.x], o = seen[lv];
    assert.strictEqual(sg.k, k); assert.ok(F.forms.indexOf(sg.form) >= 0); o.forms.add(sg.form); o.bpm.add(sg.bpm);
    // part A opens at home and may carry the exit; part B opens on the 4 or on the 6 and stays in the square
    assert.strictEqual(sg.A.lp[0], 1); assert.strictEqual(sg.A.labs[0], '1'); assert.ok(sg.B.lp[0] === 4 || sg.B.lp[0] === 6); assert.strictEqual(sg.B.x, null);
    assert.ok(F.pairs().some(p => p[0] === sg.A.lp && p[1] === sg.B.lp));
    if (!x){ o.pure++; assert.deepStrictEqual(sg.A, S.pure(sg.A.lp)); } else { assert.ok(x.items.indexOf(sg.A) >= 0); if (x.ly === 'C') o.c++; else o.ab++; }
    assert.strictEqual(M.note(sg), F.tag(sg) + (x ? ' ' + x.id : ''));
    // the backing to play along: the whole form going round, without the bass, starting at home
    const sp = F.spec(sg, { loop:true, bass:false });
    assert.ok(sp.loop && sp.bass === 0 && sp.count && sp.beats === 16 * sg.form.length && sp.bpm === sg.bpm); assert.ok(sp.chords.every(c => c.n >= 0 && c.n < 4 * sg.form.length));
    assert.strictEqual(sp.chords[0].pc, k.pc); assert.strictEqual(sp.chords[0].q, 'M'); assert.strictEqual(sp.chords[0].at, 0);
  } }));
  assert.ok(seen[0].pure > 120 && seen[0].ab > 120 && !seen[0].c, 'nível 1: metade no quadrado, metade com saída');
  [1, 2].forEach(lv => assert.ok(!seen[lv].pure && seen[lv].ab === 480 && !seen[lv].c, 'níveis 2 e 3: sempre uma saída das camadas A e B'));
  assert.ok(!seen[3].pure && seen[3].ab > 100 && seen[3].c > 100, 'nível 4: entram as avançadas');
  seen.forEach(o => { assert.strictEqual(o.forms.size, 2); assert.deepStrictEqual(Array.from(o.bpm).sort(), [80, 88, 96]); });
  // each song of a round in its own key; with more songs than keys the list goes round
  const ids = l => l.map(k => k.id);
  assert.strictEqual(new Set(ids(M.keys(10))).size, 10); assert.strictEqual(new Set(ids(M.keys(12))).size, 12); assert.strictEqual(M.keys(1).length, 1);
  const k14 = ids(M.keys(14)); assert.strictEqual(new Set(k14).size, 12); assert.deepStrictEqual(k14.slice(12), k14.slice(0, 2));
  // the keys with the best ratings come last: a round of ten leaves them out
  D.rate('uB:C', 3, 'AAB 1564|4516'); D.rate('uB:E', 3, 'AABA 15b74|4165 bVII'); D.rate('uB:F', 1, 'AAB 1645|6451');
  for (let i = 0; i < 30; i++){ const l = ids(M.keys(10)); assert.ok(l.indexOf('C') < 0 && l.indexOf('E') < 0 && l.indexOf('F') === 9, l.join(' ')); }
  assert.deepStrictEqual(ids(M.keys(12)).slice(9).sort(), ['C', 'E', 'F']);
  assert.deepStrictEqual(D.get().log.map(e => e.slice(1)), [['uB:C', 1, 0, 'r3 AAB 1564|4516'], ['uB:E', 1, 0, 'r3 AABA 15b74|4165 bVII'], ['uB:F', 0, 0, 'r1 AAB 1645|6451']]);
  assert.strictEqual(M.status(), 'Maratona: 3 de 12 tons tocados');
  // the score of a whole marathon goes to the log: the best one is the highest share of the points
  assert.strictEqual(M.best(), null);
  const now = Date.now();
  BS.commit(d => { d.quad.log.push([now - 300, 'uM:1', 0, 900, '18/30'], [now - 200, 'uM:2', 1, 900, '24/30'], [now - 100, 'uM:2', 1, 900, '21/30'], [now - 50, 'uM:1', 1, 900, 'x']); });
  assert.deepStrictEqual(M.best(), { p:24, of:30, ts: now - 200 }); assert.strictEqual(M.status(), 'Maratona: melhor placar 24 de 30');
  assert.strictEqual(M.rows(), '', 'a maratona é avaliada com um toque e não entra na tabela de ouvido');
  // in the guided session with the bass, one song of the marathon takes the place of one loop of Dentro ou fora
  assert.strictEqual(QD.plans.com.find(b => b[0] === 'musicas')[2], 1); assert.strictEqual(QD.plans.com.find(b => b[0] === 'saidas')[2], 1); assert.ok(!QD.plans.sem.some(b => b[0] === 'musicas'));
  reset();
});
t('músicas reais: fila, registro da ficha, linhas do painel e resumo', () => {
  reset();
  const M = QD.mods.musicas, L = QD.songs, ids = l => l.map(sg => sg.id), all = ids(L);
  assert.strictEqual(M.status(), 'Maratona de 10 bases e ' + L.length + ' músicas reais para caçar'); assert.strictEqual(M.rows(), '');
  // never hunted first, in the order of the list; with more sheets than songs the list goes round
  assert.deepStrictEqual(ids(M.queue(1)), all.slice(0, 1)); assert.deepStrictEqual(ids(M.queue(3)), all.slice(0, 3)); assert.deepStrictEqual(ids(M.queue(L.length + 2)), all.concat(all.slice(0, 2)));
  // then the lowest ratings, and among equal ratings the oldest
  D.rate('u:s:' + all[0], 3, 'saiu de primeira'); D.rate('u:s:' + all[1], 1); D.rate('u:s:' + all[2], 3);
  BS.commit(d => { d.quad.st['u:s:' + all[0]].t -= 5000; });
  assert.deepStrictEqual(ids(M.queue(L.length)), all.slice(3).concat([all[1], all[0], all[2]]));
  assert.deepStrictEqual(D.get().log.map(e => e.slice(1)), [['u:s:' + all[0], 1, 0, 'r3 saiu de primeira'], ['u:s:' + all[1], 0, 0, 'r1'], ['u:s:' + all[2], 1, 0, 'r3']]);
  assert.strictEqual(M.status(), 'Músicas reais: 3 de ' + L.length + ' caçadas');
  D.rate('uB:Ab', 2, 'AAB 1564|4516'); assert.strictEqual(M.status(), 'Maratona: 1 de 12 tons tocados · músicas reais: 3 de ' + L.length + ' caçadas');
  // the two marks of the sheet are corrected by the answer key and feed the panel
  D.grade('u:k:wowy', true, 900, 2, true); D.grade('u:k:zom', false, 900, 7, true); D.grade('u:k:zom', false, 900, 11, true); D.grade('u:x:tmh', false, 900, '100', true);
  assert.deepStrictEqual(Object.keys(D.get().it), [], 'as marcas da ficha não viram item de repetição espaçada');
  const rows = M.rows().split('</tr>').filter(Boolean).map(r => r.replace(/<\/t[dh]>/g, '|').replace(/<[^>]+>/g, ''));
  assert.deepStrictEqual(rows, ['Músicas reais|', 'Achar a casa|33% de 3|erra mais: Zombie|', 'Marcar onde foge|0% de 1|erra mais: Take Me Home, Country Roads|']);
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
  assert.deepStrictEqual(QD.order, ['decorar','desenhos','sensacoes','menor','saidas','forma','musicas','cores']);
  assert.ok(FILES.indexOf('m-menor.js') > FILES.indexOf('m-cores.js') && FILES.indexOf('m-saidas.js') < FILES.indexOf('m-forma.js'));
  // the songs module comes last among the files of the square: it needs the exits and the form modules, and its answer keys (songs.js) before it
  const SQF = FILES.filter(f => !/^p-/.test(f));
  assert.ok(SQF.indexOf('m-musicas.js') === SQF.length - 1 && SQF.indexOf('songs.js') === SQF.length - 2 && SQF.indexOf('m-forma.js') < SQF.indexOf('songs.js'));
  // the progressions trail loads after the whole square, its core first: it reuses the chord parser of the songs module and the audio of the exits
  assert.deepStrictEqual(FILES.slice(SQF.length), ['p-core.js','p-base.js','p-ouvido.js','p-baixo.js']);
  // guided sessions keep their size: 28 questions without the bass, 12 tasks with it
  assert.deepStrictEqual(Object.keys(QD.plans).map(p => QD.plans[p].reduce((s, b) => s + b[2], 0)), [28, 12]);
  assert.deepStrictEqual(QD.plans.sem.map(b => b[0]), ['decorar','desenhos','sensacoes','menor','saidas','forma']); assert.deepStrictEqual(QD.plans.com.map(b => b[0]), QD.plans.sem.map(b => b[0]).concat(['musicas']));
  // Sensações keeps ten questions, so a level there still passes with one mistake a day; Forma e previsão gets one whole song.
  // With the bass, the session ends with one song of the marathon, which took one of the two loops of Dentro ou fora.
  assert.deepStrictEqual(QD.plans.sem.map(b => b[2]), [5, 4, 10, 3, 3, 3]); assert.deepStrictEqual(QD.plans.com.map(b => b[2]), [3, 3, 1, 2, 1, 1, 1]);
  QD.order.forEach(id => { const m = QD.mods[id]; assert.ok(m.n && m.sub && typeof m.sem === 'function' && typeof m.com === 'function' && typeof m.status === 'function'); });
  Object.keys(QD.plans).forEach(p => QD.plans[p].forEach(b => assert.ok(QD.mods[b[0]] && QD.mods[b[0]][b[1]], b[0])));
});
/* ===================== Progressões: a trilha das seis rodas (p-*.js) ===================== */
// The trail reads the day from Date.now, so the tests move the clock: noon of 02/12/2026 plus n days, one second for each answer.
const P = QD.P, realNow = Date.now; let clock = null; Date.now = () => clock == null ? realNow() : clock;
const DAY = 86400000, day0 = Date.UTC(2026, 11, 2, 15), onDay = d => { clock = day0 + d * DAY; }, tick = () => { clock += 1000; };
const rateP = (id, r, note) => { tick(); D.rate(id, r, note); }, ansP = (lv, L, a) => { tick(); D.grade('p:q:' + lv + ':' + L, a === L, 900, a, true); };
const SQ8 = ['decorar','desenhos','sensacoes','menor','saidas','forma','musicas','cores'];

t('progressões: as seis letras são dados e ficam dentro do quadrado', () => {
  assert.deepStrictEqual(P.LET.map(l => l.id + ' ' + P.txt(l)), ['A 1 5 6 4','B 1 4 5 1','C 1 6 4 5','D 1 4 6 5','E 6 4 1 5','F 6 1 5 5']);
  P.LET.forEach(l => { assert.strictEqual(l.d.length, 4); l.d.forEach(d => assert.ok(T.SQ.indexOf(d) >= 0)); assert.strictEqual(l.h, l.d[0] === 6 ? 6 : 1); assert.strictEqual(P.BY[l.id], l); });
  assert.strictEqual(new Set(P.LET.map(P.txt)).size, 6);
  const C = T.KBY.C;
  assert.deepStrictEqual(P.LET.map(l => P.names(C, l).join(' ')), ['Dó Sol Lám Fá','Dó Fá Sol Dó','Dó Lám Fá Sol','Dó Fá Lám Sol','Lám Fá Dó Sol','Lám Dó Sol Sol']);
  assert.deepStrictEqual(P.LET.map(l => P.frets(C, l).join(' ')), ['8 3 5 1','8 1 3 8','8 5 1 3','8 1 5 3','5 1 8 3','5 8 3 3']);
  assert.strictEqual(P.where(C, P.BY.A), 'Dó maior'); assert.strictEqual(P.where(T.KBY.G, P.BY.E), 'Mi menor'); assert.strictEqual(P.where(T.KBY.Db, P.BY.F), 'Sib menor');
  // the cycle of fifths: the twelve keys, once each
  assert.deepStrictEqual(P.FIFTHS.map(k => k.id), ['C','G','D','A','E','B','F#','Db','Ab','Eb','Bb','F']);
  P.FIFTHS.forEach((k, i) => assert.strictEqual(T.mod(P.FIFTHS[(i + 1) % 12].pc - k.pc, 12), 7));
});
t('progressões: áudio das rodas, da cadência e das viradas de tom', () => {
  const C = T.KBY.C, G = T.KBY.G, LA = P.BY.A, LE = P.BY.E, LF = P.BY.F;
  const s = P.spec(G, LE);
  assert.strictEqual(s.beats, 32); assert.strictEqual(s.chords.length, 8); assert.ok(s.count && s.bass === 1 && s.drums && !s.loop && s.bg === 1);
  assert.deepStrictEqual(s.chords.slice(0, 4).map(c => [c.d, c.pc, c.q, c.at, c.i, c.r]), [[6,4,'m',0,0,0],[4,0,'M',4,1,0],[1,7,'M',8,2,0],[5,2,'M',12,3,0]]);
  assert.deepStrictEqual(s.chords.slice(4).map(c => c.r), [1,1,1,1]); assert.ok(s.chords.every(c => c.w === 1 && !c.nb && !c.nk));
  // with the cadence: 1 4 5 1 in two beats each, a bar of rest and the wheel on beat 12, without the count
  const c = P.spec(C, LA, { cad:true });
  assert.deepStrictEqual(c.chords.slice(0, 4).map(x => [x.d, x.at, x.dur]), [[1,0,2],[4,2,2],[5,4,2],[1,6,2]]); assert.ok(c.chords.slice(0, 4).every(x => !x.w));
  assert.strictEqual(c.chords[4].at, 12); assert.strictEqual(c.beats, 44); assert.strictEqual(c.count, false);
  // a loop for playing along: one turn that goes round, slow, bass off; and the bass in front
  const lp = P.spec(C, LF, { loop:true, per:8, bpm:80, bass:0, bg:1.5 });
  assert.ok(lp.loop && lp.times === 1 && lp.bass === 0 && lp.bg === 1.5 && lp.bpm === 80); assert.strictEqual(lp.beats, 32); assert.deepStrictEqual(lp.chords.map(x => x.dur), [8,8,8,8]); assert.deepStrictEqual(lp.chords.map(x => x.d), [6,1,5,5]);
  // the five levels of "Que letra é?"
  const q = lv => P.qspec({ L:'D', k: lv >= 2 ? T.KBY.Eb : C, lv }), wheel = sp => sp.chords.filter(x => x.w), cad = sp => sp.chords.filter(x => !x.w);
  assert.ok(q(0).bg === 1.5 && q(1).bg === 1.5 && !cad(q(0)).length && !cad(q(1)).length && q(0).count && q(1).count);
  [2,3,4].forEach(lv => { assert.strictEqual(cad(q(lv)).length, 4); assert.strictEqual(q(lv).bg, 1); assert.ok(cad(q(lv)).every(x => !x.nb && !x.nk), 'the cadence always has chords and bass'); });
  assert.ok(wheel(q(2)).every(x => !x.nb && !x.nk)); assert.ok(wheel(q(3)).every(x => x.nb && !x.nk), 'level 4: chords only'); assert.ok(wheel(q(4)).every(x => x.nk && !x.nb), 'level 5: bass only');
  [0,1,2,3,4].forEach(lv => { assert.strictEqual(wheel(q(lv)).length, 8); assert.deepStrictEqual(wheel(q(lv)).slice(0, 4).map(x => x.d), [1,4,6,5]); });
  // heard and sung: two turns with the bass, two without, one more with it
  const sg = P.sing(C, LA); assert.strictEqual(sg.beats, 80); assert.ok(sg.chords.every(x => !x.nk));
  [0,1,2,3,4].forEach(r => { const tn = sg.chords.filter(x => x.r === r); assert.strictEqual(tn.length, 4); assert.ok(tn.every(x => x.nb === (r === 2 || r === 3 ? 1 : 0)), 'turn ' + r); });
  // sung before hearing: the cadence, a turn with the drums alone, two turns to check
  const bf = P.before(G, LE), w0 = bf.chords.filter(x => x.w && x.r === 0), w1 = bf.chords.filter(x => x.w && x.r > 0);
  assert.strictEqual(bf.beats, 60); assert.strictEqual(bf.count, false); assert.ok(bf.drums); assert.strictEqual(bf.chords.filter(x => !x.w).length, 4);
  assert.ok(w0.length === 4 && w0.every(x => x.nb && x.nk)); assert.ok(w1.length === 8 && w1.every(x => !x.nb && !x.nk)); assert.strictEqual(w0[0].at, 12);
  // after a swap: one turn of each wheel, a bar between them
  const du = P.duo(C, P.BY.B, P.BY.D); assert.strictEqual(du.beats, 36); assert.deepStrictEqual(du.chords.map(x => x.li), [0,0,0,0,1,1,1,1]);
  assert.deepStrictEqual(du.chords.map(x => x.at), [0,4,8,12,20,24,28,32]); assert.deepStrictEqual(du.chords.map(x => x.d), [1,4,5,1,1,4,6,5]);
  // the tour: the six wheels, two turns each, a bar between them, about two minutes
  const tr = P.tour(G); assert.strictEqual(tr.chords.length, 48); assert.strictEqual(tr.beats, 6 * 36 - 4); assert.strictEqual(tr.chords[8].at, 36);
  P.LET.forEach((l, li) => assert.deepStrictEqual(tr.chords.filter(x => x.li === li).map(x => x.d), l.d.concat(l.d)));
  assert.ok(tr.beats * 60 / tr.bpm > 110 && tr.beats * 60 / tr.bpm < 150);
  // turning the keys: two turns in each key, the chords follow the key, the bass starts off
  const ks = [C, G, T.KBY.D], tk = P.turn(LA, ks); assert.strictEqual(tk.beats, 96); assert.strictEqual(tk.bass, 0); assert.strictEqual(P.turn(LA, [C], { bass:true }).bass, 1);
  ks.forEach((k, ki) => { const cs = tk.chords.filter(x => x.ki === ki); assert.strictEqual(cs.length, 8); assert.strictEqual(cs[0].at, ki * 32); assert.deepStrictEqual(cs.slice(0, 4).map(x => x.pc), LA.d.map(d => T.deg(k, d).pc)); });
  // the long bases are scheduled a stretch at a time: one wheel of the tour, one key of the turn. Nothing is lost or moved.
  [[tr, 6], [P.turn(LA, P.FIFTHS), 12]].forEach(([sp, n]) => {
    const ps = A.slices(sp); assert.strictEqual(ps.length, n); assert.strictEqual(ps.reduce((x, pc) => x + pc.beats, 0), sp.beats); assert.ok(sp.chunk % 4 === 0);
    let from = 0; const back = []; ps.forEach(pc => { assert.strictEqual(pc.chords.length, 8); assert.strictEqual(pc.chords[0].at, 0); assert.ok(pc.bpm === sp.bpm && pc.drums && pc.bass === sp.bass); pc.chords.forEach(c => back.push(Object.assign({}, c, { at: c.at + from }))); from += pc.beats; });
    assert.deepStrictEqual(back, sp.chords);
  });
  assert.strictEqual(P.sing(C, LA).chunk, undefined); assert.strictEqual(A.seq(C, [1,5,6,4]).chunk, undefined);
  // the octave third: root on the Mi string, the third on the Sol string one fret ahead (major) or on the same fret (minor)
  for (let pc = 0; pc < 12; pc++) [false, true].forEach(mn => {
    const sp = P.tenth(pc, mn), r = sp.chords[0].bv[0], th = sp.chords[1].bv[0], f = r - T.STR[0].m;
    assert.ok(f >= 1 && f <= 12 && r % 12 === pc); assert.strictEqual(th - T.STR[3].m, f + (mn ? 0 : 1)); assert.strictEqual(T.mod(th - r, 12), mn ? 3 : 4); assert.deepStrictEqual(sp.chords[2].bv, [r, th]);
    assert.ok(sp.bass === 1 && !sp.drums && sp.chords.every(x => !x.q));
  });
});
t('progressões: letras abertas, letra do dia e os planos das sessões', () => {
  reset(); onDay(0);
  assert.deepStrictEqual(P.open(), ['A','B']); assert.deepStrictEqual(P.today(), { kind:'novo', ids:['A','B'] }); assert.strictEqual(P.next(), 'A');
  assert.deepStrictEqual(P.plan('sem'), [['ppasseio','sem',1],['pouvir','sem',4],['pletra','sem',10]]);
  assert.deepStrictEqual(P.plan('com'), [['pfund','com',1],['ppenta','com',1],['pgirar','com',6],['pmusica','com',1]]);
  ['sem','com'].forEach(md => P.plan(md).forEach(b => assert.ok(QD.mods[b[0]] && typeof QD.mods[b[0]][b[1]] === 'function', b[0])));
  // two letters share four rounds; the keys go by fifths from Dó
  assert.deepStrictEqual(P.rounds(['A','B'], 4, 'pS:').map(r => r[0] + r[1].id), ['AC','AG','BC','BG']);
  assert.deepStrictEqual(P.rounds(['C'], 3, 'pS:').map(r => r[0] + r[1].id), ['CC','CG','CD']);
  rateP('pS:A', 3, 'C'); assert.deepStrictEqual(P.today(), { kind:'novo', ids:['B'] }, 'still the first day: the B is missing');
  rateP('pS:A', 2, 'G'); rateP('pS:B', 2, 'C');
  // the two letters of the first day are done: the rest of the day is review, and no new letter comes in
  assert.strictEqual(P.today().kind, 'rever'); assert.deepStrictEqual(P.open(), ['A','B']); assert.deepStrictEqual(P.plan('sem')[1], ['pcantar','sem',3]); assert.strictEqual(P.next(), 'C');
  assert.deepStrictEqual(P.keysFor('A', 3, 'pS:').map(k => k.id), ['D','A','E'], 'the keys already used go to the end of the line');
  // from the second day on, one new letter a day; it only goes to the questions after it was heard and sung
  ['C','D','E','F'].forEach((L, i) => {
    onDay(i + 1); assert.deepStrictEqual(P.today(), { kind:'novo', ids:[L] }); assert.deepStrictEqual(P.plan('sem')[1], ['pouvir','sem',3]);
    assert.ok(P.open().indexOf(L) < 0); rateP('pS:' + L, 3, 'C'); assert.ok(P.open().indexOf(L) >= 0); assert.strictEqual(P.today().kind, 'rever');
  });
  onDay(6); assert.strictEqual(P.today().kind, 'rever'); assert.deepStrictEqual(P.open(), ['A','B','C','D','E','F']); assert.strictEqual(P.next(), null);
  // review: the weakest letter in "Cantar antes de ouvir"; the ones never sung first, in the order of the letters
  assert.deepStrictEqual(P.today().ids, ['A']);
  rateP('pA:A', 3, 'C'); assert.deepStrictEqual(P.today().ids, ['B']);
  ['B','C','D','E','F'].forEach(L => rateP('pA:' + L, L === 'D' ? 1 : 3, 'C')); assert.deepStrictEqual(P.today().ids, ['D']);
  // sung before hearing in three keys in a row
  assert.strictEqual(P.sung('A'), false); rateP('pA:A', 2, 'G'); rateP('pA:A', 3, 'D'); assert.strictEqual(P.sung('A'), true);
  rateP('pA:A', 3, 'D'); assert.strictEqual(P.sung('A'), false, 'the same key twice does not count'); rateP('pA:A', 1, 'A'); assert.strictEqual(P.sung('A'), false);
  // the letter of a session with the bass: the one with the least done with the instrument in hand
  assert.strictEqual(P.bassLetter(), 'A'); assert.strictEqual(P.sesL(), null);
  rateP('pM:a-sera', 2); assert.strictEqual(P.bassLetter(), 'B'); rateP('pP:B', 3, 'C'); rateP('pF:B', 2, 'C'); assert.strictEqual(P.bassLetter(), 'C');
  tick(); P.rateMany(P.FIFTHS.map(k => ['pG:C:' + k.id, 2])); assert.strictEqual(P.bassLetter(), 'D'); rateP('pF:D', 1, 'C'); rateP('pP:D', 1, 'C'); rateP('pM:d-se', 1); assert.strictEqual(P.bassLetter(), 'E');
  QD.state.run = { free:false, extra:{ sp:'p', L:'E' } }; assert.strictEqual(P.sesL(), 'E'); QD.state.run.free = true; assert.strictEqual(P.sesL(), null); QD.state.run = null;
  // the letter that needs one step the most
  assert.strictEqual(P.weak('pF:'), 'A'); rateP('pF:A', 3, 'C'); assert.strictEqual(P.weak('pF:'), 'C');
  ['B','C','D','E','F'].forEach(L => rateP('pF:' + L, L === 'E' ? 1 : 2, 'C')); assert.strictEqual(P.weak('pF:'), 'E'); assert.strictEqual(P.weak('pF:', ['A','B']), 'B');
  // only the songs of one letter, when a letter is given
  for (let i = 0; i < 20; i++) assert.strictEqual(P.pickSong([], 'F').L, 'F');
});
t('progressões: que letra é, níveis, sorteio e tabela de trocas', () => {
  reset(); onDay(0);
  assert.strictEqual(P.LV.length, 5); assert.strictEqual(P.rec(), 0); assert.strictEqual(P.cur(), 0); assert.strictEqual(P.PASS, 10);
  // level 1: a pair of open letters, in Dó; on the first day there is one pair only
  for (let i = 0; i < 30; i++){ const q = P.ask(0, []); assert.deepStrictEqual(q.opts, ['A','B']); assert.ok(q.opts.indexOf(q.L) >= 0); assert.strictEqual(q.k.id, 'C'); }
  // never the same letter three times in a row
  const prev = []; for (let i = 0; i < 300; i++){ prev.push(P.ask(0, prev).L); if (i >= 2) assert.ok(!(prev[i] === prev[i - 1] && prev[i] === prev[i - 2])); }
  // from level 2 on, any open letter; from level 3 on, the key is drawn
  ['C','D'].forEach(L => rateP('pS:' + L, 3, 'C'));
  const seenK = new Set(), seenL = new Set(); for (let i = 0; i < 300; i++){ const q = P.ask(2, []); assert.deepStrictEqual(q.opts, ['A','B','C','D']); seenK.add(q.k.id); seenL.add(q.L); }
  assert.ok(seenK.size >= 10); assert.deepStrictEqual(Array.from(seenL).sort(), ['A','B','C','D']); assert.strictEqual(P.ask(1, []).k.id, 'C');
  // the answer that is kept is the letter that was marked: the swap table reads it back
  ansP(1, 'B', 'D'); ansP(1, 'B', 'D'); ansP(1, 'D', 'B'); ansP(1, 'B', 'B'); ansP(1, 'A', 'C');
  const m = P.swaps(); assert.deepStrictEqual(m.B, { D:2, B:1 }); assert.deepStrictEqual(m.D, { B:1 }); assert.strictEqual(P.pairW(m, 'B', 'D'), 3); assert.strictEqual(P.pairW(m, 'D', 'B'), 3);
  assert.strictEqual(P.worst(m, 'B'), 'D'); assert.strictEqual(P.worst(m, 'D'), 'B'); assert.strictEqual(P.worst(m, 'A'), 'C'); assert.strictEqual(P.worst(m, 'E'), null);
  assert.deepStrictEqual(P.swaps(1), { A:{ C:1 } });
  // the pair swapped the most comes out more often than any other
  const cnt = {}; for (let i = 0; i < 1500; i++){ const k = P.ask(0, []).opts.join('|'); cnt[k] = (cnt[k] || 0) + 1; }
  assert.strictEqual(Object.keys(cnt).length, 6); Object.keys(cnt).forEach(k => { if (k !== 'B|D') assert.ok(cnt['B|D'] > cnt[k], k + ' ' + cnt[k] + ' x B|D ' + cnt['B|D']); });
  // a level is passed with nine in ten on two different days
  reset(); onDay(0);
  const round = (lv, miss) => { for (let i = 0; i < 10; i++) ansP(lv, 'A', i < miss ? 'B' : 'A'); };
  round(1, 1); assert.strictEqual(P.rec(), 0, 'one day is not enough'); onDay(1); round(1, 2); assert.strictEqual(P.rec(), 0, 'eight in ten does not pass'); onDay(2); round(1, 1); assert.strictEqual(P.rec(), 1);
  onDay(3); round(2, 0); onDay(4); round(2, 0); assert.strictEqual(P.rec(), 2); assert.strictEqual(P.cur(), 2);
  D.setPf({ pl: 4 }); assert.strictEqual(P.cur(), 4); D.setPf({ pl: null }); assert.strictEqual(P.cur(), 2); D.setPf({ pl: 9 }); assert.strictEqual(P.cur(), 2);
  // a letter is known by heart with nine in ten from level 3 up and the path sung in three keys in a row
  assert.strictEqual(P.heard('A'), false); onDay(5); round(3, 1); assert.strictEqual(P.heard('A'), true); assert.strictEqual(P.known('A'), false);
  ['C','G','D'].forEach(k => rateP('pA:A', 3, k)); assert.strictEqual(P.known('A'), true); assert.strictEqual(P.known('B'), false);
  // the tip of a swap says where the two wheels part; the ear map comes from the same data
  assert.ok(/mesma roda em começos diferentes/.test(P.tip('A', 'E')) && /mesma roda em começos diferentes/.test(P.tip('E', 'A')));
  assert.ok(/miolo trocado: 6 4 na letra C, 4 6 na letra D/.test(P.tip('C', 'D')));
  assert.ok(/dois primeiros acordes \(1 4\)\. No 3º acorde, a letra B vai para o 5 e a letra D, para o 6/.test(P.tip('B', 'D')));
  assert.ok(/começam no 6\. No 2º acorde, a letra E vai para o 4 e a letra F, para o 1/.test(P.tip('E', 'F')));
  assert.ok(/letra A começa no 1 \(casa maior\); a letra F, no 6 \(casa menor\)/.test(P.tip('A', 'F')));
  P.LET.forEach(x => P.LET.forEach(y => { if (x !== y) assert.ok(P.tip(x.id, y.id).length > 20); }));
  P.TRICKY.forEach(pr => pr.split('|').forEach(id => assert.ok(P.BY[id])));
  const map = P.mapHtml(); assert.ok(/B ou D/.test(map) && /o 3º acorde decide: 5 é B; 6 é D/.test(map)); assert.strictEqual(map.split('<tr>').length - 1, 6, 'the header and five ways to start');
});
t('progressões: no braço, a terça oitavada, as pentas e a grade letra × tom', () => {
  const pcAt = (si, f) => (T.STR[si].m + f) % 12;
  T.KEYS.forEach(k => [1,4,5,6].forEach(d => {
    const p = P.pos(k, d); assert.strictEqual(pcAt(0, p.f), T.deg(k, d).pc); assert.ok(p.f >= 0 && p.f <= 11); assert.strictEqual(p.minor, d === 6);
    assert.strictEqual(p.g, p.f + (d === 6 ? 0 : 1)); assert.strictEqual(T.STR[3].m + p.g - (T.STR[0].m + p.f), d === 6 ? 15 : 16, 'the third of the chord, an octave up');
  }));
  // in Dó: Dó 8 and 9, Sol 3 and 4, Lám 5 and 5, Fá 1 and 2
  assert.deepStrictEqual([1,5,6,4].map(d => { const p = P.pos(T.KBY.C, d); return [p.f, p.g]; }), [[8,9],[3,4],[5,5],[1,2]]);
  // no two chords of a key share a place on the Mi string or on the Sol string
  T.KEYS.forEach(k => { const ps = [1,4,5,6].map(d => P.pos(k, d)); assert.strictEqual(new Set(ps.map(p => p.f)).size, 4); assert.strictEqual(new Set(ps.map(p => p.g)).size, 4); });
  for (let pc = 0; pc < 12; pc++) [false, true].forEach(mn => {
    const ps = P.penta(pc, mn), fs = ps.map(p => p[1]), ms = ps.map(p => T.STR[p[0]].m + p[1]);
    assert.strictEqual(ps.length, 8); assert.strictEqual(new Set(ps.map(p => p[0] + ':' + p[1])).size, 8);
    ps.forEach(p => { assert.ok(p[1] >= 0 && p[1] <= 14 && p[0] >= 0 && p[0] <= 3); assert.strictEqual(pcAt(p[0], p[1]), (pc + P.PIV[p[2]]) % 12, pc + ' ' + mn + ' ' + p.join(':')); });
    assert.deepStrictEqual(Array.from(new Set(ps.map(p => p[2]))).sort(), (mn ? ['1','b3','4','5','b7'] : ['1','2','3','5','6']).sort());
    // two notes on each string, going up, in a box of four frets, from the root on the Mi string
    [0,1,2,3].forEach(si => assert.strictEqual(ps.filter(p => p[0] === si).length, 2)); assert.ok(Math.max.apply(null, fs) - Math.min.apply(null, fs) <= 3);
    assert.deepStrictEqual(ps[0].slice(0, 1).concat(ps[0][2]), [0, '1']); ms.forEach((x, i) => { if (i) assert.ok(x > ms[i - 1]); });
    // the third on the Sol string is the octave third of the lesson
    const th = ps.find(p => p[0] === 3 && (p[2] === '3' || p[2] === 'b3')); assert.strictEqual(th[1], ps[0][1] + (mn ? 0 : 1));
  });
  // turning the keys: by fifths; the keys that came out leave the front of the line
  reset(); onDay(0);
  assert.deepStrictEqual(P.turnKeys('A', 6).map(k => k.id), ['C','G','D','A','E','B']); assert.strictEqual(P.turnLetter(), 'A'); assert.strictEqual(P.turned('A'), false);
  tick(); P.rateMany(P.turnKeys('A', 6).map((k, i) => ['pG:A:' + k.id, i === 2 ? 1 : 3]));
  const q = D.get(); assert.strictEqual(q.st['pG:A:C'].r, 3); assert.strictEqual(q.st['pG:A:D'].r, 1); assert.strictEqual(q.log.filter(e => /^pG:A:/.test(e[1])).length, 6);
  assert.deepStrictEqual(q.log.filter(e => e[1] === 'pG:A:D')[0].slice(2), [0, 0, 'r1']); assert.deepStrictEqual(q.log.filter(e => e[1] === 'pG:A:C')[0].slice(2), [1, 0, 'r3']);
  assert.deepStrictEqual(P.turnKeys('A', 6).map(k => k.id), ['F#','Db','Ab','Eb','Bb','F'], 'the six keys not played yet');
  assert.strictEqual(P.turnLetter(), 'B', 'the letter with the fewest keys that came out');
  tick(); P.rateMany(P.turnKeys('A', 6).map(k => ['pG:A:' + k.id, 2]));
  assert.deepStrictEqual(P.turnKeys('A', 3).map(k => k.id), ['D','F#','Db'], 'the key that got stuck comes back first; the order is still the one of the fifths');
  assert.strictEqual(P.turned('A'), false); tick(); P.rateMany([['pG:A:D', 2]]); assert.strictEqual(P.turned('A'), true); assert.strictEqual(D.get().st['pG:A:D'].n, 2);
});
t('progressões: a base de músicas, os dois selos e as âncoras', () => {
  const L = QD.pbase, M = QD.mods.musicas, X = QD.mods.saidas, NP = { 'Dó':0, 'Ré':2, 'Mi':4, 'Fá':5, 'Sol':7, 'Lá':9, 'Si':11 };
  const pcOf = nm => { const m = /^(Dó|Ré|Mi|Fá|Sol|Lá|Si)(#|b)?$/.exec(nm); assert.ok(m, 'nota: ' + nm); return T.mod(NP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0), 12); };
  const of = id => L.filter(s => s.L === id);
  assert.strictEqual(L.length, 162); assert.strictEqual(new Set(L.map(s => s.id)).size, L.length);
  // at least ten songs for each letter, the ones that fit first; three anchors for each letter, all of them songs that fit
  assert.deepStrictEqual(P.LET.map(l => of(l.id).length), [29, 32, 31, 16, 24, 22]); assert.deepStrictEqual(P.LET.map(l => of(l.id).filter(s => s.tp === 0).length), [17, 17, 17, 10, 14, 6]); assert.strictEqual(of('X').length, 8);
  P.LET.forEach(l => { const tps = of(l.id).map(s => s.tp); assert.ok(tps.length >= 10); assert.deepStrictEqual(tps, tps.slice().sort()); const an = P.anchors(l.id); assert.strictEqual(an.length, 3, l.id); assert.ok(an.every(s => s.tp === 0)); });
  assert.deepStrictEqual(P.LET.map(l => P.anchorTxt(l.id)), ['No Woman, No Cry · Será · With or Without You', 'Monte Castelo · Asa Branca · Stir It Up', 'Stand by Me · Every Breath You Take · Pintura Íntima',
    'Se · More Than a Feeling · She Drives Me Crazy', 'Zombie · À Sua Maneira · Otherside', 'Árvore · Canção Noturna · Avisa']);
  L.forEach(s => {
    assert.ok(/^[a-fx]-[a-z0-9-]+$/.test(s.id) && s.id.charAt(0) === s.L.toLowerCase(), s.id); assert.ok(s.L === 'X' ? s.tp === 3 : (P.BY[s.L] && s.tp >= 0 && s.tp <= 2), s.id);
    assert.ok(T.KBY[s.k], s.id); assert.ok(s.casa === 1 || s.casa === 6, s.id); assert.ok(s.t && s.by && s.est && s.onde && s.g && s.conf, s.id); assert.ok(P.FAM.some(f => f[0] && f[0] === s.fam), s.id);
    assert.ok(/^[CGASN]*$/.test(s.mk), s.id); assert.ok(/^https:\/\/[a-z.-]+\/[^\s]+$/.test(s.u), s.id); assert.ok(!/[\u2013\u2014]/.test(JSON.stringify(s)), s.id);
    // the chords and the frets on the Mi string are written out in the file: here they are checked against the theory of the app
    const k = T.KBY[s.k], toks = s.g.split(/\s+/), names = s.a.split(/\s+/), frets = s.c.split(/\s+/); assert.strictEqual(names.length, toks.length, s.id); assert.strictEqual(frets.length, toks.length, s.id);
    toks.forEach((tok, i) => {
      if (tok === '|'){ assert.strictEqual(names[i], '|'); assert.strictEqual(frets[i], '|'); return; }
      const c = M.chord(tok); assert.ok(c, s.id + ' ' + tok); const e = X.evs(k, [c], 0)[0], m = /^([^m\/]+)(m)?(?:\/(.+))?$/.exec(names[i]); assert.ok(m, s.id + ' ' + names[i]);
      assert.strictEqual(pcOf(m[1]), e.pc, s.id + ' ' + tok); assert.strictEqual(!!m[2], e.q === 'm', s.id + ' ' + tok); if (c.b) assert.strictEqual(pcOf(m[3]), e.b, s.id + ' ' + tok); else assert.ok(!m[3], s.id);
      assert.strictEqual(+frets[i], T.fretOf(0, e.pc, 0), s.id + ' ' + tok);
    });
    // the same two fields, as the app itself would write them. One song is charted in Solb: its chords stay in flats, with k in Fá#.
    const wr = P.written(k, s.g); assert.strictEqual(s.c, wr.c, s.id); if (s.id !== 'f-nao-deixe-o-mar-te-engolir') assert.strictEqual(s.a, wr.a, s.id);
    // how the key is said: the 1 of the square, or its 6 when the song rests there. One song opens on the 6 made major.
    const tm = /^(.+?)(m)?$/.exec(s.tom); assert.strictEqual(pcOf(tm[1]), T.deg(k, s.casa).pc, s.id); if (s.id !== 'f-geracao-coca-cola') assert.strictEqual(!!tm[2], s.casa === 6, s.id);
    // a song that fits is the wheel of its letter: whole, without its repeated end, or as one of its halves
    if (s.tp === 0){ const d = P.txt(P.BY[s.L]); assert.ok(d.indexOf(s.g) === 0 || s.g.split(' | ').indexOf(d) >= 0, s.id + ' ' + s.g); assert.strictEqual(s.casa, P.BY[s.L].h, s.id); }
    const sp = P.songSpec(s); assert.ok(sp.beats > 0 && sp.chords.length >= 3 && sp.chords.every(c => c.q && c.pc >= 0 && c.pc < 12), s.id);
  });
  // two seals: "conferida" is only what has an answer key checked on the recording; everything else is "pela cifra"
  // A checked song either points to its answer key in songs.js (app) or brings the video and what was heard in it (yt and vg) on its own line.
  const ver = L.filter(s => s.v); assert.deepStrictEqual(ver.filter(s => s.app).map(s => s.app).sort(), QD.songs.map(sg => sg.id).sort());
  ver.forEach(s => { assert.ok(s.yt && s.vg, s.id); if (!s.app) return; const sg = QD.songs.find(x => x.id === s.app); assert.strictEqual(s.k, sg.k, s.id); assert.strictEqual(s.casa, sg.home, s.id); assert.strictEqual(s.yt, sg.yt); assert.strictEqual(s.vg, sg.src.g); });
  L.filter(s => !s.v).forEach(s => assert.ok(!s.yt && !s.vg && !s.app, s.id));
  // the wheel of the letter in the key of the song; a variation plays its own degrees, a bar each, with the bass that the chord asks for
  const wy = L.find(s => s.id === 'a-with-or-without-you'), sw = P.songSpec(wy); assert.deepStrictEqual(sw.chords.map(c => c.pc), [2,9,11,7,2,9,11,7]);
  const eva = L.find(s => s.id === 'a-eva'), se = P.songSpec(eva); assert.strictEqual(eva.g, '1 5/7 6 6/5 4 4/3 2m 5'); assert.strictEqual(se.chords.length, 8); assert.strictEqual(se.beats, 32); assert.strictEqual(se.chords[1].b, T.deg(T.KBY[eva.k], 7).pc);
  const lb = L.find(s => s.id === 'b-la-bamba'), sl = P.songSpec(lb); assert.strictEqual(sl.chords.length, 8, 'a short variation plays twice'); assert.deepStrictEqual(sl.chords.slice(0, 4).map(c => c.d), [1,4,5,4]);
  // the song of the day: an anchor of an open letter first; then the favourites; then the lowest rating. The songs left out are respected.
  reset(); onDay(0);
  for (let i = 0; i < 40; i++){ const s = P.pickSong(); assert.ok(s.mk.indexOf('N') >= 0 && (s.L === 'A' || s.L === 'B') && s.tp === 0); }
  const an = P.anchors('A').concat(P.anchors('B')).map(s => s.id); assert.strictEqual(P.pickSong(an.slice(1)).id, an[0]);
  an.forEach(id => rateP('pM:' + id, 3)); for (let i = 0; i < 40; i++){ const s = P.pickSong(); assert.ok(s.mk.indexOf('G') >= 0 && s.mk.indexOf('N') < 0 && (s.L === 'A' || s.L === 'B')); }
  L.filter(s => s.tp === 0 && (s.L === 'A' || s.L === 'B')).forEach(s => rateP('pM:' + s.id, s.id === 'b-asa-branca' ? 1 : 3)); assert.strictEqual(P.pickSong().id, 'b-asa-branca'); assert.notStrictEqual(P.pickSong(['b-asa-branca']).id, 'b-asa-branca');
});
t('progressões: módulos, registro próprio e curso de ouvido', () => {
  assert.deepStrictEqual(QD.porder, ['ppasseio','pouvir','pcantar','pletra','pditado','pmm','pfund','ppenta','pgirar','pmusica']);
  reset(); onDay(0);
  QD.porder.forEach(id => {
    const m = QD.mods[id]; assert.strictEqual(m.sp, 'p'); assert.ok(m.n && m.sub && typeof m.status === 'function' && typeof m.status() === 'string' && m.status().length > 3, id);
    assert.ok((typeof m.sem === 'function') !== (typeof m.com === 'function'), id + ': by ear or with the bass, never both'); assert.ok(m.free && m.free[m.sem ? 'sem' : 'com'] > 0, id); assert.ok(QD.order.indexOf(id) < 0, id);
  });
  assert.deepStrictEqual(QD.porder.filter(id => QD.mods[id].sem), ['ppasseio','pouvir','pcantar','pletra','pditado','pmm']);
  // the square keeps its own list, sessions and panel
  assert.deepStrictEqual(QD.order, SQ8); Object.keys(QD.plans).forEach(p => QD.plans[p].forEach(b => assert.ok(SQ8.indexOf(b[0]) >= 0)));
  // nothing of this trail enters the spaced repetition of the square: the answers stay in the log, and every id starts with p
  ansP(1, 'A', 'A'); rateP('pS:A', 3, 'C'); tick(); D.grade('p:g:A', true, 500, '1564', true); tick(); D.grade('p:m:M', false, 500, 'm', true); tick(); D.grade('p:t:C', true, 500, null, true);
  assert.deepStrictEqual(Object.keys(D.get().it), []); assert.strictEqual(D.dueCount(), 0); assert.ok(D.get().log.length === 5 && D.get().log.every(e => e[1].charAt(0) === 'p'));
  // the status lines read the same record
  assert.ok(/1 passeio · o próximo é em Sol/.test(QD.mods.ppasseio.status()), QD.mods.ppasseio.status()); assert.ok(/^1 de 6 letras · hoje: B/.test(QD.mods.pouvir.status()), QD.mods.pouvir.status());
  assert.ok(/Nível 1 de 5 · 100% nas últimas 1/.test(QD.mods.pletra.status()), QD.mods.pletra.status()); assert.ok(/100% nas últimas 1/.test(QD.mods.pditado.status())); assert.ok(/0% nas últimas 1/.test(QD.mods.pmm.status()));
  // the ear course: five lessons in order; a lesson is closed when it passes 90%
  assert.strictEqual(P.BEATO.length, 5); assert.strictEqual(new Set(P.BEATO.map(x => x.id)).size, 5); P.BEATO.forEach(x => assert.ok(x.n && x.ch && x.why && /^section\/\d+\//.test(x.u), x.id));
  assert.strictEqual(P.beatoNext().id, 'tri'); rateP('pB:tri', 2); assert.strictEqual(P.beatoNext().id, 'tri'); rateP('pB:tri', 3); assert.strictEqual(P.beatoNext().id, 'p1');
  P.BEATO.forEach(x => rateP('pB:' + x.id, 3)); assert.strictEqual(P.beatoNext(), null);
  // the questions for the teacher fit the doubts list (240 characters) and have no long dashes
  assert.strictEqual(new Set(P.DV).size, P.DV.length); P.DV.forEach(x => assert.ok(x.length > 20 && x.length <= 240 && !/[\u2013\u2014]/.test(x)));
  clock = null;
});
t('página: uma aba para cada trilha e um número de versão só', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  // each trail has its tab and its panel, and the list in the script is the list of buttons, in the same order
  const tabs = Array.from(html.matchAll(/<button role="tab" data-tab="([a-z]+)"/g)).map(m => m[1]);
  assert.deepStrictEqual(tabs, ['hoje','quadrado','progressoes','teoria','mapa','teste','bases','regras']);
  assert.ok(html.indexOf("const TAB_IDS = ['" + tabs.join("','") + "'];") > 0, 'TAB_IDS igual à barra de abas');
  tabs.forEach(id => assert.strictEqual(html.split('id="tab-' + id + '"').length, 2, 'um painel para a aba ' + id));
  // the root starts in the panel of the square; core.js takes it to the panel of the tab on screen
  assert.ok(/<section class="panel" id="tab-quadrado" role="tabpanel" hidden>\s*<div id="qd-root"><\/div>/.test(html));
  // one number for every file the page loads, the same one of versao.json: a publication raises both, and versao.js reads its own from the address
  const vs = Array.from(html.matchAll(/\?v=(\d+)"/g)).map(m => +m[1]), V = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'versao.json'), 'utf8')).v;
  assert.ok(Number.isInteger(V) && vs.length === FILES.length + 2 && vs.every(v => v === V), 'index.html e versao.json com o mesmo número: ' + vs.join(' ') + ' e ' + V);
  assert.ok(/<script src="versao\.js\?v=\d+"><\/script>\s*<\/body>/.test(html), 'versao.js é o último script da página');
});
console.log('\n' + n + ' grupos de teste passaram.');

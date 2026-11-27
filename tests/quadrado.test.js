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
  BS.commit(d => { for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) d.quad.log.push([now - k * day - i * 1000, 'n:1:' + (i % 2 ? 'M' : 'm'), 1, 900, 'm']); });
  assert.strictEqual(M.rec(), 1, 'quatro certas em dois dias passam o nível');
  BS.commit(d => { for (let i = 0; i < 4; i++) d.quad.log.push([now - i * 1000 - 5, 'n:2:5', 1, 900, '5']); });
  assert.strictEqual(M.rec(), 1, 'um dia só não passa');
  D.setPf({ ml: 4 }); assert.strictEqual(M.cur(), 4); D.setPf({ ml: null }); assert.strictEqual(M.cur(), 1);
  assert.ok(/^Nível 2: Uma função no menor · 100% nas últimas 4$/.test(M.status()), M.status());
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
  // course order on the home screen, even though m-menor.js loads after m-cores.js
  assert.deepStrictEqual(QD.order, ['decorar','desenhos','sensacoes','menor','cores']);
  assert.ok(FILES.indexOf('m-menor.js') > FILES.indexOf('m-cores.js'));
  // guided sessions keep their size: 28 questions without the bass, 12 tasks with it
  assert.deepStrictEqual(Object.keys(QD.plans).map(p => QD.plans[p].reduce((s, b) => s + b[2], 0)), [28, 12]);
  QD.order.forEach(id => { const m = QD.mods[id]; assert.ok(m.n && m.sub && typeof m.sem === 'function' && typeof m.com === 'function' && typeof m.status === 'function'); });
  Object.keys(QD.plans).forEach(p => QD.plans[p].forEach(b => assert.ok(QD.mods[b[0]] && QD.mods[b[0]][b[1]], b[0])));
});
console.log('\n' + n + ' grupos de teste passaram.');

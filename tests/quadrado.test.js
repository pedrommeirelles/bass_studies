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
  T.KEYS.forEach(k => Object.keys(T.SHAPES).forEach(sid => {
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
  assert.deepStrictEqual(QD.order, ['decorar','desenhos','sensacoes','cores']);
  QD.order.forEach(id => { const m = QD.mods[id]; assert.ok(m.n && m.sub && typeof m.sem === 'function' && typeof m.com === 'function' && typeof m.status === 'function'); });
  Object.keys(QD.plans).forEach(p => QD.plans[p].forEach(b => assert.ok(QD.mods[b[0]] && QD.mods[b[0]][b[1]], b[0])));
});
console.log('\n' + n + ' grupos de teste passaram.');

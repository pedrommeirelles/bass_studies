/* Módulo 5: dentro ou fora. O quadrado é a base; o que foge dele, o ouvido acusa.
   Gerador: um loop de T.LOOPS que abre na casa e troca um compasso por uma saída, no lugar típico dela.
   Camadas: A dentro do tom, B empréstimos, C avançadas. Níveis: 1 dentro ou fora; 2 em que compasso; 3 que saída foi (A e B); 4 saídas avançadas (C).
   Respostas no registro: x:NÍVEL:SAÍDA (x:1:in quando a base fica no quadrado). No baixo: xB:SAÍDA. */
(function(){
'use strict';
const QD = window.QD, T = QD.T, D = QD.D, U = QD.U, A = QD.A;
const LV = [ ['1','Dentro ou fora'], ['2','Em que compasso'], ['3','Que saída foi'], ['4','Saídas avançadas'] ];
const ORD = ['1º','2º','3º','4º'];
// The guided session asks three questions a day, so a level is passed with three answers on each of two days.
const PASS = 3;
// A chord is { d, a, q, b, ln }: degree of the major key, semitones up or down, quality, bass (another { d, a }) and a line of single notes on top.
// Each exit says where it typically goes and why it counts as one (why): its root is not one of the four notes of the square (root),
// it has a note outside the key (note) or the bass is not on the root (bass).
// A rule replaces a bar whose degree is in rep, when the bar before is in pv (and not in npv) and the bar after is in nx; the loop goes round.
// keep: a degree that has to stay in another bar, so the key stays clear when the exit leans towards a neighbour key.
const EX = [
  { id:'2m', ly:'A', n:'2 menor', s:'2m', o:'relativo do 4', h:'a casa da sogra com cor menor', why:'root', near:'II', rep:[4], c:{ d:2, q:'m' },
    feel:'É o 4 trocado pelo relativo dele: a casa da sogra com cor menor. Continua no tom, mas o baixo sai do quadrado. Já a troca do 1 pelo 6 fica dentro.' },
  { id:'3m', ly:'A', n:'3 menor', s:'3m', o:'do próprio tom', h:'sombra da tônica', why:'root', near:'1t', rep:[5,1], nx:[6,4], c:{ d:3, q:'m' },
    feel:'Acorde menor do próprio tom, com a fundamental uma casa atrás do 4. Soa como uma sombra da tônica e não pede a volta.' },
  { id:'1t', ly:'A', n:'Baixo na terça', s:'1/3', o:'o 1 com o 3 no baixo', h:'a tônica fica mais leve', why:'bass', near:'3m', rep:[5,6,1], nx:[4], c:{ d:1, q:'M', b:{ d:3 } },
    feel:'O acorde é o 1, mas o baixo toca a terça: a tônica fica mais leve e escorrega para o 4. O baixo sai do quadrado sem o acorde sair.' },
  { id:'II', ly:'B', n:'2 maior', s:'2M', o:'do lídio', h:'alegre, etéreo', why:'root', near:'2m', rep:[4,6,1], nx:[5], npv:[5], c:{ d:2, q:'M' },
    feel:'Empréstimo do lídio: som alegre, etéreo, espacial. O 2, que no tom é menor, vem maior e chama o 5.' },
  { id:'bVII', ly:'B', n:'b7 maior', s:'b7', o:'do mixolídio', h:'choca a harmonia', why:'root', near:'v', rep:[4,6,5,1], nx:[1,4], keep:5, c:{ d:7, a:-1, q:'M' },
    feel:'Empréstimo do mixolídio: acorde maior um tom abaixo da casa. Choca a harmonia.' },
  { id:'v', ly:'B', n:'5 menor', s:'5m', o:'do mixolídio', h:'o 5 deixa de pedir a volta', why:'note', near:'bVII', rep:[5], nx:[4], keep:5, c:{ d:5, q:'m' },
    feel:'Empréstimo do mixolídio: o 5 vem menor e deixa de pedir a volta. O baixo fica no quadrado; quem sai é a cor.' },
  { id:'iv', ly:'B', n:'4 menor', s:'4m', o:'do menor homônimo', h:'a casa da sogra escurece', why:'note', near:'bVI', rep:[5,6,1], pv:[4], nx:[1,5], c:{ d:4, q:'m' },
    feel:'Empréstimo do menor homônimo: a casa da sogra escurece. O baixo fica no 4; quem sai é a cor.' },
  { id:'bVI', ly:'B', n:'b6 maior', s:'b6', o:'do menor homônimo', h:'escurece de repente', why:'root', near:'iv', rep:[4,6], nx:[5,1], c:{ d:6, a:-1, q:'M' },
    feel:'Empréstimo do menor homônimo: escurece o tom maior de repente. É o b6 do triângulo menor, uma casa à frente do 5.' },
  { id:'bIII', ly:'B', n:'b3 maior', s:'b3', o:'do menor homônimo', h:'escurece o tom maior', why:'root', near:'bVI', rep:[5,6,1], nx:[4], keep:5, c:{ d:3, a:-1, q:'M' },
    feel:'Empréstimo do menor homônimo: acorde maior com a fundamental três casas à frente da tônica. Escurece o tom maior.' },
  { id:'III', ly:'B', n:'3 maior', s:'3M', o:'5 do relativo', h:'puxa para o 6', why:'root', near:'3m', rep:[5,4,1], nx:[6], c:{ d:3, q:'M' },
    feel:'É a dominante do relativo, o mesmo 5 maior do tom menor: som das Arábias, puxando para o 6.' },
  { id:'s4', ly:'C', n:'2-5 para o 4', s:'2-5', o:'2 e 5 de outro grau', h:'chamada para o 4', why:'note', near:'s2', rep:[5,6,1], nx:[4], keep:5, c:[{ d:5, q:'m7' }, { d:1, q:'7' }],
    feel:'O 2 e o 5 de outro grau: a chamada que prepara a chegada no 4.' },
  { id:'s6', ly:'C', n:'2-5 para o 6', s:'2-5', o:'2 e 5 de outro grau', h:'chamada para o 6', why:'root', near:'dec', rep:[5,4,1], nx:[6], c:[{ d:7, q:'h7' }, { d:3, q:'7' }],
    feel:'O 2 e o 5 de outro grau: a chamada que prepara a chegada no 6, a relativa.' },
  // The target is not in the square either: the 2 minor comes in the place of the 4 that follows.
  { id:'s2', ly:'C', n:'2-5 para o 2', s:'2-5', o:'2 e 5 de outro grau', h:'chamada para o 2 menor', why:'root', near:'s6', rep:[5,6,1], nx:[4], keep:5, c:[{ d:3, q:'h7' }, { d:6, q:'7' }], then:{ d:2, q:'m' }, ts:'2m',
    feel:'O 2 e o 5 de outro grau: a chamada que prepara o 2 menor, que entra no lugar do 4.' },
  { id:'dim', ly:'C', n:'Diminuto', s:'°', o:'meio tom abaixo do próximo', h:'tensão e melancolia', why:'root', near:'s6',
    rules:[ { rep:[5,4,1], nx:[6], c:{ d:5, a:1, q:'d7' }, s:'#5°' }, { rep:[4,6,1], nx:[5], npv:[5], c:{ d:4, a:1, q:'d7' }, s:'#4°' } ],
    feel:'Muita tensão, com melancolia. O diminuto vem meio tom abaixo do acorde seguinte e resolve subindo.' },
  { id:'dec', ly:'C', g:'a', n:'Cadência deceptiva', s:'3(7)', o:'chama o 6, cai no 4', h:'surpresa', why:'root', near:'s6', rep:[5,6,1], nx:[4], c:{ d:3, q:'7' },
    feel:'O 3 maior com sétima é a dominante do relativo e chama o 6. A base cai no 4: resolve onde não se espera.' },
  { id:'l7', ly:'C', g:'a', n:'Linha de sétimas', s:'linha', o:'8, 7M, 7, 6 sobre o 6', h:'a voz de dentro desce', why:'note', near:'ped', rep:[6], c:{ d:6, q:'m', ln:[0,-1,-2,-3] },
    feel:'O acorde é o 6 e o baixo não sai do quadrado. Uma voz de dentro desce de meio em meio tom: 8, 7M, 7, 6.' },
  // The bass holds the home under the second and third bars.
  { id:'ped', ly:'C', n:'Baixo pedal', s:'/1', o:'o baixo fica parado', h:'os acordes andam por cima', why:'bass', near:'l7', rules:[ { ped:1 } ],
    feel:'Os acordes andam e o baixo fica parado na casa.' }
];
const BY = {}, AB = EX.filter(x => x.ly !== 'C'), CC = EX.filter(x => x.ly === 'C');
// Loops that open at home: the first bar sets the key and is never replaced.
const POOL = T.LOOPS.filter(l => l[0] === 1), ALL = [];
const sq = d => ({ d, q: T.TQ[d - 1] });
function fits(lp, i, r){
  if (r.ped) return i === 1 && lp[1] !== 1 && lp[2] !== 1;
  const pv = lp[(i + 3) % 4], nx = lp[(i + 1) % 4], used = r.then ? [i, i + 1] : [i];
  return i > 0 && used[used.length - 1] < 4 && r.rep.indexOf(lp[i]) >= 0 && (!r.pv || r.pv.indexOf(pv) >= 0) && (!r.npv || r.npv.indexOf(pv) < 0) && (!r.nx || r.nx.indexOf(nx) >= 0)
    && (!r.keep || lp.some((d, j) => d === r.keep && used.indexOf(j) < 0));
}
// One generated loop: lp (the loop it came from), x (the exit), bar (where it starts), out (bars that leave the square), bars (chords) and labs (labels).
function build(lp, x, i, r){
  const bars = lp.map(d => [sq(d)]), labs = lp.map(String), out = [i];
  if (r.ped) [1, 2].forEach(j => { bars[j] = [Object.assign(sq(lp[j]), { b:{ d:1 } })]; labs[j] = lp[j] + x.s; if (j > i) out.push(j); });
  else { bars[i] = [].concat(r.c); labs[i] = r.s || x.s; if (r.then){ bars[i + 1] = [r.then]; labs[i + 1] = r.ts; out.push(i + 1); } }
  return { lp, x: x.id, bar: i, out, bars, labs };
}
// Every place where each exit fits. Two loops that end up the same count once.
EX.forEach(x => {
  BY[x.id] = x; x.items = []; const seen = {};
  (x.rules || [x]).forEach(r => POOL.forEach(lp => { for (let i = 1; i < 4; i++){ if (!fits(lp, i, r)) continue; const it = build(lp, x, i, r), key = it.labs.join(' '); if (!seen[key]){ seen[key] = 1; x.items.push(it); ALL.push(it); } } }));
});
let last = '';
function gen(set){ let x; do { x = T.pick(set); } while (set.length > 1 && x.id === last); last = x.id; return T.pick(x.items); }
function pure(lp){ lp = lp || T.pick(POOL); return { lp, x:null, bar:-1, out:[], bars: lp.map(d => [sq(d)]), labs: lp.map(String) }; }
function nt(k, c){ return T.note((k.L + c.d - 1) % 7, k.pc + T.MAJ[c.d - 1] + (c.a || 0)); }
function lab(c){ return (c.a < 0 ? 'b' : c.a > 0 ? '#' : '') + c.d; }
function cname(k, c){ return T.chordName(nt(k, c), c.q) + (c.b ? '/' + nt(k, c.b).n : ''); }
// Chord names of each bar, in the key.
function names(k, it){ return it.bars.map(b => b.map(c => cname(k, c)).join(' ')); }
// One bar as audio events from beat `at`: the chords share the bar and the line goes on top, one note a beat.
function evs(k, bar, at){
  const out = [], dur = 4 / bar.length;
  bar.forEach((c, j) => {
    const r = nt(k, c), e = { at: at + j * dur, dur, pc: r.pc, q: c.q, d: c.d }; if (c.b) e.b = nt(k, c.b).pc; out.push(e);
    if (c.ln){ const top = 67 + T.mod(r.pc - 67, 12); c.ln.forEach((s, n) => out.push({ at: at + n, dur:1, one: top + s })); }
  });
  return out;
}
// Two turns and a rest at home. With cmp the first turn stays in the square; with loop it is one turn that goes round, for playing along.
function spec(k, it, o){
  o = o || {}; const ch = []; let at = 0;
  const turn = bars => bars.forEach(b => { evs(k, b, at).forEach(e => ch.push(e)); at += 4; });
  if (o.loop) turn(it.bars);
  else { turn(o.cmp ? pure(it.lp).bars : it.bars); turn(it.bars); ch.push({ at, dur:4, pc: k.pc, q:'M', d:1 }); at += 4; }
  return { bpm: o.bpm || (o.loop ? 84 : 88), beats: at, chords: ch, drums:true, bass: o.bass === false ? 0 : 1, loop: !!o.loop, times:1, count:true };
}
const low = s => s.charAt(0).toLowerCase() + s.slice(1);
const art = x => (x.g || 'o') + ' <b>' + low(x.n) + '</b>';
function tell(k, it){
  const x = BY[it.x], nm = names(k, it), at = 'No ' + ORD[it.bar] + ' compasso';
  const s = x.id === 'ped' ? 'No 2º e no 3º compasso o baixo ficou em <b>' + k.n + '</b> (' + nm[1] + ', ' + nm[2] + ')'
    : x.id === 'l7' ? at + ', sobre <b>' + nm[it.bar] + '</b>, uma voz desce ' + [{ d:6 }, { d:5, a:1 }, { d:5 }, { d:4, a:1 }].map(c => nt(k, c).n).join(', ')
    : at + ' entrou <b>' + nm[it.bar] + '</b>';
  return s + ': é ' + art(x) + '. ' + x.feel;
}
function inKey(k, it){ return 'Em ' + k.n + ' maior: ' + names(k, it).map((n, j) => it.out.indexOf(j) >= 0 ? '<b>' + n + '</b>' : n).join(' · ') + '.'; }
function reveal(sl, it){ it.labs.forEach((l, j) => sl.set(j, l, it.out.indexOf(j) >= 0 ? 'out' : 'on')); }
function rec(){ for (let i = 0; i < LV.length; i++) if (!D.passed('x:' + LV[i][0] + ':', PASS)) return i; return LV.length - 1; }
function cur(){ const s = D.get().pf.xl; return (typeof s === 'number' && s >= 0 && s < LV.length) ? s : rec(); }
function head(onChange){
  const w = U.el('div', 'qd-lv'), r = rec(), c = cur();
  w.appendChild(U.el('label', 'small muted', 'Nível'));
  const s = U.el('select', 'qd-sel'); s.setAttribute('aria-label', 'Nível');
  LV.forEach((l, i) => { const o = U.el('option', '', (i + 1) + '. ' + l[1] + (i === r ? ' (recomendado)' : '')); o.value = String(i); s.appendChild(o); });
  s.value = String(c);
  s.addEventListener('change', () => { const i = +s.value; D.setPf({ xl: i === rec() ? null : i }); onChange(); });
  w.appendChild(s); return w;
}
// Answer buttons, with a second line when there is one. Marks right and wrong, then calls done(answer).
// Three options are the bars of level 2: they line up under the four bars, and the first place stays with the home.
function opts(h, list, right, done){
  const bars = list.length === 3, w = U.el('div', 'qd-opts ' + (bars ? 'qd-bars' : 'n2') + (list.length > 3 ? ' qd-x4' : '')); h.appendChild(w);
  if (bars) w.appendChild(U.el('div', 'qd-home small muted', 'casa'));
  list.forEach(o => { const b = U.btn(o[1] + (o[2] ? '<small>' + o[2] + '</small>' : ''), 'qd-opt' + (o[2] ? ' qd-opt2' : ''), () => {
    w.querySelectorAll('button').forEach(x => { x.disabled = true; if (x.dataset.a === right) x.classList.add('ok'); });
    if (o[0] !== right) b.classList.add('bad'); done(o[0]);
  }); b.dataset.a = o[0]; w.appendChild(b); });
}
// Four options in the order of the lesson: the answer, the exit closest to it and two more of the same layers.
function choices(id, set){
  const x = BY[id], ids = [id, x.near].concat(T.shuf(set.filter(y => y.id !== id && y.id !== x.near)).slice(0, 2).map(y => y.id));
  return set.filter(y => ids.indexOf(y.id) >= 0);
}
const TEXT = {
  '1':'A casa abre o loop. A base fica no quadrado (1 5 6 4) ou sai dele em algum compasso?',
  '2':'A casa abre o loop e um dos outros três compassos sai do quadrado. Qual?',
  '3':'A casa abre o loop e a base sai do quadrado em um compasso. Que saída foi?',
  '4':'A casa abre o loop e depois vem uma saída avançada. Qual?'
};
function ask(h, lv, next){
  const k = T.pick(T.KEYS), t0 = Date.now(), set = lv === '4' ? CC : AB, it = lv === '1' && T.rnd(2) ? pure() : gen(set);
  const ans = lv === '1' ? (it.x ? 'out' : 'in') : lv === '2' ? String(it.bar + 1) : it.x, id = 'x:' + lv + ':' + (it.x || 'in');
  const list = lv === '1' ? [['in','Dentro','só 1 5 6 4'], ['out','Fora','tem saída']] : lv === '2' ? [['2','2º'], ['3','3º'], ['4','4º']] : choices(it.x, set).map(x => [x.id, x.n, x.o]);
  QD.cur = { id, type:'pick', ans };
  h.appendChild(U.el('p', 'qd-q', TEXT[lv]));
  const sl = U.slots(ORD);
  const play = cmp => U.playBtn(cmp ? 'Comparar: quadrado, depois a saída' : 'Ouvir a base', () => spec(k, it, { cmp }), { onChord: c => sl.now(Math.floor(c.at / 4) % 4) });
  const pb = play(false); h.appendChild(pb); h.appendChild(sl);
  opts(h, list, ans, a => {
    const ok = a === ans, miss = ok || !it.x ? '' : lv === '2' ? ' Você marcou o ' + a + 'º.' : lv === '1' ? '' : ' Você marcou ' + low(BY[a].n) + '.';
    D.grade(id, ok, Date.now() - t0, a, true);
    reveal(sl, it); if (it.x) h.appendChild(play(true));
    U.fb(h, ok, (it.x ? tell(k, it) + miss : 'Ficou tudo no quadrado: ' + it.lp.join(' ') + '.') + ' ' + inKey(k, it), () => next(ok));
  });
  pb.click();
}
function sem(host, n, done){
  let i = 0, ok = 0; const top = U.el('div', ''), inner = U.el('div', 'qd-box'); host.appendChild(top); host.appendChild(inner);
  const step = () => {
    A.stop(); top.innerHTML = ''; inner.innerHTML = '';
    if (i >= n){ done({ n, ok }); return; }
    top.appendChild(head(step));
    inner.appendChild(U.el('div', 'qd-prog mono small muted', (i + 1) + ' de ' + n));
    ask(inner, LV[cur()][0], r => { if (r) ok++; i++; step(); });
  };
  step();
}
const NUM = ['', 'uma casa', 'duas casas', 'três casas', 'quatro casas', 'cinco casas'];
// Where an outside root sits next to the T on the Lá string: inside the window on screen, the fret closest to a note of the shape on the same string.
function spot(k, c){
  const ps = T.shape(k, 'TA'), lo = T.shapeLo(ps), r = nt(k, c); let best = null;
  [1, 0].forEach(si => { for (let f = lo; f <= lo + 7; f++){ if ((T.STR[si].m + f) % 12 !== r.pc) continue;
    ps.filter(p => p.si === si).forEach(p => { const dist = Math.abs(f - p.f); if (!best || dist < best.dist) best = { si, f, dist, p }; }); } });
  return { si: best.si, f: best.f, l: lab(c), nt: r, txt: NUM[best.dist] + (best.f > best.p.f ? ' à frente' : ' atrás') + ' do ' + best.p.l + ', na corda ' + T.STR[best.si].n };
}
// With the bass: a bassless loop in a hidden key, with one bar outside the square. Only exits whose root is outside, the least practised first.
const COM = AB.filter(x => x.why === 'root');
function com(host, n, done){
  const q = D.get(), sc = x => ((q.st['xB:' + x.id] || {}).r || 0) + Math.random() * 0.9;
  const order = COM.slice().sort((a, b) => sc(a) - sc(b)), list = [];
  while (list.length < n) order.forEach(x => { if (list.length < n) list.push(x); });
  U.loop(host, n, (h, i, next) => {
    const x = list[i], it = T.pick(x.items), k = T.pick(T.KEYS), rid = 'xB:' + x.id; let bass = false;
    QD.cur = { id: rid, type:'rate' };
    h.appendChild(U.el('p', 'qd-q', 'Base sem baixo, em tom sorteado, com um compasso fora do quadrado. Ache a casa, toque as fundamentais e cace a nota de fora.'));
    h.appendChild(U.el('p', 'small', 'A casa abre o loop. O compasso que não couber no T nem no triângulo é a saída: a fundamental dele fica por perto.'));
    const sl = U.slots(ORD); h.appendChild(sl);
    const row = U.el('div', 'row');
    row.appendChild(U.playBtn('Tocar a base', () => spec(k, it, { loop:true, bass }), { onChord: c => sl.now(Math.floor(c.at / 4) % 4) }));
    const bb = U.btn('Baixo: desligado', '', () => { bass = !bass; bb.innerHTML = 'Baixo: ' + (bass ? 'ligado' : 'desligado'); bb.setAttribute('aria-pressed', bass ? 'true' : 'false'); A.setBass(bass); });
    bb.setAttribute('aria-pressed', 'false'); row.appendChild(bb); h.appendChild(row);
    const rv = U.el('div', 'qd-reveal'), r2 = U.el('div', 'row');
    r2.appendChild(U.btn('Revelar o tom', 'ghost qd-rvk', function(){ this.disabled = true; rv.insertBefore(U.el('p', '', '<b>' + k.n + ' maior</b>: ' + T.sqText(k)), rv.firstChild); }));
    r2.appendChild(U.btn('Revelar a saída', 'ghost qd-rvx', function(){
      this.disabled = true; reveal(sl, it); const sp = spot(k, x.c), nk = U.shapeNeck(k, 'TA'); nk.set(sp.si, sp.f, sp.l, 'x');
      rv.appendChild(U.el('p', '', 'No ' + ORD[it.bar] + ' compasso: <b>' + names(k, it)[it.bar] + '</b>, ' + art(x) + '. No T, a fundamental fica ' + sp.txt + '.'));
      rv.appendChild(nk);
    }));
    h.appendChild(r2); h.appendChild(rv);
    h.appendChild(U.el('p', 'small muted', 'Ligar o baixo serve para conferir as suas fundamentais. Como saiu?'));
    h.appendChild(U.rate3(r => { D.rate(rid, r); next(r >= 2); }, ['Com ajuda','Na 2ª volta','De primeira']));
  }, done);
}
// Lines for the ear table of the panel: one per level that already has answers, with the exit that is missed most.
function rows(){
  const out = [];
  LV.forEach(l => {
    const pre = 'x:' + l[0] + ':', a = D.acc(pre), miss = {}; if (!a.n) return;
    D.entries(pre).forEach(e => { if (!e[2]){ const id = e[1].slice(pre.length); miss[id] = (miss[id] || 0) + 1; } });
    const top = Object.keys(miss).sort((x, y) => miss[y] - miss[x])[0];
    const note = !top ? '' : top === 'in' ? 'acusa saída onde não houve' : BY[top] ? (l[0] === '1' ? 'passa batido: ' : 'erra mais: ') + low(BY[top].n) : '';
    out.push('<tr><td><b>' + l[1] + '</b></td><td class="mono">' + Math.round(100 * a.p) + '% de ' + a.n + '</td><td class="small muted">' + note + '</td></tr>');
  });
  return out.length ? '<tr><th colspan="3">Saídas do quadrado</th></tr>' + out.join('') : '';
}
// Example of an exit in a key: the bars that leave the square in its first place of each rule.
function eg(k, x){
  if (x.id === 'l7') return cname(k, x.c) + ': ' + [{ d:6 }, { d:5, a:1 }, { d:5 }, { d:4, a:1 }].map(c => nt(k, c).n).join(', ');
  const seen = []; x.items.forEach(it => { const s = it.out.map(j => names(k, it)[j]).join(', '); if (seen.indexOf(s) < 0) seen.push(s); });
  return seen.slice(0, (x.rules || [x]).length).join(' ou ');
}
// Summary for the rules card.
function rule(){
  const w = U.el('div', ''), C = T.KBY.C;
  w.appendChild(U.el('p', '', '<b>Saídas do quadrado.</b> O que foge das quatro notas, o ouvido acusa. Trocar o 1 pelo 6 ainda é quadrado; trocar o 4 pelo 2 menor já é saída.'));
  w.appendChild(U.el('div', 't-tbl', '<table><tr><th>Saída</th><th>Em Dó</th><th>De onde vem, como soa</th></tr>' + EX.map(x => '<tr><td><b>' + x.n + '</b></td><td>' + eg(C, x) + '</td><td>' + x.o + ': ' + x.h + '</td></tr>').join('') + '</table>'));
  return w;
}
QD.reg({ id:'saidas', n:'Dentro ou fora', sub:'O que sai do quadrado, o ouvido acusa: onde foi e que saída é', sem, com, free:{ sem:10, com:4 }, levels: LV, rec, cur,
  exits: EX, by: BY, pool: POOL, all: ALL, withBass: COM, gen, pure, choices, names, evs, spec, spot, eg, rows, rule,
  status(){ const c = cur(), a = D.acc('x:' + LV[c][0] + ':', 20); return 'Nível ' + (c + 1) + ': ' + LV[c][1] + (a.n ? ' · ' + Math.round(a.p * 100) + '% nas últimas ' + a.n : ''); } });
})();

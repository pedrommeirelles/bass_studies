/* Progressões, trilha com o baixo: os quatro passos que cada letra percorre com o instrumento na mão.
   Na sessão guiada os quatro trabalham a mesma letra (P.sesL); numa rodada avulsa, cada passo puxa a letra que mais precisa dele.
   1 Fundamentais na corda Mi com a terça oitavada na corda Sol. 2 Uma penta por acorde. 3 Girar os tons, de quinta em quinta ou sorteados
   (preenche a grade letra × tom do painel). 4 Na música: uma música da base, para tocar junto com a gravação.
   Tudo aqui é avaliado com um toque. Os desenhos das pentas saem de P.penta, em p-core.js. */
(function(){
'use strict';
const QD = window.QD, T = QD.T, D = QD.D, U = QD.U, A = QD.A, P = QD.P, B = () => window.BS;
const uniq = l => l.d.filter((d, j) => l.d.indexOf(d) === j);
const bar = (get, set) => (tp, redraw) => tp.appendChild(P.letterBar(get(), id => { set(id); redraw(); }));

/* 1. Fundamentais e terças oitavadas: the whole wheel on the Mi string, each root with its third on the Sol string. */
function fund(host, n, done){
  let L = P.sesL() || P.weak('pF:');
  P.loop(host, n, (h, i, next) => {
    const l = P.BY[L], k = P.keysFor(L, 1, 'pF:')[0], id = 'pF:' + L, ps = uniq(l).map(d => P.pos(k, d)), bb = P.bassBtn();
    QD.cur = { id, type:'rate' };
    h.appendChild(U.el('p', 'qd-q', 'Letra ' + L + ' em ' + P.where(k, l) + ': fundamentais na corda Mi e terças oitavadas na corda Sol.'));
    h.appendChild(U.el('p', 'small', 'Primeiro só as fundamentais, falando os graus: ' + P.txt(l) + '. Depois, cada fundamental com a sua terça oitavada: uma casa à frente no acorde maior, na mesma casa no menor.'));
    const sl = P.slots(k, l); h.appendChild(sl);
    const nk = U.neck({ lo:0, hi:12 }); nk.classList.add('qd-n13'); h.appendChild(nk);
    // The chord of the moment in full colour; the other roots soft, the other thirds outlined.
    const draw = cur => ps.forEach(p => { nk.set(0, p.f, String(p.d), p.d === cur ? 'r' : 's'); nk.set(3, p.g, p.minor ? 'b3' : '3', p.d === cur ? 'r' : 'ok'); });
    draw(l.d[0]);
    h.appendChild(U.el('div', 't-tbl', '<table><tr><th>Acorde</th><th>Corda Mi</th><th>Corda Sol</th></tr>' + ps.map(p => '<tr><td><b>' + p.d + '</b> ' + T.chordName(p.nt, T.TQ[p.d - 1]) + '</td><td class="mono">casa ' + p.f + '</td><td class="mono">casa ' + p.g + (p.minor ? ', a mesma' : ', uma à frente') + '</td></tr>').join('') + '</table>'));
    const row = U.el('div', 'row');
    row.appendChild(U.playBtn('Tocar a base', () => P.spec(k, l, { loop:true, bass: bb.on() ? 1 : 0 }), { onChord: c => { sl.now(c.i); draw(c.d); } })); row.appendChild(bb); h.appendChild(row);
    h.appendChild(U.el('p', 'small muted', 'A base vem sem baixo: ligar o baixo serve para conferir. Como saiu?'));
    h.appendChild(U.rate3(r => { D.rate(id, r, k.id); next(r >= 2); }));
  }, done, bar(() => L, x => { L = x; }));
}

/* 2. Uma penta por acorde: a slow base, two bars for each chord, and the box of each chord on the neck. */
function penta(host, n, done){
  let L = P.sesL() || P.weak('pP:');
  P.loop(host, n, (h, i, next) => {
    const l = P.BY[L], k = P.keysFor(L, 1, 'pP:')[0], id = 'pP:' + L, bb = P.bassBtn(), boxes = {};
    QD.cur = { id, type:'rate' };
    h.appendChild(U.el('p', 'qd-q', 'Letra ' + L + ' em ' + P.where(k, l) + ': uma penta por acorde.'));
    h.appendChild(U.el('p', 'small', 'Penta maior no 1, no 4 e no 5; penta menor no 6. A base é lenta, dois compassos por acorde: suba e desça a penta do acorde da vez, a partir da fundamental. Depois crie.'));
    const sl = P.slots(k, l); h.appendChild(sl);
    const grid = U.el('div', 'qd-pg');
    uniq(l).forEach(d => {
      const nt = T.deg(k, d), minor = T.TQ[d - 1] === 'm', ps = P.penta(nt.pc, minor), fs = ps.map(p => p[1]), b = U.el('div', 'qd-pb');
      b.appendChild(U.el('div', 'small', '<b>' + d + '</b> ' + T.chordName(nt, T.TQ[d - 1]) + ' <span class="muted">penta ' + (minor ? 'menor' : 'maior') + '</span>'));
      b.appendChild(U.neck({ lo: Math.min.apply(null, fs), hi: Math.max.apply(null, fs), marks: ps.map(p => ({ si:p[0], f:p[1], l:p[2], k: p[2] === '1' ? 'r' : 's' })) }));
      b.dataset.d = d; boxes[d] = b; grid.appendChild(b);
    });
    h.appendChild(grid);
    const row = U.el('div', 'row');
    row.appendChild(U.playBtn('Tocar a base lenta', () => P.spec(k, l, { loop:true, per:8, bpm:80, bass: bb.on() ? 1 : 0 }), { onChord: c => { sl.now(c.i); Object.keys(boxes).forEach(d => boxes[d].classList.toggle('now', +d === c.d)); } })); row.appendChild(bb); h.appendChild(row);
    h.appendChild(U.el('p', 'small muted', 'Desenhos a conferir com o Maca: na penta maior, o dedo 2 na fundamental; na menor, o dedo 1. O 3 e o b3 da corda Sol são a terça oitavada. Como saiu?'));
    h.appendChild(U.rate3(r => { D.rate(id, r, k.id); next(r >= 2); }));
  }, done, bar(() => L, x => { L = x; }));
}

/* 3. Girar os tons: one pass through n keys, two turns in each. In fifths until the twelve keys of the letter came out, then drawn.
   One rating for the pass; the keys marked as stuck get "travei". Each key fills its cell of the letter by key grid. */
function girar(host, n, done){
  let L = P.sesL() || P.turnLetter(), drawn = null;
  const tp = U.el('div', 'qd-top'), h = U.el('div', 'qd-box'); host.appendChild(tp); host.appendChild(h);
  const draw = () => {
    A.stop(); tp.innerHTML = ''; h.innerHTML = '';
    const l = P.BY[L], rnd = drawn == null ? P.turned(L) : drawn, keys = rnd ? T.shuf(P.FIFTHS).slice(0, n) : P.turnKeys(L, n), stuck = {}, bb = P.bassBtn();
    QD.cur = { id:'pG:' + L, type:'rate', keys: keys.map(k => k.id) };
    tp.appendChild(P.letterBar(L, x => { L = x; draw(); }));
    const ord = U.el('div', 'chips qd-ord');
    [[false,'de quinta em quinta'],[true,'tons sorteados']].forEach(([v, t]) => { const b = B().chip(t, rnd === v, () => { drawn = v; draw(); }, 'sm'); b.dataset.o = v ? 's' : 'q'; ord.appendChild(b); });
    tp.appendChild(ord);
    h.appendChild(U.el('p', 'qd-q', 'Letra ' + L + ' por ' + keys.length + ' tons, duas voltas em cada. A base muda de tom sozinha.'));
    h.appendChild(U.el('p', 'small', 'Na virada, cante a tônica nova e ache a casa na corda Mi. Toque as fundamentais; quando sair fácil, a penta de cada acorde.'));
    const now = U.el('div', 'qd-now'), sl = U.slots(l.d.map(String)), ks = U.el('div', 'chips qd-keys');
    const chips = keys.map(k => { const b = B().chip(k.n, false, () => { stuck[k.id] = !stuck[k.id]; b.setAttribute('aria-pressed', stuck[k.id] ? 'true' : 'false'); }, 'sm qd-kc'); b.dataset.k = k.id; ks.appendChild(b); return b; });
    const show = j => {
      const k = keys[j], nx = keys[j + 1]; chips.forEach((b, x) => b.classList.toggle('now', x === j));
      now.innerHTML = '<b>' + P.where(k, l) + '</b> <span class="small muted">' + (l.h === 6 ? 'no quadrado de ' + k.n + ' · ' : '') + (nx ? 'a seguir: ' + P.where(nx, l) : 'último tom') + '</span>';
      P.names(k, l).forEach((nm, x) => sl.set(x, nm + '<small>casa ' + P.frets(k, l)[x] + '</small>', 'on'));
    };
    show(0); h.appendChild(now); h.appendChild(sl);
    const row = U.el('div', 'row');
    row.appendChild(U.playBtn('Tocar a base', () => P.turn(l, keys, { bass: bb.on() }), { onChord: c => { show(c.ki); sl.now(c.i); } })); row.appendChild(bb); h.appendChild(row);
    h.appendChild(U.el('p', 'small muted', 'Travou em algum tom? Toque nele para marcar. Depois avalie a passagem inteira.'));
    h.appendChild(ks);
    h.appendChild(U.rate3(r => { P.rateMany(keys.map(k => ['pG:' + L + ':' + k.id, stuck[k.id] ? 1 : r])); done({ n: keys.length, ok: keys.filter(k => !stuck[k.id] && r >= 2).length }); }));
  };
  draw();
}

/* 4. Na música: one song of the base. The key and the chords stay closed until the home has been looked for by ear. */
function musica(host, n, done){
  const skip = []; let again = null;
  P.loop(host, n, (h, i, next) => {
    const s = P.pickSong(skip, P.sesL());
    if (!s){ QD.cur = { id:'pM:', type:'study' }; h.appendChild(U.el('p', 'qd-q', 'Não há mais música nas letras abertas.')); h.appendChild(U.btn('Seguir', 'primary qd-go', () => next(false))); return; }
    QD.cur = { id:'pM:' + s.id, type:'rate', song: s.id };
    h.appendChild(U.el('p', 'qd-q', B().escapeHtml(s.t) + ', ' + B().escapeHtml(s.by) + ': letra ' + s.L + (s.onde === 'música inteira' ? ', na música inteira.' : '. Trecho: ' + B().escapeHtml(s.onde) + '.')));
    h.appendChild(U.el('p', 'small', 'Abra a gravação e ache a casa de ouvido, na corda Mi. Cante o caminho ' + P.txt(P.BY[s.L]) + ' e toque junto: primeiro as fundamentais, depois a linha com a penta de cada acorde.'));
    const row = U.el('div', 'row'), rv = U.el('div', 'qd-reveal');
    row.appendChild(P.ytLink(s));
    row.appendChild(U.btn('Mostrar o tom e os acordes', 'qd-show', function(){ this.disabled = true; rv.appendChild(P.songCard(s, null, { bare:true })); }));
    row.appendChild(U.btn('Trocar de música', 'ghost qd-other', () => { skip.push(s.id); again(); }));
    h.appendChild(row); h.appendChild(rv);
    h.appendChild(U.el('p', 'small muted', (s.v ? '' : 'Leitura pela cifra: se o tom da gravação não bater, confie no ouvido e anote a dúvida. ') + 'Como saiu?'));
    h.appendChild(U.rate3(r => { D.rate('pM:' + s.id, r); next(r >= 2); }));
  }, done, (tp, redraw) => { again = redraw; });
}

const count = prefix => { const q = D.get(), n = P.LET.filter(l => q.st[prefix + l.id]).length; return n + ' de ' + P.LET.length + ' letras'; };
QD.reg({ id:'pfund', sp:'p', n:'Fundamentais e terças', sub:'A roda na corda Mi, com a terça oitavada na corda Sol', com: fund, free:{ com:1 },
  status(){ return count('pF:') + ' · a próxima é a ' + P.weak('pF:'); } });
QD.reg({ id:'ppenta', sp:'p', n:'Uma penta por acorde', sub:'Base lenta e o desenho da penta de cada acorde', com: penta, free:{ com:1 },
  status(){ return count('pP:') + ' · a próxima é a ' + P.weak('pP:'); } });
QD.reg({ id:'pgirar', sp:'p', n:'Girar os tons', sub:'A base muda de tom sozinha. Preenche a grade letra × tom', com: girar, free:{ com:12 }, unit:'tons com esforço ou fluente',
  status(){ const q = D.get(), n = P.LET.reduce((s, l) => s + P.FIFTHS.filter(k => q.st['pG:' + l.id + ':' + k.id]).length, 0); return n + ' de ' + (P.LET.length * 12) + ' casas · a próxima letra é a ' + P.turnLetter(); } });
QD.reg({ id:'pmusica', sp:'p', n:'Na música', sub:'Achar a casa, cantar o caminho e tocar com a gravação', com: musica, free:{ com:1 },
  status(){ const q = D.get(), n = (QD.pbase || []).filter(s => q.st['pM:' + s.id]).length; return n + (n === 1 ? ' música tocada junto' : ' músicas tocadas junto'); } });
})();

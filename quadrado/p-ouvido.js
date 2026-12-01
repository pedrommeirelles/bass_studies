/* Progressões, treinos de som, sem o baixo na mão: decorar o som de cada roda antes de tocar.
   Passeio pelas seis (só ouvir), Ouvir e cantar (a letra do dia), Cantar antes de ouvir (revisão), Que letra é? (níveis 1 a 5,
   com a tabela de trocas), Ditado de graus e Maior ou menor. Os dados e o sorteio estão em p-core.js. */
(function(){
'use strict';
const QD = window.QD, T = QD.T, D = QD.D, U = QD.U, A = QD.A, P = QD.P;
const all = () => P.LET.map(l => l.id);

/* Passeio pelas seis: the six wheels in a row, in the same key. The key walks the cycle of fifths, one step for each tour heard. */
function passeio(host, n, done){
  P.loop(host, n, (h, i, next) => {
    const k = P.FIFTHS[D.entries('p:t:').length % 12], id = 'p:t:' + k.id, t0 = Date.now();
    QD.cur = { id, type:'study' };
    h.appendChild(U.el('p', 'qd-q', 'As seis rodas no quadrado de ' + k.n + ', duas voltas de cada. Só ouça.'));
    h.appendChild(U.el('p', 'small', 'Acompanhe na tela a letra que está tocando. Na segunda volta de cada uma, cante o caminho do baixo com os números.'));
    const w = P.rows(k, P.LET); h.appendChild(w);
    const pb = U.playBtn('Tocar o passeio', () => P.tour(k), { onChord: c => w.mark(c.li, c.i) });
    h.appendChild(pb);
    h.appendChild(U.btn('Ouvi as seis', 'primary qd-go', () => { D.grade(id, true, Date.now() - t0, null, true); next(true); }));
    pb.click();
  }, done);
}

/* Ouvir e cantar: one letter in one key. Two turns with the bass, two without it, one more with it. The rating opens the letter.
   The guided session brings one new letter a day; here the bar of letters also offers the next one, for the day there is time to go ahead. */
const PH = ['com o baixo, cante junto', 'com o baixo, cante junto', 'sem o baixo, cante você', 'sem o baixo, cante você', 'o baixo voltou, confira'];
function ouvir(host, n, done){
  const td = P.today(), ids = td.kind === 'novo' ? (n >= 2 * td.ids.length ? td.ids : td.ids.slice(0, 1)) : [P.weak('pS:')];
  let rounds = P.rounds(ids, n, 'pS:');
  P.loop(host, n, (h, i, next) => {
    const L = rounds[i][0], k = rounds[i][1], l = P.BY[L], id = 'pS:' + L;
    QD.cur = { id, type:'rate' };
    h.appendChild(U.el('p', 'qd-q', 'Letra ' + L + ' em ' + P.where(k, l) + ': ouça e cante o caminho do baixo.'));
    h.appendChild(U.el('p', 'small', 'Cinco voltas. Duas com o baixo: cante junto, dizendo os números. Duas sem ele: cante você o baixo que falta. Na última ele volta, para conferir.'));
    const sl = P.slots(k, l); h.appendChild(sl);
    const ph = U.el('p', 'small qd-phase', l.h === 6 ? 'A casa é o 6: a roda soa menor.' : 'A casa é o 1.');
    const pb = U.playBtn('Ouvir de novo', () => P.sing(k, l), { onChord: c => { sl.now(c.i); ph.textContent = 'Volta ' + (c.r + 1) + ' de 5: ' + PH[c.r] + '.'; } });
    h.appendChild(pb); h.appendChild(ph);
    const anc = P.anchorHtml(L); if (anc) h.appendChild(U.el('p', 'small muted qd-anc', 'Para lembrar do som: ' + anc + '.'));
    h.appendChild(U.el('p', 'small muted', 'Como saiu o canto sem o baixo?'));
    h.appendChild(U.rate3(r => { D.rate(id, r, k.id); next(r >= 2); }));
    pb.click();
  }, done, (tp, redraw, i) => tp.appendChild(P.letterBar(rounds[i][0], x => { rounds = rounds.slice(0, i).concat(P.rounds([x], n - i, 'pS:')); redraw(); }, P.next())));
}

/* Cantar antes de ouvir: the cadence, one turn with the drums alone to sing the path, and the wheel to check. For letters already heard and sung. */
function cantar(host, n, done){
  const td = P.today(), pool = all().filter(P.rated);
  let rounds = P.rounds([td.kind === 'rever' ? td.ids[0] : pool.length ? P.weak('pA:', pool) : P.open()[0]], n, 'pA:');
  P.loop(host, n, (h, i, next) => {
    const L = rounds[i][0], k = rounds[i][1], l = P.BY[L], id = 'pA:' + L;
    QD.cur = { id, type:'rate' };
    h.appendChild(U.el('p', 'qd-q', 'Letra ' + L + ' em ' + P.where(k, l) + ': cante o caminho antes de ouvir.'));
    h.appendChild(U.el('p', 'small', 'A cadência fixa o tom. Depois vem uma volta só com a bateria: é a sua vez de cantar ' + P.txt(l) + ', um por compasso. Em seguida a base toca duas voltas para conferir.'));
    const sl = P.slots(k, l); h.appendChild(sl);
    const ph = U.el('p', 'small qd-phase', 'Três tons seguidos com esforço ou fluente fecham a letra.');
    const pb = U.playBtn('Ouvir de novo', () => P.before(k, l), { onChord: c => { sl.now(c.w ? c.i : -1); ph.textContent = !c.w ? 'Cadência: 1 4 5 1.' : c.r === 0 ? 'Sua vez: cante sem apoio.' : 'Agora confira com a base.'; } });
    h.appendChild(pb); h.appendChild(ph);
    h.appendChild(U.el('p', 'small muted', 'Como saiu o canto antes de ouvir?'));
    h.appendChild(U.rate3(r => { D.rate(id, r, k.id); next(r >= 2); }));
    pb.click();
  }, done, (tp, redraw, i) => tp.appendChild(P.letterBar(rounds[i][0], x => { rounds = rounds.slice(0, i).concat(P.rounds([x], n - i, 'pA:')); redraw(); })));
}

/* Que letra é? The wheel plays and the letter is marked. A swap brings the two wheels one after the other, the tip of the pair and the anchors. */
const ASK = [ 'Duas voltas em Dó. Qual das duas letras é?', 'Duas voltas em Dó, com o baixo na frente. Que letra é?', 'A cadência 1 4 5 1 fixa o tom. Que letra vem depois?',
  'Depois da cadência, só os acordes, sem o baixo. Que letra é?', 'Depois da cadência, só o baixo, sem os acordes. Que letra é?' ];
function head(onChange){
  const w = U.el('div', 'qd-lv'), r = P.rec(), c = P.cur();
  w.appendChild(U.el('label', 'small muted', 'Nível'));
  const s = U.el('select', 'qd-sel'); s.setAttribute('aria-label', 'Nível');
  P.LV.forEach((l, i) => { const o = U.el('option', '', (i + 1) + '. ' + l[1] + (i === r ? ' (recomendado)' : '')); o.value = String(i); s.appendChild(o); });
  s.value = String(c);
  s.addEventListener('change', () => { const i = +s.value; D.setPf({ pl: i === P.rec() ? null : i }); onChange(); });
  w.appendChild(s); return w;
}
function letra(host, n, done){
  const prev = [];
  P.loop(host, n, (h, i, next) => {
    const lv = P.cur(), q = P.ask(lv, prev), l = P.BY[q.L], id = 'p:q:' + P.LV[lv][0] + ':' + q.L, t0 = Date.now(), bs = {};
    prev.push(q.L);
    QD.cur = { id, type:'pick', ans: q.L };
    h.appendChild(U.el('p', 'qd-q', ASK[lv]));
    const pb = U.playBtn('Ouvir de novo', () => P.qspec(q)); h.appendChild(pb);
    const w = U.el('div', 'qd-opts ' + (q.opts.length % 3 ? 'n2' : 'n3')); h.appendChild(w);
    const pick = a => {
      const ok = a === q.L, m = P.BY[a], anc = P.anchorTxt(q.L);
      Object.keys(bs).forEach(x => { bs[x].disabled = true; }); bs[q.L].classList.add('ok'); if (!ok) bs[a].classList.add('bad');
      pb.disabled = true; A.stop();
      D.grade(id, ok, Date.now() - t0, a, true);
      if (ok){ U.fb(h, true, 'Letra <b>' + q.L + '</b>: ' + P.txt(l) + '. Em ' + P.where(q.k, l) + ': ' + P.names(q.k, l).join(' ') + '.' + (anc ? ' Lembra ' + anc + '.' : ''), () => next(true)); return; }
      U.fb(h, false, 'Era a letra <b>' + q.L + '</b>; você marcou a <b>' + a + '</b>. ' + P.tip(q.L, a), () => next(false));
      // The two wheels one after the other, in the same key: first the one that played, then the one that was marked.
      const nx = h.querySelector('.qd-next'), rows = P.rows(q.k, [l, m], true), row = U.el('div', 'row qd-duo'), now = U.el('span', 'small muted', 'As duas em seguida: primeiro a ' + q.L + ', depois a ' + a + '.');
      const cb = U.playBtn('Ouvir as duas de novo', () => P.duo(q.k, l, m), { onChord: c => { rows.mark(c.li, c.i); now.textContent = c.li ? 'Agora a ' + a + ', a que você marcou.' : 'Agora a ' + q.L + ', a que tocou.'; } });
      row.appendChild(cb); row.appendChild(now); h.insertBefore(rows, nx); h.insertBefore(row, nx); cb.click();
    };
    q.opts.forEach(a => { const b = U.btn('<b>' + a + '</b><small>' + P.txt(P.BY[a]) + '</small>', 'qd-opt qd-opt2', () => pick(a)); b.dataset.a = a; bs[a] = b; w.appendChild(b); });
    pb.click();
  }, done, (tp, redraw) => tp.appendChild(head(redraw)));
}

/* Ditado de graus: instead of the letter, the four degrees on the T pad. Any of the six wheels, in a key that is drawn. */
function ditado(host, n, done){
  let last = '';
  P.loop(host, n, (h, i, next) => {
    const l = T.pick(P.LET.filter(x => x.id !== last)), k = T.pick(T.KEYS), want = l.d, N = want.length, id = 'p:g:' + l.id, t0 = Date.now(), got = [];
    last = l.id;
    QD.cur = { id, type:'fnN', ans: want };
    h.appendChild(U.el('p', 'qd-q', 'A cadência fixa o tom. Depois vêm quatro compassos, duas voltas. Escreva os graus.'));
    const pb = U.playBtn('Ouvir de novo', () => P.spec(k, l, { cad:true })); h.appendChild(pb);
    const sl = U.slots(['1º','2º','3º','4º']); h.appendChild(sl);
    const check = () => {
      pd.lock(true); back.disabled = true; const ok = want.every((d, j) => got[j] === d), hit = P.LET.find(x => x.d.join('') === got.join(''));
      want.forEach((d, j) => sl.set(j, String(d), got[j] === d ? 'ok' : 'bad'));
      D.grade(id, ok, Date.now() - t0, got.join(''), true);
      U.fb(h, ok, 'Foi ' + want.join(' ') + ': é a letra <b>' + l.id + '</b>. Em ' + P.where(k, l) + ': ' + P.names(k, l).join(' ') + '.' + (ok ? '' : ' Você escreveu ' + got.join(' ') + (hit ? ', que é a letra ' + hit.id : '') + '.'), () => next(ok));
    };
    const pd = U.pad(x => { if (got.length >= N) return; got.push(x); sl.set(got.length - 1, String(x), 'on'); if (got.length === N) check(); }); h.appendChild(pd);
    const back = U.btn('Apagar', 'ghost', () => { if (!got.length || got.length >= N) return; got.pop(); sl.set(got.length, null, ''); }); h.appendChild(back);
    pb.click();
  }, done);
}

/* Maior ou menor: the colour that the octave third shows on the neck. Even rounds bring one chord; odd rounds, the root and the third on the bass. */
function chordName(pc, minor){ return minor ? T.deg(T.KEYS.find(k => k.pc === (pc + 3) % 12), 6).n + 'm' : T.KEYS.find(k => k.pc === pc).n; }
function one(pc, minor){ return { bpm:60, beats:3, chords:[{ at:0, dur:3, v: A.block(pc, minor ? 'm' : 'M'), bv:[A.bassM(pc)] }], drums:false, bass:1, count:false, comp:false }; }
function mm(host, n, done){
  let last = -1;
  P.loop(host, n, (h, i, next) => {
    let pc; do { pc = T.rnd(12); } while (pc === last); last = pc;
    const minor = Math.random() < 0.5, ans = minor ? 'm' : 'M', id = 'p:m:' + ans, t0 = Date.now(), onBass = i % 2 === 1, f = T.fretOf(0, pc, 1), g = f + (minor ? 0 : 1), bs = {};
    QD.cur = { id, type:'pick', ans };
    h.appendChild(U.el('p', 'qd-q', onBass ? 'No baixo: a fundamental, a terça oitavada e as duas juntas. Maior ou menor?' : 'Um acorde solto. Maior ou menor?'));
    const pb = U.playBtn('Ouvir de novo', () => onBass ? P.tenth(pc, minor) : one(pc, minor)); h.appendChild(pb);
    const w = U.el('div', 'qd-opts n2'); h.appendChild(w);
    const pick = a => {
      const ok = a === ans; ['M','m'].forEach(x => { bs[x].disabled = true; }); bs[ans].classList.add('ok'); if (!ok) bs[a].classList.add('bad');
      D.grade(id, ok, Date.now() - t0, a, true);
      U.fb(h, ok, 'Era <b>' + chordName(pc, minor) + '</b>, ' + (minor ? 'menor' : 'maior') + '.', () => next(ok));
      // Where the colour sits on the neck: the octave third of the lesson.
      const nx = h.querySelector('.qd-next'), row = U.el('div', 'row');
      h.insertBefore(U.el('p', 'small', 'No braço, com a fundamental na casa ' + f + ' da corda Mi, a terça oitavada fica na casa ' + g + ' da corda Sol: ' + (minor ? 'a mesma casa, porque o acorde é menor.' : 'uma casa à frente, porque o acorde é maior.')), nx);
      h.insertBefore(U.neck({ lo: Math.max(0, f - 2), hi: Math.max(0, f - 2) + 5, marks:[ { si:0, f, l:'1', k:'r' }, { si:3, f:g, l: minor ? 'b3' : '3', k:'ok' } ] }), nx);
      if (!onBass){ row.appendChild(U.playBtn('Ouvir no baixo', () => P.tenth(pc, minor))); h.insertBefore(row, nx); }
    };
    [['M','Maior'],['m','Menor']].forEach(([a, t]) => { const b = U.btn(t, 'qd-opt', () => pick(a)); b.dataset.a = a; bs[a] = b; w.appendChild(b); });
    pb.click();
  }, done);
}

const lvTxt = () => { const c = P.cur(), a = D.acc('p:q:' + P.LV[c][0] + ':', 20); return 'Nível ' + (c + 1) + ' de ' + P.LV.length + (a.n ? ' · ' + Math.round(a.p * 100) + '% nas últimas ' + a.n : ': ' + P.LV[c][1].toLowerCase()); };
const accTxt = (prefix, none) => { const a = D.acc(prefix, 20); return a.n ? Math.round(a.p * 100) + '% nas últimas ' + a.n : none; };
QD.reg({ id:'ppasseio', sp:'p', n:'Passeio pelas seis', sub:'As seis rodas em sequência, no mesmo tom', sem: passeio, free:{ sem:1 }, unit:'ouvido até o fim',
  status(){ const n = D.entries('p:t:').length; return n ? n + (n === 1 ? ' passeio' : ' passeios') + ' · o próximo é em ' + P.FIFTHS[n % 12].n : 'Dois minutos, só ouvindo'; } });
QD.reg({ id:'pouvir', sp:'p', n:'Ouvir e cantar', sub:'A letra do dia: com o baixo, sem ele e de novo com ele', sem: ouvir, free:{ sem:3 }, unit:'com esforço ou fluente',
  status(){ const r = all().filter(P.rated), td = P.today(); return r.length + ' de ' + P.LET.length + ' letras' + (td.kind === 'novo' ? ' · hoje: ' + td.ids.join(' e ') : ''); } });
QD.reg({ id:'pcantar', sp:'p', n:'Cantar antes de ouvir', sub:'Só cadência e bateria: você canta, a base confere', sem: cantar, free:{ sem:3 }, unit:'com esforço ou fluente',
  status(){ const s = all().filter(P.sung); return s.length ? 'Em três tons seguidos: ' + s.join(', ') : 'Depois de ouvir e cantar a letra'; } });
QD.reg({ id:'pletra', sp:'p', n:'Que letra é?', sub:'A roda toca, você marca a letra', sem: letra, free:{ sem:10 }, levels: P.LV, status: lvTxt });
QD.reg({ id:'pditado', sp:'p', n:'Ditado de graus', sub:'Os quatro graus no teclado em T', sem: ditado, free:{ sem:6 }, status: () => accTxt('p:g:', 'As seis rodas, em tom sorteado') });
QD.reg({ id:'pmm', sp:'p', n:'Maior ou menor', sub:'A cor do acorde e a terça oitavada', sem: mm, free:{ sem:10 }, status: () => accTxt('p:m:', 'Um acorde solto ou duas notas no baixo') });
})();

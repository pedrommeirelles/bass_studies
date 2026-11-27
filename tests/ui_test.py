"""Teste de interface da aba Quadrado em navegador sem janela.
Rodar na raiz do repositório: python3 tests/ui_test.py   (precisa de playwright com chromium)
Percorre as sessões, todos os níveis de ouvido, o tom menor, o painel, as dúvidas, as outras abas, o áudio e a mescla de dados."""
import http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.environ.get('QD_SHOTS', '')
PORT = 8765
# Free round of one module: first-child is "Sem baixo", last-child is "Com baixo".
MOD = '.qd-mod[data-m="%s"] .qd-mod-b button:%s-child'


class Quiet(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def log_message(self, *a):
        pass


def serve():
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(('127.0.0.1', PORT), Quiet)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


FITS = "document.documentElement.scrollWidth <= window.innerWidth + 1"


def title(page):
    return page.evaluate("(() => { const h = document.querySelector('#qd-root h2'); return h ? h.textContent : ''; })()")


def shot(page, name):
    if SHOTS:
        page.screenshot(path=os.path.join(SHOTS, name + '.png'), full_page=True)


def log_ids(page, prefix):
    return [e[1] for e in page.evaluate("BS.S.data.quad.log") if e[1].startswith(prefix)]


def answer(page, wrong=False):
    """Answers the question on screen, right or wrong, using the hook QD.cur."""
    cur = page.evaluate("QD.cur && ({ id: QD.cur.id, type: QD.cur.type, ans: QD.cur.ans })")
    t, ans = cur['type'], cur.get('ans')
    if t == 'study':
        page.click('.qd-go')
        return
    if t == 'rate':
        page.click('.qd-rate [data-r="%d"]' % (1 if wrong else 3))
        return
    if t == 'sq':
        for i, pc in enumerate(ans):
            page.click('.qd-notes [data-pc="%d"]' % ((pc + 1) % 12 if wrong and i == 2 else pc))
    elif t == 'fn':
        pick = ans if not wrong else (4 if ans != 4 else 5)
        page.click('.qd-pad [data-d="%d"]' % pick if pick else '.qd-out')
    elif t == 'rel':
        if wrong:
            page.click('.qd-opts button:not([data-k="%s"])' % ans)
        else:
            page.click('.qd-opts [data-k="%s"]' % ans)
    elif t == 'shape':
        if wrong:
            page.click('.qd-neck [data-p="3:%s"]' % ans[0].split(':')[1])
        for p in ans:
            page.click('.qd-neck [data-p="%s"]' % p)
    elif t == 'pick':
        page.click(('.qd-opts button:not([data-a="%s"])' if wrong else '.qd-opts [data-a="%s"]') % ans)
    elif t == 'home':
        page.click('.qd-opts [data-i="%d"]' % ((ans + 1) % 4 if wrong else ans))
        page.click('.qd-ok')
    elif t == 'fnN':
        # The same branch answers the T pad and the minor triangle pad, where the b6 is data-d="6".
        for i, d in enumerate(ans):
            page.click('.qd-pad [data-d="%d"]' % ((4 if d != 4 else 6) if wrong and i == 0 else d))
    else:
        raise AssertionError('tipo de pergunta desconhecido: %s' % t)
    fb = page.evaluate("document.querySelector('.qd-fb').className")
    assert ('bad' in fb) == wrong, 'correção errada em %s (%s): %s' % (cur['id'], t, fb)
    assert page.evaluate(FITS), 'a correção transborda no celular em %s' % cur['id']
    page.click('.qd-next')


def run_until_done(page, limit=400):
    seen = {}
    for i in range(limit):
        if title(page) in ('Sessão registrada', 'Rodada registrada'):
            return seen
        t = page.evaluate("QD.cur && QD.cur.type")
        seen[t] = seen.get(t, 0) + 1
        assert page.evaluate(FITS), 'a tela transborda no celular em %s' % t
        answer(page, wrong=(i % 4 == 3))
    raise AssertionError('a rodada não terminou')


def main():
    srv = serve()
    errors = []
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        ctx = b.new_context(viewport={'width': 390, 'height': 800})
        page = ctx.new_page()
        local = 'http://127.0.0.1:%d/' % PORT
        page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(local) else r.abort())
        page.on('pageerror', lambda e: errors.append('pageerror: %s' % e))
        page.on('console', lambda m: errors.append('console: %s' % m.text) if m.type == 'error' and 'ERR_FAILED' not in m.text and 'Failed to load resource' not in m.text else None)
        page.goto(local + 'index.html?teste=1', wait_until='domcontentloaded')
        page.click('nav.tabs [data-tab="quadrado"]')
        assert title(page) == 'Quadrado mágico'
        fits = FITS
        assert page.evaluate(fits), 'a tela inicial transborda no celular'
        # A lista segue a ordem do curso, não a ordem de carga dos arquivos.
        order = page.evaluate("Array.from(document.querySelectorAll('.qd-mod')).map(e => e.dataset.m)")
        assert order == ['decorar', 'desenhos', 'sensacoes', 'menor', 'cores'], order
        shot(page, 'home')

        # Sessão sem baixo: quatro blocos, respostas certas e erradas.
        page.click('.qd-big:first-child')
        assert page.evaluate(fits), 'a pergunta transborda no celular'
        seen = run_until_done(page)
        assert seen.get('study') and seen.get('sq') and seen.get('shape') and seen.get('home') and seen.get('pick'), seen
        q = page.evaluate("JSON.parse(JSON.stringify(BS.S.data.quad))")
        assert len(q['log']) >= 28 and len(q['ses']) == 1 and q['ses'][0]['mode'] == 'sem', (len(q['log']), q['ses'])
        assert [(x['m'], x['n']) for x in q['ses'][0]['res']] == [('decorar', 8), ('desenhos', 6), ('sensacoes', 10), ('menor', 4)], q['ses'][0]['res']
        assert len([e for e in q['log'] if e[1].startswith('n:1:')]) == 4
        page.click('.qd-back')

        # O progresso sobrevive a recarregar a página e a aba volta aberta.
        page.reload(wait_until='domcontentloaded')
        assert title(page) == 'Quadrado mágico' and 'Última sessão' in page.inner_text('#qd-root')
        assert len(page.evaluate("BS.S.data.quad.log")) == len(q['log'])

        # Sessão com baixo: registro com um toque.
        page.click('.qd-big:last-child')
        page.click('.qd-play')
        page.click('.qd-play')
        seen = run_until_done(page)
        assert seen == {'rate': 12}, seen
        page.click('.qd-back')
        st = page.evaluate("Object.keys(BS.S.data.quad.st)")
        assert any(k.startswith('dB:') for k in st) and any(k.startswith('hB:') for k in st) and 's:c' in st, st
        assert len([k for k in st if k.startswith('nB:')]) == 3, st

        # Todos os níveis de ouvido, um por rodada.
        levels = page.evaluate("QD.mods.sensacoes.levels.length")
        for lv in range(levels):
            page.evaluate("QD.D.setPf({ sl: %d }); QD.home();" % lv)
            page.click(MOD % ('sensacoes', 'first'))
            assert page.evaluate("document.querySelector('.qd-sel').value") == str(lv)
            if lv == 5:
                shot(page, 'pergunta')
            assert page.evaluate(fits), 'nível %d transborda' % lv
            run_until_done(page)
            page.click('.qd-back')
        ids = set(i.split(':')[1] for i in log_ids(page, 's:') if i != 's:c')
        assert ids == {'1', '2a', '2b', '3a', '3b', '4a', '4b'}, ids
        # Trocar de nível no meio da rodada refaz a pergunta no nível novo.
        page.click(MOD % ('sensacoes', 'first'))
        page.select_option('.qd-sel', '1')
        assert page.evaluate("QD.cur.id").startswith('s:2a:')
        assert page.evaluate("!document.querySelector('.qd-padm')"), 'no tom maior o teclado é o T'
        page.click('.qd-exit')

        # Tom menor: todos os níveis, o teclado em triângulo e o modo com baixo.
        kinds = []
        for lv in range(page.evaluate("QD.mods.menor.levels.length")):
            page.evaluate("QD.D.setPf({ ml: %d }); QD.home();" % lv)
            page.click(MOD % ('menor', 'first'))
            assert page.evaluate("document.querySelector('.qd-sel').value") == str(lv)
            assert page.evaluate(fits), 'tom menor, nível %d transborda' % lv
            shot(page, 'menor-%d' % (lv + 1))
            if lv == 1:
                # 1 em cima do 4; 4, 5 e b6 na mesma linha, nessa ordem.
                pad = page.evaluate("""(() => { const r = d => document.querySelector('.qd-padm [data-d="' + d + '"]').getBoundingClientRect();
                  const k = [1, 4, 5, 6].map(r); return { over: k[0].bottom <= k[1].top && Math.abs(k[0].left - k[1].left) < 1,
                    row: Math.abs(k[1].top - k[2].top) < 1 && Math.abs(k[2].top - k[3].top) < 1 && k[1].right <= k[2].left && k[2].right <= k[3].left,
                    b6: document.querySelector('.qd-padm [data-d="6"] b').textContent }; })()""")
                assert pad == {'over': True, 'row': True, 'b6': 'b6'}, pad
            kinds.append(sorted(run_until_done(page)))
            page.click('.qd-back')
        assert kinds == [['pick'], ['fnN'], ['pick'], ['fnN'], ['fnN']], kinds
        ids = set(i.split(':')[1] for i in log_ids(page, 'n:'))
        assert ids == {'1', '2', '3', '4a', '4b'}, ids
        assert set(i.split(':')[2] for i in log_ids(page, 'n:2:')) <= {'1', '4', '5', '6'}
        page.evaluate("QD.D.setPf({ ml: 0 }); QD.home();")
        page.click(MOD % ('menor', 'first'))
        page.select_option('.qd-sel', '3')
        assert page.evaluate("QD.cur.id").startswith('n:4a:')
        page.click('.qd-exit')
        page.evaluate("QD.D.setPf({ ml: null }); QD.home();")
        page.click(MOD % ('menor', 'last'))
        page.click('.qd-play')
        page.click('.qd-rvk')
        page.click('.qd-rvd')
        assert page.evaluate("document.querySelectorAll('.qd-reveal .qd-neck .qd-m-r, .qd-reveal .qd-neck .qd-m-s').length") == 4
        assert page.evaluate("Array.from(document.querySelectorAll('.qd-slot.on')).length") == 4
        assert page.evaluate(fits), 'o modo com baixo do tom menor transborda'
        shot(page, 'menor-com-baixo')
        assert run_until_done(page) == {'rate': 4}
        page.click('.qd-back')

        # Cores de acorde: todos os níveis e o modo com baixo.
        for lv in range(page.evaluate("QD.mods.cores.levels.length")):
            page.evaluate("QD.D.setPf({ cl: %d }); QD.home();" % lv)
            page.click(MOD % ('cores', 'first'))
            assert page.evaluate("document.querySelector('.qd-sel').value") == str(lv)
            run_until_done(page)
            page.click('.qd-back')
        ids = set(i.split(':')[1] for i in log_ids(page, 'c:'))
        assert ids == {'1', '2', '3', '4'}, ids
        page.click(MOD % ('cores', 'last'))
        assert run_until_done(page) == {'rate': 5}
        page.click('.qd-back')

        # Tom menor em Decorar e em Desenhos: com o maior firme, entram o triângulo menor e os desenhos do menor.
        assert not log_ids(page, 'd:tm:') and not [i for i in log_ids(page, 'h:') if i[2:4] in ('RA', 'RD', 'ME')]
        page.evaluate("""QD.D.mut(q => { const now = Date.now(), day = QD.D.dayN() + 4;
          QD.T.KEYS.forEach(k => ['d:sq:', 'd:fn:', 'd:rel:', 'h:TA:', 'h:TE:', 'h:TD:'].forEach(p => { q.it[p + k.id] = { b: 3, d: day, n: 3, r: 3, t: now }; })); }); QD.home();""")
        page.click(MOD % ('decorar', 'first'))
        assert page.evaluate("QD.cur.type") == 'study' and page.evaluate("QD.cur.id") == 'd:tm:C'
        assert 'Lá menor' in page.inner_text('.qd-host') and page.evaluate("document.querySelectorAll('.qd-sqshow div').length") == 4
        shot(page, 'decorar-menor')
        seen = run_until_done(page)
        assert seen.get('study') == 3 and seen.get('sq'), seen
        assert set(log_ids(page, 'd:tm:')) == {'d:tm:C', 'd:tm:E', 'd:tm:F'}
        page.click('.qd-back')
        page.click(MOD % ('desenhos', 'first'))
        assert page.evaluate("QD.cur.id") == 'h:RA:C'
        # No T do relativo, a casa marcada é o 6 e o desenho inteiro cabe na janela.
        assert page.evaluate("Array.from(document.querySelectorAll('.qd-host .qd-neck .nt')).map(e => e.textContent).sort().join('')") == '1456'
        assert page.evaluate("document.querySelector('.qd-host .qd-neck .qd-m-r').textContent") == '6'
        shot(page, 'desenho-menor')
        seen = run_until_done(page)
        assert seen.get('study') == 3 and seen.get('shape'), seen
        assert set(i[:5] for i in log_ids(page, 'h:') if 'C' == i[5:]) >= {'h:RA:', 'h:ME:', 'h:RD:'}
        page.click('.qd-back')

        # Módulos avulsos nos dois modos.
        for m in ('decorar', 'desenhos'):
            for j in ('first', 'last'):
                page.click(MOD % (m, j))
                run_until_done(page)
                page.click('.qd-back')

        # Dúvidas: anotar, marcar e apagar.
        page.fill('.qd-inp', 'O triângulo vale também na corda Lá?')
        page.keyboard.press('Enter')
        assert 'O triângulo vale' in page.inner_text('#qd-root')
        page.click('.qd-dv-ck')
        assert page.evaluate("BS.S.data.quad.dv[0].done") is True
        page.click('.qd-dv >> text=Apagar')
        assert 'O triângulo vale' not in page.inner_text('#qd-root') and page.evaluate("BS.S.data.quad.dv[0].del") is True

        # Painel e regras: grade dos tons menores, linhas do tom menor e os quatro desenhos.
        page.click('.qd-more summary')
        assert page.evaluate("document.querySelectorAll('.qd-more .gk').length") == 12
        assert page.evaluate("document.querySelectorAll('.qd-more .gc.p1, .qd-more .gc.p2, .qd-more .gc.p3').length") >= 7
        assert 'começados' in page.inner_text('.qd-more summary')
        rows = page.evaluate("Array.from(document.querySelectorAll('#qd-root .t-tbl')[0].querySelectorAll('tr')).map(r => r.textContent)")
        assert len(rows) == 11 and rows[5] == 'No tom menor' and rows[9].startswith('b6') and rows[10].startswith('5 menor ou maior'), rows
        page.click('details.qd-rules summary')
        assert page.evaluate("document.querySelectorAll('.qd-rules .qd-neck').length") == 4
        assert page.evaluate("document.querySelectorAll('.qd-rules table').length") == 2
        shot(page, 'painel')
        assert page.evaluate(fits), 'o painel transborda no celular'

        # As outras abas continuam funcionando.
        for tab in ['hoje', 'teoria', 'mapa', 'teste', 'bases', 'regras', 'quadrado']:
            page.click('nav.tabs [data-tab="%s"]' % tab)
            assert page.evaluate("!document.getElementById('tab-%s').hidden" % tab)
        assert page.evaluate("document.querySelectorAll('#t-days button').length") == 7
        assert page.evaluate("document.querySelectorAll('nav.tabs [role=tab]').length") == 7

        # Mescla de dados entre aparelhos inclui o ramo novo e preserva o antigo.
        merged = page.evaluate("""(() => { const T = window.__teoria; const a = T.normalize(JSON.parse(JSON.stringify(BS.S.data)));
          const b = T.normalize({ quad: { it: { 'd:sq:Db': { b: 2, d: 1, t: Date.now() } }, log: [[5, 'x', 1, 0]] }, cells: {} });
          const m = T.mergeData(a, b); return { it: !!m.quad.it['d:sq:Db'], log: m.quad.log.length, mine: a.quad.log.length, harm: !!m.harm, v: m.v }; })()""")
        assert merged['it'] and merged['log'] == merged['mine'] + 1 and merged['harm'] and merged['v'] == 2, merged

        # Áudio: render fora do tempo real, sem valores inválidos e com som.
        audio = page.evaluate("""(async () => { const out = {}; const T = QD.T, A = QD.A; const real = { ctx: BS.TA.ctx, master: BS.TA.master };
          const specs = { blk: { bpm: 66, beats: 4, chords: [{ at: 0, dur: 2, v: A.block(0, 'M7') }, { at: 2, dur: 2, v: A.block(0, 'A') }], drums: false, bass: 0 }, seq: A.seq(T.KBY.E, [6,4,1,5], { bass: true }), cad: A.cadence(T.KBY.Bb, [4,5], { bass: false }), one: A.one(7),
            mseq: A.seq(T.KBY.A, [1,6,4,5], { minor: true, bass: true }), mcad: A.cadence(T.KBY.F, [6], { minor: true, bass: true }), mphr: QD.mods.menor.phrase(T.KBY['F#'], [1,6,5,1], true, true) };
          for (const name of Object.keys(specs)) { const sp = specs[name]; const spb = 60 / sp.bpm; const off = new OfflineAudioContext(1, Math.ceil(44100 * (sp.beats * spb + 1.5)), 44100);
            const bus = off.createGain(); bus.connect(off.destination); const bb = off.createGain(); bb.gain.value = sp.bass ? 1 : 0; bb.connect(bus);
            BS.TA.ctx = off; A.sched(sp, 0.05, spb, { bus, bbus: bb, timers: [], stopped: false });
            const buf = await off.startRendering(); const d = buf.getChannelData(0); let peak = 0, bad = 0, sum = 0;
            for (let i = 0; i < d.length; i++) { const v = d[i]; if (!isFinite(v)) bad++; const a = Math.abs(v); if (a > peak) peak = a; sum += v * v; }
            out[name] = { peak: +peak.toFixed(3), bad, rms: +Math.sqrt(sum / d.length).toFixed(4) }; }
          BS.TA.ctx = real.ctx; return out; })()""")
        for name, r in audio.items():
            assert r['bad'] == 0 and 0.02 < r['peak'] < 1.6 and r['rms'] > 0.003, (name, r)

        b.close()
    srv.shutdown()
    assert not errors, errors[:5]
    print('interface ok ·', json.dumps(audio))


if __name__ == '__main__':
    try:
        main()
    except AssertionError as e:
        print('FALHOU:', e)
        sys.exit(1)

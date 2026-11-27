"""Teste de interface da aba Quadrado em navegador sem janela.
Rodar na raiz do repositório: python3 tests/ui_test.py   (precisa de playwright com chromium)
Percorre as sessões, todos os níveis de ouvido, o painel, as dúvidas, as outras abas, o áudio e a mescla de dados."""
import http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.environ.get('QD_SHOTS', '')
PORT = 8765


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
        for i, d in enumerate(ans):
            page.click('.qd-pad [data-d="%d"]' % ((4 if d != 4 else 6) if wrong and i == 0 else d))
    else:
        raise AssertionError('tipo de pergunta desconhecido: %s' % t)
    fb = page.evaluate("document.querySelector('.qd-fb').className")
    assert ('bad' in fb) == wrong, 'correção errada em %s (%s): %s' % (cur['id'], t, fb)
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
        fits = "document.documentElement.scrollWidth <= window.innerWidth + 1"
        assert page.evaluate(fits), 'a tela inicial transborda no celular'
        if SHOTS:
            page.screenshot(path=os.path.join(SHOTS, 'home.png'), full_page=True)

        # Sessão sem baixo: três blocos, respostas certas e erradas.
        page.click('.qd-big:first-child')
        assert page.evaluate(fits), 'a pergunta transborda no celular'
        seen = run_until_done(page)
        assert seen.get('study') and seen.get('sq') and seen.get('shape'), seen
        q = page.evaluate("JSON.parse(JSON.stringify(BS.S.data.quad))")
        assert len(q['log']) >= 26 and len(q['ses']) == 1 and q['ses'][0]['mode'] == 'sem', (len(q['log']), q['ses'])
        assert sum(x['n'] for x in q['ses'][0]['res']) == 26
        page.click('text=Voltar')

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
        page.click('text=Voltar')
        st = page.evaluate("Object.keys(BS.S.data.quad.st)")
        assert any(k.startswith('dB:') for k in st) and any(k.startswith('hB:') for k in st) and 's:c' in st, st

        # Todos os níveis de ouvido, um por rodada.
        levels = page.evaluate("QD.mods.sensacoes.levels.length")
        for lv in range(levels):
            page.evaluate("QD.D.setPf({ sl: %d }); QD.home();" % lv)
            page.click('.qd-mod:nth-of-type(3) .qd-mod-b button:first-child')
            assert page.evaluate("document.querySelector('.qd-sel').value") == str(lv)
            if SHOTS and lv == 5:
                page.screenshot(path=os.path.join(SHOTS, 'pergunta.png'), full_page=True)
            assert page.evaluate(fits), 'nível %d transborda' % lv
            run_until_done(page)
            page.click('text=Voltar')
        ids = set(e[1].split(':')[1] for e in page.evaluate("BS.S.data.quad.log") if e[1].startswith('s:') and e[1] != 's:c')
        assert ids == {'1', '2a', '2b', '3a', '3b', '4a', '4b'}, ids
        # Trocar de nível no meio da rodada refaz a pergunta no nível novo.
        page.click('.qd-mod:nth-of-type(3) .qd-mod-b button:first-child')
        page.select_option('.qd-sel', '1')
        assert page.evaluate("QD.cur.id").startswith('s:2a:')
        page.click('text=‹ Sair')

        # Cores de acorde: todos os níveis e o modo com baixo.
        for lv in range(page.evaluate("QD.mods.cores.levels.length")):
            page.evaluate("QD.D.setPf({ cl: %d }); QD.home();" % lv)
            page.click('.qd-mod:nth-of-type(4) .qd-mod-b button:first-child')
            assert page.evaluate("document.querySelector('.qd-sel').value") == str(lv)
            run_until_done(page)
            page.click('text=Voltar')
        ids = set(e[1].split(':')[1] for e in page.evaluate("BS.S.data.quad.log") if e[1].startswith('c:'))
        assert ids == {'1', '2', '3', '4'}, ids
        page.click('.qd-mod:nth-of-type(4) .qd-mod-b button:last-child')
        assert run_until_done(page) == {'rate': 5}
        page.click('text=Voltar')

        # Módulos avulsos nos dois modos.
        for i in (1, 2):
            for j in ('first-child', 'last-child'):
                page.click('.qd-mod:nth-of-type(%d) .qd-mod-b button:%s' % (i, j))
                run_until_done(page)
                page.click('text=Voltar')

        # Dúvidas: anotar, marcar e apagar.
        page.fill('.qd-inp', 'O triângulo vale também na corda Lá?')
        page.keyboard.press('Enter')
        assert 'O triângulo vale' in page.inner_text('#qd-root')
        page.click('.qd-dv-ck')
        assert page.evaluate("BS.S.data.quad.dv[0].done") is True
        page.click('.qd-dv >> text=Apagar')
        assert 'O triângulo vale' not in page.inner_text('#qd-root') and page.evaluate("BS.S.data.quad.dv[0].del") is True
        if SHOTS:
            page.click('details.qd-rules summary')
            page.screenshot(path=os.path.join(SHOTS, 'painel.png'), full_page=True)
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
          const specs = { blk: { bpm: 66, beats: 4, chords: [{ at: 0, dur: 2, v: A.block(0, 'M7') }, { at: 2, dur: 2, v: A.block(0, 'A') }], drums: false, bass: 0 }, seq: A.seq(T.KBY.E, [6,4,1,5], { bass: true }), cad: A.cadence(T.KBY.Bb, [4,5], { bass: false }), one: A.one(7) };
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

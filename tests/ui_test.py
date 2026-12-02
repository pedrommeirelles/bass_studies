"""Teste de interface da aba Quadrado em navegador sem janela.
Rodar na raiz do repositório: python3 tests/ui_test.py   (precisa de playwright com chromium)
Percorre as sessões, todos os níveis de ouvido, o tom menor, as saídas do quadrado, a forma e a previsão, a maratona e as músicas reais, o painel, as dúvidas,
a trilha das progressões (sessões, treinos de som, passos com o baixo, base de músicas, curso de ouvido e painel), as outras abas, o áudio e a mescla de dados."""
import http.server, json, os, re, socketserver, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.environ.get('QD_SHOTS', '')
PORT = 8765
# Free round of one module: first-child is "Sem baixo", last-child is "Com baixo".
MOD = '.qd-mod[data-m="%s"] .qd-mod-b button:%s-child'
# Free round of one training of the progressions trail: each row has a single button.
PM = '.qd-mod[data-m="%s"] .qd-mod-b button'
# Forma e previsão only opens the answer when the music has stopped by itself: the test makes the song this fast and listens.
FAST = 1200
OPEN = '.qd-pad .qd-k:not([disabled])'
# The two trails share one root: which tab is selected, which panel holds the root and which of the two panels is hidden.
TABST = "({ sel: Array.from(document.querySelectorAll('nav.tabs [aria-selected=true]')).map(b => b.dataset.tab), pai: document.getElementById('qd-root').parentNode.id, q: document.getElementById('tab-quadrado').hidden, p: document.getElementById('tab-progressoes').hidden })"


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
    if t == 'song':
        # Song sheet: the home on the note keyboard, the parts that leave the square, the answer key and the one-tap rating.
        page.click('.qd-notes [data-pc="%d"]' % ((ans['home'] + 1) % 12 if wrong else ans['home']))
        for i, o in enumerate(ans['out']):
            if o:
                page.click('.qd-sec[data-i="%d"]' % i)
        page.click('.qd-gab')
        fb = page.evaluate("document.querySelector('.qd-fb').className")
        assert ('bad' in fb) == wrong, 'correção errada em %s (%s): %s' % (cur['id'], t, fb)
        assert page.evaluate(FITS), 'o gabarito transborda no celular em %s' % cur['id']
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
    elif t == 'next':
        # Prediction: the pad is closed while the music plays. Stopping it by hand does not open it; listening to the end does.
        if page.evaluate("QD.cur.song.bpm") < FAST:
            page.click('.qd-play')
            assert page.evaluate("document.querySelectorAll('%s').length" % OPEN) == 0, 'parar a música na mão não pode abrir a resposta'
            page.evaluate("QD.cur.song.bpm = %d" % FAST)
            page.click('.qd-play')
        page.wait_for_selector(OPEN, timeout=20000)
        page.click('.qd-pad [data-d="%d"]' % ((4 if ans[0] != 4 else 6) if wrong else ans[0]))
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
        assert order == ['decorar', 'desenhos', 'sensacoes', 'menor', 'saidas', 'forma', 'musicas', 'cores'], order
        shot(page, 'home')

        # Sessão sem baixo: seis blocos, respostas certas e erradas.
        page.click('.qd-big:first-child')
        assert page.evaluate(fits), 'a pergunta transborda no celular'
        seen = run_until_done(page)
        assert seen.get('study') and seen.get('sq') and seen.get('shape') and seen.get('home') and seen.get('pick'), seen
        assert seen.get('fnN') == 2 and seen.get('next') == 1, seen
        q = page.evaluate("JSON.parse(JSON.stringify(BS.S.data.quad))")
        assert len(q['log']) >= 28 and len(q['ses']) == 1 and q['ses'][0]['mode'] == 'sem', (len(q['log']), q['ses'])
        assert [(x['m'], x['n']) for x in q['ses'][0]['res']] == [('decorar', 5), ('desenhos', 4), ('sensacoes', 10), ('menor', 3), ('saidas', 3), ('forma', 3)], q['ses'][0]['res']
        assert len([e for e in q['log'] if e[1].startswith('n:1:')]) == 3
        assert len([e for e in q['log'] if e[1].startswith('x:1:')]) == 3
        # Uma música inteira no bloco de forma: ditado, previsão e memória, as três respostas com a mesma forma.
        fs = [e for e in q['log'] if e[1].startswith('f:')]
        assert [e[1][:4] for e in fs] == ['f:d:', 'f:p:', 'f:m:'] and len(set(e[4].rsplit(' ', 1)[0] for e in fs)) == 1, fs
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
        assert len([k for k in st if k.startswith('nB:')]) == 2 and len([k for k in st if k.startswith('xB:')]) == 1, st
        # A sessão termina com uma música de forma e uma da maratona, cada uma com a sua avaliação.
        assert len([k for k in st if k.startswith('fB:')]) == 1 and len([k for k in st if k.startswith('uB:')]) == 1, st
        assert 'Maratona: 1 de 12 tons tocados' in page.inner_text('.qd-mod[data-m="musicas"] .qd-stat')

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

        # Dentro ou fora: os quatro níveis, a correção com o compasso de fora, a comparação e o modo com baixo.
        ab, cc, wb = page.evaluate("(() => { const S = QD.mods.saidas, f = (c) => S.exits.filter(x => (x.ly === 'C') === c).map(x => x.id); return [f(false), f(true), S.withBass.map(x => x.id)]; })()")
        kinds = []
        for lv in range(page.evaluate("QD.mods.saidas.levels.length")):
            page.evaluate("QD.D.setPf({ xl: %d }); QD.home();" % lv)
            page.click(MOD % ('saidas', 'first'))
            assert page.evaluate("document.querySelector('.qd-sel').value") == str(lv)
            assert page.evaluate("document.querySelectorAll('.qd-opts button').length") == [2, 3, 4, 4][lv]
            assert page.evaluate("document.querySelectorAll('.qd-slot').length") == 4 and page.evaluate("document.querySelectorAll('.qd-play').length") == 1
            if lv == 1:
                # Os botões 2º, 3º e 4º ficam embaixo das casas de compasso de mesmo número.
                cols = page.evaluate("""(() => { const x = e => Math.round(e.getBoundingClientRect().left), s = Array.from(document.querySelectorAll('.qd-slot')).map(x);
                  return { slots: s, opts: Array.from(document.querySelectorAll('.qd-opts > *')).map(x), tags: Array.from(document.querySelectorAll('.qd-opts > *')).map(e => e.tagName + ':' + e.textContent) }; })()""")
                assert cols['opts'] == cols['slots'] and cols['tags'] == ['DIV:casa', 'BUTTON:2º', 'BUTTON:3º', 'BUTTON:4º'], cols
            assert page.evaluate(fits), 'dentro ou fora, nível %d transborda' % lv
            shot(page, 'saidas-%d' % (lv + 1))
            if lv == 0:
                # A base começa sozinha e a casa do compasso que está tocando acende.
                assert page.evaluate("document.querySelector('.qd-play').getAttribute('aria-pressed')") == 'true'
                page.wait_for_selector('.qd-host .qd-slot.now', timeout=8000)
            # A primeira pergunta de cada nível, respondida certo: o compasso de fora aparece marcado e dá para comparar com o quadrado.
            cur = page.evaluate("({ id: QD.cur.id, ans: QD.cur.ans })")
            page.click('.qd-opts [data-a="%s"]' % cur['ans'])
            out = 0 if cur['id'] == 'x:1:in' else 2 if cur['id'] in ('x:4:s2', 'x:4:ped') else 1
            assert page.evaluate("document.querySelectorAll('.qd-slot.out').length") == out, cur
            assert page.evaluate("Array.from(document.querySelectorAll('.qd-slot b')).map(e => e.textContent)")[0] == '1'
            assert page.evaluate("document.querySelectorAll('.qd-slot.on').length") == 4 - out
            assert page.evaluate("document.querySelectorAll('.qd-play').length") == (2 if out else 1)
            assert page.evaluate("document.querySelectorAll('.qd-opts .ok').length") == 1 and page.evaluate("document.querySelectorAll('.qd-opts .bad').length") == 0
            text = page.inner_text('.qd-fb')
            assert 'Certo.' in text and ' maior: ' in text and ('compasso' in text) == bool(out), text
            assert page.evaluate(fits), 'a correção de dentro ou fora, nível %d, transborda' % lv
            shot(page, 'saidas-%d-correcao' % (lv + 1))
            if out:
                page.locator('.qd-play').nth(1).click()
                assert page.evaluate("Array.from(document.querySelectorAll('.qd-play')).map(b => b.getAttribute('aria-pressed'))") == ['false', 'true']
            page.click('.qd-next')
            kinds.append(sorted(run_until_done(page)))
            page.click('.qd-back')
        assert kinds == [['pick']] * 4, kinds
        xs = [e for e in page.evaluate("BS.S.data.quad.log") if e[1].startswith('x:')]
        assert set(e[1].split(':')[1] for e in xs) == {'1', '2', '3', '4'}
        assert set(e[1].split(':')[2] for e in xs if e[1][2] == '1') <= set(ab) | {'in'} and set(e[1].split(':')[2] for e in xs if e[1][2] in '23') <= set(ab)
        assert set(e[1].split(':')[2] for e in xs if e[1][2] == '4') <= set(cc)
        # No nível 1 a resposta é dentro ou fora; no 2, o compasso; nos outros, o nome da saída.
        assert all(e[4] in ('in', 'out') and (e[2] == 1) == ((e[4] == 'in') == e[1].endswith(':in')) for e in xs if e[1][2] == '1')
        assert all(e[4] in ('2', '3', '4') for e in xs if e[1][2] == '2')
        assert all(e[4] in ab and (e[2] == 1) == (e[4] == e[1].split(':')[2]) for e in xs if e[1][2] == '3')
        assert all(e[4] in cc and (e[2] == 1) == (e[4] == e[1].split(':')[2]) for e in xs if e[1][2] == '4')
        page.evaluate("QD.D.setPf({ xl: 0 }); QD.home();")
        page.click(MOD % ('saidas', 'first'))
        page.select_option('.qd-sel', '3')
        assert page.evaluate("QD.cur.id").startswith('x:4:')
        page.click('.qd-exit')
        page.evaluate("QD.D.setPf({ xl: null }); QD.home();")
        assert 'Nível' in page.inner_text('.qd-mod[data-m="saidas"] .qd-stat')
        page.click(MOD % ('saidas', 'last'))
        rid = page.evaluate("QD.cur.id")
        assert rid.startswith('xB:') and rid[3:] in wb, rid
        page.click('.qd-play')
        page.click('.qd-host button[aria-pressed]:not(.qd-play)')
        assert page.evaluate("document.querySelector('.qd-host button[aria-pressed]:not(.qd-play)').textContent") == 'Baixo: ligado'
        page.wait_for_selector('.qd-host .qd-slot.now', timeout=8000)
        # Revelar a saída antes do tom: o tom entra em cima, o compasso de fora fica marcado e a fundamental aparece ao lado do T.
        page.click('.qd-rvx')
        page.click('.qd-rvk')
        assert ' maior' in page.inner_text('.qd-reveal p:first-child') and 'No T, a fundamental fica' in page.inner_text('.qd-reveal')
        assert page.evaluate("document.querySelectorAll('.qd-slot.out').length") == 1 and page.evaluate("document.querySelectorAll('.qd-slot.on').length") == 3
        assert page.evaluate("document.querySelectorAll('.qd-reveal .qd-neck .qd-m-r, .qd-reveal .qd-neck .qd-m-s').length") == 4
        assert page.evaluate("document.querySelectorAll('.qd-reveal .qd-neck .qd-m-x').length") == 1
        assert page.evaluate(fits), 'o modo com baixo de dentro ou fora transborda'
        shot(page, 'saidas-com-baixo')
        assert run_until_done(page) == {'rate': 4}
        page.click('.qd-back')
        assert set(k[3:] for k in page.evaluate("Object.keys(BS.S.data.quad.st)") if k.startswith('xB:')) <= set(wb)

        # Forma e previsão: duas músicas numa rodada. Ditado em duas linhas, previsão que só abre quando a música para sozinha,
        # memória sem áudio e, com o baixo, a cifra que some depois da primeira volta.
        F = "QD.mods.forma"
        state = "(() => { const c = QD.cur, s = c.song; return { id: c.id, type: c.type, ans: c.ans, at: c.at, form: s.form, tag: %s.tag(s), pos: s.pos, bpm: s.bpm, heard: Object.keys(s.heard), line: %s.line(s).map(x => [x.key, x.part, x.l]) }; })()" % (F, F)
        letters = "Array.from(document.querySelectorAll('.qd-blk i')).map(e => e.textContent.trim()).join('')"
        cells = "Array.from(document.querySelectorAll('.qd-blk b')).map(e => e.textContent)"
        last = "BS.S.data.quad.log[BS.S.data.quad.log.length - 1]"
        page.click(MOD % ('forma', 'first'))
        steps, tags, prev = [], {}, None
        for i in range(8):
            cur = page.evaluate(state)
            prog = page.inner_text('.qd-prog')
            no = int(prog.split('música ')[1][0])
            kind = cur['id'].split(':')[1]
            steps.append(kind + str(no))
            assert prog.startswith('%d de 8 · música %d · %s' % (i + 1, no, {'d': 'ditado', 'p': 'previsão', 'm': 'memória'}[kind])), prog
            assert page.evaluate(fits), 'forma e previsão, passo %d transborda' % (i + 1)
            if kind == 'd':
                tags[no] = cur['tag']
                assert cur['type'] == 'fnN' and len(cur['ans']) == 8 and cur['ans'][0] == 1 and cur['ans'][4] in (4, 6), cur
                assert cur['form'] in ('AAB', 'AABA') and len(cur['line']) == 4 * len(cur['form']) and cur['heard'] == [] and cur['pos'] == 0, cur
                # O mapa mostra os blocos da música, sem letras e sem graus; as duas linhas esperam a parte A primeiro.
                assert page.evaluate("document.querySelectorAll('.qd-blk').length") == len(cur['form']) and page.evaluate(letters) == '' and ''.join(page.evaluate(cells)) == ''
                assert page.evaluate("document.querySelectorAll('.qd-line').length") == 2 and page.evaluate("document.querySelectorAll('.qd-line .qd-slot').length") == 8
                assert page.evaluate("Array.from(document.querySelectorAll('.qd-slot')).map(e => e.classList.contains('now'))") == [True] + [False] * 7
                assert page.evaluate("document.querySelector('.qd-play').getAttribute('aria-pressed')") == 'true', 'a música começa sozinha'
                shot(page, 'forma-ditado')
                if no == 1:
                    # A primeira música é ouvida até o fim: o mapa acompanha e todos os compassos passam a contar como ouvidos.
                    page.click('.qd-play')
                    page.evaluate("QD.cur.song.bpm = %d" % FAST)
                    page.click('.qd-play')
                    page.wait_for_selector('.qd-blk b.now', timeout=8000)
                    page.wait_for_function("document.querySelector('.qd-play').getAttribute('aria-pressed') === 'false'", timeout=20000)
                    assert sorted(page.evaluate("Object.keys(QD.cur.song.heard)")) == ['A0', 'A1', 'A2', 'A3', 'B0', 'B1', 'B2', 'B3']
                    assert page.evaluate("document.querySelectorAll('.qd-blk b.now').length") == 0, 'no descanso na casa o mapa fica sem marca'
                    page.evaluate("QD.cur.song.bpm = 88")
                    # Apagar volta uma casa, também de uma linha para a outra.
                    for d in cur['ans'][:5]:
                        page.click('.qd-pad [data-d="%d"]' % d)
                    assert page.evaluate("Array.from(document.querySelectorAll('.qd-slot')).map(e => e.classList.contains('now')).indexOf(true)") == 5
                    page.click('.qd-del')
                    page.click('.qd-del')
                    assert page.evaluate("Array.from(document.querySelectorAll('.qd-slot.on')).length") == 3
                    assert page.evaluate("Array.from(document.querySelectorAll('.qd-slot')).map(e => e.classList.contains('now')).indexOf(true)") == 3
                    typed = list(cur['ans'])
                    for d in typed[3:]:
                        page.click('.qd-pad [data-d="%d"]' % d)
                else:
                    # A segunda é respondida sem ouvir, com um compasso errado na parte B.
                    typed = list(cur['ans'])
                    typed[5] = 4 if typed[5] != 4 else 6
                    for d in typed:
                        page.click('.qd-pad [data-d="%d"]' % d)
                ok = typed == cur['ans']
                assert ('ok' in page.evaluate("document.querySelector('.qd-fb').className")) == ok
                assert page.evaluate("document.querySelectorAll('.qd-line .qd-slot.ok').length") == (8 if ok else 7) and page.evaluate("document.querySelectorAll('.qd-line .qd-slot.bad').length") == (0 if ok else 1)
                # A correção dá nome aos blocos e escreve a música inteira no mapa.
                assert page.evaluate(letters) == cur['form'] and page.evaluate(cells) == [x[2] for x in cur['line']]
                text = page.inner_text('.qd-fb')
                assert 'Forma %s.' % cur['form'] in text and ' maior: ' in text and ('Você marcou' in text) == (not ok), text
                entry = page.evaluate(last)
                assert entry[1] == 'f:d:' + cur['form'] and entry[2] == (1 if ok else 0), entry
                assert entry[4] == '%s %s|%s' % (cur['tag'], ''.join(map(str, typed[:4])), ''.join(map(str, typed[4:]))), entry
                assert page.evaluate(fits), 'a correção do ditado transborda'
                shot(page, 'forma-ditado-correcao')
            elif kind == 'p':
                at, line = cur['at'], cur['line']
                assert cur['type'] == 'next' and cur['ans'] == [int(line[at][2])] and cur['tag'] == tags[no], cur
                # A música segue de onde parou; se dali em diante não há o que perguntar, volta ao começo.
                assert cur['pos'] in ((0, prev[1]) if prev and prev[0] == no else (0,)) and at > cur['pos'], (cur, prev)
                assert ('continua de onde parou' if cur['pos'] else 'desde o começo') in page.inner_text('.qd-q')
                # O compasso perguntado já soou: no ditado ou no trecho que toca agora.
                assert line[at][0] in cur['heard'] or line[at][0] in [x[0] for x in line[cur['pos']:at]], cur
                if no == 2 and not (prev and prev[0] == 2):
                    assert not [k for k in cur['heard'] if k[0] == 'B'] and line[at][1] == 'A' and at >= 4, 'sem ter ouvido a parte B, só a repetição e a volta da parte A'
                # Enquanto toca: sem mapa, sem cifra e com a resposta fechada.
                assert page.evaluate("document.querySelectorAll('.qd-form').length") == 0 and page.evaluate("document.querySelectorAll('%s').length" % OPEN) == 0
                assert page.evaluate("document.querySelector('.qd-play').getAttribute('aria-pressed')") == 'true' and page.inner_text('.qd-wait').startswith('Tocando.')
                shot(page, 'forma-previsao')
                # Parar na mão não abre a resposta. Ouvir de novo, até a música parar sozinha, abre.
                page.click('.qd-play')
                assert page.inner_text('.qd-wait').startswith('Parou antes da hora.') and page.evaluate("document.querySelectorAll('%s').length" % OPEN) == 0
                assert page.inner_text('.qd-play') == 'Ouvir de novo'
                page.evaluate("QD.cur.song.bpm = %d" % FAST)
                page.click('.qd-play')
                page.wait_for_selector(OPEN, timeout=20000)
                assert page.inner_text('.qd-wait').startswith('Parou.') and page.evaluate("document.querySelectorAll('%s').length" % OPEN) == 4
                heard = page.evaluate("Object.keys(QD.cur.song.heard)")
                assert line[at][0] in heard and all(x[0] in heard for x in line[cur['pos']:at]), (cur, heard)
                mark = cur['ans'][0] if i % 2 else (4 if cur['ans'][0] != 4 else 6)
                page.click('.qd-pad [data-d="%d"]' % mark)
                ok = mark == cur['ans'][0]
                assert ('ok' in page.evaluate("document.querySelector('.qd-fb').className")) == ok
                assert page.evaluate("document.querySelectorAll('.qd-pad .ok').length") == 1 and page.evaluate("document.querySelectorAll('.qd-pad .bad').length") == (0 if ok else 1)
                # Depois da resposta, o mapa aparece com as letras dos blocos e só o compasso perguntado: a cifra inteira não volta à tela.
                assert page.evaluate(letters) == cur['form'] and page.evaluate(cells) == [x[2] if j == at else '' for j, x in enumerate(line)]
                assert page.evaluate("Array.from(document.querySelectorAll('.qd-blk b')).map(e => e.classList.contains('ask')).indexOf(true)") == at and page.evaluate("document.querySelectorAll('.qd-blk b.ask').length") == 1
                assert page.evaluate("document.querySelectorAll('.qd-wait').length") == 0 and page.evaluate("Array.from(document.querySelectorAll('.qd-play')).map(b => b.textContent)") == ['Ouvir a troca']
                text = page.inner_text('.qd-fb')
                where = {'AA': 'a parte A repete', 'AB': 'entra a parte B', 'BA': 'a parte A volta', 'in': 'compasso da parte ' + line[at][1]}[cur['id'][4:]]
                assert 'Era o %d' % cur['ans'][0] in text and where in text and ('Você marcou o %d' % mark in text) == (not ok) and 'Forma' not in text, text
                entry = page.evaluate(last)
                assert entry[1] == cur['id'] and entry[2] == (1 if ok else 0) and entry[4] == '%s %d:%d' % (cur['tag'], at + 1, mark), entry
                assert page.evaluate("QD.cur.song.pos") == at
                page.click('.qd-play')
                assert page.evaluate("document.querySelector('.qd-play').getAttribute('aria-pressed')") == 'true'
                assert page.evaluate(fits), 'a correção da previsão transborda'
                shot(page, 'forma-previsao-correcao')
                prev = (no, at)
            else:
                # Memória: a mesma música do ditado, sem nada para ouvir antes da resposta.
                assert cur['type'] == 'fnN' and cur['tag'] == tags[no] and 'Sem ouvir' in page.inner_text('.qd-q') and 'música %d' % no in page.inner_text('.qd-q'), cur
                assert page.evaluate("document.querySelectorAll('.qd-play').length") == 0 and page.evaluate("document.querySelectorAll('.qd-form').length") == 0
                assert page.evaluate("document.querySelectorAll('.qd-line .qd-slot').length") == 8
                shot(page, 'forma-memoria')
                for d in cur['ans']:
                    page.click('.qd-pad [data-d="%d"]' % d)
                assert 'ok' in page.evaluate("document.querySelector('.qd-fb').className")
                assert page.evaluate(letters) == cur['form'] and page.evaluate("document.querySelectorAll('.qd-play').length") == 1
                entry = page.evaluate(last)
                assert entry[1] == 'f:m:' + cur['form'] and entry[4] == '%s %s' % (cur['tag'], cur['tag'].split(' ')[1]), entry
            # Each step of the round starts at the real tempo again.
            page.evaluate("QD.cur.song.bpm = 88")
            page.click('.qd-next')
        assert steps == ['d1', 'p1', 'p1', 'd2', 'p2', 'p2', 'm1', 'm2'], steps
        assert sorted(t.split(' ')[0] for t in tags.values()) == ['AAB', 'AABA'], 'as duas músicas da rodada têm formas diferentes'
        assert title(page) == 'Rodada registrada' and 'Forma e previsão: ' in page.inner_text('#qd-root')
        page.click('.qd-back')
        assert 'Ditado' in page.inner_text('.qd-mod[data-m="forma"] .qd-stat')
        # O registro guarda a forma na resposta, nos três passos: a parte A abre na casa e a parte B, no 4 ou no 6.
        fs = [e for e in page.evaluate("BS.S.data.quad.log") if e[1].startswith('f:')]
        assert set(e[1][:4] for e in fs) == {'f:d:', 'f:p:', 'f:m:'} and all(re.match(r'^(AAB|AABA) 1[1456]{3}\|[46][1456]{3} \S+$', e[4]) and e[4].startswith(e[1][4:] + ' ' if e[1][2] != 'p' else 'A') for e in fs), fs
        assert set(e[1][4:] for e in fs if e[1][2] == 'p') <= {'AA', 'AB', 'BA', 'in'}
        # Com o baixo: a cifra fica na tela durante a primeira volta e some sozinha; o mapa continua mostrando onde a música está.
        page.click(MOD % ('forma', 'last'))
        cur = page.evaluate(state)
        assert cur['id'] == 'fB:' + cur['form'] and cur['type'] == 'rate', cur
        cif = page.evaluate("%s.cifra(QD.cur.song)" % F)
        assert page.inner_text('.qd-cif') == cif and cif.startswith('A: 1 ') and ' | B: ' in cif
        assert page.evaluate(letters) == cur['form'] and page.evaluate(cells) == [x[2] for x in cur['line']]
        shot(page, 'forma-com-baixo')
        page.evaluate("QD.cur.song.bpm = %d" % FAST)
        page.click('.qd-play')
        page.wait_for_selector('.qd-blk b.now', timeout=8000)
        page.click('.qd-host button[aria-pressed]:not(.qd-play)')
        assert page.evaluate("document.querySelector('.qd-host button[aria-pressed]:not(.qd-play)').textContent") == 'Baixo: ligado'
        page.wait_for_function("document.querySelector('.qd-hide').textContent === 'Mostrar a cifra'", timeout=20000)
        assert page.inner_text('.qd-cif') == 'A: · · · · | B: · · · ·' and ''.join(page.evaluate(cells)) == '' and page.evaluate(letters) == cur['form']
        assert page.evaluate("document.querySelector('.qd-play').getAttribute('aria-pressed')") == 'true', 'a base continua em loop'
        page.wait_for_selector('.qd-blk b.now', timeout=8000)
        assert page.evaluate(fits), 'o modo com baixo de forma e previsão transborda'
        shot(page, 'forma-com-baixo-sem-cifra')
        page.click('.qd-hide')
        assert page.inner_text('.qd-cif') == cif and page.evaluate(cells) == [x[2] for x in cur['line']] and page.inner_text('.qd-hide') == 'Esconder a cifra'
        page.click('.qd-hide')
        assert '·' in page.inner_text('.qd-cif')
        page.click('.qd-rvk')
        assert ' maior' in page.inner_text('.qd-reveal')
        page.click('.qd-play')
        assert run_until_done(page) == {'rate': 2}
        page.click('.qd-back')
        rated = [e for e in page.evaluate("BS.S.data.quad.log") if e[1].startswith('fB:')]
        # Uma tarefa na sessão com baixo e duas agora: as duas formas avaliadas, com a forma tocada junto da nota.
        assert set(k for k in page.evaluate("Object.keys(BS.S.data.quad.st)") if k.startswith('fB:')) == {'fB:AAB', 'fB:AABA'}
        assert len(rated) == 3 and all(re.match(r'^r[13] %s 1[1456]{3}\|[46][1456]{3}$' % e[1][3:], e[4]) for e in rated), rated
        # Sem áudio no navegador a previsão não fica presa: a parada aparece marcada no mapa e a resposta abre na hora.
        page.evaluate("window.__ta = BS.taInit; BS.taInit = () => null;")
        page.click(MOD % ('forma', 'first'))
        answer(page)
        at = page.evaluate("QD.cur.type === 'next' && QD.cur.at")
        assert page.evaluate(cells).index('?') == at and page.evaluate("document.querySelectorAll('%s').length" % OPEN) == 4 and page.inner_text('.qd-wait').startswith('Sem áudio')
        page.click('.qd-pad [data-d="%d"]' % page.evaluate("QD.cur.ans[0]"))
        assert 'ok' in page.evaluate("document.querySelector('.qd-fb').className") and page.evaluate(cells)[at] != '?'
        page.click('.qd-exit')
        page.evaluate("BS.taInit = window.__ta; delete window.__ta;")

        # Músicas, com o baixo: a maratona. Dez bases seguidas, cada uma num tom, sem cifra na tela, com saídas conforme
        # o nível de Dentro ou fora, e o placar no fim.
        M = "QD.mods.musicas"
        mstate = "(() => { const c = QD.cur, s = c.song; return { id: c.id, type: c.type, key: s.k.id, kn: s.k.n, form: s.form, x: s.A.x, out: s.A.out, note: %s.note(s), bpm: s.bpm }; })()" % M
        songs = page.evaluate("QD.songs.map(s => ({ id: s.id, t: s.t, by: s.by, yt: s.yt, n: s.secs.length }))")
        page.evaluate("QD.D.setPf({ xl: 3 }); QD.home();")
        page.click(MOD % ('musicas', 'last'))
        keys, kns = [], []
        for i in range(10):
            cur = page.evaluate(mstate)
            assert cur['id'] == 'uB:' + cur['key'] and cur['type'] == 'rate' and cur['bpm'] in (80, 88, 96) and cur['x'], cur
            assert page.inner_text('.qd-prog') == 'música %d de 10' % (i + 1)
            keys.append(cur['key'])
            kns.append(cur['kn'])
            # Na tela, só os blocos da forma: sem letras, sem graus e sem o tom.
            assert page.evaluate("document.querySelectorAll('.qd-blk').length") == len(cur['form']) and page.evaluate(letters) == '' and ''.join(page.evaluate(cells)) == ''
            assert page.evaluate("document.querySelector('.qd-reveal').children.length") == 0 and ' maior' not in page.inner_text('.qd-host')
            if i == 0:
                shot(page, 'musicas-maratona')
                # A base dá a volta sem baixo e o mapa acompanha; o baixo liga para conferir.
                page.evaluate("QD.cur.song.bpm = %d" % FAST)
                page.click('.qd-play')
                page.wait_for_selector('.qd-blk b.now', timeout=8000)
                page.click('.qd-host button[aria-pressed]:not(.qd-play)')
                assert page.evaluate("document.querySelector('.qd-host button[aria-pressed]:not(.qd-play)').textContent") == 'Baixo: ligado'
                page.wait_for_function("Array.from(document.querySelectorAll('.qd-blk b')).findIndex(e => e.classList.contains('now')) >= 4", timeout=20000)
                assert page.evaluate("document.querySelector('.qd-play').getAttribute('aria-pressed')") == 'true', 'a base continua em loop'
                page.click('.qd-play')
            # A cifra dá nome aos blocos, marca na parte A os compassos que saem do quadrado e diz que saída foi; o tom entra em cima.
            page.click('.qd-rvc')
            page.click('.qd-rvk')
            text = page.inner_text('.qd-reveal')
            assert ' maior: ' in page.inner_text('.qd-reveal p:first-child') and ('Forma %s.' % cur['form']) in text and 'sai do quadrado' in text, text
            assert page.evaluate(letters) == cur['form'] and ''.join(page.evaluate(cells)) == ''
            assert page.evaluate("document.querySelectorAll('.qd-blk b.ask').length") == cur['form'].count('A') * len(cur['out']), cur
            assert page.evaluate("document.querySelectorAll('.qd-reveal .qd-neck .qd-m-x').length") == (1 if cur['x'] in wb else 0), cur
            assert page.evaluate(fits), 'a maratona transborda com a cifra revelada: %s' % cur['note']
            if i == 1:
                shot(page, 'musicas-maratona-cifra')
            r = [3, 2, 1][i % 3]
            page.click('.qd-rate [data-r="%d"]' % r)
            entry = page.evaluate("BS.S.data.quad.log.filter(e => e[1].indexOf('uB:') === 0).pop()")
            assert entry[1] == cur['id'] and entry[2] == (1 if r >= 2 else 0) and entry[4] == 'r%d %s' % (r, cur['note']), entry
        assert len(set(keys)) == 10, keys
        # O placar: 1 a 3 pontos por música, a lista das dez e o registro para comparar da próxima vez.
        assert page.evaluate("QD.cur.type") == 'study' and page.evaluate("QD.cur.id") == 'uM:4'
        assert 'Placar da maratona: 21 de 30' in page.inner_text('.qd-q') and '4 de primeira · 3 na 2ª volta · 3 com ajuda' in page.inner_text('.qd-host')
        assert page.evaluate("Array.from(document.querySelectorAll('.qd-pl b')).map(e => e.textContent)") == kns
        assert 'Primeiro placar registrado.' in page.inner_text('.qd-host') and 'nível 4' in page.inner_text('.qd-host')
        entry = page.evaluate(last)
        assert entry[1] == 'uM:4' and entry[2] == 1 and entry[4] == '21/30', entry
        assert page.evaluate(fits), 'o placar transborda no celular'
        shot(page, 'musicas-placar')
        page.click('.qd-go')
        assert title(page) == 'Rodada registrada' and 'Músicas: 7 de 10 com esforço ou fluente' in page.inner_text('#qd-root')
        page.click('.qd-back')
        assert 'Maratona: melhor placar 21 de 30' in page.inner_text('.qd-mod[data-m="musicas"] .qd-stat')
        # Outra maratona, no nível 1: as bases ficam no quadrado ou trazem uma saída das camadas A e B. O placar novo é comparado com o anterior.
        page.evaluate("QD.D.setPf({ xl: 0 }); QD.home();")
        page.click(MOD % ('musicas', 'last'))
        for i in range(10):
            cur = page.evaluate(mstate)
            assert cur['x'] is None or cur['x'] in ab, cur
            if not cur['x']:
                page.click('.qd-rvc')
                assert 'fica toda no quadrado' in page.inner_text('.qd-reveal') and page.evaluate("document.querySelectorAll('.qd-blk b.ask').length") == 0
            page.click('.qd-rate [data-r="3"]')
        assert 'Placar da maratona: 30 de 30' in page.inner_text('.qd-q') and 'Novo recorde. O anterior era 21 de 30' in page.inner_text('.qd-host')
        assert page.evaluate("QD.cur.id") == 'uM:1'
        assert run_until_done(page) == {'study': 1}
        page.click('.qd-back')
        assert 'Maratona: melhor placar 30 de 30' in page.inner_text('.qd-mod[data-m="musicas"] .qd-stat')
        # Uma música na sessão com baixo e vinte agora: os 12 tons avaliados, cada registro com a forma e a saída da música tocada.
        us = [e for e in page.evaluate("BS.S.data.quad.log") if e[1].startswith('uB:')]
        assert len(us) == 21 and all(re.match(r'^r[123] (AAB|AABA) 1\S+\|[46]\S+( \S+)?$', e[4]) for e in us), us
        assert len([k for k in page.evaluate("Object.keys(BS.S.data.quad.st)") if k.startswith('uB:')]) == 12
        assert [e[4] for e in page.evaluate("BS.S.data.quad.log") if e[1].startswith('uM:')] == ['21/30', '30/30']

        # Músicas, sem o baixo: a ficha de uma música real. A casa e as partes que fogem são marcadas na tela e corrigidas
        # pelo gabarito; o som vem do YouTube.
        page.evaluate("QD.D.setPf({ xl: null }); QD.home();")
        page.click(MOD % ('musicas', 'first'))
        first = songs[0]
        cur = page.evaluate("({ id: QD.cur.id, type: QD.cur.type, ans: QD.cur.ans })")
        assert cur['id'] == 'u:s:' + first['id'] and cur['type'] == 'song' and len(cur['ans']['out']) == first['n'], cur
        assert page.evaluate("document.querySelector('.qd-sel').value") == first['id'] and page.evaluate("document.querySelectorAll('.qd-sel option').length") == len(songs)
        assert page.evaluate("document.querySelector('.qd-sel option:checked').textContent") == '%s · %s (sugerida)' % (first['by'], first['t'])
        link = page.evaluate("(() => { const a = document.querySelector('.qd-yt'); return [a.href, a.target, a.rel]; })()")
        assert link == ['https://www.youtube.com/watch?v=' + first['yt'], '_blank', 'noopener'], link
        assert page.evaluate("document.querySelectorAll('.qd-notes button').length") == 12 and page.evaluate("document.querySelectorAll('.qd-sec').length") == first['n']
        # O gabarito fica escondido e só abre depois que a casa é marcada.
        assert page.evaluate("document.querySelector('.qd-gab').disabled") is True and page.evaluate("document.querySelectorAll('.qd-key, .qd-fb, .qd-rate').length") == 0
        assert ' maior' not in page.inner_text('.qd-host') and page.evaluate(fits)
        shot(page, 'musica-ficha')
        # Outra música, escolhida na lista: três partes, a última com uma saída.
        page.select_option('.qd-sel', 'tmh')
        cur = page.evaluate("({ id: QD.cur.id, ans: QD.cur.ans })")
        assert cur == {'id': 'u:s:tmh', 'ans': {'home': 9, 'out': [0, 0, 1]}}, cur
        assert page.evaluate("document.querySelector('.qd-sel option:checked').textContent") == 'John Denver · Take Me Home, Country Roads'
        page.click('.qd-notes [data-pc="4"]')
        assert page.evaluate("document.querySelector('.qd-gab').disabled") is False
        page.click('.qd-notes [data-pc="2"]')
        assert page.evaluate("Array.from(document.querySelectorAll('.qd-n.sel')).map(b => b.dataset.pc)") == ['2'], 'vale a última nota marcada'
        page.click('.qd-sec[data-i="0"]')
        page.click('.qd-sec[data-i="1"]')
        page.click('.qd-sec[data-i="1"]')
        assert page.evaluate("Array.from(document.querySelectorAll('.qd-sec')).map(b => b.getAttribute('aria-pressed'))") == ['true', 'false', 'false']
        page.click('.qd-gab')
        fb = page.inner_text('.qd-fb')
        assert 'bad' in page.evaluate("document.querySelector('.qd-fb').className") and 'A casa era Lá.' in fb and 'Lá maior' in fb and 'Onde foge: ponte.' in fb, fb
        assert page.evaluate("[Array.from(document.querySelectorAll('.qd-n.ok')).map(b => b.dataset.pc), Array.from(document.querySelectorAll('.qd-n.bad')).map(b => b.dataset.pc), document.querySelectorAll('.qd-n.sel').length, document.querySelectorAll('.qd-n:not([disabled])').length]") == [['9'], ['2'], 0, 0]
        assert page.evaluate("Array.from(document.querySelectorAll('.qd-sec')).map(b => [b.textContent, b.classList.contains('ok'), b.disabled])") == [['Versos', False, True], ['Refrão', True, True], ['Ponte · foge', False, True]]
        # O gabarito: as partes em graus, o acorde que foge marcado, os nomes no tom e as duas fontes.
        assert page.evaluate("Array.from(document.querySelectorAll('.qd-ks i')).map(e => e.textContent)") == ['Versos', 'Refrão', 'Ponte']
        assert page.evaluate("Array.from(document.querySelectorAll('.qd-ks')[1].querySelectorAll('.qd-kr')).map(r => Array.from(r.children).map(e => e.textContent).join(' '))") == ['1 5 6 4', '1 5 4 1']
        assert page.evaluate("Array.from(document.querySelectorAll('.qd-kr b.out')).map(e => e.textContent)") == ['b7']
        key = page.inner_text('.qd-key')
        assert 'Fá#m · Sol · Ré · Lá' in key and 'Onde foge. b7 (Sol): b7 maior, do mixolídio' in key and 'Cifra: Cifra Club' in key and 'Gravação: ' in key, key
        ref = page.evaluate("(() => { const a = document.querySelector('.qd-src a'); return [a.textContent, a.href, a.target]; })()")
        assert ref[0] == 'Ver a cifra' and ref[1].startswith('https://www.cifraclub.com.br/') and ref[2] == '_blank', ref
        assert page.evaluate("document.querySelectorAll('.qd-old').length") == 0
        assert page.evaluate(fits), 'o gabarito da música transborda no celular'
        shot(page, 'musica-gabarito')
        # A avaliação leva a observação junto; as duas marcas vão para o registro com o que foi marcado.
        page.fill('.qd-obs', '  ponte  de ouvido,   devagar ')
        page.click('.qd-rate [data-r="2"]')
        assert title(page) == 'Rodada registrada' and 'Músicas: 0 de 1 certas' in page.inner_text('#qd-root')
        assert [[e[1], e[2], e[4]] for e in page.evaluate("BS.S.data.quad.log.slice(-3)")] == [['u:k:tmh', 0, '2'], ['u:x:tmh', 0, '100'], ['u:s:tmh', 1, 'r2 ponte de ouvido, devagar']]
        assert page.evaluate("BS.S.data.quad.st['u:s:tmh'].r") == 2
        page.click('.qd-back')
        # Todas as músicas, uma vez cada, marcadas certo: a ficha e o gabarito cabem no celular e nenhuma fica sem as fontes.
        for sg in songs:
            page.click(MOD % ('musicas', 'first'))
            page.select_option('.qd-sel', sg['id'])
            cur = page.evaluate("({ id: QD.cur.id, ans: QD.cur.ans })")
            assert cur['id'] == 'u:s:' + sg['id'] and sg['t'] in page.inner_text('.qd-q'), cur
            page.click('.qd-notes [data-pc="%d"]' % cur['ans']['home'])
            for i, o in enumerate(cur['ans']['out']):
                if o:
                    page.click('.qd-sec[data-i="%d"]' % i)
            page.click('.qd-gab')
            assert 'ok' in page.evaluate("document.querySelector('.qd-fb').className") and 'Achou a casa.' in page.inner_text('.qd-fb'), sg
            assert page.evaluate("document.querySelectorAll('.qd-sec.ok').length") == sg['n'] and page.evaluate("document.querySelectorAll('.qd-ks').length") == sg['n']
            assert bool(page.evaluate("document.querySelectorAll('.qd-kr b.out').length")) == any(cur['ans']['out']) == ('Onde foge.' in page.inner_text('.qd-key'))
            src = page.inner_text('.qd-src')
            assert src.startswith('Cifra: ') and '. Gravação: ' in src and src.endswith('Ver a cifra'), src
            assert page.evaluate(fits), 'o gabarito de %s transborda no celular' % sg['id']
            if sg['id'] == 'zom':
                # A música menor mora no quadrado do relativo, com a casa no 6; aqui quem foge é o baixo.
                assert 'Mi menor, que mora no quadrado de Sol' in page.inner_text('.qd-fb') and 'A casa é o 6.' in page.inner_text('.qd-fb')
                assert page.evaluate("Array.from(document.querySelectorAll('.qd-kr b')).map(e => e.textContent + (e.classList.contains('out') ? '*' : ''))") == ['6', '4', '1', '5/7*']
                assert 'Mim · Dó · Sol · Ré/Fá#' in page.inner_text('.qd-key') and 'o baixo toca o 7' in page.inner_text('.qd-key')
                shot(page, 'musica-gabarito-menor')
            # A observação anterior volta junto com o gabarito, só na música em que foi escrita.
            old = page.evaluate("Array.from(document.querySelectorAll('.qd-old')).map(e => e.textContent)")
            assert old == (['Sua observação anterior: ponte de ouvido, devagar'] if sg['id'] == 'tmh' else []), old
            page.click('.qd-rate [data-r="3"]')
            assert title(page) == 'Rodada registrada' and 'Músicas: 1 de 1 certas' in page.inner_text('#qd-root')
            page.click('.qd-back')
        assert ('músicas reais: %d de %d caçadas' % (len(songs), len(songs))) in page.inner_text('.qd-mod[data-m="musicas"] .qd-stat')
        ks = [e for e in page.evaluate("BS.S.data.quad.log") if e[1].startswith('u:k:') or e[1].startswith('u:x:')]
        assert len(ks) == 2 * (len(songs) + 1) and all(re.match(r'^(\d{1,2}|[01]+)$', e[4]) for e in ks), ks
        # Com todas avaliadas, a sugerida é a de avaliação mais antiga. Marcada errado, a ficha corrige e a rodada não conta como certa.
        page.click(MOD % ('musicas', 'first'))
        assert page.evaluate("QD.cur.id") == 'u:s:' + first['id']
        assert run_until_done(page) == {'song': 1}
        assert 'Músicas: 1 de 1 certas' in page.inner_text('#qd-root')
        page.click('.qd-back')
        page.click(MOD % ('musicas', 'first'))
        answer(page, wrong=True)
        assert title(page) == 'Rodada registrada' and 'Músicas: 0 de 1 certas' in page.inner_text('#qd-root')
        page.click('.qd-back')
        # Sem áudio no navegador a ficha funciona igual: o teclado marca a nota e o gabarito abre.
        page.evaluate("window.__ta = BS.taInit; BS.taInit = () => null;")
        page.click(MOD % ('musicas', 'first'))
        page.click('.qd-notes [data-pc="0"]')
        assert page.evaluate("document.querySelectorAll('.qd-n.sel').length") == 1 and page.evaluate("document.querySelector('.qd-gab').disabled") is False
        page.click('.qd-gab')
        assert page.evaluate("document.querySelectorAll('.qd-key').length") == 1 and page.evaluate("document.querySelectorAll('.qd-rate button').length") == 3
        page.click('.qd-exit')
        page.evaluate("BS.taInit = window.__ta; delete window.__ta;")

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

        # Painel e regras: grade dos tons menores, linhas do tom menor, das saídas, da forma e das músicas reais, os quatro desenhos, a tabela das saídas e as regras da forma e das músicas.
        page.click('.qd-more summary')
        assert page.evaluate("document.querySelectorAll('.qd-more .gk').length") == 12
        assert page.evaluate("document.querySelectorAll('.qd-more .gc.p1, .qd-more .gc.p2, .qd-more .gc.p3').length") >= 7
        assert 'começados' in page.inner_text('.qd-more summary')
        rows = page.evaluate("Array.from(document.querySelectorAll('#qd-root .t-tbl')[0].querySelectorAll('tr')).map(r => r.textContent)")
        assert len(rows) == 23 and rows[5] == 'No tom menor' and rows[9].startswith('b6') and rows[10].startswith('5 menor ou maior'), rows
        assert rows[11] == 'Saídas do quadrado' and [r.split('%')[0].rstrip('0123456789') for r in rows[12:16]] == ['Dentro ou fora', 'Em que compasso', 'Que saída foi', 'Saídas avançadas'], rows
        assert rows[16] == 'Forma e previsão' and [r.split('%')[0].rstrip('0123456789') for r in rows[17:20]] == ['Ditado da forma', 'Previsão', 'Memória da forma'], rows
        assert rows[20] == 'Músicas reais' and [r.split('%')[0].rstrip('0123456789') for r in rows[21:]] == ['Achar a casa', 'Marcar onde foge'] and 'erra mais: ' in rows[21], rows
        page.click('details.qd-rules summary')
        assert page.evaluate("document.querySelectorAll('.qd-rules .qd-neck').length") == 4
        assert page.evaluate("document.querySelectorAll('.qd-rules table').length") == 3
        exits = page.evaluate("Array.from(document.querySelectorAll('.qd-rules table')[2].querySelectorAll('tr')).map(r => Array.from(r.children).map(c => c.textContent))")
        assert len(exits) == 18 and exits[1] == ['2 menor', 'Rém', 'relativo do 4: a casa da sogra com cor menor'] and exits[5][:2] == ['b7 maior', 'Sib'], exits
        assert 'Forma. Entenda a música em graus' in page.inner_text('.qd-rules') and 'A: 1 5 6 4 | B: 4 5 1 6' in page.inner_text('.qd-rules')
        assert 'Músicas. A maratona imita o treino de tocar muitos hinos seguidos' in page.inner_text('.qd-rules')
        shot(page, 'painel')
        assert page.evaluate(fits), 'o painel transborda no celular'

        # Progressões: a segunda trilha, numa aba própria ao lado da do quadrado, com o mesmo motor. O quadrado fica como estava: a mesma tela, as mesmas sessões, o mesmo painel.
        SQ = r"""(() => { const q = BS.S.data.quad, ps = Array.from(document.querySelectorAll('#qd-root p')).map(p => p.textContent);
          return { ses: q.ses.filter(s => !s.sp).length, it: Object.keys(q.it).length, top: ps[1], weeks: document.querySelector('#qd-root .qd-weeks').textContent, count: ps.filter(x => /registradas?, \d+ min no total/.test(x))[0] }; })()"""
        sq_before = page.evaluate(SQ)
        assert sq_before['count'] and 'Última sessão' in sq_before['top'], sq_before
        assert page.evaluate("Array.from(document.querySelectorAll('nav.tabs [role=tab]')).map(b => b.dataset.tab)")[:3] == ['hoje', 'quadrado', 'progressoes'] and not page.evaluate("!!document.querySelector('.qd-space')")
        assert page.evaluate(TABST) == {'sel': ['quadrado'], 'pai': 'tab-quadrado', 'q': False, 'p': True}
        page.click('nav.tabs [data-tab="progressoes"]')
        assert title(page) == 'Progressões' and page.evaluate(fits), 'a tela inicial das progressões transborda no celular'
        assert page.evaluate(TABST) == {'sel': ['progressoes'], 'pai': 'tab-progressoes', 'q': True, 'p': False}
        assert page.evaluate("Array.from(document.querySelectorAll('.qd-pmods .qd-mod')).map(e => e.dataset.m)") == ['ppasseio', 'pouvir', 'pcantar', 'pletra', 'pditado', 'pmm', 'pfund', 'ppenta', 'pgirar', 'pmusica']
        assert page.evaluate("Array.from(document.querySelectorAll('.qd-pmods .qd-bh')).map(e => e.textContent)") == ['De ouvido, sem o baixo', 'Com o baixo na mão']
        assert page.evaluate("Array.from(document.querySelectorAll('.qd-let')).map(e => e.dataset.l + ' ' + e.querySelector('.qd-stat').textContent)") == ['A nova, entra hoje', 'B nova, entra hoje', 'C abre depois da B', 'D abre depois da C', 'E abre depois da D', 'F abre depois da E']
        assert 'ouvir e cantar as letras A e B' in page.inner_text('.qd-today') and 'Letras nas perguntas: A, B.' in page.inner_text('.qd-today')
        # As âncoras de cada letra abrem a gravação: o vídeo conferido, quando há, ou uma busca pela música.
        anc = page.evaluate("Array.from(document.querySelectorAll('.qd-let .qd-anc a')).map(a => a.textContent + ' ' + a.href)")
        assert len(anc) == 18 and anc[0] == 'No Woman, No Cry https://www.youtube.com/watch?v=IT8XvzIfi4U' and anc[6] == 'Stand by Me https://www.youtube.com/watch?v=z5i9vT8wGY8', anc
        assert anc[15:] == ['Árvore https://www.youtube.com/watch?v=g8sfJKBYNMA', 'Avisa https://www.youtube.com/watch?v=r6IBRHzt2RI', 'Mystify https://www.youtube.com/watch?v=26ELh7P2ZtA'], anc
        # Só uma âncora segue sem vídeo conferido: a busca fica no lugar dele.
        assert [a for a in anc if 'results?search_query=' in a] == ['Asa Branca https://www.youtube.com/results?search_query=Asa%20Branca%20Luiz%20Gonzaga'], anc
        shot(page, 'prog-home')
        # A aba aberta fica guardada no aparelho: recarregar a página volta nas progressões.
        page.reload(wait_until='domcontentloaded')
        assert title(page) == 'Progressões' and page.evaluate(TABST) == {'sel': ['progressoes'], 'pai': 'tab-progressoes', 'q': True, 'p': False}

        # Sessão de ouvido do primeiro dia: o passeio, ouvir e cantar A e B (duas rodadas de cada) e dez perguntas em pares.
        page.click('.qd-big:first-child')
        assert page.evaluate("[QD.cur.type, QD.cur.id]") == ['study', 'p:t:C']
        assert page.evaluate("Array.from(document.querySelectorAll('.qd-tour .qd-tr')).map(r => r.dataset.l).join('')") == 'ABCDEF'
        # Depois da contagem, a letra A acende junto com o primeiro compasso.
        page.wait_for_selector('.qd-tr.now span.now', timeout=10000)
        assert page.evaluate("document.querySelector('.qd-tr.now').dataset.l + document.querySelector('.qd-tr.now span.now').textContent") == 'A1'
        shot(page, 'prog-passeio')
        seen = run_until_done(page)
        assert seen == {'study': 1, 'rate': 4, 'pick': 10}, seen
        txt = page.inner_text('#qd-root')
        assert 'Passeio pelas seis: 1 de 1 ouvido até o fim' in txt and 'Ouvir e cantar: 3 de 4 com esforço ou fluente' in txt and 'Que letra é?: 8 de 10 certas' in txt, txt
        q = page.evaluate("JSON.parse(JSON.stringify(BS.S.data.quad))")
        ses = q['ses'][-1]
        assert ses.get('sp') == 'p' and ses['mode'] == 'sem' and 'up' not in ses and [(x['m'], x['n'], x['ok']) for x in ses['res']] == [('ppasseio', 1, 1), ('pouvir', 4, 3), ('pletra', 10, 8)], ses
        assert [(e[1], e[4]) for e in q['log'] if e[1].startswith('pS:')] == [('pS:A', 'r3 C'), ('pS:A', 'r3 G'), ('pS:B', 'r1 C'), ('pS:B', 'r3 G')]
        pq = [e for e in q['log'] if e[1].startswith('p:q:')]
        assert len(pq) == 10 and all(e[1] in ('p:q:1:A', 'p:q:1:B') and e[4] in ('A', 'B') for e in pq) and sum(1 for e in pq if not e[2]) == 2, pq
        assert all((e[4] == e[1][-1]) == bool(e[2]) for e in pq), 'a resposta guardada é a letra marcada'
        assert not any(k.startswith('p') for k in q['it']), 'as progressões não entram na repetição espaçada do quadrado'
        page.click('.qd-back')
        assert title(page) == 'Progressões'
        # As duas letras do dia foram ouvidas e cantadas: o resto do dia é revisão. A tabela de trocas mostra as duas erradas fora da diagonal.
        assert 'Hoje é revisão: cantar a letra A antes de ouvir' in page.inner_text('.qd-today') and 'Última sessão' in page.inner_text('.qd-today')
        assert page.evaluate("['.qd-sc', '.qd-sc.bad', '.qd-sc.ok'].map(c => Array.from(document.querySelectorAll('.qd-sw ' + c)).reduce((s, e) => s + (c === '.qd-sc' ? 1 : +e.textContent), 0))") == [36, 2, 8]

        # Errar em "Que letra é?" traz as duas rodas em seguida, no mesmo tom, com a dica do par e as âncoras de cada uma.
        page.click(PM % 'pletra')
        cur = page.evaluate("QD.cur.ans")
        other = 'B' if cur == 'A' else 'A'
        page.click('.qd-opts [data-a="%s"]' % other)
        assert 'bad' in page.evaluate("document.querySelector('.qd-fb').className")
        assert 'Era a letra %s; você marcou a %s. As duas começam no 1. No 2º acorde' % (cur, other) in page.inner_text('.qd-fb'), page.inner_text('.qd-fb')
        assert page.evaluate("Array.from(document.querySelectorAll('.qd-tour .qd-tr')).map(r => r.dataset.l)") == [cur, other]
        assert page.evaluate("document.querySelectorAll('.qd-tour .qd-tr small').length") == 2, 'cada roda vem com as suas âncoras'
        page.wait_for_selector('.qd-tr.now span.now', timeout=10000)
        assert page.evaluate("document.querySelector('.qd-tr.now').dataset.l") == cur, 'primeiro toca a roda que tocou'
        assert page.evaluate(fits), 'a comparação das duas rodas transborda no celular'
        shot(page, 'prog-troca')
        page.click('.qd-next')
        assert page.evaluate("!document.querySelector('.qd-fb')")
        page.click('.qd-exit')

        # No dia seguinte entra uma letra nova, a C: só ela é ouvida e cantada, em três tons, e passa a valer nas perguntas.
        page.evaluate("BS.commit(d => { d.quad.log.forEach(e => { if (e[1].charAt(0) === 'p') e[0] -= 86400000; }); }); QD.home();")
        assert 'ouvir e cantar a letra C' in page.inner_text('.qd-today')
        assert page.evaluate("QD.P.plan('sem').map(b => b[0] + b[2])") == ['ppasseio1', 'pouvir3', 'pletra10']
        page.click(PM % 'pouvir')
        assert page.evaluate("QD.cur.id") == 'pS:C'
        assert page.evaluate("Array.from(document.querySelectorAll('.qd-lbar [data-l]')).map(b => b.dataset.l + b.getAttribute('aria-pressed'))") == ['Afalse', 'Bfalse', 'Ctrue']
        page.wait_for_function("document.querySelector('.qd-phase').textContent.indexOf('Volta 1 de 5: com o baixo') === 0", timeout=10000)
        assert page.evaluate("document.querySelector('.qd-slot.now b').textContent") == 'Dó'
        shot(page, 'prog-ouvir')
        # A barra de letras troca a letra da rodada.
        page.click('.qd-lbar [data-l="B"]')
        assert page.evaluate("QD.cur.id") == 'pS:B'
        page.click('.qd-lbar [data-l="C"]')
        assert page.evaluate("QD.cur.id") == 'pS:C'
        assert run_until_done(page) == {'rate': 3}
        page.click('.qd-back')
        assert [e[4] for e in page.evaluate("BS.S.data.quad.log") if e[1] == 'pS:C'] == ['r3 C', 'r3 G', 'r3 D']
        assert 'Letras nas perguntas: A, B, C.' in page.inner_text('.qd-today') and 'Hoje é revisão' in page.inner_text('.qd-today')

        # Cantar antes de ouvir: a cadência, uma volta só com a bateria para cantar e a base para conferir. Três tons seguidos fecham a letra.
        page.click(PM % 'pcantar')
        assert page.evaluate("QD.cur.id") == 'pA:A'
        page.wait_for_function("document.querySelector('.qd-phase').textContent === 'Cadência: 1 4 5 1.'", timeout=10000)
        assert page.evaluate("document.querySelectorAll('.qd-slot.now').length") == 0
        page.wait_for_function("document.querySelector('.qd-phase').textContent === 'Sua vez: cante sem apoio.'", timeout=20000)
        assert page.evaluate("document.querySelectorAll('.qd-slot.now').length") == 1
        assert run_until_done(page) == {'rate': 3}
        page.click('.qd-back')
        assert [e[4] for e in page.evaluate("BS.S.data.quad.log") if e[1] == 'pA:A'] == ['r3 C', 'r3 G', 'r3 D']
        assert page.evaluate("QD.P.sung('A')") is True and 'Em três tons seguidos: A' in page.inner_text('.qd-mod[data-m="pcantar"] .qd-stat')

        # Que letra é?: os cinco níveis, cada um com o seu registro. No primeiro, duas opções; depois, as letras abertas.
        for lv in range(page.evaluate("QD.mods.pletra.levels.length")):
            page.evaluate("QD.D.setPf({ pl: %d }); QD.home();" % lv)
            page.click(PM % 'pletra')
            assert page.evaluate("document.querySelector('.qd-sel').value") == str(lv)
            assert page.evaluate("QD.cur.id").startswith('p:q:%d:' % (lv + 1))
            assert page.evaluate("document.querySelectorAll('.qd-opts .qd-opt').length") == (2 if lv == 0 else 3), 'nível %d' % (lv + 1)
            assert page.evaluate(fits), 'que letra é, nível %d, transborda' % (lv + 1)
            assert run_until_done(page) == {'pick': 10}
            page.click('.qd-back')
        assert set(i.split(':')[2] for i in log_ids(page, 'p:q:')) == {'1', '2', '3', '4', '5'}
        # Trocar de nível no meio da rodada refaz a pergunta no nível novo e guarda a escolha.
        page.evaluate("QD.D.setPf({ pl: null }); QD.home();")
        page.click(PM % 'pletra')
        page.select_option('.qd-sel', '2')
        assert page.evaluate("QD.cur.id").startswith('p:q:3:') and page.evaluate("BS.S.data.quad.pf.pl") == 2
        page.click('.qd-exit')
        page.evaluate("QD.D.setPf({ pl: null }); QD.home();")

        # Ditado de graus: os quatro graus no teclado em T; a correção diz que letra era.
        page.click(PM % 'pditado')
        want, letter = page.evaluate("QD.cur.ans"), page.evaluate("QD.cur.id").split(':')[2]
        for d in want:
            page.click('.qd-pad [data-d="%d"]' % d)
        assert 'é a letra %s' % letter in page.inner_text('.qd-fb') and page.evaluate(fits)
        page.click('.qd-next')
        assert run_until_done(page) == {'fnN': 5}
        assert 'Ditado de graus: 5 de 6 certas' in page.inner_text('#qd-root')
        page.click('.qd-back')
        dg = [e for e in page.evaluate("BS.S.data.quad.log") if e[1].startswith('p:g:')]
        assert len(dg) == 6 and all(len(e[4]) == 4 for e in dg) and sum(1 for e in dg if not e[2]) == 1, dg

        # Maior ou menor: um acorde solto, depois a fundamental com a terça oitavada no baixo. A correção mostra as duas casas no braço.
        page.click(PM % 'pmm')
        assert 'Um acorde solto' in page.inner_text('.qd-q')
        a = page.evaluate("QD.cur.ans")
        page.click('.qd-opts [data-a="%s"]' % a)
        assert page.evaluate("document.querySelectorAll('.qd-host .qd-neck .fr.nt').length") == 2
        assert ('uma casa à frente' if a == 'M' else 'a mesma casa') in page.inner_text('.qd-host') and 'Ouvir no baixo' in page.inner_text('.qd-host')
        assert page.evaluate(fits)
        page.click('.qd-next')
        assert 'No baixo: a fundamental' in page.inner_text('.qd-q')
        assert run_until_done(page) == {'pick': 9}
        page.click('.qd-back')
        assert len(log_ids(page, 'p:m:')) == 10 and set(log_ids(page, 'p:m:')) <= {'p:m:M', 'p:m:m'}

        # Com o baixo. Fundamentais e terças oitavadas: a roda inteira na corda Mi, da casa 0 à 12, com a terça de cada acorde na corda Sol.
        page.click(PM % 'pfund')
        assert page.evaluate("QD.cur.id") == 'pF:A'
        MARKS = """(() => { const out = []; Array.from(document.querySelectorAll('.qd-n13 .qd-neck > *')).forEach((c, i) => { if (c.classList.contains('nt')) out.push([Math.floor(i / 14) - 1, i % 14 - 1, c.textContent]); }); return out; })()"""
        assert page.evaluate(MARKS) == [[0, 1, '4'], [0, 3, '5'], [0, 5, '6'], [0, 8, '1'], [3, 2, '3'], [3, 4, '3'], [3, 5, 'b3'], [3, 9, '3']], page.evaluate(MARKS)
        assert page.evaluate("document.querySelectorAll('.qd-host .t-tbl tr').length") == 5 and 'casa 5, a mesma' in page.inner_text('.qd-host .t-tbl') and 'casa 9, uma à frente' in page.inner_text('.qd-host .t-tbl')
        assert page.evaluate(fits), 'o braço da casa 0 à 12 transborda no celular'
        assert page.evaluate("(() => { const w = document.querySelector('.qd-n13'); return w.scrollWidth <= w.clientWidth + 1; })()"), 'as treze casas precisam caber sem rolar para o lado'
        shot(page, 'prog-fund')
        # A base começa sem baixo; ligar o baixo serve para conferir.
        assert page.evaluate("document.querySelector('.qd-bb').getAttribute('aria-pressed')") == 'false'
        page.click('.qd-play')
        page.click('.qd-bb')
        assert 'ligado' in page.inner_text('.qd-bb') and page.evaluate("QD.A.playing()")
        page.click('.qd-play')
        assert not page.evaluate("QD.A.playing()")
        # A letra B tem três acordes diferentes: três fundamentais e três terças.
        page.click('.qd-lbar [data-l="B"]')
        assert page.evaluate("QD.cur.id") == 'pF:B' and page.evaluate("document.querySelectorAll('.qd-n13 .fr.nt').length") == 6
        page.click('.qd-lbar [data-l="A"]')
        assert run_until_done(page) == {'rate': 1}
        page.click('.qd-back')
        assert [e[4] for e in page.evaluate("BS.S.data.quad.log") if e[1] == 'pF:A'] == ['r3 C']

        # Uma penta por acorde: quatro desenhos lado a lado, com a fundamental e os graus de cada penta.
        page.click(PM % 'ppenta')
        assert page.evaluate("QD.cur.id") == 'pP:A'
        boxes = page.evaluate("Array.from(document.querySelectorAll('.qd-pb')).map(b => [b.dataset.d, b.querySelectorAll('.fr.nt').length, b.querySelector('.small').textContent])")
        assert boxes == [['1', 8, '1 Dó penta maior'], ['5', 8, '5 Sol penta maior'], ['6', 8, '6 Lám penta menor'], ['4', 8, '4 Fá penta maior']], boxes
        assert page.evaluate(fits) and page.evaluate("Array.from(document.querySelectorAll('.qd-pb .fb-wrap')).every(w => w.scrollWidth <= w.clientWidth + 1)"), 'os quatro desenhos precisam caber lado a lado'
        shot(page, 'prog-penta')
        page.click('.qd-lbar [data-l="B"]')
        assert page.evaluate("document.querySelectorAll('.qd-pb').length") == 3
        assert run_until_done(page) == {'rate': 1}
        page.click('.qd-back')
        assert page.evaluate("BS.S.data.quad.st['pP:B'].r") == 3

        # Girar os tons: doze tons de quinta em quinta numa passagem só. Um toque avalia a passagem; o tom marcado fica como travado.
        page.click(PM % 'pgirar')
        keys = page.evaluate("Array.from(document.querySelectorAll('.qd-keys .qd-kc')).map(b => b.dataset.k)")
        assert keys == ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'] and page.evaluate("QD.cur.keys") == keys
        assert page.evaluate("QD.cur.id") == 'pG:A' and 'Dó maior' in page.inner_text('.qd-now') and 'a seguir: Sol' in page.inner_text('.qd-now')
        assert page.evaluate("Array.from(document.querySelectorAll('.qd-slot b')).map(b => b.textContent)") == ['Dócasa 8', 'Solcasa 3', 'Lámcasa 5', 'Fácasa 1']
        page.click('.qd-ord [data-o="s"]')
        assert sorted(page.evaluate("QD.cur.keys")) == sorted(keys)
        page.click('.qd-ord [data-o="q"]')
        assert page.evaluate("QD.cur.keys") == keys
        assert page.evaluate(fits), 'girar os tons transborda no celular'
        shot(page, 'prog-girar')
        page.click('.qd-keys [data-k="D"]')
        page.click('.qd-rate [data-r="3"]')
        assert title(page) == 'Rodada registrada' and 'Girar os tons: 11 de 12 tons com esforço ou fluente' in page.inner_text('#qd-root')
        page.click('.qd-back')
        st = page.evaluate("BS.S.data.quad.st")
        assert st['pG:A:D']['r'] == 1 and all(st['pG:A:' + k]['r'] == 3 for k in keys if k != 'D')
        assert page.evaluate("['.gc', '.gc.p3', '.gc.p1'].map(c => document.querySelectorAll('.qd-lk ' + c).length)") == [72, 11, 1]
        assert '12 de 72 casas' in page.inner_text('.qd-mod[data-m="pgirar"] .qd-stat')

        # Na música: uma âncora das letras abertas. O tom e os acordes ficam fechados até a casa ser procurada de ouvido.
        page.click(PM % 'pmusica')
        sg = page.evaluate("QD.pbase.find(s => s.id === QD.cur.song)")
        assert sg['tp'] == 0 and 'N' in sg['mk'] and sg['L'] in 'ABC', sg
        assert page.evaluate("document.querySelectorAll('.qd-reveal .qd-sg').length") == 0 and 'Tom:' not in page.inner_text('.qd-host')
        page.click('.qd-show')
        assert 'Tom: ' + sg['tom'] in page.inner_text('.qd-reveal') and sg['a'] in page.inner_text('.qd-reveal') and page.evaluate(fits)
        page.click('.qd-other')
        other_song = page.evaluate("QD.cur.song")
        assert other_song != sg['id'] and page.evaluate("document.querySelectorAll('.qd-reveal .qd-sg').length") == 0
        page.click('.qd-rate [data-r="2"]')
        assert title(page) == 'Rodada registrada'
        page.click('.qd-back')
        assert page.evaluate("BS.S.data.quad.st['pM:%s'].r" % other_song) == 2 and '1 música tocada junto' in page.inner_text('.qd-mod[data-m="pmusica"] .qd-stat')

        # Sessão com baixo, em pé: quatro passos, um toque em cada. A sessão guarda a trilha e a correia.
        page.click('.qd-up')
        assert page.evaluate("document.querySelector('.qd-up').getAttribute('aria-pressed')") == 'true'
        # A letra da sessão é a que tem menos coisa feita com o baixo: aqui a C ou, se a música tocada era dela, a B. Os quatro passos ficam nela.
        sl = page.evaluate("QD.P.bassLetter()")
        assert sl == ('B' if page.evaluate("QD.pbase.find(s => s.id === '%s').L" % other_song) == 'C' else 'C') and 'letra ' + sl in page.inner_text('.qd-big:last-child')
        n_log = len(page.evaluate("BS.S.data.quad.log"))
        page.click('.qd-big:last-child')
        assert page.evaluate("QD.cur.id") == 'pF:' + sl and page.evaluate("QD.P.sesL()") == sl
        assert run_until_done(page) == {'rate': 4}
        ses = page.evaluate("BS.S.data.quad.ses.slice(-1)[0]")
        assert ses['sp'] == 'p' and ses['up'] == 1 and ses['L'] == sl and ses['mode'] == 'com' and [(x['m'], x['n']) for x in ses['res']] == [('pfund', 1), ('ppenta', 1), ('pgirar', 6), ('pmusica', 1)], ses
        ids = [e[1] for e in page.evaluate("BS.S.data.quad.log")[n_log:]]
        assert ids[:2] == ['pF:' + sl, 'pP:' + sl] and ids[2:8] == ['pG:%s:%s' % (sl, k) for k in keys[:6]] and len(ids) == 9, ids
        assert page.evaluate("QD.pbase.find(s => 'pM:' + s.id === '%s').L" % ids[8]) == sl
        page.click('.qd-back')
        assert page.evaluate("QD.P.sesL()") is None
        assert 'Última sessão em pé' in page.inner_text('#qd-root')

        # Base de músicas: fechada até abrir; por letra, com filtro de estilo e de gosto; os dois selos; um toque avalia.
        assert page.evaluate("document.querySelector('.qd-base').open") is False and '169 por letra e 10 para caçar' in page.inner_text('.qd-base > summary')
        page.click('.qd-base > summary')
        assert page.evaluate("Array.from(document.querySelectorAll('.qd-bl [data-l]')).map(b => b.dataset.l).join('')") == 'ABCDEFX'
        LIST = "[document.querySelectorAll('.qd-song').length, Array.from(document.querySelectorAll('.qd-base .qd-bh')).map(e => e.textContent)]"
        assert page.evaluate(LIST) == [29, ['Encaixam', 'Mesma roda, outro começo', 'Variações']]
        page.click('.qd-bf [data-f="reggae"]')
        n_reg = page.evaluate("document.querySelectorAll('.qd-song').length")
        assert 0 < n_reg < 29 and page.evaluate("document.querySelector('.qd-base').open") is True, 'a base continua aberta depois de filtrar'
        page.click('.qd-fav')
        assert 0 < page.evaluate("document.querySelectorAll('.qd-song').length") <= n_reg
        page.click('.qd-fav')
        page.click('.qd-bf [data-f=""]')
        # Uma música que já tem gabarito conferido na gravação: o selo, o vídeo ouvido e o que se ouviu nele.
        WY = '.qd-song[data-s="a-with-or-without-you"]'
        page.click(WY + ' > summary')
        card = page.inner_text(WY + ' .qd-sg')
        assert 'conferida na gravação' in card and 'Tom: Ré' in card and 'Ré Lá Sim Sol' in card and '10 5 7 3' in card and 'Na gravação: vídeo oficial' in card, card
        assert page.evaluate("Array.from(document.querySelectorAll('%s .qd-sg a')).map(a => a.textContent + ' ' + a.href)" % WY) == ['Ver a cifra https://www.cifraclub.com.br/u2/with-or-without-you/', 'Abrir no YouTube https://www.youtube.com/watch?v=ujNeHIo7oTE']
        assert page.evaluate(fits), 'a ficha de uma música transborda no celular'
        # A roda da letra no tom da música toca e para no mesmo botão.
        page.click(WY + ' .qd-play')
        assert page.evaluate("QD.A.playing()")
        page.click(WY + ' .qd-play')
        assert not page.evaluate("QD.A.playing()")
        # Avaliar deixa a música aberta e pinta a marca da lista.
        page.click(WY + ' .qd-rate [data-r="3"]')
        assert page.evaluate("document.querySelector('%s').open && document.querySelector('.qd-base').open" % WY) is True
        assert page.evaluate("document.querySelector('%s summary .gc').className.trim()" % WY) == 'gc p3'
        # Uma música conferida no vídeo, sem gabarito no módulo Músicas: o selo, o que se ouviu e o vídeo ouvido. A casa é o 6.
        page.click('.qd-bl [data-l="F"]')
        AR = '.qd-song[data-s="f-arvore"]'
        page.click(AR + ' > summary')
        card = page.inner_text(AR + ' .qd-sg')
        assert 'conferida na gravação' in card and 'a casa é o 6 do quadrado' in card and 'Leitura: aula + cifra.' in card and 'Na gravação: áudio oficial, Lá menor' in card and 'ainda não foram ouvidos' not in card, card
        assert page.evaluate("Array.from(document.querySelectorAll('%s .qd-sg a')).map(a => a.textContent + ' ' + a.href)" % AR) == ['Ver a cifra https://www.cifraclub.com.br/edson-gomes/arvore/', 'Abrir no YouTube https://www.youtube.com/watch?v=g8sfJKBYNMA']
        assert page.evaluate(fits), 'a ficha de uma música conferida no vídeo transborda no celular'
        # Uma música lida só na cifra, com a casa no 6.
        CN = '.qd-song[data-s="f-cancao-noturna"]'
        page.click(CN + ' > summary')
        card = page.inner_text(CN + ' .qd-sg')
        assert 'pela cifra' in card and 'a casa é o 6 do quadrado' in card and 'Leitura: cifra.' in card and 'ainda não foram ouvidos na gravação' in card and 'Procurar no YouTube' in card, card
        # As músicas para caçar ficam numa lista à parte. Cada lista cabe no celular, e cada uma das fichas também.
        page.click('.qd-bl [data-l="X"]')
        assert page.evaluate(LIST) == [10, ['Fora das seis letras']]
        for l in 'ABCDEFX':
            page.click('.qd-bl [data-l="%s"]' % l)
            assert page.evaluate(fits), 'a lista da letra %s transborda no celular' % l
        wide = page.evaluate("""(() => { const host = document.querySelector('.qd-base .qd-rules-b'), bad = []; QD.pbase.forEach(s => { const c = QD.P.songCard(s, () => {}); host.appendChild(c);
          if (document.documentElement.scrollWidth > window.innerWidth + 1) bad.push(s.id); c.remove(); }); return bad; })()""")
        assert wide == [], wide
        page.click('.qd-bl [data-l="A"]')
        shot(page, 'prog-base')

        # Beato de hoje: a lição da vez, o link e um toque. Passar de 90% fecha a lição e traz a seguinte.
        assert 'Triads: Major and Minor' in page.inner_text('.qd-beato') and page.evaluate("document.querySelector('.qd-bt').href") == 'https://app.beatoeartraining.com/section/3/'
        page.click('.qd-beato .qd-rate [data-r="1"]')
        assert 'Triads: Major and Minor' in page.inner_text('.qd-beato') and 'só ouvi' in page.inner_text('.qd-beato')
        page.click('.qd-beato .qd-rate [data-r="3"]')
        assert 'Tonal Progressions: Progressions #1' in page.inner_text('.qd-beato') and '1 de 5 lições fechadas' in page.inner_text('.qd-beato')
        assert page.evaluate("document.querySelector('.qd-bt').href") == 'https://app.beatoeartraining.com/section/5/52/listen/'
        assert page.evaluate("[BS.S.data.quad.st['pB:tri'].r, BS.S.data.quad.st['pB:tri'].n]") == [3, 2]

        # Mapa de ouvido, painel e regras da aula.
        page.click('.qd-map > summary')
        assert page.evaluate("document.querySelectorAll('.qd-map tr').length") == 6 and 'B ou D' in page.inner_text('.qd-map') and 'o 3º acorde decide: 5 é B; 6 é D' in page.inner_text('.qd-map')
        rows = page.evaluate("Array.from(document.querySelectorAll('.qd-ppanel .t-tbl tr')).map(r => r.textContent)")
        assert len(rows) == 9 and rows[1].startswith('A 1 5 6 4') and rows[7].startswith('Ditado de graus') and rows[8].startswith('Maior ou menor') and all('%' in r for r in rows[1:4] + rows[7:]), rows
        assert 'sem respostas' in rows[4] and 'sem respostas' in rows[6], 'as letras que ainda não abriram não têm resposta'
        assert page.evaluate("document.querySelectorAll('.qd-ppanel .qd-weeks .qd-wk').length") >= 1
        ptxt = page.inner_text('.qd-ppanel')
        assert 'Músicas tocadas junto: A' in ptxt and 'Em pé, com a correia: 1.' in ptxt and 'Major and Minor (passei de 90%)' in ptxt and 'Grade letra × tom, com o baixo: 18 de 72' in ptxt, ptxt
        RULES = '#qd-root > details.qd-rules:last-child'
        page.click(RULES + ' > summary')
        assert 'Regras da aula de 01/12' in page.inner_text(RULES + ' > summary') and page.evaluate("Array.from(document.querySelectorAll('%s table')).map(t => t.rows.length)" % RULES) == [7, 13]
        assert page.evaluate(fits), 'o painel e as regras das progressões transbordam no celular'
        shot(page, 'prog-painel')
        # As dúvidas são as mesmas nas duas trilhas. As que esta trilha deixou para o professor entram na lista com um toque.
        page.fill('.qd-inp', 'A letra F fecha no 5 ou no 4?')
        page.keyboard.press('Enter')
        assert title(page) == 'Progressões' and 'A letra F fecha no 5 ou no 4?' in page.inner_text('#qd-root')
        assert 'Dúvidas que esta trilha deixou: 7' in page.inner_text('.qd-dvs > summary')
        page.click('.qd-dvs > summary')
        first = page.evaluate("document.querySelector('.qd-dvs .qd-dv-x').textContent")
        page.click('.qd-dvs .qd-dva')
        assert page.evaluate("BS.S.data.quad.dv.filter(d => d.x === %s).length" % json.dumps(first)) == 1
        assert 'Dúvidas que esta trilha deixou: 6' in page.inner_text('.qd-dvs > summary') and page.evaluate("document.querySelector('.qd-dvs').open") is True
        assert page.evaluate("document.querySelectorAll('.qd-dvs .qd-dva').length") == 6 and page.evaluate(fits)

        # De volta ao quadrado: as sessões, a evolução por semana e os itens para rever são os de antes. Nada das progressões entra na conta.
        page.click('nav.tabs [data-tab="quadrado"]')
        assert title(page) == 'Quadrado mágico' and 'A letra F fecha no 5 ou no 4?' in page.inner_text('#qd-root') and not page.evaluate("!!document.querySelector('.qd-dvs')")
        assert page.evaluate(TABST) == {'sel': ['quadrado'], 'pai': 'tab-quadrado', 'q': False, 'p': True}
        assert page.evaluate(SQ) == sq_before, (page.evaluate(SQ), sq_before)
        assert page.evaluate("BS.S.data.quad.ses.filter(s => s.sp === 'p').length") >= 12
        page.reload(wait_until='domcontentloaded')
        assert title(page) == 'Quadrado mágico'

        # Um exercício aberto numa trilha não some com um toque na aba da outra: a outra aba mostra um cartão com as duas saídas.
        page.click('nav.tabs [data-tab="progressoes"]')
        page.click(PM % 'pmm')
        cur0, nlog, nses = page.evaluate("QD.cur.id"), page.evaluate("BS.S.data.quad.log.length"), page.evaluate("BS.S.data.quad.ses.length")
        page.click('nav.tabs [data-tab="quadrado"]')
        assert page.evaluate(TABST) == {'sel': ['quadrado'], 'pai': 'tab-progressoes', 'q': False, 'p': True}
        assert page.evaluate("document.querySelectorAll('#tab-quadrado .qd-busy').length") == 1 and 'exercício aberto na aba Progressões' in page.inner_text('.qd-busy')
        assert page.evaluate("QD.state.view") == 'run' and page.evaluate(fits), 'o cartão de exercício aberto transborda no celular'
        shot(page, 'aba-ocupada')
        # Passar por outra aba e voltar não duplica o cartão.
        page.click('nav.tabs [data-tab="mapa"]')
        page.click('nav.tabs [data-tab="quadrado"]')
        assert page.evaluate("document.querySelectorAll('.qd-busy').length") == 1
        # "Voltar para ele" devolve o exercício como estava, e ele continua respondendo.
        page.click('.qd-busy-back')
        assert page.evaluate(TABST) == {'sel': ['progressoes'], 'pai': 'tab-progressoes', 'q': True, 'p': False}
        assert page.evaluate("document.querySelectorAll('.qd-busy').length") == 0 and page.evaluate("QD.cur.id") == cur0 and page.evaluate("!!document.querySelector('#qd-root .qd-exit')")
        answer(page)
        # "Sair dele e abrir esta aba" faz o que o botão Sair faz: a resposta dada fica no registro, e a rodada pela metade não vira sessão.
        page.click('nav.tabs [data-tab="quadrado"]')
        page.click('.qd-busy-go')
        assert title(page) == 'Quadrado mágico' and page.evaluate("QD.state.view") == 'home' and page.evaluate(TABST) == {'sel': ['quadrado'], 'pai': 'tab-quadrado', 'q': False, 'p': True}
        assert page.evaluate("BS.S.data.quad.log.length") == nlog + 1 and page.evaluate("BS.S.data.quad.ses.length") == nses
        # O mesmo no outro sentido: exercício do quadrado aberto, toque em Progressões.
        page.click(MOD % ('decorar', 'first'))
        page.click('nav.tabs [data-tab="progressoes"]')
        assert 'exercício aberto na aba Quadrado' in page.inner_text('#tab-progressoes .qd-busy') and page.evaluate("document.getElementById('qd-root').parentNode.id") == 'tab-quadrado'
        page.click('.qd-busy-go')
        assert title(page) == 'Progressões' and page.evaluate(TABST) == {'sel': ['progressoes'], 'pai': 'tab-progressoes', 'q': True, 'p': False}
        # Com a rodada terminada, na tela de resumo, não há o que perder: a outra aba abre direto.
        page.click(PM % 'pmm')
        run_until_done(page)
        page.click('nav.tabs [data-tab="quadrado"]')
        assert title(page) == 'Quadrado mágico' and page.evaluate("document.querySelectorAll('.qd-busy').length") == 0 and page.evaluate(TABST)['pai'] == 'tab-quadrado'
        assert page.evaluate("BS.S.data.quad.ses.length") == nses + 1

        # Um link abre direto numa aba (?aba=progressoes), e o parâmetro sai do endereço: recarregar depois mantém a aba em uso.
        page.goto(local + 'index.html?teste=1&aba=progressoes', wait_until='domcontentloaded')
        assert title(page) == 'Progressões' and page.evaluate("location.search") == '?teste=1' and page.evaluate(TABST) == {'sel': ['progressoes'], 'pai': 'tab-progressoes', 'q': True, 'p': False}
        page.goto(local + 'index.html?teste=1&aba=mapa', wait_until='domcontentloaded')
        assert page.evaluate(TABST)['sel'] == ['mapa'] and page.evaluate("location.search") == '?teste=1'
        # Aba que não existe no link: fica a última usada.
        page.goto(local + 'index.html?teste=1&aba=nada', wait_until='domcontentloaded')
        assert page.evaluate(TABST)['sel'] == ['mapa'] and page.evaluate("location.search") == '?teste=1'

        # As outras abas continuam funcionando.
        for tab in ['hoje', 'progressoes', 'teoria', 'mapa', 'teste', 'bases', 'regras', 'quadrado']:
            page.click('nav.tabs [data-tab="%s"]' % tab)
            assert page.evaluate("!document.getElementById('tab-%s').hidden" % tab)
        assert page.evaluate("document.querySelectorAll('#t-days button').length") == 7
        assert page.evaluate("document.querySelectorAll('nav.tabs [role=tab]').length") == 8
        # Os oito nomes cabem na barra, do celular estreito à tela larga.
        for w in (320, 375, 390, 600, 1280):
            page.set_viewport_size({'width': w, 'height': 800})
            assert page.evaluate("Array.from(document.querySelectorAll('nav.tabs [role=tab]')).every(b => b.scrollWidth <= b.clientWidth + 1) && (s => s.scrollWidth <= s.clientWidth + 1)(document.querySelector('nav.tabs .seg'))"), 'a barra de abas transborda em %d px' % w
        page.set_viewport_size({'width': 390, 'height': 800})

        # Mescla de dados entre aparelhos inclui o ramo novo e preserva o antigo.
        merged = page.evaluate("""(() => { const T = window.__teoria; const a = T.normalize(JSON.parse(JSON.stringify(BS.S.data)));
          const b = T.normalize({ quad: { it: { 'd:sq:Db': { b: 2, d: 1, t: Date.now() } }, log: [[5, 'x', 1, 0]] }, cells: {} });
          const m = T.mergeData(a, b); return { it: !!m.quad.it['d:sq:Db'], log: m.quad.log.length, mine: a.quad.log.length, harm: !!m.harm, v: m.v }; })()""")
        assert merged['it'] and merged['log'] == merged['mine'] + 1 and merged['harm'] and merged['v'] == 2, merged

        # Áudio: render fora do tempo real, sem valores inválidos e com som.
        audio = page.evaluate("""(async () => { const out = {}; const T = QD.T, A = QD.A; const real = { ctx: BS.TA.ctx, master: BS.TA.master };
          const specs = { blk: { bpm: 66, beats: 4, chords: [{ at: 0, dur: 2, v: A.block(0, 'M7') }, { at: 2, dur: 2, v: A.block(0, 'A') }], drums: false, bass: 0 }, seq: A.seq(T.KBY.E, [6,4,1,5], { bass: true }), cad: A.cadence(T.KBY.Bb, [4,5], { bass: false }), one: A.one(7),
            mseq: A.seq(T.KBY.A, [1,6,4,5], { minor: true, bass: true }), mcad: A.cadence(T.KBY.F, [6], { minor: true, bass: true }), mphr: QD.mods.menor.phrase(T.KBY['F#'], [1,6,5,1], true, true) };
          const X = QD.mods.saidas; specs.xout = X.spec(T.KBY.G, X.by.bVII.items[0]); specs.xcmp = X.spec(T.KBY.Eb, X.by.iv.items[0], { cmp: true }); specs.xs2 = X.spec(T.KBY.D, X.by.s2.items[1], { loop: true });
          specs.xl7 = X.spec(T.KBY['F#'], X.by.l7.items[0], { loop: true }); specs.xped = X.spec(T.KBY.Bb, X.by.ped.items[2], { loop: true }); specs.xdim = X.spec(T.KBY.B, X.by.dim.items[0], { loop: true, bass: false });
          const F = QD.mods.forma, fs = F.gen({ k: T.KBY.A, form: 'AABA' }); specs.fsong = F.spec(fs, { end: true }); specs.fseg = F.spec(fs, { from: 8, to: 13 }); specs.floop = F.spec(F.gen({ k: T.KBY.Eb, form: 'AAB' }), { loop: true, bass: false });
          const U7 = QD.mods.musicas; specs.uloop = F.spec(U7.song(T.KBY.Ab, 3), { loop: true, bass: false }); specs.ubass = F.spec(U7.song(T.KBY.B, 1), { loop: true });
          const P = QD.P, C = T.KBY.C; specs.pw = P.spec(T.KBY.G, P.BY.E); specs.pcad = P.spec(T.KBY.Ab, P.BY.D, { cad: true, nb: true }); specs.pnk = P.spec(T.KBY.Bb, P.BY.F, { cad: true, nk: true }); specs.psing = P.sing(C, P.BY.A);
          specs.pbef = P.before(T.KBY.E, P.BY.C); specs.pduo = P.duo(C, P.BY.B, P.BY.D); specs.pturn = P.turn(P.BY.A, [C, T.KBY.G], { bass: true }); specs.pten = P.tenth(7, true); specs.psong = P.songSpec(QD.pbase.find(s => s.id === 'a-eva'));
          for (const name of Object.keys(specs)) { const sp = specs[name]; const spb = 60 / sp.bpm; const off = new OfflineAudioContext(1, Math.ceil(44100 * (sp.beats * spb + 1.5)), 44100);
            const bus = off.createGain(); bus.connect(off.destination); const bb = off.createGain(); bb.gain.value = sp.bass ? 1 : 0; bb.connect(bus);
            BS.TA.ctx = off; A.sched(sp, 0.05, spb, { bus, bbus: bb, timers: [], stopped: false });
            const buf = await off.startRendering(); const d = buf.getChannelData(0); let peak = 0, bad = 0, sum = 0;
            for (let i = 0; i < d.length; i++) { const v = d[i]; if (!isFinite(v)) bad++; const a = Math.abs(v); if (a > peak) peak = a; sum += v * v; }
            out[name] = { peak: +peak.toFixed(3), bad, rms: +Math.sqrt(sum / d.length).toFixed(4) }; }
          BS.TA.ctx = real.ctx; return out; })()""")
        for name, r in audio.items():
            assert r['bad'] == 0 and 0.02 < r['peak'] < 1.6 and r['rms'] > 0.003, (name, r)

        # As marcas de áudio das progressões, ouvidas só na voz do baixo: nb tira o baixo da roda, nk tira os acordes e deixa o baixo,
        # bv põe notas escolhidas na voz do baixo; bg é o ganho do baixo quando ele vem na frente.
        flags = page.evaluate("""(async () => { const T = QD.T, A = QD.A, P = QD.P, real = BS.TA.ctx, keys0 = BS.taKeys; let nkeys = 0; BS.taKeys = function(){ nkeys++; return keys0.apply(this, arguments); };
          const bassOnly = async sp => { const spb = 60 / sp.bpm, off = new OfflineAudioContext(1, Math.ceil(44100 * (sp.beats * spb + 1.5)), 44100), bus = off.createGain(), bb = off.createGain(); bb.connect(off.destination);
            BS.TA.ctx = off; nkeys = 0; A.sched(sp, 0.05, spb, { bus, bbus: bb, timers: [], stopped: false }); const d = (await off.startRendering()).getChannelData(0); let sum = 0; for (let i = 0; i < d.length; i++) sum += d[i] * d[i];
            return { rms: +Math.sqrt(sum / d.length).toFixed(4), keys: nkeys }; };
          const C = T.KBY.C, LA = P.BY.A, out = { full: await bassOnly(P.spec(C, LA)), nb: await bassOnly(P.spec(C, LA, { nb: true })), nk: await bassOnly(P.spec(C, LA, { nk: true })), bv: await bassOnly(P.tenth(0, false)) };
          BS.TA.ctx = real; BS.taKeys = keys0;
          const p = A.play(P.spec(C, LA, { bg: 1.5 })); out.bg = p.bbus.gain.value; A.setBass(false); out.off = p.sp.bass; A.stop(); return out; })()""")
        assert flags['full']['rms'] > 0.003 and flags['full']['keys'] > 0, flags
        assert flags['nb']['rms'] < 0.0005 and flags['nb']['keys'] == flags['full']['keys'], flags
        assert flags['nk']['keys'] == 0 and flags['nk']['rms'] > 0.003, flags
        assert flags['bv']['rms'] > 0.003 and flags['bv']['keys'] == 0, flags
        assert flags['bg'] == 1.5 and flags['off'] == 0, flags
        # Base comprida é agendada um trecho por vez: o passeio começa com os nós de uma roda só, e o trecho seguinte entra sozinho, na hora.
        long = page.evaluate("""(async () => { const P = QD.P, A = QD.A, T = QD.T, proto = AudioContext.prototype, old = {}; let n = 0;
          ['createOscillator', 'createGain', 'createBiquadFilter', 'createBufferSource'].forEach(f => { old[f] = proto[f]; proto[f] = function(){ n++; return old[f].apply(this, arguments); }; });
          const count = sp => { n = 0; A.play(sp); A.stop(); return n; }, out = { tour: count(P.tour(T.KBY.C)), whole: count(Object.assign(P.tour(T.KBY.C), { chunk: 0 })), song: count(QD.mods.forma.spec(QD.mods.forma.gen({ k: T.KBY.A, form: 'AABA' }), { end: true })) };
          Object.keys(old).forEach(f => { proto[f] = old[f]; });
          const seen = []; A.play(Object.assign(P.turn(P.BY.A, [T.KBY.C, T.KBY.G, T.KBY.D]), { bpm: 960 }), { onChord: c => { if (seen.indexOf(c.ki) < 0) seen.push(c.ki); } });
          await new Promise(r => setTimeout(r, 8000)); out.keys = seen; out.playing = A.playing(); A.stop(); return out; })()""")
        assert long['tour'] * 4 < long['whole'] and long['tour'] <= long['song'], long
        assert long['keys'] == [0, 1, 2] and long['playing'] is False, long

        # Versão: o rodapé mostra o número da página, o mesmo de versao.json. Sem publicação mais nova, nenhum aviso.
        ver = page.evaluate("BSV.v")
        assert ver >= 10 and page.inner_text('.bs-ver') == 'Versão %d' % ver and json.load(open(os.path.join(ROOT, 'versao.json')))['v'] == ver
        page.evaluate("BSV.check(true)")
        page.wait_for_timeout(300)
        assert page.evaluate("document.querySelectorAll('.bs-upd').length") == 0
        # Publicação mais nova: o aviso aparece e não recarrega nada sozinho. "Agora não" fecha o aviso e deixa o atalho no rodapé.
        page.route('**/versao.json*', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps({'v': ver + 1})))
        page.evaluate("BSV.check(true)")
        page.wait_for_selector('.bs-upd')
        assert 'versão nova' in page.inner_text('.bs-upd') and 'há uma mais nova' in page.inner_text('.bs-ver') and page.evaluate(fits), 'o aviso de versão transborda no celular'
        assert page.evaluate("location.search") == '?teste=1'
        shot(page, 'versao-nova')
        page.click('.bs-upd .ghost')
        page.evaluate("BSV.check(true)")
        page.wait_for_timeout(300)
        assert page.evaluate("document.querySelectorAll('.bs-upd').length") == 0 and page.evaluate("document.querySelectorAll('.bs-ver .linkbtn').length") == 1
        # Atualizar leva a um endereço novo, que o aparelho não tem guardado.
        page.click('.bs-ver .linkbtn')
        page.wait_for_url('**/index.html?v=%d' % (ver + 1))
        page.wait_for_selector('.bs-upd')
        page.click('.bs-upd .primary')
        page.wait_for_url('**/index.html?v=%d' % (ver + 1))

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

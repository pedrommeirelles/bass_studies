"""Teste de interface da aba Quadrado em navegador sem janela.
Rodar na raiz do repositório: python3 tests/ui_test.py   (precisa de playwright com chromium)
Percorre as sessões, todos os níveis de ouvido, o tom menor, as saídas do quadrado, a forma e a previsão, a maratona e as músicas reais, o painel, as dúvidas, as outras abas, o áudio e a mescla de dados."""
import http.server, json, os, re, socketserver, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.environ.get('QD_SHOTS', '')
PORT = 8765
# Free round of one module: first-child is "Sem baixo", last-child is "Com baixo".
MOD = '.qd-mod[data-m="%s"] .qd-mod-b button:%s-child'
# Forma e previsão only opens the answer when the music has stopped by itself: the test makes the song this fast and listens.
FAST = 1200
OPEN = '.qd-pad .qd-k:not([disabled])'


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
          const X = QD.mods.saidas; specs.xout = X.spec(T.KBY.G, X.by.bVII.items[0]); specs.xcmp = X.spec(T.KBY.Eb, X.by.iv.items[0], { cmp: true }); specs.xs2 = X.spec(T.KBY.D, X.by.s2.items[1], { loop: true });
          specs.xl7 = X.spec(T.KBY['F#'], X.by.l7.items[0], { loop: true }); specs.xped = X.spec(T.KBY.Bb, X.by.ped.items[2], { loop: true }); specs.xdim = X.spec(T.KBY.B, X.by.dim.items[0], { loop: true, bass: false });
          const F = QD.mods.forma, fs = F.gen({ k: T.KBY.A, form: 'AABA' }); specs.fsong = F.spec(fs, { end: true }); specs.fseg = F.spec(fs, { from: 8, to: 13 }); specs.floop = F.spec(F.gen({ k: T.KBY.Eb, form: 'AAB' }), { loop: true, bass: false });
          const U7 = QD.mods.musicas; specs.uloop = F.spec(U7.song(T.KBY.Ab, 3), { loop: true, bass: false }); specs.ubass = F.spec(U7.song(T.KBY.B, 1), { loop: true });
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

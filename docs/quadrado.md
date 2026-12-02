# Abas Quadrado e Progressões: guia de desenvolvimento

Como a aba Quadrado está construída e o que ficou em aberto. Os ganchos em `index.html` estão descritos na seção 3: não é preciso abrir o arquivo inteiro para acrescentar um módulo.

O mesmo motor serve a duas abas, uma por trilha: Quadrado (aula de 24/11, seções 1 a 9) e Progressões (aula de 01/12, seção 10).

## 1. Contexto

- **Origem:** aula de contrabaixo com o Maca em 24/11/2026. Os horários citados neste guia são os da transcrição da aula; na gravação, subtraia cerca de 13 min (12:54).
- **Núcleo da aula:** o quadrado mágico, graus 1, 5, 6, 4 (tônica, dominante, relativa, subdominante), recitado nessa ordem. Dever de casa: decorar o quadrado de todos os tons e caçar as notas das músicas dentro dele. O que sai do quadrado, o ouvido acusa. Os tons recitados como exemplo foram Dó, Mi e Fá; o pedido vale para todos.
- **Objetivo:** exercitar com o baixo e sem ele, de ouvido. Meta adicional: memorizar e prever a forma em graus (parte A, parte B) sem errar.
- **Princípios de desenho:** nome (as 4 notas), lugar (T e triângulo) e som (a sensação) sempre ligados; ouvido por função dentro de um tom estabelecido; tons e exercícios embaralhados; sessões curtas; registro com um toque; progresso lido por semana, porque a evolução não é linear.
- **Próxima aula (anunciada pelo Maca):** sensações de acordes (maior, menor, 7M, 6, 5+), com teste pelo dicionário de acordes.

## 2. Estado

| # | Módulo | Arquivo | Estado |
|---|---|---|---|
| base | Aba, dados, sincronização, áudio, componentes, sessão guiada, painel, dúvidas, regras | `quadrado/core.js`, `quadrado/quadrado.css` | pronto |
| 1 | Decorar os quadrados | `quadrado/m-decorar.js` | pronto |
| 2 | Desenhos no braço (T e triângulo) | `quadrado/m-desenhos.js` | pronto |
| 3 | Sensações (7 níveis de ouvido) | `quadrado/m-sensacoes.js` | pronto |
| 4 | Tom menor (5 níveis de ouvido, triângulo menor, T do relativo) | `quadrado/m-menor.js`, mais os itens do tom menor em `m-decorar.js` e `m-desenhos.js` | pronto |
| 5 | Dentro ou fora (4 níveis de ouvido, 17 saídas do quadrado em três camadas) | `quadrado/m-saidas.js` | pronto |
| 6 | Forma e previsão (músicas AAB e AABA: ditado da forma, previsão da troca e memória) | `quadrado/m-forma.js` | pronto |
| 7 | Músicas (maratona com o baixo e fichas de músicas reais, com gabarito conferido) | `quadrado/m-musicas.js`, `quadrado/songs.js` | pronto (7 músicas reais; as outras da aula esperam conferência, seção 9) |
| 8 | Cores de acorde (tema da próxima aula) | `quadrado/m-cores.js` | pronto (falta a matriz de confusão por cor no painel) |

| P | Progressões: a segunda trilha (seis rodas dentro do quadrado, treinos de som, passos com o baixo, base de músicas) | `quadrado/p-core.js`, `p-base.js`, `p-ouvido.js`, `p-baixo.js` | pronta a primeira entrega (seção 10) |

Os oito módulos do quadrado estão entregues. O que ficou em aberto está na seção 9 e no fim de cada item da seção 8. A trilha das Progressões tem o seu estado na seção 10. Atualize esta tabela ao mexer num módulo.

## 3. Arquitetura

- O site é estático (GitHub Pages), sem etapa de compilação. `index.html` contém o app original num único script. A aba Quadrado vive em `quadrado/`, um arquivo por módulo.
- **Ordem de carga em `index.html`:** `quadrado/core.js`, depois cada `quadrado/m-*.js`, depois o script principal. Os módulos só usam `window.BS` dentro de funções, nunca na carga. `m-musicas.js` é o último, porque usa `m-saidas.js` e `m-forma.js`; logo antes dele vem `quadrado/songs.js`, que só guarda os gabaritos das músicas reais em `QD.songs`.
- **Trilha das Progressões:** os arquivos `quadrado/p-*.js` vêm depois de todos os do quadrado, com `p-core.js` na frente (é ele que define `QD.P`), porque reaproveitam o leitor de acordes de `m-musicas.js` e os eventos de áudio de `m-saidas.js`. Os módulos dela se registram com `sp:'p'` e vão para `QD.porder`, fora de `QD.order`: não entram na lista, nas sessões nem no painel do quadrado.
- **Uma aba por trilha, um root só:** as abas `quadrado` e `progressoes` dividem o `#qd-root`. `QD.onTab` leva o root para o painel da aba aberta (`#tab-quadrado` ou `#tab-progressoes`), e `home()` desenha a trilha do painel em que ele está. Com um exercício aberto numa trilha, a aba da outra mostra o cartão `.qd-busy`, com duas saídas: voltar para o exercício, ou sair dele (como o botão Sair) e abrir a aba. Na tela de resumo de uma rodada, a outra aba abre direto. A aba em uso fica no aparelho, na chave `bass-studies-tab`, como as outras.
- **Para incluir um módulo novo:** acrescente a linha `<script src="quadrado/m-xxx.js?v=N"></script>` logo depois das outras `m-*.js` em `index.html` (use `sed` ou um script de substituição ancorada, sem abrir o arquivo inteiro) e suba o número da versão: o `?v=N` de todos os arquivos em `index.html`, todos com o mesmo número, e o `v` de `versao.json`. O número evita cache antigo no celular e alimenta o aviso de versão nova (seção 7).
- **Ordem na tela inicial:** a lista de módulos segue a ordem do curso, dada por `ORD` em `core.js`, e não a ordem de carga dos arquivos. Um `id` fora da lista vai para o fim.
- **Ganchos já instalados em `index.html`** (não precisam mudar): os botões das duas abas, `<section id="tab-quadrado"><div id="qd-root">` e a `<section id="tab-progressoes">` vazia; `TAB_IDS` com `'quadrado'` e `'progressoes'`; `start()` lê `?aba=NOME` do endereço, abre essa aba e tira o parâmetro; `versao.js` é o último script da página; `showTab` chama `QD.onTab(id, anterior)`; `renderAll` chama `QD.onData()`; `emptyData`, `normalize` e `mergeData` têm o ramo `quad` via `qdNorm` e `qdMerge`, que delegam a `QD.norm` e `QD.merge`; a ponte `window.BS` é definida antes de `start()`.
- **Ponte `window.BS`:** `S` (estado; os dados ficam em `S.data.quad`), `commit(fn)`, `lsGet`, `lsSet`, `toast`, `escapeHtml`, `chip`, `rnd`, `shuffle`, `showTab`, áudio do app (`taInit`, `taStop`, `taEnv`, `taKeys`, `taPluck`, `taKick`, `taSnare`, `taHat`, `taNoise`, `mtof`, `TA`).

## 4. API do núcleo (`window.QD`)

**Teoria, `QD.T`:** `KEYS` (12 tons na ordem de estudo: C, E, F, G, D, A, B, Bb, Eb, Ab, Db, F#; cada um `{ id, L, pc, n }`), `KBY[id]`, `deg(k, d)` (nota do grau, com grafia correta), `square(k)` (1 5 6 4 com `name`, `fn`, `q`), `sqText(k)`, `chordName(nota, q)`, `TQ` (qualidade da tríade por grau), `SQ`, `FN`, `FNS`, `FEEL`, `STR` (cordas Mi, Lá, Ré, Sol), `SHAPES` (`TA`, `TD`, `TE`), `shape(k, sid)` (posições `{ d, si, f, nt }`), `shapeText`, `fretOf(si, pc, min)`, `LOOPS` (16 loops de 4 compassos dentro do quadrado), `PCN` (rótulos das 12 notas), `rnd`, `pick`, `shuf`, `mod`.

**Tom menor, também em `QD.T`:** toda função recebe o tom do quadrado (o relativo maior) e conta os graus a partir da tônica menor, com 3, 6 e 7 bemóis. `mkey(k)` (tônica menor, `{ id, L, pc, n }`), `mdeg(k, d)` (i = 6, iv = 2, v = 3, bVI = 4, bIII = 1, bVII = 5 do relativo, com grafia correta), `mq(d, nat)` (qualidade do acorde; o 5 sai maior, a não ser com `nat`), `mlead(k)` (a sensível), `MSQ` (o triângulo menor na ordem 1 5 b6 4; o b6 é escrito como `6`), `MDL` (rótulos: `6` vira `b6`), `MFN`, `MFNS`, `MFEEL`, `msquare(k, nat)`, `msqText(k, nat)`, `MLOOPS` (12 loops de 4 compassos dentro do triângulo menor). `SHAPES` tem ainda `RA` e `RD` (o T do relativo lido a partir do 6: 6 4 1 5) e `ME` (triângulo menor), marcados com `m:1`. `shape` devolve sempre a casa na primeira posição, com o rótulo em `l`; `shapeLo(ps)` dá a primeira casa da janela de 8 casas.

**Dados, `QD.D`:** `get()` (ramo `quad`), `mut(fn)`, `grade(id, ok, ms, resposta, keep)` (move o item de caixa e grava no registro; com `keep` só grava no registro), `rate(id, r, nota)` (avaliação com um toque, 1 a 3; a nota, opcional, vai para o registro depois da avaliação, como em `r3 AABA 1564|4516`), `queue(ids, n, maxNovos, lateral)` (vencidos primeiro, depois até 3 novos, depois os mais fracos; a lista lateral divide os vencidos e o resto com a principal, mas fica com só uma das vagas de novos por rodada enquanto a principal tiver novos), `acc(prefixo, últimas)`, `passed(prefixo, mín)` (dois dias diferentes com pelo menos `mín` respostas e 90% ou mais), `entries(prefixo)`, `dueCount()`, `setPf(patch)`, `dayN(ts)`.

**Áudio, `QD.A`:** `play(sp, { onChord, onEnd })`, `stop()`, `setBass(liga)` (liga e desliga o baixo durante o loop), `seq(k, graus, { bass, times, loop, bpm, per, drums, count, minor, nat })`, `cadence(k, depois, { bass, minor, nat })` (1 4 5 1 e os acordes da pergunta), `one(pc)` (nota solta), `voice(pc, q)`, `block(pc, q)` (posição fundamental), `bassM(pc)`, `sched` (usado nos testes). Com `minor`, `seq` e `cadence` leem os graus no tom menor do quadrado e a cadência vira i iv V i; `nat` deixa o 5 menor (na cadência, só nos acordes da pergunta). Formato de `sp`: `{ bpm, beats, chords, drums, bass, loop, times, count, comp }`. Cada acorde: `{ at, dur, pc, q, b, nb, one, v }` (`v` é uma lista de notas MIDI tocadas como estão), com `at` e `dur` em tempos, `q` entre `M m d A M7 m7 7 6 d7 h7`, `b` para baixo diferente da fundamental (inversões), `nb` para calar o baixo só naquele acorde. Três marcas entraram com as Progressões: `nk`, no acorde, cala os acordes e deixa o baixo; `bv`, no acorde, é uma lista de notas MIDI tocadas na voz do baixo (passam pelo interruptor do baixo); `bg`, no `sp`, é o ganho do baixo (1 quando ausente; 1,5 põe o baixo na frente). Com `chunk` (em tempos, um número inteiro de compassos), `play` agenda a base um trecho por vez, um segundo e meio antes de cada trecho começar, em vez de criar todos os nós de áudio de uma vez: é o que o passeio (uma roda por trecho) e as viradas de tom (um tom por trecho) usam. `slices(sp)` devolve os trechos.

**Componentes, `QD.U`:** `el`, `btn`, `pad(onPick)` (teclado de resposta em T, com `mark`, `clear`, `lock`), `padM(onPick)` (teclado em triângulo para o tom menor: 1 em cima, 4 5 b6 embaixo; o b6 responde como `6`), `notes(onPick)` (12 notas), `slots(rótulos)` (com `set(i, texto, classe)` e `now(i)`), `neck({ lo, hi, marks, onTap })` (braço com a corda Mi em cima), `shapeNeck(k, sid)`, `rate3(fn, rótulos)`, `fb(host, ok, html, próxima)` (correção e botão Próxima), `loop(host, n, mk, done)`, `playBtn(rótulo, fábrica, { onChord })`.

**Saídas do quadrado, em `QD.mods.saidas`** (para os módulos 6 e 7): `exits` (o catálogo; cada saída tem `id`, `ly` com a camada A, B ou C, `n`, `s`, `o`, `h`, `feel`, `why`, `near` e `items`, os lugares onde ela cabe), `by[id]`, `all` (todos os lugares), `pool` (os loops de `T.LOOPS` que abrem na casa), `withBass` (as saídas do modo com baixo), `gen(lista de saídas)` (sorteia um lugar, sem repetir a saída anterior), `pure(loop)` (o mesmo formato, sem saída), `names(k, item)` (a cifra de cada compasso), `evs(k, compasso, tempo)` (eventos de áudio), `spec(k, item, { cmp, loop, bass, bpm })` (duas voltas e descanso na casa; com `cmp`, a primeira volta fica no quadrado; com `loop`, uma volta que se repete, para tocar junto), `spot(k, acorde)` (onde a fundamental de fora fica ao lado do T), `levels`, `rec()`, `cur()`. Um item é `{ lp, x, bar, out, bars, labs }`: o loop de origem, o `id` da saída, o compasso onde ela começa (0 a 3), os compassos que saem do quadrado, os acordes de cada compasso e os rótulos. Um acorde é `{ d, a, q, b, ln }`: grau do tom maior, semitons de alteração, qualidade, baixo (outro `{ d, a }`) e linha de notas por cima.

**Forma, em `QD.mods.forma`** (para o módulo 7): `forms` (`AAB` e `AABA`), `pairs()` (os 44 pares de parte A e parte B), `gen({ k, form, a, b, bpm })` (sorteia o que não vier; `a` e `b` podem ser loops ou itens de `QD.mods.saidas`, o que põe uma saída dentro da parte), `line(música)` (a música compasso a compasso), `spec(música, { from, to, end, loop, bass, count })` (áudio de um trecho; `end` acrescenta um compasso de descanso na casa e `loop` faz a forma dar a volta, para tocar junto), `stops(música, from, ouvidos)` (onde a música pode parar para perguntar o compasso seguinte), `stop(música)` (sorteia a próxima parada), `kind(linha, p)` (que troca é), `plan(n)` (os passos de uma rodada), `cifra(música)` (`A: 1 5 6 4 | B: 4 5 1 6`), `tag(música)` (`AABA 1564|4516`, a forma como vai para o registro) e `map(música)` (o mapa da forma na tela, em blocos de 4 compassos, com `now(p)`, `name()`, `show(liga)` e `ask(p, texto)`). Uma música é `{ k, form, secs, A, B, bpm, heard, pos }`: tom, forma, blocos, as duas partes (itens no formato das saídas), andamento, os compassos que já soaram (`A0` a `B3`) e o compasso onde a música parou por último. Um compasso de `line` é `{ p, s, part, i, d, l, key }`: posição, bloco, parte, compasso dentro da parte, grau, rótulo e a chave do que conta como ouvido. Cada evento de `spec` leva a posição do compasso em `n` (`-1` no descanso final).

**Músicas, em `QD.mods.musicas`:** `full` (as 10 músicas de uma maratona inteira), `pool(nível)` (as saídas que entram em cada nível de Dentro ou fora e a parte das músicas que fica no quadrado), `song(k, nível)` (uma música da maratona no tom `k`), `keys(n)` (os tons de uma rodada), `note(música)` (o que vai para o registro: a forma e a saída), `best()` (o melhor placar), `chord(texto)` (lê um acorde de gabarito, como `2m`, `b7` ou `5/7`, e devolve no formato de acorde das saídas, com o rótulo em `l`), `why(k, acorde)` (`root`, `note`, `bass` ou vazio, pela regra de Dentro ou fora), `exitOf(acorde)` (a saída do catálogo, se for uma das de um acorde só), `parse(música real)` (as partes, cada uma com as linhas de acordes e se ela foge), `homeNote`, `keyName` e `queue(n)` (as próximas músicas reais a caçar).

**Gabaritos, em `QD.songs` (`quadrado/songs.js`):** uma lista de `{ id, t, by, yr, yt, k, home, secs, obs, src, ref }`: título, artista, ano, o identificador do vídeo no YouTube, o tom do quadrado, onde fica a casa (1, ou 6 quando a música é menor e mora no quadrado do relativo), as partes (`[nome, acordes]`, com os acordes em graus do tom do quadrado e uma barra para quebrar a linha na tela), uma observação curta, as duas fontes (`src.c`, a cifra, e `src.g`, a conferência com a gravação) e os endereços das cifras consultadas. A regra de entrada está na seção 8.7.

**Contrato de módulo:**

```js
QD.reg({ id:'menor', n:'Tom menor', sub:'uma linha', free:{ sem:10, com:4 },
  sem(host, n, done){ /* desenha n perguntas em host e chama done({ n, ok }) */ },
  com(host, n, done){ /* idem, com o baixo: instrução, base sem baixo, revelar, avaliação com um toque */ },
  status(){ return 'texto curto para a lista de módulos'; } });
```

- Ganchos opcionais: `rows()` devolve linhas (`<tr>`) para a tabela de ouvido do painel e `rule()` devolve um elemento para o fim do cartão de regras. Dentro ou fora usa os dois.
- Outra trilha: `sp:'p'` no registro manda o módulo para `QD.porder`. `unit` (texto) troca o que a tela de fechamento diz da contagem do módulo, quando ela não é de respostas certas nem da avaliação com o baixo (`3 de 4 com esforço ou fluente`, `1 de 1 ouvido até o fim`). `QD.run(blocos, modo, livre, extra)` e `QD.startFree(id, modo, extra)` começam uma sessão ou uma rodada; `extra` é copiado como está para a sessão gravada. `QD.sh` empresta peças da casca: `root`, `fmtD`, `doubts`, `boxCls` e `weeks(teste)`, a evolução por semana das respostas cujo id passa no teste.
- Cada pergunta define `QD.cur = { id, type, ans }`. O teste de interface responde por esse gancho. Tipos já tratados em `tests/ui_test.py`: `study`, `sq`, `fn`, `rel`, `shape`, `home`, `fnN`, `pick`, `rate`, `next`, `song`. Tipo novo exige um ramo novo na função `answer` do teste. O tom menor reaproveita `pick` (duas opções), `fnN` (teclado em triângulo), `sq` e `shape`. Dentro ou fora usa só `pick`, com duas, três ou quatro opções. Forma e previsão reaproveita `fnN` (oito graus, parte A e parte B) e `rate` e tem um tipo próprio, `next`: a previsão, em que o teclado em T só abre quando a música para sozinha. As perguntas desse módulo levam também `song` (a música) e, na previsão, `at` (o compasso perguntado); o teste acelera a música por `QD.cur.song.bpm` e ouve até o fim, sem esperar o andamento real. Músicas usa `rate` na maratona (também com `song`, para o teste acelerar a base), `study` no placar e um tipo próprio, `song`, na ficha de música real: `ans` é `{ home, out }`, a nota da casa e, parte por parte, se ela foge do quadrado.
- Sessões guiadas: `PLANS` em `core.js` (`sem` e `com`), lista de `[módulo, modo, quantidade]`. Hoje: sem baixo, decorar 5, desenhos 4, sensações 10, tom menor 3, dentro ou fora 3 e forma 3 (28 perguntas, 15 min); com baixo, 3 tarefas de decorar, 3 de desenhos, 1 de sensações, 2 de tom menor, 1 de dentro ou fora, 1 de forma e 1 música da maratona (12 tarefas, 25 min). Sensações ficou com 10 para o critério de 90% aceitar um erro por dia. Tom menor e Dentro ou fora passam de nível com 3 respostas certas por dia, o tamanho do bloco deles na sessão (`PASS` em cada módulo): quem mudar essa quantidade muda `PASS` junto. Forma e previsão precisa de 3 para caber uma música inteira (ditado, previsão e memória). A música da maratona ficou com o lugar de um dos dois loops de Dentro ou fora, porque traz uma saída do mesmo nível; a ficha de música real não entra em sessão. Quem mexer na divisão não passa desses totais; o teste de lógica confere os dois números e a divisão.
- O painel (`panel()` em `core.js`) lê itens e registro pelos prefixos da seção 5. Módulo novo acrescenta as suas linhas à tabela de ouvido com `rows()`, sem mexer em `core.js`. A função `cover()` desenha uma grade de cobertura por tom a partir de uma lista de prefixos.
- Ganchos para o teste, por classe ou atributo: `.qd-mod[data-m="id"]` (linha do módulo na tela inicial), `.qd-back` (Voltar), `.qd-exit` (Sair), `.qd-next`, `.qd-go`, `.qd-play`. Em Forma e previsão: `.qd-form` (o mapa da música), `.qd-line` (uma linha de casas por parte), `.qd-del` (Apagar), `.qd-wait` (o aviso enquanto a música toca) e `.qd-hide` (esconder e mostrar a cifra). Em Músicas: `.qd-rvk` e `.qd-rvc` (revelar o tom e a cifra), `.qd-pl` (uma linha do placar), `.qd-yt` (o link do YouTube), `.qd-sec` (uma parte da música, com `data-i`), `.qd-gab` (ver o gabarito), `.qd-key`, `.qd-ks` e `.qd-kr` (o gabarito, uma parte e uma linha de acordes), `.qd-src` (as fontes), `.qd-obs` (a observação) e `.qd-old` (a observação anterior).

## 5. Dados (`S.data.quad`)

`{ v, it, st, log, ses, dv, pf, rz }`

- `it[id] = { b, d, n, r, t }`: caixa (0 a 5, intervalos 0, 1, 2, 4, 8, 16 dias), dia de vencimento, tentativas, acertos, última alteração.
- `st[id] = { r, n, t }`: avaliação com um toque (1 travei, 2 com esforço, 3 fluente).
- `log`: `[ts, id, ok, ms, resposta]`, no máximo 3000 linhas.
- `ses`: `{ ts, mode, min, res:[{ m, n, ok }], t }`. `dv`: dúvidas `{ ts, x, done, del, t }`. `pf`: preferências (nível escolhido: `sl` em Sensações, `ml` em Tom menor, `xl` em Dentro ou fora, `cl` em Cores). `rz`: marca de zerar. Uma sessão das Progressões leva ainda `sp:'p'`, `L` (a letra da sessão com baixo) e `up:1` (feita em pé, com a correia); em `pf`, `pl` é o nível escolhido em Que letra é?.
- Mescla entre aparelhos (`QD.merge`): por item vale o `t` mais novo; registro e sessões são uniões.
- **Prefixos em uso:** `d:sq:`, `d:fn:`, `d:rel:`, `d:tm:`, `dB:` (decorar); `h:TA:`, `h:TD:`, `h:TE:`, `h:RA:`, `h:RD:`, `h:ME:`, `hB:` (desenhos); `s:1:`, `s:2a:` ... `s:4b:`, `s:c` (sensações); `n:1:`, `n:2:`, `n:3:`, `n:4a:`, `n:4b:`, `nB:` (tom menor); `x:1:` a `x:4:`, `xB:` (saídas); `f:d:`, `f:p:`, `f:m:`, `fB:` (forma); `c:1:` a `c:4:`, `cB:` (cores); `u:k:`, `u:x:`, `u:s:`, `uB:`, `uM:` (músicas).
- **Progressões:** todo id da trilha começa com `p`, e nenhum id do quadrado começa. É assim que cada painel separa as suas respostas e as suas sessões (`weeks` em `core.js`). A lista está na seção 10.4.
- **Tom menor nos identificadores:** o tom gravado é sempre o do quadrado, isto é, o relativo maior. `d:tm:C`, `h:ME:C` e `nB:C` são de Lá menor.
- **Saídas nos identificadores:** `x:NÍVEL:SAÍDA`, com o `id` do catálogo (`x:3:bVII`), e `x:1:in` quando a base ficou no quadrado. A resposta gravada é `in` ou `out` no nível 1, o número do compasso no nível 2 e o `id` marcado nos níveis 3 e 4. No baixo, `xB:SAÍDA`. O tom não entra no identificador.
- **Forma nos identificadores:** `f:d:FORMA` (ditado), `f:p:TROCA` (previsão) e `f:m:FORMA` (memória), com `FORMA` igual a `AAB` ou `AABA` e `TROCA` igual a `AA` (a parte A repete), `AB` (entra a parte B), `BA` (a parte A volta) ou `in` (compasso no meio de uma parte). A resposta gravada começa sempre pela forma em graus e termina com o que foi marcado: `AABA 1564|4516 1564|4416` no ditado e na memória; `AABA 1564|4516 9:1` na previsão (a música parou antes do 9º compasso e a resposta foi o 1). No baixo, `fB:FORMA`, com a resposta `r3 AABA 1564|4516`. O tom não entra.
- **Músicas nos identificadores:** na maratona, `uB:TOM` (avaliação com um toque, por tom), com a forma e a saída na resposta (`r3 AABA 15b74|4165 bVII`, ou só a forma quando a música fica no quadrado), e `uM:NÍVEL` (o placar de uma maratona inteira, só no registro, com a resposta `21/30`; `NÍVEL` é o de Dentro ou fora, de 1 a 4). Na ficha de música real, com o `id` de `QD.songs`: `u:k:MÚSICA` (a casa; a resposta é o número da nota marcada, de 0 a 11 a partir de Dó), `u:x:MÚSICA` (onde foge; a resposta tem um dígito por parte, `1` nas marcadas, como `001`) e `u:s:MÚSICA` (avaliação com um toque da caça, com a observação na resposta: `r2 ponte de ouvido`). As duas marcas só vão para o registro; não viram item de repetição espaçada.

## 6. Convenções

- Textos em português do Brasil, frases curtas, sem travessões. Notas pelo nome (Dó, Ré), graus em números. Linguagem do Maca quando existir (casa, casa da sogra, quadrado, T, triângulo, relativo).
- Baixo atrito: uma resposta por toque, registro com um toque, nada de formulário.
- Nenhuma pergunta pode transbordar em 390 px de largura. O braço usa janela de 8 casas. A exceção é o braço da casa 0 à 12 das Progressões, que cabe com células de 20 px (`.qd-n13`).
- Commits no nome do autor do repositório: `git -c user.name="Pedro Milet Meirelles" -c user.email="pedrommeirelles@gmail.com" commit ...`.
- Publicação: o GitHub Pages serve o branch `gh-pages`, que acompanha o `main`: `git push origin main main:gh-pages`.

## 7. Testar e publicar

```bash
node tests/quadrado.test.js      # teoria, desenhos, especificações de áudio, dados, mescla e a lógica das progressões
python3 tests/ui_test.py         # navegador sem janela (playwright + chromium): sessões, níveis, painel, a trilha das progressões, outras abas, áudio, mescla
```

Acrescente casos para cada módulo novo nos dois arquivos. Só publique com os dois passando. Depois de publicar, abra https://pedrommeirelles.github.io/bass_studies/ e confira a aba.

Para conferir o visual sem abrir o navegador, `QD_SHOTS=/alguma/pasta python3 tests/ui_test.py` grava capturas das telas em 390 px de largura.

- **Versão no rodapé e aviso de versão nova:** `versao.js` lê o próprio número do endereço (`versao.js?v=N`), mostra no rodapé (`.bs-ver`) e compara com `versao.json` ao abrir a página e quando ela volta a ficar visível, no máximo a cada 5 min. Se a publicação é mais nova, aparece o aviso `.bs-upd`. Atualizar troca o endereço por `?v=N`, que o aparelho não tem guardado. Nada recarrega sozinho: um exercício aberto só se perde se a pessoa tocar em Atualizar. `window.BSV` (`v`, `check(forçar)`, `show(n)`) serve aos testes.
- **Para que serve:** o ícone da tela de início abre a página sem barra do navegador, sem botão de recarregar, e pode ficar dias com a versão antiga. O aviso só existe da versão 10 em diante; página mais antiga precisa ser fechada e aberta de novo.
- **Página antiga e dados novos:** uma página antiga guardada num aparelho lê, grava e mescla os dados sem perder nada do que ela não conhece (registro com prefixo `p`, sessões com `sp`, `L` e `up`, `pf.pl`). Conferido com a versão de 28/11 contra os dados da trilha das Progressões.
- **Link direto:** `https://pedrommeirelles.github.io/bass_studies/?aba=progressoes` abre a aba. Um endereço com parâmetro novo também nunca vem do cache.

## 8. Especificação dos módulos

Horários entre parênteses são da transcrição. As seções registram como ficou cada módulo a partir do 4 e o que cada um deixou de fora.

### 8.4 Tom menor (`m-menor.js`, prefixo `n:`): entregue

- **Aula:** tom menor usa o quadrado do relativo maior, com a casa no 6 (Dó# menor mora no quadrado de Mi: 6 4 1 5) (00:38:53). Existe também o triângulo menor a partir da tônica menor na corda Mi: 1, 4 na mesma casa da corda Lá, 5 duas casas à frente e b6 três casas à frente ("fechadinho"); em Lá menor: Lá, Ré, Mi, Fá (00:49:16). O 5 do tom menor costuma vir maior (menor harmônica), o som "das Arábias" ou de flamenco (00:50:07 a 00:54:47).
- **Sem baixo, 5 níveis:** 1, casa maior ou menor: o mesmo quadrado em loops que descansam no 1 ou no 6, alguns começando fora da casa (`n:1:M`, `n:1:m`); 2, uma função depois da cadência i iv V i, respondida no teclado em triângulo (`n:2:GRAU`); 3, o 5 menor ou maior, natural ou harmônica, com botão para comparar os dois (`n:3:m`, `n:3:M`); 4a e 4b, loops de 4 compassos de `T.MLOOPS`, com e sem baixo no áudio (`n:4a:`, `n:4b:`). Nos níveis 2 e 4 o 5 vem sempre maior.
- **Avanço de nível:** 3 respostas ou mais, com 90%, em dois dias diferentes (`PASS` no módulo). É menos que as 8 de Sensações porque a sessão guiada faz 3 perguntas de tom menor por dia (eram 4 até Dentro ou fora entrar na sessão). O nível escolhido fica em `pf.ml`.
- **Com baixo:** base sem baixo em tom menor, os tons menos praticados primeiro; achar a casa, tocar as fundamentais no triângulo menor, revelar tom, desenho e graus; avaliação com um toque em `nB:TOM`.
- **Em Decorar:** `d:tm:TOM`, as 4 notas do triângulo menor na ordem 1 5 b6 4. Abre depois que a pergunta da relativa (`d:rel:`) daquele tom foi acertada.
- **Em Desenhos:** `h:ME:TOM` (triângulo menor) e `h:RA:TOM`, `h:RD:TOM` (o T do relativo com a casa marcada no 6, tocado na ordem 6 4 1 5). Cada um abre depois que o desenho maior correspondente (`TE`, `TA`, `TD`) foi acertado.
- **Ritmo dos itens novos:** os itens do tom menor entram como lista lateral de `D.queue`, no máximo um novo por rodada enquanto houver quadrado ou desenho do tom maior a apresentar. O dever de casa principal, os 12 quadrados, não perde o passo.
- **Painel e regras:** grade "Tons menores" (notas, T nas cordas Lá e Ré, triângulo, no baixo), linhas do tom menor na tabela de ouvido (função e 5 menor ou maior), os dois desenhos e a tabela dos 12 triângulos menores nas regras.
- **Ficou de fora:** o modo com baixo de Desenhos continua só com os desenhos do tom maior; o tom menor com o instrumento está no modo com baixo do próprio módulo.

### 8.5 Dentro ou fora (`m-saidas.js`, prefixo `x:`): entregue

- **Aula:** o quadrado é a base; o que foge "muda muito" e o ouvido acusa. Saídas nomeadas, por camadas:
  - **A, dentro do tom:** troca do 4 pelo relativo (2m) e do 1 pelo relativo (6), que ele mandou decorar (01:01:36 e 01:14:39); 3m; baixo na terça do 1 (00:58:17).
  - **B, empréstimos:** II maior, do lídio, som alegre e etéreo (00:40:38, 00:59:24); bVII maior e v menor, do mixolídio (00:41:38 a 00:44:07, 01:00:36); iv menor, bVI e bIII, do menor homônimo (01:07:54 a 01:09:42); III maior, dominante do relativo (01:10:35).
  - **C, avançadas:** 2-5 secundário para o 4, o 6 e o 2 (01:05:33, 01:16:16); diminuto, tensão e melancolia, inclusive meio tom abaixo de um acorde menor (01:18:38 a 01:22:22); cadência deceptiva (01:06:52); linha de sétimas sobre acorde menor: 8, 7M, 7, 6 (01:05:33); baixo pedal (01:16:16).
- **O que conta como saída:** um compasso sai do quadrado quando a fundamental não é uma das quatro notas (`root`), quando o acorde tem nota fora do tom (`note`) ou quando o baixo não está na fundamental (`bass`). Cada saída declara o seu motivo em `why`, e o teste de lógica confere isso em todos os lugares, nos 12 tons. A troca do 1 pelo 6, que a aula mandou decorar, não é saída, porque o 6 é do quadrado: ela aparece na correção do 2 menor e no resumo das regras.
- **Nomes:** grau em número e qualidade por extenso (2 menor, b7 maior, 4 menor), como no resto da aba. Nas casas de compasso, `2m`, `2M`, `b7`, `5m`, `4m`, `1/3`.
- **Catálogo (`exits`), com o lugar de cada saída no loop:**

| `id` | Camada | Saída | Em Dó | Lugar típico | Motivo |
|---|---|---|---|---|---|
| `2m` | A | 2 menor | Rém | no lugar do 4 | fundamental |
| `3m` | A | 3 menor | Mim | no lugar do 5 ou do 1, antes do 6 ou do 4 | fundamental |
| `1t` | A | baixo na terça | Dó/Mi | antes do 4 | baixo |
| `II` | B | 2 maior | Ré | antes do 5, nunca logo depois de um 5 | fundamental |
| `bVII` | B | b7 maior | Sib | antes do 1 ou do 4 | fundamental |
| `v` | B | 5 menor | Solm | no lugar do 5, antes do 4 | nota |
| `iv` | B | 4 menor | Fám | depois do 4, antes do 1 ou do 5 | nota |
| `bVI` | B | b6 maior | Láb | no lugar do 4 ou do 6, antes do 5 ou do 1 | fundamental |
| `bIII` | B | b3 maior | Mib | antes do 4 | fundamental |
| `III` | B | 3 maior | Mi | antes do 6 | fundamental |
| `s4` | C | 2-5 para o 4 | Solm7 Dó7 | o compasso antes do 4 | nota |
| `s6` | C | 2-5 para o 6 | Sim7(b5) Mi7 | o compasso antes do 6 | fundamental |
| `s2` | C | 2-5 para o 2 | Mim7(b5) Lá7, Rém | o compasso antes de um 4, que vira 2 menor | fundamental |
| `dim` | C | diminuto | Sol#°7 ou Fá#°7 | meio tom abaixo do acorde seguinte: antes do 6 ou antes do 5 | fundamental |
| `dec` | C | cadência deceptiva | Mi7 | o 3 maior com sétima antes do 4: chama o 6 e cai no 4 | fundamental |
| `l7` | C | linha de sétimas | Lám com Lá, Sol#, Sol, Fá# | sobre o 6, uma nota por tempo | nota |
| `ped` | C | baixo pedal | Sol/Dó, Lám/Dó | o baixo fica na casa no 2º e no 3º compasso | baixo |

- **Gerador:** parte dos 7 loops de `T.LOOPS` que abrem na casa (`pool`). O primeiro compasso fixa o tom e nunca é trocado; a saída entra em um dos outros três, no lugar típico dela. Cada saída é uma regra: `rep` (graus que ela pode substituir), `pv` e `npv` (o compasso anterior), `nx` (o seguinte; o loop dá a volta) e `keep` (grau que precisa sobrar em outro compasso). `keep:5` vale para as saídas que puxam para o lado dos bemóis (b7, 5 menor, b3, 2-5 para o 4 e para o 2): sem a dominante, o loop soaria no tom do 4. O 2 maior e o diminuto antes do 5, que puxam para o outro lado, não entram logo depois de um 5, para o loop não soar no tom do 5. São 67 lugares (42 nas camadas A e B, 25 na C), em `items` de cada saída; dois loops que dão no mesmo resultado contam uma vez.
- **Áudio:** duas voltas a 88 bpm, com bateria e baixo, e um compasso de descanso na casa (`spec`). O baixo toca sempre, porque o baixo na terça e o pedal só existem nele. As casas de compasso acendem enquanto a base toca. Depois da resposta, um botão compara: uma volta no quadrado, outra com a saída.
- **Sem baixo, 4 níveis:** 1, dentro ou fora: metade das bases fica no quadrado (`x:1:in`) e metade tem uma saída das camadas A e B (`x:1:SAÍDA`); 2, em que compasso saiu: 2º, 3º ou 4º (`x:2:SAÍDA`); 3, que saída foi, com 4 opções das camadas A e B (`x:3:SAÍDA`); 4, saídas avançadas, com 4 opções da camada C (`x:4:SAÍDA`). As opções são a resposta, a vizinha mais parecida (`near`: 2 menor e 2 maior, 3 menor e baixo na terça, b7 e 5 menor, 4 menor e b6) e mais duas, sempre na ordem do catálogo. A correção acende o compasso de fora, dá a cifra no tom e descreve a sensação (`feel`).
- **Avanço de nível:** 3 respostas ou mais, com 90%, em dois dias diferentes (`PASS`), porque a sessão guiada faz 3 perguntas por dia. O nível escolhido fica em `pf.xl`.
- **Com baixo:** base sem baixo em loop, em tom sorteado, com uma saída das camadas A e B que tenha a fundamental fora do quadrado (`withBass`: 2 menor, 3 menor, 2 maior, b7, b6, b3 e 3 maior), as menos praticadas primeiro. Achar a casa, tocar as fundamentais e caçar a de fora. Revelar o tom; revelar a saída acende o compasso, dá a cifra e desenha o T com a nota de fora ao lado (`spot`: a casa mais próxima de uma nota do desenho, na mesma corda, dentro da janela). Avaliação com um toque em `xB:SAÍDA`.
- **Painel e regras:** uma linha por nível na tabela de ouvido, com a saída mais errada (no nível 1, a que mais passa batido, ou o aviso de que o ouvido acusa saída onde não houve); tabela das 17 saídas em Dó no resumo das regras.
- **Aceite, coberto pelo teste de lógica:** toda saída gerada tem nota fora do quadrado ou baixo fora da fundamental, nos 12 tons; os compassos que não são da saída ficam intactos; nomes dos acordes com grafia correta nos 12 tons.
- **Ficou de fora:** a camada C nos níveis 1 e 2 e no modo com baixo; saídas em tom menor; matriz de confusão entre saídas no painel.

### 8.6 Forma e previsão (`m-forma.js`, prefixo `f:`): entregue

- **Aula (00:16:47 a 00:17:46):** entender a música em graus e não errar na mudança de parte.
- **Gerador (`gen`):** música sintética com parte A e parte B, forma AAB ou AABA, tom sorteado, sem repetir o tom nem o par de partes da música anterior. A parte A é um dos 7 loops de `T.LOOPS` que abrem na casa (`QD.mods.saidas.pool`), para o tom ficar claro sem cadência antes. A parte B é um dos 7 que abrem no 4 ou no 6. Dos 49 pares ficam de fora os 5 em que B é o loop de A começado em outro compasso, porque soaria como a parte A deslocada e não como outra parte: sobram 44 (`pairs()`). As partes são itens no formato de `QD.mods.saidas` (`pure(loop)`): nomes de acordes e eventos de áudio vêm de lá, e uma parte pode trazer uma saída (`gen({ a: item })`), que é o caminho para a maratona do módulo 7.
- **Áudio (`spec`):** 88 bpm, bateria e baixo, um acorde por compasso, contagem de 4 antes de cada trecho. No ditado, a forma toca uma vez e a música descansa na casa por mais um compasso, que não faz parte da forma.
- **Sem baixo, três passos por música:**
  1. **Ditado** (`f:d:FORMA`): um mapa mostra os blocos de 4 compassos e onde a música está, sem letras e sem graus. Duas linhas de 4 casas, uma para A e outra para B, preenchidas no teclado em T, a parte A primeiro, com Apagar. A correção sai no oitavo toque: dá nome aos blocos, escreve a música inteira no mapa e mostra a cifra por graus (`A: 1 5 6 4 | B: 4 5 1 6`) e os acordes no tom.
  2. **Previsão** (`f:p:TROCA`): a música toca do começo, ou continua do compasso onde parou na previsão anterior, e para antes de uma troca. Não há mapa nem cifra na tela: quem acompanha é o ouvido. O teclado em T fica fechado enquanto a música toca e só abre quando ela para sozinha; parar na mão não abre. A parada é sorteada com peso: entrada da parte B e volta da parte A, 24; repetição da parte A, 12; compasso no meio de uma parte, 1. A correção diz que troca era, mostra no mapa as letras dos blocos e só o compasso perguntado, sem reescrever a cifra (a memória continua valendo como teste), e oferece ouvir a troca (um compasso antes e dois a partir dela). Sem áudio no navegador, a pergunta abre na hora com a parada marcada no mapa.
  3. **Memória** (`f:m:FORMA`): as mesmas duas linhas, sem nada para ouvir antes da resposta.
- **O que conta como ouvido:** `heard` guarda os compassos que já soaram em qualquer reprodução da música, por parte e compasso (`A0` a `B3`). `stops(música, from, heard)` só devolve paradas em que o compasso seguinte já soou, numa reprodução anterior ou no trecho que toca até a parada. Quem respondeu o ditado sem ouvir a parte B só recebe a repetição e a volta da parte A, até a parte B tocar.
- **Rodada (`plan(n)`):** cada música tem o ditado, de uma a três previsões e a memória, que vem depois de outras perguntas. Com duas músicas ou mais, a memória de uma só vem depois do ditado e da previsão da seguinte. Com 3 perguntas, o bloco da sessão guiada, é uma música: ditado, previsão, memória. A rodada livre tem 8: duas músicas, uma de cada forma, com duas previsões cada. A linha de progresso diz a música e o passo (`2 de 8 · música 1 · previsão`).
- **Com baixo** (`fB:FORMA`): a cifra e o mapa com letras e graus ficam na tela durante a primeira volta de uma base sem baixo, em loop e em tom sorteado; quando a segunda volta começa, a cifra some sozinha e fica só o mapa, com as letras e a marca de onde a música está. Tocar a música inteira de memória, ligar o baixo para conferir, esconder ou mostrar a cifra à mão, revelar o tom, avaliação com um toque. A forma menos praticada vem primeiro.
- **Painel e regras:** três linhas na tabela de ouvido (ditado, previsão e memória), com a troca ou a forma mais errada; um parágrafo sobre forma no fim do cartão de regras. Na lista de módulos, o acerto das últimas 20 respostas de cada passo.
- **Sem níveis:** os três passos fazem a progressão dentro de cada música (ouvir com o mapa, acompanhar sem ele, escrever sem ouvir). Não há seletor de nível nem critério de avanço.
- **Aceite, coberto pelos testes:** a previsão nunca pergunta um compasso que ainda não foi ouvido (teste de lógica em todos os pares, nas duas formas, com seis situações do que já foi ouvido, e conferência na tela a cada previsão); o registro guarda a forma na resposta, nos três passos e no baixo.
- **Ficou de fora:** formas além de AAB e AABA; tom menor; saídas dentro das partes (o gerador aceita, o módulo não sorteia); mapa opcional durante a previsão.

### 8.7 Músicas (`m-musicas.js` e `songs.js`, prefixos `u:`, `uB:` e `uM:`): entregue

- **Aula:** ao tirar uma música, sentir onde ela descansa, caçar as outras notas dentro do quadrado e dar nome ao que foge (00:35:56, 01:22:22 a 01:24:19). A maratona vem do treino do professor nos cultos, com muitos hinos seguidos, cada um num tom (00:31:58).
- **Os dois modos:** com baixo é a maratona, que só faz sentido com o instrumento. Sem baixo é a ficha de uma música real: responde-se na tela e serve com o baixo na mão ou só cantando.
- **Maratona, com baixo:** 10 músicas sintéticas seguidas (`full`), cada uma num tom. `keys(n)` escolhe os tons: os nunca tocados primeiro, depois os de avaliação mais baixa. `song(k, nível)` monta cada música com o gerador do módulo 6: a parte A é um loop que abre na casa, com ou sem saída; a parte B e a forma (AAB ou AABA) vêm de `QD.mods.forma.gen({ k, a })`; o andamento sai de 80, 88 ou 96 bpm. As saídas seguem o nível de Dentro ou fora (`QD.mods.saidas.cur()`, por `pool(nível)`): no nível 1, metade das músicas fica no quadrado e metade traz uma saída das camadas A e B; nos níveis 2 e 3, sempre uma saída das camadas A e B; no nível 4 entram também as avançadas. A saída fica sempre na parte A.
- **Na tela, por música:** a base toca em loop sem baixo (`spec(música, { loop:true, bass:false })`) e o mapa mostra só os blocos de 4 compassos e onde a música está, sem letras, sem graus e sem o tom. Achar a casa, acompanhar, ligar o baixo para conferir. "Revelar o tom" dá o tom e o quadrado. "Revelar a cifra" dá nome aos blocos, marca na parte A os compassos que saem do quadrado, escreve a cifra por graus e no tom, diz que saída foi e, quando a fundamental dela fica fora do quadrado (`withBass`), desenha o T com a nota ao lado. Avaliação com um toque (com ajuda, na 2ª volta, de primeira) em `uB:TOM`.
- **Placar:** a rodada livre é a maratona inteira e termina no placar: 1 a 3 pontos por música, a contagem por avaliação, a lista das dez (tom, forma e saída) e a comparação com o melhor placar anterior (`best()`). O placar vai para o registro em `uM:NÍVEL` e conta como certo com 2 pontos por música ou mais. Um bloco menor, como o da sessão guiada, é um trecho da maratona e não tem placar.
- **Música real, sem baixo:** uma ficha por música, com link para o YouTube (o app não toca a gravação) e três passos. 1, achar a casa: marcar a nota num teclado de 12 notas, que soa para servir de referência a quem está sem o baixo. 2, caçar no quadrado: só a instrução. 3, marcar onde foge: tocar nas partes da música em que algum acorde sai do quadrado. O gabarito fica escondido e só abre depois que a casa é marcada.
- **Gabarito na tela:** corrige as duas marcas (`u:k:` e `u:x:`), mostra o tom e o quadrado (na música menor, o quadrado do relativo, com a casa no 6), cada parte em graus com os acordes de fora destacados e os nomes no tom, explica cada saída (pelo catálogo de Dentro ou fora, quando ela está lá; senão, pelo motivo), traz a observação da música e as duas fontes, com link para a cifra. Depois vêm a avaliação com um toque da caça (`u:s:`) e um campo de observação, opcional, que vai junto no registro e volta à tela na próxima vez. A música conta como certa quando a casa e as partes foram marcadas certo.
- **Qual música vem:** `queue(n)` sugere primeiro as nunca avaliadas, na ordem da lista, depois as de avaliação mais baixa e, entre iguais, a mais antiga. Uma lista no alto da ficha deixa trocar. A rodada livre tem uma música.
- **Acordes do gabarito:** em graus do tom do quadrado, escritos como nas casas de compasso de Dentro ou fora (`2m`, `3m`, `2M`, `b7`, `5m`, `4m`, `1/3`; o baixo vem depois da barra). `chord()` lê o texto e `why()` aplica a regra de Dentro ou fora: fundamental fora das quatro notas, nota fora do tom ou baixo fora da fundamental. O gabarito dá a ordem dos acordes de cada parte, não a duração de cada um, e deixa de fora sétimas e tensões.
- **Regra de entrada:** só entra em `songs.js` o que passou por duas conferências, e as duas ficam registradas na música: `src.c`, a cifra de fonte confiável (com os endereços em `ref`), e `src.g`, o tom conferido com a gravação. A conferência com a gravação foi feita no áudio do vídeo indicado em `yt`: as classes de notas (para ver se batem com a escala do tom da cifra), a afinação em relação ao Lá de 440 Hz e, onde o baixo é claro, as fundamentais ao longo da música. Ela pegou dois casos em que a cifra sozinha enganaria: "Knockin' on Heaven's Door" costuma vir cifrada em Sol e soa em Fá#, e o vídeo oficial de "Zombie" soa perto de 40 cents acima da afinação padrão. O que ela não decide é a casa quando duas leituras usam as mesmas notas: aí vale a cifra, e música com casa discutível não entra.
- **Músicas que entraram:**

| `id` | Música | Tom | Partes, em graus | Cifra | Gravação |
|---|---|---|---|---|---|
| `wowy` | U2, "With or Without You" | Ré maior | inteira: 1 5 6 4 | Cifra Club, Wikipedia em inglês | Ré maior, afinação padrão; no baixo, Ré, Lá, Si e Sol |
| `wwc` | John Mayer, "Waiting on the World to Change" | Ré maior | versos: 1 6 4 1, 5 6 4 1; segunda metade do refrão: 1 2m 6 2m, 5 6 4 1; ponte: 4 | Cifra Club, Wikipedia em inglês | Ré maior, afinação padrão; Mi no baixo no fim do refrão, Sol parado na ponte |
| `sbm` | Ben E. King, "Stand by Me" | Lá maior | inteira: 1 6 4 5 | Ultimate Guitar, Hooktheory | notas de Lá maior, cerca de 15 cents acima |
| `dsb` | Journey, "Don't Stop Believin'" | Mi maior | 1 5 6 4, 1 5 3m 4; pré-refrão: só 4, 1 e 5 | Cifra Club, Wikipedia em inglês | notas de Mi maior, afinação padrão |
| `tmh` | John Denver, "Take Me Home, Country Roads" | Lá maior | versos: 1 6 5 4 1; refrão: 1 5 6 4, 1 5 4 1; ponte com b7 | Cifra Club, Musicnotes | Lá maior, cerca de 10 cents acima; Sol natural só na ponte |
| `zom` | The Cranberries, "Zombie" | Mi menor (quadrado de Sol, casa no 6) | inteira: 6 4 1 5/7 | Cifra Club, Ultimate Guitar | Mi menor, cerca de 40 cents acima; no baixo, Mi, Dó, Sol e Fá# |
| `koh` | Guns N' Roses, "Knockin' on Heaven's Door" | Fá# maior | introdução, refrão e solos: 1 5 4; versos: 1 5 2m, 1 5 4 | Cifra Club, Ultimate Guitar | Fá# maior; no baixo, Fá#, Dó#, Si e Sol# |

- **Painel e regras:** duas linhas na tabela de ouvido (achar a casa e marcar onde foge), com a música mais errada; um parágrafo no fim do cartão de regras. Na lista de módulos, o melhor placar da maratona (ou os tons já tocados) e quantas músicas reais já foram caçadas.
- **Sessão guiada:** a maratona entra na sessão com baixo com uma música, no fim, no lugar de um dos dois loops de Dentro ou fora. A ficha de música real não entra em sessão: depende de ouvir a gravação e fica como rodada avulsa, uma por dia.
- **Aceite, coberto pelos testes:** nenhuma música sem as duas fontes e sem o endereço da cifra; todo acorde de gabarito é lido pelo módulo e classificado pela mesma regra de Dentro ou fora, e cada saída de um acorde só do catálogo é reconhecida pelo próprio rótulo, nos 12 tons; a ficha funciona sem áudio no navegador; ficha, gabarito, maratona com a cifra revelada e placar cabem em 390 px.
- **Ficou de fora:** as outras músicas da aula (seção 9, item 7); a duração de cada acorde, as sétimas e as tensões nos gabaritos; ficha livre, para música fora da lista; tocar a gravação dentro do app; grade dos tons da maratona no painel; saídas na parte B e tom menor na maratona.

### 8.8 Cores de acorde (`m-cores.js`, prefixo `c:`)

- **Aula (01:25:05 a 01:25:57):** próxima aula sobre sensações de acordes: maior, menor, sétima maior, sexta e quinta aumentada; aprender a cantar; teste com o dicionário de acordes.
- **Sem baixo:** nível 1, maior ou menor; nível 2, mais 7M; nível 3, mais 6; nível 4, mais 5+; nível 5, os cinco misturados. Tônica sorteada. Toque o acorde em bloco e depois arpejado. Na correção, toque a tríade e em seguida a nota que muda a cor. Use voz em posição fundamental para a cor ficar clara (acrescente `A.block(pc, q)` em `core.js`; `voice` espalha as notas por registro fixo e não serve aqui). As qualidades `M m M7 6 A` já existem.
- **Com baixo:** sorteia a cifra; tocar o acorde com os desenhos do guia de acordes no baixo de 4 cordas, na pasta `Baixo/Acordes` (Shape 1 e Shape 2; G6 `15 x 14 16`, Gmaj7 `15 x 16 16`, G `15 17 x 16`, Gm `15 17 x 15`, Gaug `15 18 x 16`); ouvir o acorde para comparar; avaliação com um toque.
- **Aceite:** matriz de confusão por cor no painel; critério de avanço igual ao de Sensações.

## 9. Pontos em aberto

1. **Desenhos:** T e triângulo foram reconstruídos pela fala do Maca (00:20:26 a 00:22:21 e 01:24:19 a 01:25:05). Falta conferir nos quadros do vídeo (vídeo 07:32 a 09:30 e 1:11:25 a 1:12:11) ou com o professor. O triângulo menor também veio só da fala (00:49:16): confirmar se o b6 fica mesmo uma casa depois do 5 e se o desenho vale com a tônica na corda Lá.
2. **Zerar:** não há botão para zerar só o progresso do Quadrado. A marca `rz` já é respeitada por `QD.norm` e `QD.merge`; falta o botão no painel.
3. **Microfone:** conferência automática do que é tocado ficou fora. Hoje a conferência é ligar o baixo da base, revelar e avaliar com um toque.
4. **Histórico do Mapa:** as sessões do Quadrado ficam em `quad.ses` e não aparecem no histórico da aba Mapa.
5. **Saídas:** a aula deu o lugar típico de cinco saídas (2 menor, 3 maior, b7, 4 menor e 2 maior). O lugar das outras, a cadência deceptiva como 3 maior com sétima caindo no 4 e o baixo pedal na casa por dois compassos foram escolhas de implementação, a conferir com o professor.
6. **Forma:** a aula deu a meta (entender a música em graus e não errar na mudança de parte), não o exercício. As formas AAB e AABA, a parte B abrindo no 4 ou no 6 e a previsão sem nada na tela foram escolhas de implementação, a conferir com o professor.
7. **Músicas reais:** as análises da aula foram de ouvido e algumas o próprio professor marcou como chute. Entraram 7 músicas conferidas (seção 8.7): a segunda do John Mayer ouvida na aula, que bate com "Waiting on the World to Change", e seis de harmonia simples nas linhas que ele indicou para treinar o quadrado (pop, rock e country). Ficaram de fora, com o que falta em cada uma:
   - **"O Segundo Sol" (Cássia Eller):** a cifra foi lida (Cifra Club, tom Dó, com capotraste na 3ª casa: verso Sol, Rém7, Fá, Dó; refrão com Dó/Mi, Solm7 e Sib) e as notas da gravação batem com ela. O que está em aberto é a casa. Na aula a música foi lida em Sol (1, 5 menor, b7, 4); pela cifra e pelo refrão, a casa é Dó (5, 2 menor, 4, 1, com 5 menor e b7 no refrão). As duas leituras usam as mesmas notas. Levar ao professor antes de entrar.
   - **"So Much Trouble in the World" (Bob Marley), "Eu Navegarei", "Jade" e "Corsário" (João Bosco), "Se", "Te Devoro", "Oceano", "Um Amor Puro", "Meu Bem Querer" e "Sina" (Djavan), "O Trem Azul" (Lô Borges) e a música em Dó# menor da aula, de título não identificado:** falta ler a cifra de fonte confiável parte por parte e conferir o tom com a gravação. As de Djavan e João Bosco têm sétimas, inversões e modulações que o formato de gabarito de hoje não escreve.
   - **"Otherside" (Red Hot Chili Peppers):** cifra lida (Cifra Club, Lá menor: 6 4 1 5 no refrão, 6 e 3 menor no verso), com trechos duvidosos (Lá maior ou menor no fim do verso, ponte sem cifra). Na base das progressões a roda 6 4 1 5 foi conferida na gravação (seção 10.7); o fim do verso e a ponte seguem sem leitura.
   - Confirmar com o professor quais foram as duas músicas do John Mayer ouvidas na aula.
8. **Modos de Músicas:** a aula não disse como treinar. Maratona no modo com baixo, ficha de música real no modo sem baixo, as duas marcas corrigidas pelo app (a casa e as partes que fogem) e a música da maratona na sessão guiada no lugar de um loop de Dentro ou fora foram escolhas de implementação.

## 10. Progressões: a segunda trilha

### 10.1 Contexto

- **Origem:** aula com o Maca em 01/12/2026. Horários da transcrição da aula.
- **O que a aula pediu:** passar o T para a corda Mi e tocar cada fundamental com a terça oitavada, para sentir se o acorde é maior ou menor (00:19:13 a 00:21:04); uma pentatônica por acorde, maior nos maiores e menor no 6 (00:21:04 a 00:25:37); decorar seis progressões, chamadas de letras (00:26:39 a 00:35:57); cantar o caminho do som de cada uma (00:53:45 a 00:58:25); todos os tons, de quinta em quinta e depois sorteados, cantando a tônica nova (01:02:02 a 01:06:14); tirar muita música e reconhecer os caminhos nelas (01:06:14 em diante).
- **As seis letras:** A 1 5 6 4, B 1 4 5 1, C 1 6 4 5, D 1 4 6 5, E 6 4 1 5, F 6 1 5 5. O 1, o 4 e o 5 são maiores; o 6 é menor. As letras E e F descansam no 6: a casa é menor e mora no quadrado do relativo maior.
- **Princípio de desenho:** o som vem primeiro. Cada letra ganha três ganchos de ouvido antes de ir para a mão: o caminho do baixo cantado, a cor dos acordes sem o baixo e uma música conhecida (a âncora). Uma letra só entra nas perguntas depois de ouvida e cantada.

### 10.2 Estado

| Entrega | Conteúdo | Estado |
|---|---|---|
| 1 | Seis letras como dados; treinos de som (passeio, ouvir e cantar, cantar antes de ouvir, que letra é em 5 níveis com tabela de trocas, ditado de graus, maior ou menor); passos com o baixo (fundamentais e terças, penta por acorde, girar os tons com a grade letra × tom, na música); base de 179 músicas com dois selos; cartão do curso de ouvido; sessões guiadas; mapa de ouvido; painel; regras; dúvidas da trilha | pronta |
| 2 | Nível 7 de Que letra é? com trechos de música real; músicas com duas letras; ficha livre; cola do set; escuta de mãos livres; mais músicas conferidas na gravação | a fazer |
| 3 | Bases por estilo (nível 6) e células de linha | a fazer |

### 10.3 Arquivos e API (`QD.P`)

- `p-core.js`: dados, áudio, regras da trilha, componentes e tela inicial. `p-ouvido.js`: os seis treinos sem o baixo. `p-baixo.js`: os quatro passos com o baixo. `p-base.js`: a base de músicas (`QD.pbase`).
- **Letras:** `LET` (uma linha por roda: `{ id, d, h }`, com os graus e onde ela descansa; letra nova entra com uma linha aqui, e as telas, o sorteio, o mapa de ouvido e o painel seguem os dados), `BY[id]`, `FIFTHS` (os 12 tons pelo ciclo de quintas), `txt(letra)`, `names(k, letra)`, `frets(k, letra)` (casas das fundamentais na corda Mi), `where(k, letra)` (`Dó maior`, ou `Lá menor` quando a casa é o 6).
- **Áudio** (formato de `QD.A.play`; os acordes da roda levam `w`, `i` e `r`: é a roda, o lugar nela e a volta): `spec(k, letra, { times, per, bpm, loop, bass, cad, nb, nk, bg, count })` (com `cad`, a cadência 1 4 5 1 em dois tempos por acorde, um compasso de respiro e a roda no tempo 12, sem contagem), `sing` (duas voltas com o baixo, duas sem ele, uma com), `before` (cadência, uma volta só com a bateria, duas voltas para conferir), `duo(k, a, b)` (as duas rodas de uma troca, uma volta cada), `tour(k)` (as seis em sequência, duas voltas cada, perto de dois minutos), `turn(letra, tons, { bass })` (a mesma roda por uma lista de tons, duas voltas em cada; `ki` diz o tom que está tocando; as duas são compridas e vêm com `chunk`), `tenth(pc, menor)` (fundamental na corda Mi, terça na corda Sol e as duas juntas, na voz do baixo), `songSpec(música)` (a roda da letra no tom da música quando ela encaixa; nas outras, os graus dela, um compasso por acorde) e `qspec(pergunta)` (a pergunta de Que letra é? no nível dela).
- **Regras da trilha:** `rated(id)`, `open()`, `next()`, `today()`, `sung(id)`, `heard(id)`, `known(id)`, `weak(prefixo, lista)`, `keysFor(id, n, prefixo)`, `rounds(letras, n, prefixo)`, `turnLetter()`, `turnKeys(id, n)`, `turned(id)`, `bassLetter()`, `sesL()`, `plan(modo)`, `LV`, `PASS`, `rec()`, `cur()`, `swaps(últimas)`, `pairW`, `worst`, `TRICKY`, `ask(nível, anteriores)`, `tip(a, b)`, `mapHtml()`, `anchors(id)`, `anchorTxt(id)`, `anchorHtml(id)` (as âncoras com o link da gravação), `ytUrl(música)`, `pickSong(fora, letra)`. A seção 10.5 diz o que cada regra decide.
- **No braço:** `pos(k, grau)` (`{ f, g, minor }`: a casa na corda Mi e a casa da terça oitavada na corda Sol) e `penta(pc, menor)` (as oito notas do desenho, `[corda, casa, grau do acorde]`; `PIV` dá o intervalo de cada grau).
- **Componentes:** `loop(host, n, desenha, done, topo)` (como `U.loop`, com uma faixa em cima para o nível ou a letra e uma função para redesenhar a rodada), `slots(k, letra)`, `rows(k, letras, âncoras)` (uma linha por roda, com `mark(li, i)` para acender a que toca), `letterBar(atual, onPick, mais)`, `bassBtn()`, `rateMany(lista)` (várias avaliações num registro só), `songCard(música, onRate, { bare })` e `ytLink(música)`.
- **Outros dados:** `BEATO` (as lições do curso de ouvido, na ordem), `beatoNext()`, `DV` (as dúvidas que a trilha deixou para o professor), `ui` (o que a tela inicial guarda entre um redesenho e outro) e `home(raiz)`.

### 10.4 Dados e prefixos

Tudo fica no mesmo ramo `quad`. Nada desta trilha vira item de repetição espaçada: as respostas vão para o registro com `keep`, e por isso não contam nos itens para rever do quadrado.

| Prefixo | O que é | Resposta gravada |
|---|---|---|
| `p:t:TOM` | passeio ouvido até o fim; a contagem decide o tom do próximo | nenhuma |
| `p:q:NÍVEL:LETRA` | Que letra é?, com o nível de 1 a 5 e a letra que tocou | a letra marcada |
| `p:g:LETRA` | ditado de graus | os quatro graus marcados, como `1564` |
| `p:m:M`, `p:m:m` | maior ou menor | `M` ou `m` |
| `pS:LETRA` | ouvir e cantar (um toque) | `r3 G`: a avaliação e o tom |
| `pA:LETRA` | cantar antes de ouvir (um toque) | `r2 D` |
| `pF:LETRA`, `pP:LETRA` | fundamentais com terças; pentas (um toque) | `r3 C` |
| `pG:LETRA:TOM` | girar os tons: uma casa da grade letra × tom | `r1`, `r2` ou `r3` |
| `pM:MÚSICA` | tocar junto com uma música da base, pelo `id` dela | `r2` |
| `pB:LIÇÃO` | curso de ouvido: 1 só ouvi, 2 pratiquei, 3 passei de 90% | `r3` |

O tom gravado é sempre o do quadrado: `pS:E` com `r3 C` é a letra E em Lá menor.

### 10.5 Como a trilha decide

- **Letras abertas (`open`):** as que já foram ouvidas e cantadas (`pS`), mais A e B, que valem desde o começo para existir um par. Só as abertas entram em Que letra é? e nos passos com o baixo.
- **Letra do dia (`today`):** letra nova entra uma por dia (duas no primeiro dia, A e B) e é ouvida e cantada. Feita a letra nova do dia, ou quando não há mais nenhuma, o dia é de revisão: a letra mais fraca em Cantar antes de ouvir. O dia sai de `Date.now`, o que deixa o teste mexer no relógio.
- **Sessão de ouvido (`plan('sem')`):** passeio (1), ouvir e cantar (4 rodadas com duas letras novas, 3 com uma) ou cantar antes de ouvir (3) e Que letra é? (10). Dez respostas por dia deixam um nível passar com um erro.
- **Sessão com baixo (`plan('com')`):** fundamentais e terças (1), penta por acorde (1), girar os tons (6 tons) e na música (1), os quatro na mesma letra. A letra é a de `bassLetter()`: a aberta com menos coisa feita com o instrumento (os dois passos no braço, os tons que saíram e uma música tocada). Ela vai gravada na sessão (`L`), e os módulos a leem com `sesL()`. Numa rodada avulsa, cada passo puxa a letra que mais precisa dele.
- **Níveis de Que letra é? (`LV`):** 1 pares de letras, em Dó; 2 as letras abertas, em Dó, com o baixo na frente; 3 tom sorteado, com cadência antes; 4 só os acordes; 5 só o baixo. Sobe com nove em dez em dois dias diferentes (`D.passed`). Os níveis 6 (outra levada) e 7 (trecho de música real) ficaram para as outras entregas.
- **Sorteio (`ask`):** os pares mais trocados nas últimas 40 respostas saem mais vezes; no nível 1 os pares de `TRICKY` (B e D, C e D, A e E, E e F) ganham peso; a mesma letra nunca sai três vezes seguidas.
- **Tabela de trocas (`swaps`):** para cada letra que tocou, quantas vezes cada letra foi marcada. Sai do registro, porque a resposta gravada é a letra marcada.
- **Letra decorada (`known`):** nove em dez nas últimas dez respostas do nível 3 para cima (`heard`) e o caminho cantado antes de ouvir em três tons seguidos (`sung`).
- **Tons:** em ouvir e cantar e em cantar antes de ouvir, cada letra roda pelos tons em que tocou menos, na ordem das quintas, a partir de Dó. Em girar os tons, vêm primeiro os tons que ainda não saíram, na ordem das quintas; quando os 12 da letra saíram, a passagem vem sorteada.

### 10.6 Os treinos

| Módulo | Modo | O que faz | Tipo em `QD.cur` |
|---|---|---|---|
| `ppasseio` Passeio pelas seis | sem | as seis rodas em sequência no mesmo tom; a tela acende a letra e o compasso que tocam | `study` |
| `pouvir` Ouvir e cantar | sem | uma letra num tom: cinco voltas (duas com o baixo, duas sem ele, uma com) e um toque | `rate` |
| `pcantar` Cantar antes de ouvir | sem | cadência, uma volta só com a bateria para cantar, duas voltas da base para conferir e um toque | `rate` |
| `pletra` Que letra é? | sem | a roda toca e a letra é marcada; no erro, as duas rodas tocam em seguida, no mesmo tom, com a dica do par e as âncoras | `pick` |
| `pditado` Ditado de graus | sem | os quatro graus no teclado em T; qualquer uma das seis rodas, em tom sorteado, com cadência | `fnN` |
| `pmm` Maior ou menor | sem | rodadas alternadas: um acorde solto, ou a fundamental com a terça oitavada na voz do baixo; a correção mostra as duas casas no braço | `pick` |
| `pfund` Fundamentais e terças | com | a roda inteira na corda Mi, da casa 0 à 12, com a terça oitavada de cada acorde na corda Sol; base em loop sem baixo | `rate` |
| `ppenta` Uma penta por acorde | com | base lenta (dois compassos por acorde) e o desenho da penta de cada acorde | `rate` |
| `pgirar` Girar os tons | com | uma passagem por n tons, duas voltas em cada; um toque avalia a passagem e os tons marcados ficam como travados | `rate`, com `keys` |
| `pmusica` Na música | com | uma música da base (âncora primeiro); o tom e os acordes ficam fechados até a casa ser procurada de ouvido | `rate`, com `song` |

- Ouvir e cantar ficou com cinco voltas por tom, e não oito, para três tons caberem em três minutos.
- Nos módulos com rodadas por letra, uma barra de letras (`.qd-lbar`) troca a letra da rodada. Em Ouvir e cantar ela traz também a próxima letra nova: a sessão guiada abre uma letra por dia, mas dá para adiantar numa rodada avulsa.
- As pentas: na maior, o dedo 2 na fundamental (corda Mi: casas f e f+2; Lá e Ré: f-1 e f+2; Sol: f-1 e f+1); na menor, o dedo 1 (Mi: f e f+3; Lá, Ré e Sol: f e f+2). O 3 e o b3 da corda Sol são a terça oitavada da aula.

### 10.7 Base de músicas (`p-base.js`)

- **Formato:** `{ id, L, tp, t, by, est, fam, mk, k, casa, tom, onde, g, a, c, muda, fora, conf, obs, u, app }`. `L` é a letra (`X`: fora das seis, para caçar). `tp`: 0 encaixa na roda, 1 é a mesma roda em outro começo, 2 é variação, 3 é outra roda. `k` é o tom do quadrado; `casa`, 6 quando a música descansa no 6; `tom`, como o tom costuma ser dito. `onde` é o trecho lido; `g`, os graus dele; `a`, os acordes; `c`, as casas das fundamentais na corda Mi. `muda` diz o que a variação troca e `fora`, o que sai do quadrado. `mk`: C muito conhecida, G do gosto de quem estuda, A citada na aula, S do set da banda, N âncora da letra. `u` é o endereço da cifra (só o caminho, quando é do Cifra Club).
- **Como foi feita:** um programa leu 890 cifras de 199 artistas no Cifra Club e converteu os acordes em graus do tom maior do quadrado. As que entraram foram revistas uma a uma. Depois entraram mais 149 cifras de Tim Maia, Rita Lee e Jackson do Pandeiro, lidas do mesmo jeito. `conf` diz o que mais confirma a leitura (Wikipedia, Hooktheory ou a aula). São 169 músicas nas seis letras (85 encaixam, 7 são a mesma roda em outro começo e 77 são variações) e 10 para caçar. Uma página do Cifra Club às vezes repete a música de outra com título diferente ("Juventude Toda Perdida" era "Traumas", e saiu): antes de pôr uma música, vale procurar pelo título no serviço de música.
- **O que ela garante e o que não:** a leitura em graus vem da cifra. Cifra não diz quanto dura cada acorde nem garante o tom da gravação.
- **Dois selos:** "pela cifra" e "conferida". Só é conferida a música que passou pela regra da seção 8.7 (cifra de fonte confiável e tom ouvido na gravação). Há dois jeitos de marcar: `app:'id'`, quando o gabarito dela está em `songs.js` (o vídeo e o que se ouviu nele vêm de lá), ou `v:1` com `yt` (o vídeo ouvido) e `vg` (o que se ouviu), na própria linha. Hoje são 22: as sete de `songs.js` e 15 conferidas no vídeo (14 âncoras e "Jumper"). No vídeo foram medidos a afinação, as notas mais presentes, o tom provável e a nota mais grave a cada segundo; `vg` diz o que saiu, inclusive quando a roda só aparece numa parte.
- **Âncoras:** três por letra, todas músicas que encaixam. Das 18, 17 estão conferidas. "Asa Branca" segue pela cifra: o tom da gravação confere, mas o baixo fica no Sol e a roda não saiu na medição. Na letra F, "Canção Noturna" deu lugar a "Mystify": na gravação o verso dela alterna o 6 e o 5 e a roda não ficou limpa no refrão.
- **Acordes e casas por extenso:** `a` e `c` vêm escritos na linha. Quem mudar `k` ou `g` reescreve os dois: `QD.P.written(k, g)` devolve `{ a, c }` como o arquivo escreve. O teste de lógica confere as 179 linhas contra a teoria do app (`QD.mods.musicas.chord` e `QD.mods.saidas.evs`): fundamental, maior ou menor, baixo depois da barra e casa na corda Mi. Uma música vem cifrada em Solb: os acordes dela ficam em bemóis, com `k` em Fá#.
- **Música nova:** uma linha em `p-base.js`, no grupo da letra e do tipo (`tp`), com `id` formado pela letra e pelo título (`a-sera`). O `id` não muda depois de publicado: é ele que guarda a avaliação (`pM:`).

### 10.8 Tela inicial e ganchos de teste

- **Cartões, na ordem:** sessões (`.qd-today`, `.qd-up`), as seis letras (`.qd-let[data-l]`), mapa de ouvido (`.qd-map`), treinos (`.qd-pmods`), Beato de hoje (`.qd-beato`, `.qd-bt`), painel (`.qd-ppanel`, com a tabela de trocas `.qd-sw .qd-sc` e a grade `.qd-lk`), base de músicas (`.qd-base`, fechada até abrir), dúvidas (com `.qd-dvs`, as que a trilha deixou, e `.qd-dva`, anotar) e regras da aula.
- **Abas:** `nav.tabs [data-tab="quadrado"]` e `[data-tab="progressoes"]`. Cartão de exercício aberto na outra trilha: `.qd-busy`, com `.qd-busy-back` (voltar para ele) e `.qd-busy-go` (sair dele e abrir a aba).
- **Nos treinos:** `.qd-tour .qd-tr[data-l]` (uma roda; `.now` na que toca), `.qd-lbar [data-l]` (barra de letras), `.qd-phase` (em que volta a base está), `.qd-duo` (ouvir as duas de novo), `.qd-n13` (o braço da casa 0 à 12), `.qd-pb[data-d]` (o desenho de uma penta), `.qd-bb` (ligar o baixo da base), `.qd-keys .qd-kc[data-k]` (um tom da passagem), `.qd-ord [data-o]` (quintas ou sorteio), `.qd-now` (o tom que toca e o seguinte), `.qd-show` e `.qd-reveal` (mostrar o tom e os acordes), `.qd-other` (trocar de música).
- **Na base:** `.qd-bl [data-l]` (letra), `.qd-bf [data-f]` (estilo), `.qd-fav` (do meu gosto), `.qd-song[data-s]` (uma música; abre a ficha `.qd-sg`).
- A tela inicial é redesenhada a cada registro. O que precisa sobreviver ao redesenho (filtros, música aberta, base aberta, a correia) fica em `QD.P.ui`.

### 10.9 Testes

- **Lógica (`tests/quadrado.test.js`):** as letras e os tons; cada especificação de áudio (cadência, níveis, voltas com e sem baixo, passeio, viradas de tom, terça oitavada); letras abertas e letra do dia ao longo de uma semana, com o relógio movido; níveis, sorteio e tabela de trocas; as dicas de cada par e o mapa de ouvido; terças e pentas nos 12 tons; a grade letra × tom; as 179 músicas da base, os selos e as âncoras; os módulos e o registro próprio; a barra de abas, os painéis e o número de versão igual em `index.html` e `versao.json`.
- **Interface (`tests/ui_test.py`):** a aba própria e a volta ao quadrado sem nenhuma mudança nas sessões, na evolução por semana e nos itens para rever; a sessão de ouvido do primeiro dia; o dia seguinte, com a letra C; os cinco níveis; cada treino e cada passo com o baixo; a sessão com baixo numa letra só; a base, com as 179 fichas medidas em 390 px, a ficha de uma música conferida no vídeo e a de uma lida só na cifra; o cartão do curso de ouvido; mapa, painel, regras e dúvidas; o exercício aberto numa trilha e o toque na aba da outra, nos dois sentidos; o link `?aba=`; os oito nomes na barra de abas, de 320 a 1280 px; o aviso de versão nova. No áudio, as marcas `nb`, `nk` e `bv` são ouvidas só na voz do baixo, fora do tempo real.

### 10.10 Pontos em aberto

1. **Músicas conferidas:** as âncoras foram ouvidas na gravação (seção 10.7). Falta a roda de "Asa Branca", que a medição do baixo não mostrou, e as outras 157 músicas, que seguem pela cifra.
2. **Pentas:** os desenhos vieram da fala e do que foi tocado na aula, sem os quadros do vídeo. Confirmar com o professor o dedo 2 na fundamental (maior), o dedo 1 (menor) e se valem com a tônica na corda Lá.
3. **Terça oitavada:** a aula deu a fundamental na corda Mi e a terça na corda Sol. Falta a regra com a fundamental na corda Lá.
4. **Letra F:** nas quatro conferidas na gravação ("Árvore", "Avisa", "Mystify" e "Jumper") o 5 dura o dobro, como na aula. Em "Árvore" a roda só abre a música. Na base ela é rara: seis músicas encaixam.
5. **Letra B:** confirmar se é um compasso em cada acorde, voltando ao 1 no quarto.
6. **Duração dos acordes:** as bases tocam um compasso por acorde. As gravações nem sempre.
7. **Que letra é?, níveis 6 e 7:** outra levada e trecho de música real. O nível 7 depende de mais músicas conferidas.
8. **Ficha livre, cola do set, escuta de mãos livres e músicas com duas letras:** segunda entrega.
9. **Curso de ouvido:** o cartão guarda só o que foi marcado com um toque. As duas lições do Permutation Trainer não têm página de escuta: o link vai para o capítulo.

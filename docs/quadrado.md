# Aba Quadrado: guia de desenvolvimento

Como a aba Quadrado está construída e o que falta construir. Os ganchos em `index.html` estão descritos na seção 3: não é preciso abrir o arquivo inteiro para acrescentar um módulo.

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
| 4 | Tom menor | `quadrado/m-menor.js` | a fazer |
| 5 | Dentro ou fora (saídas do quadrado) | `quadrado/m-saidas.js` | a fazer |
| 6 | Forma e previsão | `quadrado/m-forma.js` | a fazer |
| 7 | Músicas (maratona e músicas reais) | `quadrado/m-musicas.js`, `quadrado/songs.js` | a fazer |
| 8 | Cores de acorde (tema da próxima aula) | `quadrado/m-cores.js` | pronto (falta a matriz de confusão por cor no painel) |

Ordem sugerida para o que falta: 4, 5, 6, 7. Atualize esta tabela ao terminar cada um.

## 3. Arquitetura

- O site é estático (GitHub Pages), sem etapa de compilação. `index.html` contém o app original num único script. A aba Quadrado vive em `quadrado/`, um arquivo por módulo.
- **Ordem de carga em `index.html`:** `quadrado/core.js`, depois cada `quadrado/m-*.js`, depois o script principal. Os módulos só usam `window.BS` dentro de funções, nunca na carga.
- **Para incluir um módulo novo:** acrescente a linha `<script src="quadrado/m-xxx.js?v=N"></script>` logo depois das outras `m-*.js` em `index.html` (use `sed` ou um script de substituição ancorada, sem abrir o arquivo inteiro) e aumente o `?v=` de todos os arquivos de `quadrado/` que mudaram, inclusive o CSS. O número evita cache antigo no celular.
- **Ganchos já instalados em `index.html`** (não precisam mudar): botão da aba e `<section id="tab-quadrado"><div id="qd-root">`; `TAB_IDS` com `'quadrado'`; `showTab` chama `QD.onTab(id, anterior)`; `renderAll` chama `QD.onData()`; `emptyData`, `normalize` e `mergeData` têm o ramo `quad` via `qdNorm` e `qdMerge`, que delegam a `QD.norm` e `QD.merge`; a ponte `window.BS` é definida antes de `start()`.
- **Ponte `window.BS`:** `S` (estado; os dados ficam em `S.data.quad`), `commit(fn)`, `lsGet`, `lsSet`, `toast`, `escapeHtml`, `chip`, `rnd`, `shuffle`, `showTab`, áudio do app (`taInit`, `taStop`, `taEnv`, `taKeys`, `taPluck`, `taKick`, `taSnare`, `taHat`, `taNoise`, `mtof`, `TA`).

## 4. API do núcleo (`window.QD`)

**Teoria, `QD.T`:** `KEYS` (12 tons na ordem de estudo: C, E, F, G, D, A, B, Bb, Eb, Ab, Db, F#; cada um `{ id, L, pc, n }`), `KBY[id]`, `deg(k, d)` (nota do grau, com grafia correta), `square(k)` (1 5 6 4 com `name`, `fn`, `q`), `sqText(k)`, `chordName(nota, q)`, `TQ` (qualidade da tríade por grau), `SQ`, `FN`, `FNS`, `FEEL`, `STR` (cordas Mi, Lá, Ré, Sol), `SHAPES` (`TA`, `TD`, `TE`), `shape(k, sid)` (posições `{ d, si, f, nt }`), `shapeText`, `fretOf(si, pc, min)`, `LOOPS` (16 loops de 4 compassos dentro do quadrado), `PCN` (rótulos das 12 notas), `rnd`, `pick`, `shuf`, `mod`.

**Dados, `QD.D`:** `get()` (ramo `quad`), `mut(fn)`, `grade(id, ok, ms, resposta, keep)` (move o item de caixa e grava no registro; com `keep` só grava no registro), `rate(id, r)` (avaliação com um toque, 1 a 3), `queue(ids, n, maxNovos)` (vencidos primeiro, depois até 3 novos, depois os mais fracos), `acc(prefixo, últimas)`, `passed(prefixo, mín)` (dois dias diferentes com 90% ou mais), `entries(prefixo)`, `dueCount()`, `setPf(patch)`, `dayN(ts)`.

**Áudio, `QD.A`:** `play(sp, { onChord, onEnd })`, `stop()`, `setBass(liga)` (liga e desliga o baixo durante o loop), `seq(k, graus, { bass, times, loop, bpm, per, drums, count })`, `cadence(k, depois, { bass })` (1 4 5 1 e os acordes da pergunta), `one(pc)` (nota solta), `voice(pc, q)`, `block(pc, q)` (posição fundamental), `bassM(pc)`, `sched` (usado nos testes). Formato de `sp`: `{ bpm, beats, chords, drums, bass, loop, times, count, comp }`. Cada acorde: `{ at, dur, pc, q, b, nb, one, v }` (`v` é uma lista de notas MIDI tocadas como estão), com `at` e `dur` em tempos, `q` entre `M m d A M7 m7 7 6 d7 h7`, `b` para baixo diferente da fundamental (inversões), `nb` para calar o baixo só naquele acorde.

**Componentes, `QD.U`:** `el`, `btn`, `pad(onPick)` (teclado de resposta em T, com `mark`, `clear`, `lock`), `notes(onPick)` (12 notas), `slots(rótulos)` (com `set(i, texto, classe)` e `now(i)`), `neck({ lo, hi, marks, onTap })` (braço com a corda Mi em cima), `shapeNeck(k, sid)`, `rate3(fn, rótulos)`, `fb(host, ok, html, próxima)` (correção e botão Próxima), `loop(host, n, mk, done)`, `playBtn(rótulo, fábrica, { onChord })`.

**Contrato de módulo:**

```js
QD.reg({ id:'menor', n:'Tom menor', sub:'uma linha', free:{ sem:10, com:4 },
  sem(host, n, done){ /* desenha n perguntas em host e chama done({ n, ok }) */ },
  com(host, n, done){ /* idem, com o baixo: instrução, base sem baixo, revelar, avaliação com um toque */ },
  status(){ return 'texto curto para a lista de módulos'; } });
```

- Cada pergunta define `QD.cur = { id, type, ans }`. O teste de interface responde por esse gancho. Tipos já tratados em `tests/ui_test.py`: `study`, `sq`, `fn`, `rel`, `shape`, `home`, `fnN`, `pick`, `rate`. Tipo novo exige um ramo novo na função `answer` do teste.
- Sessões guiadas: `PLANS` em `core.js` (`sem` e `com`), lista de `[módulo, modo, quantidade]`. Ao entregar um módulo, decida se entra na sessão e ajuste as quantidades para manter 15 min sem baixo e 25 min com baixo.
- O painel (`panel()` em `core.js`) lê itens e registro pelos prefixos da seção 5. Módulo novo pode ganhar uma linha ali.

## 5. Dados (`S.data.quad`)

`{ v, it, st, log, ses, dv, pf, rz }`

- `it[id] = { b, d, n, r, t }`: caixa (0 a 5, intervalos 0, 1, 2, 4, 8, 16 dias), dia de vencimento, tentativas, acertos, última alteração.
- `st[id] = { r, n, t }`: avaliação com um toque (1 travei, 2 com esforço, 3 fluente).
- `log`: `[ts, id, ok, ms, resposta]`, no máximo 3000 linhas.
- `ses`: `{ ts, mode, min, res:[{ m, n, ok }], t }`. `dv`: dúvidas `{ ts, x, done, del, t }`. `pf`: preferências (`sl` nível escolhido em Sensações). `rz`: marca de zerar.
- Mescla entre aparelhos (`QD.merge`): por item vale o `t` mais novo; registro e sessões são uniões.
- **Prefixos em uso:** `d:sq:`, `d:fn:`, `d:rel:`, `dB:` (decorar); `h:TA:`, `h:TD:`, `h:TE:`, `hB:` (desenhos); `s:1:`, `s:2a:` ... `s:4b:`, `s:c` (sensações). `c:1:` a `c:4:`, `cB:` (cores). Reservados: `n:` (menor), `x:` (saídas), `f:` (forma), `u:` (músicas).

## 6. Convenções

- Textos em português do Brasil, frases curtas, sem travessões. Notas pelo nome (Dó, Ré), graus em números. Linguagem do Maca quando existir (casa, casa da sogra, quadrado, T, triângulo, relativo).
- Baixo atrito: uma resposta por toque, registro com um toque, nada de formulário.
- Nenhuma pergunta pode transbordar em 390 px de largura. O braço usa janela de 8 casas.
- Commits no nome do autor do repositório: `git -c user.name="Pedro Milet Meirelles" -c user.email="pedrommeirelles@gmail.com" commit ...`.
- Publicação: o GitHub Pages serve o branch `gh-pages`, que acompanha o `main`: `git push origin main main:gh-pages`.

## 7. Testar e publicar

```bash
node tests/quadrado.test.js      # teoria, desenhos, especificações de áudio, dados e mescla
python3 tests/ui_test.py         # navegador sem janela (playwright + chromium): sessões, níveis, painel, outras abas, áudio, mescla
```

Acrescente casos para cada módulo novo nos dois arquivos. Só publique com os dois passando. Depois de publicar, abra https://pedrommeirelles.github.io/bass_studies/ e confira a aba.

## 8. Especificação dos módulos pendentes

Horários entre parênteses são da transcrição.

### 8.4 Tom menor (`m-menor.js`, prefixo `n:`)

- **Aula:** tom menor usa o quadrado do relativo maior, com a casa no 6 (Dó# menor mora no quadrado de Mi: 6 4 1 5) (00:38:53). Existe também o triângulo menor a partir da tônica menor na corda Mi: 1, 4 na mesma casa da corda Lá, 5 duas casas à frente e b6 três casas à frente ("fechadinho"); em Lá menor: Lá, Ré, Mi, Fá (00:49:16). O 5 do tom menor costuma vir maior (menor harmônica), o som "das Arábias" ou de flamenco (00:50:07 a 00:54:47).
- **Teoria a acrescentar em `core.js`:** tom menor a partir do relativo (i = 6, iv = 2m, V = 3 com terça maior, bVI = 4, bIII = 1, bVII = 5); `shape` para o triângulo menor; teclado de resposta em triângulo (1 em cima, 4 5 b6 embaixo).
- **Sem baixo:** nível 1, casa maior ou menor (mesmo quadrado, loop centrado no 1 ou no 6); nível 2, função no menor depois da cadência i iv V i (respostas 1, 4, 5, b6); nível 3, 5 menor ou 5 maior (natural ou harmônica); nível 4, loops de 4 compassos no menor, com e sem baixo. Em Decorar: triângulo menor de cada tom (1 5 b6 4). Em Desenhos: triângulo menor e T do relativo com a casa no 6.
- **Com baixo:** base sem baixo em tom menor sorteado; achar a casa e tocar as fundamentais no triângulo menor.
- **Aceite:** 12 tons menores com grafia correta; testes de teoria para o triângulo menor; todos os níveis percorridos no teste de interface.

### 8.5 Dentro ou fora (`m-saidas.js`, prefixo `x:`)

- **Aula:** o quadrado é a base; o que foge "muda muito" e o ouvido acusa. Saídas nomeadas, por camadas:
  - **A, dentro do tom:** troca do 4 pelo relativo (2m) e do 1 pelo relativo (6), que ele mandou decorar (01:01:36 e 01:14:39); 3m; baixo na terça do 1 (00:58:17).
  - **B, empréstimos:** II maior, do lídio, som alegre e etéreo (00:40:38, 00:59:24); bVII maior e v menor, do mixolídio (00:41:38 a 00:44:07, 01:00:36); iv menor, bVI e bIII, do menor homônimo (01:07:54 a 01:09:42); III maior, dominante do relativo (01:10:35).
  - **C, avançadas:** 2-5 secundário para o 4, o 6 e o 2 (01:05:33, 01:16:16); diminuto, tensão e melancolia, inclusive meio tom abaixo de um acorde menor (01:18:38 a 01:22:22); cadência deceptiva (01:06:52); linha de sétimas sobre acorde menor: 8, 7M, 7, 6 (01:05:33); baixo pedal (01:16:16).
- **Gerador:** parte de um `T.LOOPS` e troca um compasso por uma saída da camada, respeitando o lugar típico (2m no lugar do 4; III maior antes do 6; bVII antes do 1 ou do 4; iv menor depois do 4; II maior antes do 5). Use acordes com `pc`, `q` e `b` livres.
- **Sem baixo:** nível 1, dentro ou fora; nível 2, em que compasso saiu; nível 3, que saída foi (camadas A e B, 4 opções, com a descrição da sensação na correção); nível 4, camada C.
- **Com baixo:** base sem baixo com uma saída; achar a fundamental de fora e revelar para conferir.
- **Aceite:** teste de que cada saída gerada tem pelo menos uma nota fora do quadrado ou baixo diferente da fundamental; rótulos corretos nos 12 tons.

### 8.6 Forma e previsão (`m-forma.js`, prefixo `f:`)

- **Meta (00:16:47 a 00:17:46):** entender a música em graus e não errar na mudança de parte.
- **Gerador:** música sintética com parte A e parte B (dois loops diferentes de `T.LOOPS`, a B começando no 4 ou no 6), forma AAB ou AABA, tom sorteado.
- **Sem baixo:** passo 1, ditado da forma (uma linha de 4 casas para A e outra para B); passo 2, previsão: o áudio toca e para antes de uma troca, pergunta "qual vem agora?" no teclado em T; passo 3, memória: depois de outras perguntas, escrever de novo a forma sem ouvir. Mostre a forma como cifra por graus: `A: 1 5 6 4 | B: 4 5 1 6`.
- **Com baixo:** ouvir uma vez, esconder a cifra e tocar a forma inteira; ligar o baixo para conferir; avaliação com um toque.
- **Aceite:** a previsão nunca pergunta um compasso que ainda não foi ouvido na forma; registro guarda a forma na resposta.

### 8.7 Músicas (`m-musicas.js` e `songs.js`, prefixo `u:`)

- **Maratona:** 10 músicas sintéticas seguidas, cada uma num tom (gerador do módulo 6, com saídas conforme o nível do módulo 5). Para cada uma: achar a casa, acompanhar, avaliação com um toque, placar no fim. Vem do treino do Maca nos cultos, com muitos hinos seguidos (00:31:58).
- **Músicas reais:** ficha guiada com três passos (achar a casa, caçar no quadrado, marcar onde foge), link do YouTube, gabarito escondido em graus por seção, avaliação e campo de observação.
- **Gabaritos:** as análises da aula foram feitas de ouvido pelo Maca e algumas ele mesmo marcou como chute. Só entra em `songs.js` o que for conferido em duas etapas: cifra de fonte confiável e conferência do tom com a gravação. Registre a fonte.
- **Candidatas da aula (a conferir):** John Mayer, segunda música ouvida: baixo ré, si, sol, ré, lá, si, sol, ré, quadrado de Ré (00:35:56; provável "Waiting on the World to Change"); música em Dó# menor com 6 4 1, depois 5 e II maior (00:38:53); "O Segundo Sol", em Sol: 1, v menor, 4, bVII (00:41:38); Bob Marley, "So Much Trouble in the World", em Lá menor: 1 e 4 menores, depois bVI e V maior (00:45:10); "Eu Navegarei", em Dó menor, com V maior (00:51:21); João Bosco, "Jade" e "Corsário" (00:53:33); Djavan: "Se", em Lá: 1 4 6 5, baixo na terça, II maior, bVII (00:56:29); "Te Devoro", em Ré: 4 trocado pelo 2m antes do 5 (01:00:36); "Oceano" (01:02:46); "Um Amor Puro" (01:10:35); "Meu Bem Querer" (01:14:39); "Sina" (01:18:38); Lô Borges, "O Trem Azul" (01:07:54). Vários títulos foram deduzidos de trechos de letra na transcrição: confirme no áudio. Indicações do Maca para treinar o quadrado puro: John Mayer, Red Hot Chili Peppers, Guns N' Roses, pop e country americanos.
- **Aceite:** nenhuma música sem fonte registrada; a ficha funciona sem áudio próprio (o som vem do YouTube).

### 8.8 Cores de acorde (`m-cores.js`, prefixo `c:`)

- **Aula (01:25:05 a 01:25:57):** próxima aula sobre sensações de acordes: maior, menor, sétima maior, sexta e quinta aumentada; aprender a cantar; teste com o dicionário de acordes.
- **Sem baixo:** nível 1, maior ou menor; nível 2, mais 7M; nível 3, mais 6; nível 4, mais 5+; nível 5, os cinco misturados. Tônica sorteada. Toque o acorde em bloco e depois arpejado. Na correção, toque a tríade e em seguida a nota que muda a cor. Use voz em posição fundamental para a cor ficar clara (acrescente `A.block(pc, q)` em `core.js`; `voice` espalha as notas por registro fixo e não serve aqui). As qualidades `M m M7 6 A` já existem.
- **Com baixo:** sorteia a cifra; tocar o acorde com os desenhos do guia de acordes no baixo de 4 cordas, na pasta `Baixo/Acordes` (Shape 1 e Shape 2; G6 `15 x 14 16`, Gmaj7 `15 x 16 16`, G `15 17 x 16`, Gm `15 17 x 15`, Gaug `15 18 x 16`); ouvir o acorde para comparar; avaliação com um toque.
- **Aceite:** matriz de confusão por cor no painel; critério de avanço igual ao de Sensações.

## 9. Pontos em aberto

1. **Desenhos:** T e triângulo foram reconstruídos pela fala do Maca (00:20:26 a 00:22:21 e 01:24:19 a 01:25:05). Falta conferir nos quadros do vídeo (vídeo 07:32 a 09:30 e 1:11:25 a 1:12:11) ou com o professor.
2. **Zerar:** não há botão para zerar só o progresso do Quadrado. A marca `rz` já é respeitada por `QD.norm` e `QD.merge`; falta o botão no painel.
3. **Microfone:** conferência automática do que é tocado ficou fora. Hoje a conferência é ligar o baixo da base, revelar e avaliar com um toque.
4. **Histórico do Mapa:** as sessões do Quadrado ficam em `quad.ses` e não aparecem no histórico da aba Mapa.

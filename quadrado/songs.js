/* Músicas reais do módulo Músicas: gabaritos em graus, por parte.
   Só entra aqui o que passou por duas conferências: cifra de fonte confiável (src.c) e tom conferido com a gravação (src.g).
   A conferência com a gravação foi feita por análise do áudio do vídeo indicado em yt: classes de notas, afinação e, quando o baixo é claro, as fundamentais.
   k é o tom do quadrado; home diz onde fica a casa (1, ou 6 quando a música é menor e mora no quadrado do relativo).
   secs: partes da música, cada uma com a ordem dos acordes em graus do tom do quadrado. A barra só separa as linhas na tela.
   ref guarda os endereços das cifras consultadas; o primeiro vira o link "ver a cifra" do gabarito.
   Acordes como nas casas de compasso de Dentro ou fora: 2m, 3m, 2M, b7, 5m, 4m, 1/3 (baixo depois da barra). Sétimas e tensões ficam de fora. */
(function(){
'use strict';
window.QD.songs = [
  { id:'wowy', t:'With or Without You', by:'U2', yr:1987, yt:'ujNeHIo7oTE', k:'D', home:1,
    secs:[ ['Música inteira', '1 5 6 4'] ],
    obs:'O baixo toca as quatro fundamentais em colcheias, na ordem em que o quadrado é recitado.',
    src:{ c:'Cifra Club (tom Ré, os mesmos quatro acordes em todas as partes) e Wikipedia em inglês (sequência de quatro compassos Ré, Lá, Sim, Sol)', g:'vídeo oficial, Ré maior em afinação padrão; no baixo, Ré, Lá, Si e Sol' },
    ref:['https://www.cifraclub.com.br/u2/with-or-without-you/', 'https://en.wikipedia.org/wiki/With_or_Without_You'] },
  { id:'wwc', t:'Waiting on the World to Change', by:'John Mayer', yr:2006, yt:'oBIxScJ5rlY', k:'D', home:1,
    secs:[ ['Introdução e versos', '1 6 4 1 | 5 6 4 1'], ['Refrão', '1 6 4 1 | 5 6 4 1 | 1 2m 6 2m | 5 6 4 1'], ['Ponte', '4'] ],
    obs:'Dois acordes por compasso. O 2 menor só entra na segunda metade do refrão, e na ponte o baixo fica parado no 4.',
    src:{ c:'Cifra Club (tom Ré) e Wikipedia em inglês (I vi IV I V vi IV I, em Ré)', g:'vídeo oficial, Ré maior em afinação padrão; no baixo, Ré, Si, Sol e Lá, com o Mi no fim do refrão e o Sol parado na ponte' },
    ref:['https://www.cifraclub.com.br/john-mayer/waiting-on-the-world-to-change/', 'https://en.wikipedia.org/wiki/Waiting_on_the_World_to_Change'] },
  { id:'sbm', t:'Stand by Me', by:'Ben E. King', yr:1961, yt:'z5i9vT8wGY8', k:'A', home:1,
    secs:[ ['Música inteira', '1 6 4 5'] ],
    obs:'Oito compassos: dois no 1, dois no 6, um no 4, um no 5 e mais dois no 1. O baixo passeia entre as fundamentais, mas os acordes não saem do quadrado.',
    src:{ c:'Ultimate Guitar (tom Lá: A, F#m, D, E) e Hooktheory (Lá maior)', g:'vídeo oficial da gravadora, notas de Lá maior, um pouco acima da afinação padrão (cerca de 15 cents)' },
    ref:['https://tabs.ultimate-guitar.com/b/ben_e_king/stand_by_me_crd.htm', 'https://www.hooktheory.com/theorytab/view/ben-e-king/stand-by-me'] },
  { id:'dsb', t:'Don\'t Stop Believin\'', by:'Journey', yr:1981, yt:'1k8craCGpgs', k:'E', home:1,
    secs:[ ['Introdução, versos e refrão', '1 5 6 4 | 1 5 3m 4'], ['Pré-refrão', '4 1 | 4 1 | 4 1 | 4 5 | 1 5 1 4'] ],
    obs:'O desenho tem oito acordes: na segunda metade, o 3 menor entra no lugar do 6.',
    src:{ c:'Cifra Club (tom Mi) e Wikipedia em inglês (I V vi IV I V iii IV, em Mi maior)', g:'áudio oficial, notas de Mi maior em afinação padrão' },
    ref:['https://www.cifraclub.com.br/journey/dont-stop-believin/', 'https://en.wikipedia.org/wiki/Don%27t_Stop_Believin%27'] },
  { id:'tmh', t:'Take Me Home, Country Roads', by:'John Denver', yr:1971, yt:'1vrEljMfXYo', k:'A', home:1,
    secs:[ ['Versos', '1 6 5 4 1'], ['Refrão', '1 5 6 4 | 1 5 4 1'], ['Ponte', '6 5 1 | 4 1 5 | 6 b7 4 1 | 5'] ],
    obs:'O refrão começa com o quadrado na ordem em que é recitado. O b7 maior aparece uma vez só, na ponte, antes do 4.',
    src:{ c:'Cifra Club (tom Lá) e Musicnotes (tom original publicado: Lá maior)', g:'áudio oficial, Lá maior, perto da afinação padrão (cerca de 10 cents acima); Sol natural no baixo só na ponte' },
    ref:['https://www.cifraclub.com.br/john-denver/take-me-home-country-roads/', 'https://www.musicnotes.com/sheetmusic/john-denver/take-me-home-country-roads/MN0208765'] },
  { id:'zom', t:'Zombie', by:'The Cranberries', yr:1994, yt:'6Ejga4kJUts', k:'G', home:6,
    secs:[ ['Música inteira', '6 4 1 5/7'] ],
    obs:'No quarto acorde o baixo desce para o Fá#, a terça do Ré, em vez de ir para a fundamental. O vídeo oficial soa perto de 40 cents acima da afinação padrão: o baixo afinado normal fica um pouco baixo em cima dele.',
    src:{ c:'Cifra Club (tom Mi menor, com o Ré sobre Fá#) e Ultimate Guitar (tom Em: Em, C, G, D/F#)', g:'vídeo oficial, Mi menor, cerca de 40 cents acima da afinação padrão; no baixo, Mi, Dó, Sol e Fá#' },
    ref:['https://www.cifraclub.com.br/the-cranberries/zombie/', 'https://tabs.ultimate-guitar.com/tab/the-cranberries/zombie-chords-844902'] },
  { id:'koh', t:'Knockin\' on Heaven\'s Door', by:'Guns N\' Roses', yr:1991, yt:'k04tX2fvh0o', k:'F#', home:1,
    secs:[ ['Introdução, refrão e solos', '1 5 4'], ['Versos', '1 5 2m | 1 5 4'] ],
    obs:'A cifra costuma vir em Sol, mas a banda afina meio tom abaixo: a gravação soa em Fá#. Nos versos, o 2 menor entra no lugar do 4 na primeira metade de cada volta.',
    src:{ c:'Cifra Club (tom Fá#, afinação meio tom abaixo, desenhos de Sol) e Ultimate Guitar', g:'vídeo oficial, Fá# maior; no baixo, Fá#, Dó#, Si e Sol#' },
    ref:['https://www.cifraclub.com.br/guns-n-roses/knocking-on-heavens-door/', 'https://tabs.ultimate-guitar.com/tab/guns-n-roses/knockin-on-heavens-door-chords-1097849'] }
];
})();

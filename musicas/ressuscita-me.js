/*
 * Dados da música. Cada arquivo desta pasta acrescenta uma música a
 * window.MUSICAS, e o app.js monta a página com a música escolhida.
 *
 * Cada trecho tem frases. Uma frase tem:
 *   nota    texto curto acima da tablatura ou da batida
 *   versos  lista de [linha de acordes, linha da letra]
 *   tab     tablatura, OU
 *   batida  batida de ritmo
 *
 * Formato de "tab": colunas separadas por espaço, cada uma como
 *   acorde|notas|seta
 * onde "notas" são pares corda+casa separados por vírgula. As cordas são
 * e B G D A E, da mais aguda para a mais grave. "acorde" e "seta" são opcionais.
 *   "C6|e5,B5,G0,A3"  acorde C6 com quatro notas juntas
 *   "|B2h3p2"         hammer-on e pull-off na corda Si
 *   "|B3,G0|↑"        duas notas com uma seta de batida embaixo
 *
 * Nos trechos com tablatura, o app.js alinha cada acorde da cifra com a coluna
 * da tablatura que tem o mesmo acorde. Por isso, a sequência de acordes dos
 * versos precisa ser igual à sequência de acordes das tablaturas do trecho.
 *
 * "ritmo" (opcional, nas frases com tablatura): um número por coluna, dizendo
 * quantos passos ela dura até a coluna seguinte. Um passo é uma semicolcheia
 * (um quarto de tempo); "andamento" é o número de tempos por minuto. Com o
 * ritmo, a reprodução toca as notas e acende os números da tablatura.
 *   "2 1 1 2 1 1"   colcheia, duas semicolcheias, e de novo
 *   "5:2,3"         cinco passos; os ligados da coluna entram nos passos 2 e 3
 * A introdução foi medida no áudio da música tocada inteira no começo do vídeo;
 * a primeira parte, pelo instante em que cada número acende quando o professor
 * toca o trecho devagar. São medidas aproximadas, arredondadas para a
 * semicolcheia, e não uma partitura conferida: [?] marca o que é dedução.
 *
 * Formato de "batida": grupos separados por espaço, cada um como
 *   rótulo:setas
 * Use _ no lugar de espaço dentro do rótulo.
 *   "G:↓↓↓↑↓↓↑ D9/F#:↓↓↑"
 */
(function () {
  const R1 = '↓↓↑↑↓↓↑↓↑';
  const R2 = '↓↓↓↑';

  const TABS = {
    intro1: 'C6|e5,B5,G0,A3 |G0 |B5 |G0 |e0,A3 |e2 |e3 |e5 G/B|e3,A2 |G0 |B3 |G0 Bb6|e3,B3,G0,A1 |G0 |B3',
    intro2: '|e3p2 |e0 |e2 |e2h3 D|e2,B3,G2,D0 |G2 |B3 |G2 A|B2h3p2,G2,D2,A0 |G4 |B2h3',
    e1: 'D|e2,B3,G2,D0 A|A0 |D2 |G2 |D2 |B2,G2 |D2 |G2 |D2 Bm|A2 |D4 |G4 |D4 |B3,G4 |D4 |G4 |D4',
    e2: 'G|E3 |D0 |B3,G0 |E3 |D0 |G2h4 |G2 |G0',
    e4: 'G|E3 |D0 |B3,G0 |D0 |B3,G0,E3 |D0 D9/F#|B3,G2,E2 |D0 Em|E0 |D2 |G0 |B0 |G0 |D2 Em/D#|D1 |G0 |B0 |e0 |B0 |G0',
    e5: 'Em/D|D0 |G0 |B0 |e0 |B0 |G0 C#m7(5-)|A4 |D5 |G4 |B5 |G4 |D5',
    e6: 'G|E3 |D0 |G0 |B3 |B3,G0,D0,E3|↑ |B3,G0,D0,E3|↑ |B3,G0,D0,E3|↓ |B3,G0,D0,E3|↓ |B3,G0,D0,E3|↑ |B3,G0,D0,E3|↓ |B3,G0,D0,E3|↑ D|e2,B3,G2,D0 |e2 |B3 |G2 |D0 |G2 |B3 D/C#|A4 |G2 |B3',
    e7: 'Bm|A2 |D4 |G4 |B3 |G4 |D4 Bm/A|A0 |D4 |G4 |B3 |G4 |D4 G|E3 |D0 |G0 |B3 |G0 |D0',
    e8: 'D9/F#|E2 |D0 |G2 |B3 |G2 |D0 Em|E0 |D2 |G0 |B0 |G0 |D2 |B0,G0,E0 |D2 |B0,G0 |D2 A|B2,G2,D2,A0 A4|B3,G2,D2,A0'
  };

  const RITMO = {
    intro1: '3 2 2 5 3 1 2 2 2 2 2 2 3 2 2',
    intro2: '2 2 2 3 2 2 2 2 5:2,3 3 5:2',
    // [?] O acorde inicial de Ré dura 12 passos no áudio; na aula o professor para depois dele.
    e1: '12 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2',
    // [?] A última nota foi alongada para fechar o compasso; a aula corta a página ali.
    e2: '2 2 2 1 1 3:1 2 3',
    e4: '2 2 2 2 2 2 2 2 2 1 1 2 1 1 2 1 1 2 1 1',
    e5: '2 1 1 2 1 1 2 1 1 2 1 1',
    // [?] O acorde de Ré e as três últimas notas seguem o padrão; a aula tem uma pausa ali.
    e6: '2 1 1 3 2 1 2 1 1 1 1 4 1 1 2 1 1 2 1 1 2',
    e7: '2 1 1 2 1 1 2 1 1 2 1 1 2 1 1 2 1 1',
    // [?] A duração dos dois acordes finais é dedução.
    e8: '2 1 1 2 1 1 2 1 1 2 1 1 2 2 2 2 8 8'
  };

  const estrofe = [
    ['D                            A', ''],
    ['Bm                                 G', ''],
    ['D                                     A', ''],
    ['                                      Bm', ''],
    ['                               G    D9/F#  Em', ''],
    ['          Em/D#     Em/D               C#m7(5-)  G', ''],
    ['                           D      D/C#  Bm', ''],
    ['               Bm/A                 G', ''],
    ['                     D9/F#           Em', ''],
    ['                          A    A4', '']
  ];

  // O refrão tem a mesma letra em Ré e em Mi; só os acordes mudam.
  function refrao(acordes) {
    const [a, b, c, d, e1, e2, f, g, h] = acordes;
    return [
      { nota: 'Ritmo 1 · um acorde por verso', batida: 'Ritmo_1:' + R1, versos: [
        ['              ' + a, ''],
        ['               ' + b, ''],
        ['               ' + c, ''],
        ['                    ' + d, '']
      ] },
      { nota: 'Ritmo 2 · troca rápida, uma vez em cada acorde', batida: e1 + ':' + R2 + ' ' + e2 + ':' + R2, versos: [
        ['                  ' + e1 + '  ' + e2, '']
      ] },
      { nota: 'Ritmo 1', batida: 'Ritmo_1:' + R1, versos: [
        ['       ' + f, ''],
        ['         ' + g, '']
      ] },
      { nota: 'Ritmo 2', batida: h + ':' + R2, versos: [
        ['               ' + h, '']
      ] }
    ];
  }

  const EM_RE = ['D', 'A', 'Bm', 'G', 'D9/F#', 'G', 'A', 'C9', 'G/B'];
  const EM_MI = ['E', 'B5(9)', 'C#m', 'A5(9)', 'E/G#', 'A5(9)', 'B5(9)', 'D5(9)', 'A9/C#'];

  (window.MUSICAS = window.MUSICAS || []).push({
    id: 'ressuscita-me',
    titulo: 'Ressuscita-me',
    artista: 'Aline Barros',
    subtitulo: 'Aline Barros · violão · tom de Ré, modula para Mi',
    andamento: 72,
    trechos: [
      { atalho: 'Introdução', titulo: 'Introdução', descricao: 'Dedilhado com o solinho da guitarra · polegar no baixo', frases: [
        { nota: 'Parte 1 de 2 · 5:08 no vídeo', tab: TABS.intro1, ritmo: RITMO.intro1, versos: [['C6      G/B      Bb6', '']] },
        { nota: 'Parte 2 de 2 · 6:10 no vídeo', tab: TABS.intro2, ritmo: RITMO.intro2, versos: [['D      A', '']] }
      ] },
      { atalho: 'Estrofe', titulo: 'Primeira parte', descricao: 'Dedilhada · 8 trechos de tablatura', frases: [
        { nota: 'Parte 1 de 8', tab: TABS.e1, ritmo: RITMO.e1, versos: [estrofe[0]] },
        { nota: 'Parte 2 de 8 · Sol e Si juntas', tab: TABS.e2, ritmo: RITMO.e2, versos: [estrofe[1]] },
        { nota: 'Parte 3 de 8 · igual à parte 1', tab: TABS.e1, ritmo: RITMO.e1, versos: [estrofe[2], estrofe[3]] },
        { nota: 'Parte 4 de 8', tab: TABS.e4, ritmo: RITMO.e4, versos: [estrofe[4]] },
        { nota: 'Parte 5 de 8 · o bordão muda de região', tab: TABS.e5, ritmo: RITMO.e5, versos: [estrofe[5]] },
        { nota: 'Parte 6 de 8 · batidas no meio do dedilhado', tab: TABS.e6, ritmo: RITMO.e6, versos: [estrofe[6]] },
        { nota: 'Parte 7 de 8', tab: TABS.e7, ritmo: RITMO.e7, versos: [estrofe[7]] },
        { nota: 'Parte 8 de 8', tab: TABS.e8, ritmo: RITMO.e8, versos: [estrofe[8], estrofe[9]] }
      ] },
      { atalho: 'Refrão', titulo: 'Refrão', descricao: 'Primeira vez: mais solto, sem todas as batidas', frases: refrao(EM_RE).concat([
        { nota: 'Final · um golpe no Lá', batida: 'A:↓', versos: [[' A          D', '']] }
      ]) },
      { atalho: 'Estrofe com ritmo', titulo: 'Primeira parte, com ritmo', descricao: 'Mesma letra, agora com batida e variações', frases: [
        { nota: 'Ritmo 1 como base', batida: 'Ritmo_1:' + R1, versos: estrofe.slice(0, 4) },
        { nota: 'Variação · as 3 últimas batidas vão para o D9/F#', batida: 'G:↓↓↓↑↓↓↑ D9/F#:↓↓↑', versos: [estrofe[4]] },
        { nota: 'Ritmo 2 no Em e no Em/D#, depois o Sol volta ao normal', batida: 'Em:' + R2 + ' Em/D#:' + R2 + ' G:' + R1, versos: [estrofe[5]] },
        { nota: 'A mesma variação, no Ré', batida: 'D:↓↓↓↑↓↓↑ D/C#:↓↓↑', versos: [estrofe[6]] },
        { nota: 'Ritmo 2 nas trocas, ritmo 1 no Em', batida: 'G:' + R2 + ' Em:' + R1 + ' Bm/A:' + R2, versos: estrofe.slice(7) }
      ] },
      { atalho: 'Refrão 2', titulo: 'Refrão', descricao: 'Segunda vez: batida completa', frases: refrao(EM_RE).concat([
        { nota: 'Passagem para a ponte', batida: 'G/B:' + R2 + ' A9/C#:' + R2, versos: [[' A          D        ( G/B  A9/C# )', '']] }
      ]) },
      { atalho: 'Ponte', titulo: 'Ponte', descricao: 'Mesmos ritmos · tocada no vídeo a partir de 17:42', frases: [
        { nota: 'Ritmo 1', batida: 'Ritmo_1:' + R1, versos: [
          ['   D', ''],
          ['   A9/C#', ''],
          ['      Bm', ''],
          ['       G', '']
        ] },
        { nota: 'Ritmo 1', batida: 'Ritmo_1:' + R1, versos: [
          ['    D9/F#', ''],
          ['   A5(9)', ''],
          ['       Bm', ''],
          ['        G', '']
        ] }
      ] },
      { atalho: 'Refrão em Mi', titulo: 'Refrão final, em Mi', descricao: 'Modulação · tocado duas vezes', frases: refrao(EM_MI).concat([
        { nota: 'Final · baixo descendo até o Mi', batida: 'D5(9):' + R2 + ' A9/C#:' + R2 + ' A9/C:' + R2 + ' B5(9):' + R2 + ' E:↓', versos: [
          [' B5(9)', ''],
          ['( D5(9)  A9/C#  A9/C  B5(9) )      E', '']
        ] }
      ]) }
    ]
  });
})();

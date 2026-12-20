/*
 * Here Without You — 3 Doors Down
 *
 * Tablaturas, ritmos e batidas lidos da videoaula do Cifra Club:
 * https://www.youtube.com/watch?v=wtb9C2d8pXw
 *
 * Formato de "tab": colunas separadas por espaço, cada uma como
 *   acorde|notas|seta
 * As cordas são e B G D A E, da mais aguda para a mais grave.
 * "ritmo": um número por coluna, dizendo quantos passos (semicolcheias) ela
 * dura até a coluna seguinte; "andamento" é o número de tempos por minuto.
 * "batida": grupos "rótulo:setas", com _ no lugar de espaço no rótulo.
 *
 * O que é medida e o que é dedução:
 * [?] O andamento de 70 bpm não aparece no vídeo nem na cifra: é o da gravação original, e as durações todas dependem dele.
 * [?] Os ritmos foram medidos pelo acender dos números em uma passagem de cada parte, sempre a que acendeu por inteiro; outras passagens da mesma parte dão durações um pouco diferentes.
 * [?] O vídeo ensina a primeira parte em três pedaços e o refrão em três; a divisão em quatro partes aqui é a da cifra, e as tablaturas foram casadas com as páginas do vídeo pela sequência de cordas.
 * [?] As batidas não entraram: nas páginas que o programa marcou como batida aparece a letra da música em letra grande, e não setas.
 */
(function () {
  const TABS = {
    intro1: 'Am|A1 |D3 |G3 |B2 |G3 |D3 |B1 |G3 |D3 |B1 |G3 |B2 |G3 |D3 |E4 F5|E2 |A1h4 |D4 |A4 |E2',
    intro2: 'G|E4 |A6 |D6 |G5 |D6',
    p1: 'Am|A1 |D3 |G3 |B2 |G3 |D3 |B1 |G3 |D3 |B1 |G3 |B2 |G3 |D3',
    p2: 'G|E4 |D1 |G1 |B1 |G1 |D1 |B2 |G1 |D1 |B1 |G1 |B2h4',
    p4: 'G|E4 |A6 |D6 |A6 |G5 |D6',
    r1: 'C9|A4 |D3 |G1 |B4 |G1 |D3 |e1 |G1 |D3 |B4 |G1 |e2 |e1h2p1 |B4 |B2 G|B1,E4',
    r2: '|D1 |G1 |B1 |D1 |e4 |e2 |e1 |B4 Am|B2,G3,D3,A1 |D3 |G3 |B2 |G3 |D3 |B4 |G3 |D3 |B2 |G3 |D3 |B4',
    r3: '|G3 |D3 F5|E2 |A1h4 |D4 |A4 |E2 G|E4 |A6 |D6 |G5 |D6 |A6',
    final: 'F5|E2 |A1h4 |D4 |A4 |E2 G|E4 |A6 |D6 |G5 |D6 |A6 Am7(9)|e1,B1,G6,D6,A1',
    p3: 'Am|A1 |D3 |G3 |B2 |G3 |D3 |B1 |G3 |D3 |B1 |G3 |B2 |G3 |D3 |E4 F5|E2 |A1h4 |D4 |A4 |E2',
  };

  const RITMO = {
    intro1: '2 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 2:1 1 1 1',
    intro2: '2 1 2 2 2',
    p1: '2 1 1 1 1 1 1 1 1 1 1 1 1 1',
    p2: '2 2 1 2 1 1 1 1 1 1 2 4:2',
    p4: '3 1 1 1 1 2:1',
    r1: '2 1 1 1 1 1 1 1 1 1 1 1 3:1,2 1 1 1',
    r2: '1 1 2:1 2 2 2 2 2 3 1 1 1 1 1 1 1 1 1 1 1 1',
    r3: '1 1 2:1 1 1 1 1 3 1 2:1 1 1 1',
    final: '2:1 1 1 1 1 3 1 2:1 1 2 3 3',
    p3: '2 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 2:1 1 1 1',
  };

  (window.MUSICAS = window.MUSICAS || []).push({
    id: 'here-without-you',
    titulo: 'Here Without You',
    artista: '3 Doors Down',
    subtitulo: '3 Doors Down · violão · forma de Dó com capotraste na 1ª casa (soa em Ré bemol)',
    andamento: 70,
    trechos: [
      { atalho: 'Introdução', titulo: 'Introdução', descricao: 'Dedilhado em semicolcheias · polegar no baixo', frases: [
        { nota: 'Parte 1 de 2 · 4:49 no vídeo', tab: TABS.intro1, ritmo: RITMO.intro1, versos: [['   Am                            F5', '']] },
        { nota: 'Parte 2 de 2 · 7:16 no vídeo', tab: TABS.intro2, ritmo: RITMO.intro2, versos: [['   G', '']] },
      ] },
      { atalho: 'Primeira parte', titulo: 'Primeira parte', descricao: 'Quatro partes de tablatura, repetidas três vezes', frases: [
        { nota: 'Parte 1 de 4 · 7:54 no vídeo', tab: TABS.p1, ritmo: RITMO.p1, versos: [['           Am', '']] },
        { nota: 'Parte 2 de 4 · 9:53 no vídeo', tab: TABS.p2, ritmo: RITMO.p2, versos: [['     G                                 Am  F5  G', '']] },
        { nota: 'Parte 3 de 4 · igual à introdução', tab: TABS.p3, ritmo: RITMO.p3, versos: [] },
        { nota: 'Parte 4 de 4 · 10:33 no vídeo', tab: TABS.p4, ritmo: RITMO.p4, versos: [] },
        { nota: 'Parte 1 de 4', tab: TABS.p1, ritmo: RITMO.p1, versos: [['            Am', '']] },
        { nota: 'Parte 2 de 4', tab: TABS.p2, ritmo: RITMO.p2, versos: [['       G                                  Am  F5  G', '']] },
        { nota: 'Parte 3 de 4 · igual à introdução', tab: TABS.p3, ritmo: RITMO.p3, versos: [] },
        { nota: 'Parte 4 de 4', tab: TABS.p4, ritmo: RITMO.p4, versos: [] },
        { nota: 'Parte 1 de 4', tab: TABS.p1, ritmo: RITMO.p1, versos: [['Am                             G', '']] },
        { nota: 'Parte 2 de 4', tab: TABS.p2, ritmo: RITMO.p2, versos: [] },
        { nota: 'Parte 3 de 4 · igual à introdução', tab: TABS.p3, ritmo: RITMO.p3, versos: [['Am                                F5              G', '']] },
        { nota: 'Parte 4 de 4', tab: TABS.p4, ritmo: RITMO.p4, versos: [] },
      ] },
      { atalho: 'Refrão', titulo: 'Refrão', descricao: 'Três partes, repetidas duas vezes', frases: [
        { nota: 'Parte 1 de 3 · 15:08 no vídeo', tab: TABS.r1, ritmo: RITMO.r1, versos: [['C9', ''], ['G                                Am', '']] },
        { nota: 'Parte 2 de 3 · 18:01 no vídeo', tab: TABS.r2, ritmo: RITMO.r2, versos: [['                       F5', '']] },
        { nota: 'Parte 3 de 3 · 18:08 no vídeo', tab: TABS.r3, ritmo: RITMO.r3, versos: [['  G                C9', '']] },
        { nota: 'Parte 1 de 3 · segunda vez', tab: TABS.r1, ritmo: RITMO.r1, versos: [['                          G', '']] },
        { nota: 'Parte 2 de 3 · segunda vez', tab: TABS.r2, ritmo: RITMO.r2, versos: [['                                 Am', '']] },
        { nota: 'Parte 3 de 3 · segunda vez', tab: TABS.r3, ritmo: RITMO.r3, versos: [['       F5              G', '']] },
      ] },
      { atalho: 'Final', titulo: 'Final', descricao: 'Fecha no Am7(9)', frases: [
        { nota: 'Parte final · 23:45 no vídeo', tab: TABS.final, ritmo: RITMO.final, versos: [['   F5           G            Am7(9)', '']] },
      ] },
    ]
  });
})();

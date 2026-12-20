/*
 * All of Me (John Legend), na adaptação para violão da aula do Cifra Club.
 * O formato dos dados está explicado em ressuscita-me.js.
 *
 * A música é toda dedilhada, em três padrões que se repetem. Cada tablatura
 * abaixo é um ciclo do padrão, repetido quantas vezes a letra pede.
 */
(function () {
  /* Introdução, primeira e segunda parte: três toques nas cordas Ré e Sol. */
  const CICLO = [
    'E5|G4,D2 |G4,D2 |G4,D2',
    'C|G5,D2,A3 |G5,D2 |G5,D2',
    'G|G4,D0,E3 |G4,D0 |G4,D0',
    'D5|G2,D0 |G2,D0 |G2,D0'
  ].join(' ');

  /* Pré-refrão: polegar, indicador, médio, anelar, médio, indicador, médio. */
  const PRE = [
    'Am|A0 |D2 |G2 |B1 |G2 |D2 |G2 |A0 |D2 |G2 |B1 |G2 |D2 |G2',
    'G|E3 |D0 |G0 |B0 |G0 |D0 |G0',
    'D|D0 |G2 |B3 |e2 |B3 |G2 |B3'
  ].join(' ');

  /* Refrão e terceira parte: o mesmo padrão, mudando o baixo de cada acorde. */
  function padrao(acorde, baixo, meio, cima, sol, vezes) {
    const colunas = [baixo, meio, cima + ',' + sol, sol, meio, sol];
    const todas = [];
    for (let i = 0; i < (vezes || 1); i++) todas.push(...colunas);
    return todas.map((notas, i) => (i === 0 ? acorde : '') + '|' + notas).join(' ');
  }

  const G = (vezes) => padrao('G', 'E3', 'D0', 'B3', 'G0', vezes);
  const D = 'D|D0 |G2 |e2,B3 |B3 |G2 |B3';

  const SEQUENCIA_1 = [
    G(2),
    padrao('Em', 'E0', 'D2', 'B0', 'G0', 2),
    padrao('Am/C', 'A3', 'D2', 'B1', 'G2', 2),
    'C/D|D0 |G0 |e0,B1 |B1 |G0 |B1',
    D
  ].join(' ');

  const SEQUENCIA_2 = [
    padrao('Em', 'E0', 'D2', 'B0', 'G0'),
    padrao('C', 'A3', 'D2', 'B1', 'G0'),
    G(1),
    D
  ].join(' ');

  const TERCEIRA = [padrao('Am', 'A0', 'D2', 'B1', 'G2', 2), G(1), D].join(' ');

  /* Monta as frases de um trecho: a letra inteira e uma tablatura por repetição. */
  function frases(versos, tabs, rotulo) {
    return tabs.map((tab, i) => ({
      nota: rotulo(i + 1, tabs.length),
      tab: tab,
      versos: i === 0 ? versos : []
    }));
  }

  const ciclo = (i, n) => 'Ciclo ' + i + ' de ' + n;
  const vez = (i, n) => 'Vez ' + i + ' de ' + n;
  const repetir = (tab, n) => Array.from({ length: n }, () => tab);

  /* Formas da introdução e das partes: só as cordas Ré e Sol, com o baixo. */
  const FORMAS_DO_CICLO = { 'E5': 'xx24xx', 'C': 'x325xx', 'G': '3x04xx', 'D5': 'xx02xx' };

  const PRIMEIRA = [
    ["E5               C", ""],
    ["                    G", ""],
    ["               D5", ""],
    ["E5         C", ""],
    [" G             D5            E5", ""],
    ["             C                     G", ""],
    ["             D5              E5", ""],
    ["         C", ""],
    ["        G", ""],
    ["    D5", ""]
  ];

  const SEGUNDA = [
    ["E5           C                       G", ""],
    ["                   D5", ""],
    ["                  E5", ""],
    ["              C           G", ""],
    ["      D5                  E5", ""],
    ["           C                   G", ""],
    ["              D5", ""],
    ["                E5", ""],
    ["              C", ""],
    ["      G           D5", ""]
  ];

  const PRE_REFRAO = [
    ["Am                  G", ""],
    ["    D              Am", ""],
    ["                 G              D", ""]
  ];

  const TERCEIRA_PARTE = [
    ["                Am", ""],
    ["              G", ""],
    ["       D            Am", ""],
    ["           G                 D", ""]
  ];

  function refrao(ultimoVerso) {
    return [
      ["       G", ""],
      ["      Em", ""],
      ["           Am/C", ""],
      ["          C/D          D", ""],
      ["          G", ""],
      ["             Em", ""],
      ["          Am/C", ""],
      ["       C/D            D", ""],
      ["                  Em  C     G  D", ""],
      ["                Em  C     G   D", ultimoVerso]
    ];
  }

  const REFRAO_FINAL = refrao("").concat([
    ["           Em  C     G  D", ""],
    ["                Em  C     G   D", ""]
  ]);

  const sequencias = (i, n) => (i <= 2 ? 'Sequência 1 · vez ' + i + ' de 2' : 'Sequência 2 · vez ' + (i - 2) + ' de ' + (n - 2));

  (window.MUSICAS = window.MUSICAS || []).push({
    id: 'all-of-me',
    titulo: 'All of Me',
    artista: 'John Legend',
    subtitulo: 'John Legend · violão · tom de Lá bemol, com formas de Sol',
    capotraste: '1ª casa',
    // Formas mostradas no vídeo para o refrão e a terceira parte.
    acordes: { 'G': '3x003x' },
    trechos: [
      { atalho: 'Introdução', titulo: 'Introdução', descricao: 'Polegar nas cordas Mi e Lá · indicador e médio nas cordas Ré e Sol',
        acordes: FORMAS_DO_CICLO,
        frases: frases([["E5 C G D5", ""], ["E5 C G D5", ""]], repetir(CICLO, 2), ciclo) },
      { atalho: 'Primeira parte', titulo: 'Primeira parte', descricao: 'Mesmo dedilhado da introdução, até chegar ao pré-refrão',
        acordes: FORMAS_DO_CICLO,
        frases: frases(PRIMEIRA, repetir(CICLO, 4), ciclo) },
      { atalho: 'Pré-refrão', titulo: 'Pré-refrão', descricao: 'Lá menor duas vezes, Sol e Ré uma vez cada',
        acordes: { 'G': '3x000x' },
        frases: frases(PRE_REFRAO, repetir(PRE, 2), vez) },
      { atalho: 'Refrão', titulo: 'Refrão', descricao: 'Polegar e indicador juntos, como se segurasse uma palheta',
        frases: frases(refrao(""), [SEQUENCIA_1, SEQUENCIA_1, SEQUENCIA_2, SEQUENCIA_2], sequencias) },
      { atalho: 'Segunda parte', titulo: 'Segunda parte', descricao: 'Igual à primeira parte',
        acordes: FORMAS_DO_CICLO,
        frases: frases(SEGUNDA, repetir(CICLO, 4), ciclo) },
      { atalho: 'Pré-refrão 2', titulo: 'Pré-refrão', descricao: 'Igual ao primeiro pré-refrão',
        acordes: { 'G': '3x000x' },
        frases: frases(PRE_REFRAO, repetir(PRE, 2), vez) },
      { atalho: 'Refrão 2', titulo: 'Refrão', descricao: 'Igual ao primeiro refrão',
        frases: frases(refrao(""), [SEQUENCIA_1, SEQUENCIA_1, SEQUENCIA_2, SEQUENCIA_2], sequencias) },
      { atalho: 'Terceira parte', titulo: 'Terceira parte', descricao: 'Dedilhado do refrão, com os acordes em outra ordem',
        frases: frases(TERCEIRA_PARTE, repetir(TERCEIRA, 2), vez) },
      { atalho: 'Refrão final', titulo: 'Refrão final', descricao: 'A sequência 2 se repete até o fim',
        frases: frases(REFRAO_FINAL, [SEQUENCIA_1, SEQUENCIA_1].concat(repetir(SEQUENCIA_2, 4)), sequencias) }
    ]
  });
})();

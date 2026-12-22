/*
 * Exercício "O mar estava sereno", de uma aula de canto particular (19/11/2026) — versão para teclado.
 *
 * A frase vai subindo de tom. Cada repetição é a frase cantada duas vezes — a
 * primeira sobe da tônica até a oitava, a segunda volta à tônica — e a tônica
 * sobe um semitom de uma repetição para a seguinte, de Sol#2 a Ré#3.
 *
 * As alturas saíram do áudio da aula, medidas com pYIN sobre o lado da voz e
 * alinhadas entre as 16 repetições bem formadas. A leitura completa, com os
 * números e o que ficou em dúvida, está no second-brain, em
 * projects/cifra-horizontal/exercicio-o-mar-sereno/analise.md.
 *
 * [?] O que aqui é editorial, e não o que foi cantado:
 * - A escala. A afinação da gravação é solta demais para decidir sozinha: o
 *   erro médio contra uma grade cromática é 0,18 semitom, e o acaso daria
 *   0,25. A leitura menor é a que o aluno confirmou de ouvido — terça, sexta e
 *   sétima menores.
 * - A sequência de tons. Na aula ninguém toca nada: o tom sobe de ouvido, com
 *   tons repetidos, saltos de um tom e meio e duas descidas, de Sol#2 a Ré#3
 *   em 19 repetições. Aqui ela foi regularizada para um semitom por repetição,
 *   em oito repetições, que é o que serve para estudar. A sequência medida
 *   está na análise.
 * - O compasso e o andamento. A fala não é métrica; 4/4 a 80 bpm, com a sílaba
 *   curta valendo uma colcheia, é a média das repetições arredondada. Cada
 *   frase ocupa três compassos, e cada repetição, seis.
 * - A segunda frase varia bem mais entre as repetições do que a primeira. O
 *   desenho que desce é claro; as notas são a mediana, não um degrau firme.
 */

/*
 * Dentro do compasso, cada nota se escreve como  passo:notas:duração
 *   passo     em que passo do compasso ela começa
 *   notas     uma nota, ou várias juntas separadas por +
 *   duração   quantos passos ela soa
 * O comentário de cada linha é repetição.compasso: 3.2 é o segundo compasso da
 * terceira repetição.
 *
 * A mão direita toca o desenho que se canta; a esquerda, o acorde da tônica no
 * começo de cada uma das duas frases, só para dar o tom. [?] A divisão é
 * editorial: na aula não há instrumento nenhum.
 */
(window.TECLADOS = window.TECLADOS || []).push({
  id: 'o-mar-sereno',
  titulo: 'O mar estava sereno',
  artista: 'Exercício de canto',
  tom: 'Sol#2 subindo até Ré#3, um semitom por repetição',
  armadura: 0, // o exercício passa por vários tons; cada nota leva o próprio acidente
  bpm: 80,
  temposPorCompasso: 4,
  passosPorTempo: 2, // um passo é uma colcheia
  maos: {
    direita: [
      /*  1.1 */ '0:G#2:1 1:G#2:2 3:A#2:1 4:B2:1 5:A#2:1 6:G#2:1 7:D#3:3',
      /*  1.2 */ '2:D#3:2 4:D#3:1 5:E3:2 7:F#3:1',
      /*  1.3 */ '0:F#3:1 1:G#3:1 2:F#3:1 3:E3:1 4:D#3:3',
      /*  1.4 */ '0:D#3:1 1:C#3:2 3:D#3:1 4:D#3:1 5:C#3:1 6:B2:1 7:A#2:3',
      /*  1.5 */ '2:B2:2 4:B2:1 5:A#2:2 7:B2:1',
      /*  1.6 */ '0:C#3:1 1:C#3:1 2:B2:1 3:B2:1 4:G#2:3',
      /*  2.1 */ '0:A2:1 1:A2:2 3:B2:1 4:C3:1 5:B2:1 6:A2:1 7:E3:3',
      /*  2.2 */ '2:E3:2 4:E3:1 5:F3:2 7:G3:1',
      /*  2.3 */ '0:G3:1 1:A3:1 2:G3:1 3:F3:1 4:E3:3',
      /*  2.4 */ '0:E3:1 1:D3:2 3:E3:1 4:E3:1 5:D3:1 6:C3:1 7:B2:3',
      /*  2.5 */ '2:C3:2 4:C3:1 5:B2:2 7:C3:1',
      /*  2.6 */ '0:D3:1 1:D3:1 2:C3:1 3:C3:1 4:A2:3',
      /*  3.1 */ '0:A#2:1 1:A#2:2 3:C3:1 4:C#3:1 5:C3:1 6:A#2:1 7:F3:3',
      /*  3.2 */ '2:F3:2 4:F3:1 5:F#3:2 7:G#3:1',
      /*  3.3 */ '0:G#3:1 1:A#3:1 2:G#3:1 3:F#3:1 4:F3:3',
      /*  3.4 */ '0:F3:1 1:D#3:2 3:F3:1 4:F3:1 5:D#3:1 6:C#3:1 7:C3:3',
      /*  3.5 */ '2:C#3:2 4:C#3:1 5:C3:2 7:C#3:1',
      /*  3.6 */ '0:D#3:1 1:D#3:1 2:C#3:1 3:C#3:1 4:A#2:3',
      /*  4.1 */ '0:B2:1 1:B2:2 3:C#3:1 4:D3:1 5:C#3:1 6:B2:1 7:F#3:3',
      /*  4.2 */ '2:F#3:2 4:F#3:1 5:G3:2 7:A3:1',
      /*  4.3 */ '0:A3:1 1:B3:1 2:A3:1 3:G3:1 4:F#3:3',
      /*  4.4 */ '0:F#3:1 1:E3:2 3:F#3:1 4:F#3:1 5:E3:1 6:D3:1 7:C#3:3',
      /*  4.5 */ '2:D3:2 4:D3:1 5:C#3:2 7:D3:1',
      /*  4.6 */ '0:E3:1 1:E3:1 2:D3:1 3:D3:1 4:B2:3',
      /*  5.1 */ '0:C3:1 1:C3:2 3:D3:1 4:D#3:1 5:D3:1 6:C3:1 7:G3:3',
      /*  5.2 */ '2:G3:2 4:G3:1 5:G#3:2 7:A#3:1',
      /*  5.3 */ '0:A#3:1 1:C4:1 2:A#3:1 3:G#3:1 4:G3:3',
      /*  5.4 */ '0:G3:1 1:F3:2 3:G3:1 4:G3:1 5:F3:1 6:D#3:1 7:D3:3',
      /*  5.5 */ '2:D#3:2 4:D#3:1 5:D3:2 7:D#3:1',
      /*  5.6 */ '0:F3:1 1:F3:1 2:D#3:1 3:D#3:1 4:C3:3',
      /*  6.1 */ '0:C#3:1 1:C#3:2 3:D#3:1 4:E3:1 5:D#3:1 6:C#3:1 7:G#3:3',
      /*  6.2 */ '2:G#3:2 4:G#3:1 5:A3:2 7:B3:1',
      /*  6.3 */ '0:B3:1 1:C#4:1 2:B3:1 3:A3:1 4:G#3:3',
      /*  6.4 */ '0:G#3:1 1:F#3:2 3:G#3:1 4:G#3:1 5:F#3:1 6:E3:1 7:D#3:3',
      /*  6.5 */ '2:E3:2 4:E3:1 5:D#3:2 7:E3:1',
      /*  6.6 */ '0:F#3:1 1:F#3:1 2:E3:1 3:E3:1 4:C#3:3',
      /*  7.1 */ '0:D3:1 1:D3:2 3:E3:1 4:F3:1 5:E3:1 6:D3:1 7:A3:3',
      /*  7.2 */ '2:A3:2 4:A3:1 5:A#3:2 7:C4:1',
      /*  7.3 */ '0:C4:1 1:D4:1 2:C4:1 3:A#3:1 4:A3:3',
      /*  7.4 */ '0:A3:1 1:G3:2 3:A3:1 4:A3:1 5:G3:1 6:F3:1 7:E3:3',
      /*  7.5 */ '2:F3:2 4:F3:1 5:E3:2 7:F3:1',
      /*  7.6 */ '0:G3:1 1:G3:1 2:F3:1 3:F3:1 4:D3:3',
      /*  8.1 */ '0:D#3:1 1:D#3:2 3:F3:1 4:F#3:1 5:F3:1 6:D#3:1 7:A#3:3',
      /*  8.2 */ '2:A#3:2 4:A#3:1 5:B3:2 7:C#4:1',
      /*  8.3 */ '0:C#4:1 1:D#4:1 2:C#4:1 3:B3:1 4:A#3:3',
      /*  8.4 */ '0:A#3:1 1:G#3:2 3:A#3:1 4:A#3:1 5:G#3:1 6:F#3:1 7:F3:3',
      /*  8.5 */ '2:F#3:2 4:F#3:1 5:F3:2 7:F#3:1',
      /*  8.6 */ '0:G#3:1 1:G#3:1 2:F#3:1 3:F#3:1 4:D#3:3'
    ],
    esquerda: [
      /*  1.1 */ '0:G#2+B2+D#3:4',
      /*  1.2 */ '',
      /*  1.3 */ '',
      /*  1.4 */ '0:G#2+B2+D#3:4',
      /*  1.5 */ '',
      /*  1.6 */ '',
      /*  2.1 */ '0:A2+C3+E3:4',
      /*  2.2 */ '',
      /*  2.3 */ '',
      /*  2.4 */ '0:A2+C3+E3:4',
      /*  2.5 */ '',
      /*  2.6 */ '',
      /*  3.1 */ '0:A#2+C#3+F3:4',
      /*  3.2 */ '',
      /*  3.3 */ '',
      /*  3.4 */ '0:A#2+C#3+F3:4',
      /*  3.5 */ '',
      /*  3.6 */ '',
      /*  4.1 */ '0:B2+D3+F#3:4',
      /*  4.2 */ '',
      /*  4.3 */ '',
      /*  4.4 */ '0:B2+D3+F#3:4',
      /*  4.5 */ '',
      /*  4.6 */ '',
      /*  5.1 */ '0:C3+D#3+G3:4',
      /*  5.2 */ '',
      /*  5.3 */ '',
      /*  5.4 */ '0:C3+D#3+G3:4',
      /*  5.5 */ '',
      /*  5.6 */ '',
      /*  6.1 */ '0:C#3+E3+G#3:4',
      /*  6.2 */ '',
      /*  6.3 */ '',
      /*  6.4 */ '0:C#3+E3+G#3:4',
      /*  6.5 */ '',
      /*  6.6 */ '',
      /*  7.1 */ '0:D3+F3+A3:4',
      /*  7.2 */ '',
      /*  7.3 */ '',
      /*  7.4 */ '0:D3+F3+A3:4',
      /*  7.5 */ '',
      /*  7.6 */ '',
      /*  8.1 */ '0:D#3+F#3+A#3:4',
      /*  8.2 */ '',
      /*  8.3 */ '',
      /*  8.4 */ '0:D#3+F#3+A#3:4',
      /*  8.5 */ '',
      /*  8.6 */ ''
    ]
  }
});

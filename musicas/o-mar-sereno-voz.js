/*
 * Exercício "O mar estava sereno", de uma aula de canto particular (19/11/2026) — versão para voz.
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
 * "notas": textos com notas separadas por espaço, cada uma como
 *   início:duração:nota[:sílaba], com início e duração em segundos e a nota em
 *   número MIDI (60 é o Dó central). Cada texto é uma repetição, e cada
 *   repetição ocupa seis compassos de musicas/o-mar-sereno-teclado.js.
 *
 * O acompanhamento é a versão de teclado do mesmo exercício, que toca o acorde
 * da tônica e o desenho junto com quem canta. Os dois arquivos saíram da mesma
 * grade: o compasso 1 começa em 0 s, um passo é 0.375 s e não há
 * transposição.
 */
(window.VOZES = window.VOZES || []).push({
  id: 'o-mar-sereno',
  titulo: 'O mar estava sereno',
  artista: 'Exercício de canto',
  tom: 'Sol#2 subindo até Ré#3, um semitom por repetição',
  // Render do OpenUtau (voz Umidaji, fonemizador DIFFS PT) feito a partir de
  // projects/cifra-horizontal/spike-voz-cantada/o-mar-sereno.mid do second-brain.
  // É a primeira voz do site que canta frase, e não uma sílaba repetida; três das
  // oito sílabas precisaram que o fonema fosse escrito à mão, porque a sílaba
  // solta perde o contexto da palavra: "re" e "se" de "sereno" e o "mar".
  // O guia instalar-openutau.md conta o que foi ouvido e o que só foi escolhido.
  // Medido: o áudio começa em 0,000 s, onde está a primeira nota, e dura 143,7 s
  // contra os 143,6 s da melodia — então não há deslocamento a declarar.
  // O arquivo fica só nesta máquina: a licença da voz não permite redistribuí-la.
  // Sem ele a opção some e a guia suave continua valendo.
  audio: 'o-mar-sereno-voz.wav',
  audioRotulo: 'Voz cantada',
  acompanhamento: { teclado: { inicio: 0, passo: 0.375, transpor: 0 } },
  notas: [
      /*  1 */ '0.000:0.375:44:o 0.375:0.750:44:mar 1.125:0.375:46:es 1.500:0.375:47:ta 1.875:0.375:46:va 2.250:0.375:44:se 2.625:1.125:51:re 3.750:0.750:51:no 4.500:0.375:51:se 4.875:0.750:52:re 5.625:0.375:54:no 6.000:0.375:54:es 6.375:0.375:56:ta 6.750:0.375:54:va 7.125:0.375:52:o 7.500:1.125:51:mar 9.000:0.375:51:o 9.375:0.750:49:mar 10.125:0.375:51:es 10.500:0.375:51:ta 10.875:0.375:49:va 11.250:0.375:47:se 11.625:1.125:46:re 12.750:0.750:47:no 13.500:0.375:47:se 13.875:0.750:46:re 14.625:0.375:47:no 15.000:0.375:49:es 15.375:0.375:49:ta 15.750:0.375:47:va 16.125:0.375:47:o 16.500:1.125:44:mar',
      /*  2 */ '18.000:0.375:45:o 18.375:0.750:45:mar 19.125:0.375:47:es 19.500:0.375:48:ta 19.875:0.375:47:va 20.250:0.375:45:se 20.625:1.125:52:re 21.750:0.750:52:no 22.500:0.375:52:se 22.875:0.750:53:re 23.625:0.375:55:no 24.000:0.375:55:es 24.375:0.375:57:ta 24.750:0.375:55:va 25.125:0.375:53:o 25.500:1.125:52:mar 27.000:0.375:52:o 27.375:0.750:50:mar 28.125:0.375:52:es 28.500:0.375:52:ta 28.875:0.375:50:va 29.250:0.375:48:se 29.625:1.125:47:re 30.750:0.750:48:no 31.500:0.375:48:se 31.875:0.750:47:re 32.625:0.375:48:no 33.000:0.375:50:es 33.375:0.375:50:ta 33.750:0.375:48:va 34.125:0.375:48:o 34.500:1.125:45:mar',
      /*  3 */ '36.000:0.375:46:o 36.375:0.750:46:mar 37.125:0.375:48:es 37.500:0.375:49:ta 37.875:0.375:48:va 38.250:0.375:46:se 38.625:1.125:53:re 39.750:0.750:53:no 40.500:0.375:53:se 40.875:0.750:54:re 41.625:0.375:56:no 42.000:0.375:56:es 42.375:0.375:58:ta 42.750:0.375:56:va 43.125:0.375:54:o 43.500:1.125:53:mar 45.000:0.375:53:o 45.375:0.750:51:mar 46.125:0.375:53:es 46.500:0.375:53:ta 46.875:0.375:51:va 47.250:0.375:49:se 47.625:1.125:48:re 48.750:0.750:49:no 49.500:0.375:49:se 49.875:0.750:48:re 50.625:0.375:49:no 51.000:0.375:51:es 51.375:0.375:51:ta 51.750:0.375:49:va 52.125:0.375:49:o 52.500:1.125:46:mar',
      /*  4 */ '54.000:0.375:47:o 54.375:0.750:47:mar 55.125:0.375:49:es 55.500:0.375:50:ta 55.875:0.375:49:va 56.250:0.375:47:se 56.625:1.125:54:re 57.750:0.750:54:no 58.500:0.375:54:se 58.875:0.750:55:re 59.625:0.375:57:no 60.000:0.375:57:es 60.375:0.375:59:ta 60.750:0.375:57:va 61.125:0.375:55:o 61.500:1.125:54:mar 63.000:0.375:54:o 63.375:0.750:52:mar 64.125:0.375:54:es 64.500:0.375:54:ta 64.875:0.375:52:va 65.250:0.375:50:se 65.625:1.125:49:re 66.750:0.750:50:no 67.500:0.375:50:se 67.875:0.750:49:re 68.625:0.375:50:no 69.000:0.375:52:es 69.375:0.375:52:ta 69.750:0.375:50:va 70.125:0.375:50:o 70.500:1.125:47:mar',
      /*  5 */ '72.000:0.375:48:o 72.375:0.750:48:mar 73.125:0.375:50:es 73.500:0.375:51:ta 73.875:0.375:50:va 74.250:0.375:48:se 74.625:1.125:55:re 75.750:0.750:55:no 76.500:0.375:55:se 76.875:0.750:56:re 77.625:0.375:58:no 78.000:0.375:58:es 78.375:0.375:60:ta 78.750:0.375:58:va 79.125:0.375:56:o 79.500:1.125:55:mar 81.000:0.375:55:o 81.375:0.750:53:mar 82.125:0.375:55:es 82.500:0.375:55:ta 82.875:0.375:53:va 83.250:0.375:51:se 83.625:1.125:50:re 84.750:0.750:51:no 85.500:0.375:51:se 85.875:0.750:50:re 86.625:0.375:51:no 87.000:0.375:53:es 87.375:0.375:53:ta 87.750:0.375:51:va 88.125:0.375:51:o 88.500:1.125:48:mar',
      /*  6 */ '90.000:0.375:49:o 90.375:0.750:49:mar 91.125:0.375:51:es 91.500:0.375:52:ta 91.875:0.375:51:va 92.250:0.375:49:se 92.625:1.125:56:re 93.750:0.750:56:no 94.500:0.375:56:se 94.875:0.750:57:re 95.625:0.375:59:no 96.000:0.375:59:es 96.375:0.375:61:ta 96.750:0.375:59:va 97.125:0.375:57:o 97.500:1.125:56:mar 99.000:0.375:56:o 99.375:0.750:54:mar 100.125:0.375:56:es 100.500:0.375:56:ta 100.875:0.375:54:va 101.250:0.375:52:se 101.625:1.125:51:re 102.750:0.750:52:no 103.500:0.375:52:se 103.875:0.750:51:re 104.625:0.375:52:no 105.000:0.375:54:es 105.375:0.375:54:ta 105.750:0.375:52:va 106.125:0.375:52:o 106.500:1.125:49:mar',
      /*  7 */ '108.000:0.375:50:o 108.375:0.750:50:mar 109.125:0.375:52:es 109.500:0.375:53:ta 109.875:0.375:52:va 110.250:0.375:50:se 110.625:1.125:57:re 111.750:0.750:57:no 112.500:0.375:57:se 112.875:0.750:58:re 113.625:0.375:60:no 114.000:0.375:60:es 114.375:0.375:62:ta 114.750:0.375:60:va 115.125:0.375:58:o 115.500:1.125:57:mar 117.000:0.375:57:o 117.375:0.750:55:mar 118.125:0.375:57:es 118.500:0.375:57:ta 118.875:0.375:55:va 119.250:0.375:53:se 119.625:1.125:52:re 120.750:0.750:53:no 121.500:0.375:53:se 121.875:0.750:52:re 122.625:0.375:53:no 123.000:0.375:55:es 123.375:0.375:55:ta 123.750:0.375:53:va 124.125:0.375:53:o 124.500:1.125:50:mar',
      /*  8 */ '126.000:0.375:51:o 126.375:0.750:51:mar 127.125:0.375:53:es 127.500:0.375:54:ta 127.875:0.375:53:va 128.250:0.375:51:se 128.625:1.125:58:re 129.750:0.750:58:no 130.500:0.375:58:se 130.875:0.750:59:re 131.625:0.375:61:no 132.000:0.375:61:es 132.375:0.375:63:ta 132.750:0.375:61:va 133.125:0.375:59:o 133.500:1.125:58:mar 135.000:0.375:58:o 135.375:0.750:56:mar 136.125:0.375:58:es 136.500:0.375:58:ta 136.875:0.375:56:va 137.250:0.375:54:se 137.625:1.125:53:re 138.750:0.750:54:no 139.500:0.375:54:se 139.875:0.750:53:re 140.625:0.375:54:no 141.000:0.375:56:es 141.375:0.375:56:ta 141.750:0.375:54:va 142.125:0.375:54:o 142.500:1.125:51:mar'
  ].join(' ')
});

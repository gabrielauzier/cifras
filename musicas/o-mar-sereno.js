/*
 * Exercício "O mar estava sereno", de uma aula de canto particular (19/11/2026).
 *
 * É um exercício, não uma música: existe nas telas de voz e de teclado, em
 * musicas/o-mar-sereno-voz.js e musicas/o-mar-sereno-teclado.js. A entrada
 * aqui serve para o site saber que ele existe e mostrar os botões na lista;
 * "trechos" fica vazio porque não há versão de violão.
 *
 * A pasta projects/cifra-horizontal/exercicio-o-mar-sereno do second-brain traz
 * a leitura do áudio da aula e o que ficou incerto.
 */
(function () {
  (window.MUSICAS = window.MUSICAS || []).push({
    id: 'o-mar-sereno',
    titulo: 'O mar estava sereno',
    artista: 'Exercício de canto',
    subtitulo: 'Exercício de canto · aula de 19/11/2026 · a frase sobe um semitom a cada repetição · nas telas de voz e de teclado',
    trechos: []
  });
}());

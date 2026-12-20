/*
 * Exporta a versão para teclado de uma música em MusicXML, com os dedos sugeridos.
 *
 * Uso, a partir da raiz do repositório:
 *   node ferramentas/exportar-musicxml.js all-of-me
 *
 * O arquivo sai em partituras/<id>.musicxml e abre em editores como o MuseScore.
 */
const fs = require('fs');
const path = require('path');

const raiz = path.join(__dirname, '..');
const id = process.argv[2];
if (!id) {
  console.error('Informe o id da música, por exemplo: node ferramentas/exportar-musicxml.js all-of-me');
  process.exit(1);
}

// Os arquivos do site se registram em "window"; aqui ela é simulada.
global.window = globalThis;
const dados = path.join(raiz, 'musicas', id + '-teclado.js');
if (!fs.existsSync(dados)) {
  console.error('Não achei ' + path.relative(raiz, dados) + '.');
  process.exit(1);
}
require(dados);
const Dedilhado = require(path.join(raiz, 'dedilhado.js'));
const Notacao = require(path.join(raiz, 'notacao.js'));

const musica = (globalThis.TECLADOS || []).find((m) => m.id === id);
const notas = Dedilhado.calcular(Notacao.lerNotas(musica));
const xml = Notacao.paraMusicXML(musica, notas);

const pasta = path.join(raiz, 'partituras');
fs.mkdirSync(pasta, { recursive: true });
const saida = path.join(pasta, id + '.musicxml');
fs.writeFileSync(saida, xml, 'utf8');

const convertida = Notacao.converter(musica, notas);
const figuras = convertida.compassos.reduce((n, c) => n + c.direita.length + c.esquerda.length, 0);
console.log(path.relative(raiz, saida) + ': ' + convertida.compassos.length + ' compassos, '
  + notas.length + ' notas, ' + figuras + ' figuras (com pausas e ligaduras)');

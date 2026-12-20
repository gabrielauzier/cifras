/*
 * Conversão do formato de teclado do site para notação musical.
 *
 * O site guarda cada nota como "passo:notas:duração" (ver musicas/all-of-me-teclado.js).
 * Uma partitura precisa de mais do que isso:
 * - cada duração vira uma ou mais figuras (semínima, colcheia pontuada...);
 * - uma nota que atravessa a barra de compasso é partida e unida por ligadura;
 * - os silêncios, que o site não anota, viram pausas.
 *
 * Notacao.converter(musica) devolve os compassos prontos, e Notacao.paraMusicXML(musica)
 * devolve o texto de um arquivo MusicXML, que editores de partitura abrem.
 *
 * Limites: uma voz por mão (nenhuma nota pode começar enquanto outra da mesma
 * mão ainda soa) e ritmos que caibam na grade de passos. Tercinas não cabem.
 */
(function (raiz) {
  'use strict';

  const NOMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const MAOS = ['direita', 'esquerda'];

  // Figuras, da mais longa para a mais curta, medidas em semínimas.
  const FIGURAS = [
    { tipo: 'whole', seminimas: 4, pontos: 0 },
    { tipo: 'half', seminimas: 3, pontos: 1 },
    { tipo: 'half', seminimas: 2, pontos: 0 },
    { tipo: 'quarter', seminimas: 1.5, pontos: 1 },
    { tipo: 'quarter', seminimas: 1, pontos: 0 },
    { tipo: 'eighth', seminimas: 0.75, pontos: 1 },
    { tipo: 'eighth', seminimas: 0.5, pontos: 0 },
    { tipo: '16th', seminimas: 0.25, pontos: 0 }
  ];

  function midiDe(nome) {
    const partes = /^([A-G]#?)(-?\d)$/.exec(nome);
    if (!partes) throw new Error('Nota inválida: ' + nome);
    return (parseInt(partes[2], 10) + 1) * 12 + NOMES.indexOf(partes[1]);
  }

  /* Lê os textos de cada mão e devolve as notas com início absoluto, em passos. */
  function lerNotas(musica) {
    const porCompasso = musica.temposPorCompasso * musica.passosPorTempo;
    const notas = [];
    MAOS.forEach((mao) => {
      (musica.maos[mao] || []).forEach((texto, compasso) => {
        texto.split(' ').filter(Boolean).forEach((evento) => {
          const [inicio, nomes, duracao] = evento.split(':');
          nomes.split('+').forEach((nome) => {
            notas.push({ midi: midiDe(nome), mao, ini: compasso * porCompasso + parseInt(inicio, 10), dur: parseInt(duracao, 10) });
          });
        });
      });
    });
    return notas.sort((a, b) => a.ini - b.ini || a.midi - b.midi);
  }

  /*
   * Parte um trecho de um compasso em figuras que se leem bem.
   * p é o passo dentro do compasso onde o trecho começa, e resta é quanto dura.
   * A regra geral é não esconder os tempos: uma figura de um tempo ou mais começa
   * num tempo, e figuras menores não passam do tempo em que estão.
   */
  function figurasPara(p, resta, passosPorTempo, porCompasso, pausa) {
    const b = passosPorTempo;
    const meio = porCompasso / 2;
    const pedacos = [];
    while (resta > 0) {
      let escolhida = null;
      for (const figura of FIGURAS) {
        const f = figura.seminimas * b;
        if (!Number.isInteger(f) || f > resta) continue;
        if (pausa && figura.pontos) continue; // pausas sem ponto são mais fáceis de ler
        const noTempo = p % b === 0;
        const cruzaOMeio = p < meio && p + f > meio;
        let cabe;
        if (f >= b) {
          // Só começam fora do tempo as semínimas sincopadas, entre duas colcheias.
          const sincopa = !pausa && f === b && b % 2 === 0 && p % b === b / 2 && !cruzaOMeio;
          cabe = noTempo || sincopa;
          // Cruzar o meio do compasso só é claro em figuras longas que começam cedo.
          if (cabe && cruzaOMeio) {
            cabe = (f === 4 * b && p === 0) || (f === 3 * b && p <= b) || (f === 2 * b && p === b && !pausa);
          }
        } else {
          const base = figura.pontos ? (f * 2) / 3 : f;
          cabe = Math.floor(p / b) === Math.floor((p + f - 1) / b) && p % base === 0;
        }
        if (cabe) { escolhida = { tipo: figura.tipo, pontos: figura.pontos, dur: f }; break; }
      }
      if (!escolhida) throw new Error('Duração fora da grade: ' + resta + ' passos no passo ' + p);
      pedacos.push(escolhida);
      p += escolhida.dur;
      resta -= escolhida.dur;
    }
    return pedacos;
  }

  /*
   * Devolve { passosPorTempo, temposPorCompasso, compassos }, onde cada compasso
   * tem uma lista por mão. Cada item da lista é uma figura:
   *   { inicio, dur, tipo, pontos, notas: [{ midi, dedo }], ligaDe, ligaPara, compassoInteiro }
   * "notas" vazia é pausa. ligaDe e ligaPara dizem se a figura continua a anterior
   * ou segue na próxima. As notas podem trazer "dedo", calculado antes por Dedilhado.
   */
  function converter(musica, notasProntas) {
    const b = musica.passosPorTempo;
    const porCompasso = musica.temposPorCompasso * b;
    const total = Math.max(...MAOS.map((m) => (musica.maos[m] || []).length));
    const notas = notasProntas || lerNotas(musica);
    const compassos = Array.from({ length: total }, () => ({ direita: [], esquerda: [] }));

    MAOS.forEach((mao) => {
      // Junta as notas que começam juntas num evento só (um acorde).
      const eventos = [];
      notas.filter((n) => n.mao === mao).forEach((n) => {
        const ultimo = eventos[eventos.length - 1];
        if (ultimo && ultimo.ini === n.ini && ultimo.dur === n.dur) ultimo.notas.push(n);
        else eventos.push({ ini: n.ini, dur: n.dur, notas: [n] });
      });
      eventos.forEach((e, i) => {
        const proximo = eventos[i + 1];
        if (proximo && e.ini + e.dur > proximo.ini) {
          throw new Error('Notas sobrepostas na mão ' + mao + ', no passo ' + proximo.ini + ': o formato aceita uma voz por mão.');
        }
      });

      // Trechos de som e de silêncio, em sequência, até o fim da música.
      const trechos = [];
      let cursor = 0;
      eventos.forEach((e) => {
        if (e.ini > cursor) trechos.push({ ini: cursor, dur: e.ini - cursor, notas: [] });
        trechos.push(e);
        cursor = e.ini + e.dur;
      });
      const fim = total * porCompasso;
      if (cursor < fim) trechos.push({ ini: cursor, dur: fim - cursor, notas: [] });

      trechos.forEach((trecho) => {
        const pausa = trecho.notas.length === 0;
        const figuras = [];
        let p = trecho.ini;
        const ultimoPasso = Math.min(trecho.ini + trecho.dur, fim);
        while (p < ultimoPasso) {
          const compasso = Math.floor(p / porCompasso);
          const noCompasso = p - compasso * porCompasso;
          const ate = Math.min(ultimoPasso, (compasso + 1) * porCompasso);
          if (pausa && noCompasso === 0 && ate - p === porCompasso) {
            figuras.push({ compasso, inicio: 0, dur: porCompasso, tipo: 'whole', pontos: 0, compassoInteiro: true });
          } else {
            let inicio = noCompasso;
            figurasPara(noCompasso, ate - p, b, porCompasso, pausa).forEach((f) => {
              figuras.push({ compasso, inicio, dur: f.dur, tipo: f.tipo, pontos: f.pontos, compassoInteiro: false });
              inicio += f.dur;
            });
          }
          p = ate;
        }
        figuras.forEach((f, i) => {
          compassos[f.compasso][mao].push({
            inicio: f.inicio,
            dur: f.dur,
            tipo: f.tipo,
            pontos: f.pontos,
            compassoInteiro: f.compassoInteiro,
            // O dedo só aparece na primeira figura de uma nota ligada.
            notas: trecho.notas.map((n) => ({ midi: n.midi, dedo: i === 0 ? n.dedo : undefined })),
            ligaDe: !pausa && i > 0,
            ligaPara: !pausa && i < figuras.length - 1
          });
        });
      });
    });

    return { passosPorTempo: b, temposPorCompasso: musica.temposPorCompasso, compassos };
  }

  /* ---------- MusicXML ---------- */

  const escapar = (texto) => String(texto).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // Com armadura de bemóis, as teclas pretas são escritas como bemol da nota de cima.
  function altura(midi, armadura) {
    const pc = ((midi % 12) + 12) % 12;
    const oitava = Math.floor(midi / 12) - 1;
    const SUSTENIDOS = [['C', 0], ['C', 1], ['D', 0], ['D', 1], ['E', 0], ['F', 0], ['F', 1], ['G', 0], ['G', 1], ['A', 0], ['A', 1], ['B', 0]];
    const BEMOIS = [['C', 0], ['D', -1], ['D', 0], ['E', -1], ['E', 0], ['F', 0], ['G', -1], ['G', 0], ['A', -1], ['A', 0], ['B', -1], ['B', 0]];
    const [nota, alteracao] = (armadura < 0 ? BEMOIS : SUSTENIDOS)[pc];
    return '<pitch><step>' + nota + '</step>' + (alteracao ? '<alter>' + alteracao + '</alter>' : '') + '<octave>' + oitava + '</octave></pitch>';
  }

  function figuraEmXML(figura, pauta, voz, armadura) {
    const comum = '<duration>' + figura.dur + '</duration>';
    const resto = '<voice>' + voz + '</voice>'
      + (figura.compassoInteiro ? '' : '<type>' + figura.tipo + '</type>' + '<dot/>'.repeat(figura.pontos))
      + '<staff>' + pauta + '</staff>';
    if (!figura.notas.length) {
      return '      <note><rest' + (figura.compassoInteiro ? ' measure="yes"' : '') + '/>' + comum + resto + '</note>\n';
    }
    return figura.notas.map((nota, i) => {
      const ligas = (figura.ligaDe ? '<tie type="stop"/>' : '') + (figura.ligaPara ? '<tie type="start"/>' : '');
      const marcas = (figura.ligaDe ? '<tied type="stop"/>' : '') + (figura.ligaPara ? '<tied type="start"/>' : '')
        + (nota.dedo ? '<technical><fingering>' + nota.dedo + '</fingering></technical>' : '');
      return '      <note>' + (i > 0 ? '<chord/>' : '') + altura(nota.midi, armadura) + comum + ligas + resto
        + (marcas ? '<notations>' + marcas + '</notations>' : '') + '</note>\n';
    }).join('');
  }

  /*
   * Gera um MusicXML de piano em duas pautas: mão direita em clave de sol e
   * esquerda em clave de fá. "armadura" na música é o número de sustenidos
   * (positivo) ou de bemóis (negativo).
   */
  function paraMusicXML(musica, notasProntas) {
    const convertida = converter(musica, notasProntas);
    const armadura = musica.armadura || 0;
    const porCompasso = convertida.temposPorCompasso * convertida.passosPorTempo;

    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n'
      + '<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">\n'
      + '<score-partwise version="4.0">\n'
      + '  <movement-title>' + escapar(musica.titulo) + '</movement-title>\n'
      + '  <identification>\n'
      + (musica.artista ? '    <creator type="artist">' + escapar(musica.artista) + '</creator>\n' : '')
      + '    <encoding><software>Cifras</software></encoding>\n'
      + '  </identification>\n'
      + '  <part-list>\n    <score-part id="P1"><part-name>Piano</part-name></score-part>\n  </part-list>\n'
      + '  <part id="P1">\n';

    convertida.compassos.forEach((compasso, i) => {
      xml += '    <measure number="' + (i + 1) + '">\n';
      if (i === 0) {
        xml += '      <attributes>\n'
          + '        <divisions>' + convertida.passosPorTempo + '</divisions>\n'
          + '        <key><fifths>' + armadura + '</fifths></key>\n'
          + '        <time><beats>' + convertida.temposPorCompasso + '</beats><beat-type>4</beat-type></time>\n'
          + '        <staves>2</staves>\n'
          + '        <clef number="1"><sign>G</sign><line>2</line></clef>\n'
          + '        <clef number="2"><sign>F</sign><line>4</line></clef>\n'
          + '      </attributes>\n';
        if (musica.bpm) {
          xml += '      <direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>'
            + musica.bpm + '</per-minute></metronome></direction-type><staff>1</staff><sound tempo="' + musica.bpm + '"/></direction>\n';
        }
      }
      compasso.direita.forEach((f) => { xml += figuraEmXML(f, 1, 1, armadura); });
      // Volta ao começo do compasso para escrever a outra pauta.
      xml += '      <backup><duration>' + porCompasso + '</duration></backup>\n';
      compasso.esquerda.forEach((f) => { xml += figuraEmXML(f, 2, 5, armadura); });
      xml += '    </measure>\n';
    });

    return xml + '  </part>\n</score-partwise>\n';
  }

  raiz.Notacao = { lerNotas, converter, paraMusicXML };
  if (typeof module !== 'undefined') module.exports = raiz.Notacao;
})(typeof window !== 'undefined' ? window : globalThis);

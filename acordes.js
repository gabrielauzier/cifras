/*
 * Dicionário de acordes para os diagramas da faixa "Acordes".
 *
 * Cada acorde é uma sequência de 6 caracteres, da corda mais grave (E) para a
 * mais aguda (e): o número é a casa, 0 é corda solta e x é corda que não toca.
 *   'x02220'  Lá maior
 *
 * Para desenhar uma pestana, acrescente " p" e a casa dela:
 *   'x24432 p2'  Si menor com pestana na casa 2
 *
 * As formas marcadas com [?] não aparecem em diagrama no vídeo da aula:
 * foram deduzidas da tablatura ou são a forma mais comum do acorde.
 */
window.ACORDES = {
  'A': 'x02220',
  'A4': 'x02230',
  'A5(9)': 'x02200',
  'A9/C': 'x32200',
  'A9/C#': 'x4220x',
  'Am': 'x02210',
  'Am/C': 'x32210',
  'B5(9)': 'x24422 p2',
  'Bb6': 'x10033',
  'Bm': 'x24432 p2',
  'Bm/A': 'x04432',
  'C#m': 'x46654 p4',
  'C#m7(5-)': 'x4545x',
  'C': 'x32010',        // [?]
  'C/D': 'xx0010',
  'C6': 'x3x055',
  'C9': 'x32030',       // [?]
  'D': 'xx0232',
  'D/C#': 'x40232',
  'D5(9)': 'xx0230',
  'D9/F#': '2x0230',    // [?]
  'E': '022100',
  'E/G#': '4x245x',
  'Em': '022000',
  'Em/D': 'xx0000',     // [?]
  'Em/D#': 'xx1000',    // [?]
  'G': '320033',
  'G/B': 'x20033'       // [?]
};

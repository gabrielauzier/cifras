/*
 * Sugestão de dedilhado para teclado.
 *
 * Segue o modelo ergonômico de Parncutt, Sloboda, Clarke, Raekallio e Desain
 * (1997): cada escolha de dedos recebe pontos de dificuldade, e o dedilhado
 * sugerido é o de menor soma. As regras e a tabela de aberturas estão resumidas
 * em pesquisa/dedilhado-teclado.md.
 *
 * O artigo cobre só a mão direita e melodias de uma nota por vez. As extensões
 * abaixo são deste site, e não do artigo:
 * - mão esquerda: as alturas são espelhadas e as mesmas regras se aplicam;
 * - notas juntas: os dedos não se cruzam, e a abertura entre eles também pontua;
 * - mesma tecla repetida: repetir o dedo não custa nada;
 * - pausa longa: a mão se reposiciona de graça;
 * - salto fora do alcance: em vez de proibido, recebe uma penalidade alta.
 *
 * O resultado é uma sugestão: pianistas experientes divergem entre si.
 *
 * Uso: Dedilhado.calcular(notas), com notas = [{ midi, ini, dur, mao }].
 * Cada nota recebe o campo "dedo", de 1 (polegar) a 5 (mínimo).
 */
(function (raiz) {
  'use strict';

  // Aberturas em semitons para cada par de dedos da mão direita:
  // [mínimo praticável, mínimo confortável, mínimo relaxado,
  //  máximo relaxado, máximo confortável, máximo praticável]
  const ABERTURAS = {
    '1-2': [-5, -3, 1, 5, 8, 10],
    '1-3': [-4, -2, 3, 7, 10, 12],
    '1-4': [-3, -1, 5, 9, 12, 14],
    '1-5': [-1, 1, 7, 10, 13, 15],
    '2-3': [1, 1, 1, 2, 3, 5],
    '2-4': [1, 1, 3, 4, 5, 7],
    '2-5': [2, 2, 5, 6, 8, 10],
    '3-4': [1, 1, 1, 2, 2, 4],
    '3-5': [1, 1, 3, 4, 5, 7],
    '4-5': [1, 1, 1, 2, 3, 5]
  };

  const PAUSA_LONGA = 4;       // passos de silêncio que deixam a mão se reposicionar
  const FORA_DO_ALCANCE = 20;  // penalidade base de um salto que a mão não alcança
  const PRETAS = [1, 3, 6, 8, 10];

  const preta = (midi) => PRETAS.includes(((midi % 12) + 12) % 12);

  /* Intervalo e limites vistos do dedo menor para o maior, como na tabela. */
  function abertura(x1, d1, x2, d2) {
    if (d1 < d2) return { intervalo: x2 - x1, limites: ABERTURAS[d1 + '-' + d2] };
    return { intervalo: x1 - x2, limites: ABERTURAS[d2 + '-' + d1] };
  }

  /* Regras 1 a 3: estiramento, abertura pequena e abertura grande. */
  function custoDaAbertura(x1, d1, x2, d2) {
    const { intervalo, limites } = abertura(x1, d1, x2, d2);
    const [minPrat, minConf, minRel, maxRel, maxConf, maxPrat] = limites;
    const peso = d1 === 1 || d2 === 1 ? 1 : 2;
    let custo = 0;
    custo += 2 * Math.max(0, intervalo - maxConf) + 2 * Math.max(0, minConf - intervalo);
    custo += peso * Math.max(0, minRel - intervalo);
    custo += peso * Math.max(0, intervalo - maxRel);
    if (intervalo > maxPrat) custo += FORA_DO_ALCANCE + 4 * (intervalo - maxPrat);
    if (intervalo < minPrat) custo += FORA_DO_ALCANCE + 4 * (minPrat - intervalo);
    return custo;
  }

  /* Custo de tocar a nota b logo depois da nota a. x é a altura já espelhada. */
  function custoEntreNotas(a, da, b, db) {
    if (a.x === b.x) return da === db ? 0 : 1; // mesma tecla: trocar de dedo custa pouco
    // O artigo proíbe o mesmo dedo em teclas diferentes; aqui vira um salto da mão.
    if (da === db) return FORA_DO_ALCANCE / 2 + 2 * Math.abs(b.x - a.x);

    let custo = custoDaAbertura(a.x, da, b.x, db);

    // Regra 8: do dedo 3 para o 4.
    if (da === 3 && db === 4) custo += 1;
    // Regra 9: dedos 3 e 4 seguidos, com o 3 na branca e o 4 na preta.
    if ((da === 3 && db === 4 && !a.preta && b.preta) || (da === 4 && db === 3 && a.preta && !b.preta)) custo += 1;
    // Regra 10: polegar na preta, ao lado de uma branca.
    if (db === 1 && b.preta && !a.preta) custo += 2;
    if (da === 1 && a.preta && !b.preta) custo += 2;
    // Regra 11: mínimo na preta, ao lado de uma branca.
    if (db === 5 && b.preta && !a.preta) custo += 2;
    if (da === 5 && a.preta && !b.preta) custo += 2;
    // Regra 12: passagem do polegar por baixo, ou de um dedo por cima do polegar.
    const passagem = (da === 1 || db === 1) && abertura(a.x, da, b.x, db).intervalo < 0;
    if (passagem) {
      const [grave, dedoGrave, aguda, dedoAguda] = a.x < b.x ? [a, da, b, db] : [b, db, a, da];
      if (grave.preta === aguda.preta) custo += 1;
      else if (!grave.preta && dedoGrave !== 1 && aguda.preta && dedoAguda === 1) custo += 3;
    }
    return custo;
  }

  /* Custo próprio de um evento: dedos fracos, polegar na preta e abertura do acorde. */
  function custoDoEvento(evento, dedos) {
    let custo = 0;
    evento.notas.forEach((nota, i) => {
      if (dedos[i] >= 4) custo += 1;                 // regra 6
      if (dedos[i] === 1 && nota.preta) custo += 1;  // regra 10, parte fixa
    });
    for (let i = 0; i + 1 < dedos.length; i++) {
      custo += custoDaAbertura(evento.notas[i].x, dedos[i], evento.notas[i + 1].x, dedos[i + 1]);
    }
    return custo;
  }

  /* Custo de passar de um evento ao seguinte: média entre todos os pares de notas. */
  function custoDaPassagem(anterior, dedosAnt, atual, dedosAtu) {
    if (atual.ini - anterior.fim >= PAUSA_LONGA) return 0;
    let soma = 0;
    anterior.notas.forEach((a, i) => {
      atual.notas.forEach((b, j) => { soma += custoEntreNotas(a, dedosAnt[i], b, dedosAtu[j]); });
    });
    return soma / (anterior.notas.length * atual.notas.length);
  }

  /* Regras 4, 5 e 7, que olham três notas seguidas. Só valem para notas isoladas. */
  function custoDeTresNotas(e1, d1, e2, d2, e3, d3) {
    if (e1.notas.length > 1 || e2.notas.length > 1 || e3.notas.length > 1) return 0;
    if (e2.ini - e1.fim >= PAUSA_LONGA || e3.ini - e2.fim >= PAUSA_LONGA) return 0;
    const [a, b, c] = [e1.notas[0], e2.notas[0], e3.notas[0]];
    const [da, db, dc] = [d1[0], d2[0], d3[0]];
    let custo = 0;

    // Regra 7: dedos 3, 4 e 5 em sequência, em qualquer ordem.
    if ([da, db, dc].slice().sort().join('') === '345') custo += 1;

    // Regras 4 e 5: mudança de posição da mão entre a 1ª e a 3ª nota.
    let intervalo, minConf, maxConf, minPrat, maxPrat;
    if (da === dc) {
      intervalo = Math.abs(c.x - a.x);
      [minPrat, minConf, maxConf, maxPrat] = [0, 0, 0, 0];
    } else {
      const medida = abertura(a.x, da, c.x, dc);
      intervalo = medida.intervalo;
      [minPrat, minConf, , , maxConf, maxPrat] = medida.limites;
    }
    if (intervalo > maxConf || intervalo < minConf) {
      const entre = (b.x > a.x && b.x < c.x) || (b.x < a.x && b.x > c.x);
      const completa = db === 1 && entre && (intervalo > maxPrat || intervalo < minPrat);
      custo += completa ? 2 : 1;                                                     // regra 4
      custo += intervalo > maxConf ? intervalo - maxConf : minConf - intervalo;      // regra 5
    }
    return custo;
  }

  /* Combinações de dedos para um evento: dedos crescentes, sem cruzar. */
  function candidatos(evento) {
    const n = evento.notas.length;
    const lista = [];
    const montar = (inicio, escolhidos) => {
      if (escolhidos.length === n) { lista.push(escolhidos.slice()); return; }
      for (let d = inicio; d <= 5; d++) {
        escolhidos.push(d);
        montar(d + 1, escolhidos);
        escolhidos.pop();
      }
    };
    if (n <= 5) montar(1, []);
    return lista.length ? lista : [evento.notas.map((_, i) => Math.min(5, i + 1))];
  }

  /* Programação dinâmica sobre pares de eventos seguidos, para aplicar as regras de três notas. */
  function dedilharMao(notasDaMao, espelhar) {
    const porInicio = new Map();
    notasDaMao.forEach((nota) => {
      if (!porInicio.has(nota.ini)) porInicio.set(nota.ini, []);
      porInicio.get(nota.ini).push(nota);
    });
    const eventos = [...porInicio.keys()].sort((a, b) => a - b).map((ini) => {
      const notas = porInicio.get(ini)
        .map((nota) => ({ nota, x: espelhar ? -nota.midi : nota.midi, preta: preta(nota.midi) }))
        .sort((a, b) => a.x - b.x);
      return { ini, fim: ini + Math.max(...notas.map((n) => n.nota.dur)), notas };
    });
    if (!eventos.length) return;

    const opcoes = eventos.map(candidatos);
    const proprio = eventos.map((e, i) => opcoes[i].map((dedos) => custoDoEvento(e, dedos)));

    // melhor[i][p][c]: menor custo até o evento i, com a opção p no anterior e c no atual
    let melhor = [opcoes[0].map((_, c) => proprio[0][c])];
    const volta = [null];

    for (let i = 1; i < eventos.length; i++) {
      const anterior = opcoes[i - 1], atual = opcoes[i];
      const novo = anterior.map(() => atual.map(() => Infinity));
      const origem = anterior.map(() => atual.map(() => 0));
      anterior.forEach((dedosP, p) => {
        atual.forEach((dedosC, c) => {
          const passagem = custoDaPassagem(eventos[i - 1], dedosP, eventos[i], dedosC) + proprio[i][c];
          melhor.forEach((linha, pp) => {
            const base = linha[p];
            if (base === Infinity) return;
            const tres = i >= 2
              ? custoDeTresNotas(eventos[i - 2], opcoes[i - 2][pp], eventos[i - 1], dedosP, eventos[i], dedosC)
              : 0;
            const total = base + passagem + tres;
            if (total < novo[p][c]) { novo[p][c] = total; origem[p][c] = pp; }
          });
        });
      });
      melhor = novo;
      volta.push(origem);
    }

    // Volta do fim para o começo recuperando as escolhas.
    let p = 0, c = 0, minimo = Infinity;
    melhor.forEach((linha, i) => linha.forEach((custo, j) => { if (custo < minimo) { minimo = custo; p = i; c = j; } }));
    const escolha = new Array(eventos.length);
    if (eventos.length === 1) {
      escolha[0] = c;
    } else {
      escolha[eventos.length - 1] = c;
      escolha[eventos.length - 2] = p;
      for (let i = eventos.length - 1; i >= 2; i--) {
        const pp = volta[i][p][c];
        escolha[i - 2] = pp;
        c = p;
        p = pp;
      }
    }
    eventos.forEach((evento, i) => {
      evento.notas.forEach((item, j) => { item.nota.dedo = opcoes[i][escolha[i]][j]; });
    });
    return minimo;
  }

  function calcular(notas) {
    dedilharMao(notas.filter((n) => n.mao === 'direita'), false);
    dedilharMao(notas.filter((n) => n.mao === 'esquerda'), true);
    return notas;
  }

  raiz.Dedilhado = { calcular };
  if (typeof module !== 'undefined') module.exports = raiz.Dedilhado;
})(typeof window !== 'undefined' ? window : globalThis);

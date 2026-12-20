/*
 * Modo partitura da tela de teclado: duas pautas correndo na horizontal sob uma
 * linha fixa de leitura. A nota é tocada quando chega à linha.
 *
 * A notação é desenhada aqui mesmo, em SVG, sem biblioteca. O espaçamento é
 * proporcional ao tempo (cada passo ocupa a mesma largura), o que mantém a pauta
 * em sincronia com a música por uma conta simples. As colcheias vizinhas do
 * mesmo tempo são unidas por uma barra; as isoladas levam bandeirola.
 *
 * É comandado pelo teclado.js: Partitura.montar(musica, notas) desenha a música,
 * e Partitura.desenhar(passo) posiciona a pauta e acende as notas que soam.
 */
window.Partitura = (function () {
  'use strict';

  const SVG = 'http://www.w3.org/2000/svg';
  const E = 12;              // espaço entre duas linhas da pauta
  const PX = 46;             // largura de um passo
  const X0 = 40;             // onde fica o passo 0 dentro da faixa
  const LEITURA = 210;       // posição da linha de leitura, a partir da esquerda
  const SOL_BASE = 118;      // y da linha de baixo da pauta de cima (Mi 4)
  const FA_BASE = 242;       // y da linha de baixo da pauta de baixo (Sol 2)
  const GRAU = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6]; // grau da escala de cada tecla
  const PRETAS = [1, 3, 6, 8, 10];
  const FONTE = "'Noto Music', 'Segoe UI Symbol', serif";

  // Altura de cada acidente da armadura, em meios espaços acima da linha de baixo.
  const ARMADURA = {
    sustenidos: { sol: [8, 5, 9, 6, 3, 7, 4], fa: [6, 3, 7, 4, 1, 5, 2], graus: [3, 0, 4, 1, 5, 2, 6] },
    bemois: { sol: [4, 7, 3, 6, 2, 5, 1], fa: [2, 5, 1, 4, 0, 3, -1], graus: [6, 2, 5, 1, 4, 0, 3] }
  };

  const pauta = document.getElementById('pauta');
  const faixa = document.getElementById('pauta-faixa');
  const claves = document.getElementById('pauta-claves');

  let figuras = [];          // { ini, fim, no } de cada figura com nota
  let porCompasso = [];      // figuras agrupadas por compasso
  let grupos = [];           // um <g> por compasso
  let passosPorCompasso = 8;
  let soando = new Set();
  let visiveis = [0, -1];

  function svg(tag, atributos, texto) {
    const no = document.createElementNS(SVG, tag);
    Object.entries(atributos || {}).forEach(([k, v]) => no.setAttribute(k, v));
    if (texto !== undefined) no.textContent = texto;
    return no;
  }

  // Posição vertical de uma nota: grau da escala contado desde o Dó 0.
  const grauDe = (midi, bemois) => {
    const pc = midi % 12;
    const grau = GRAU[pc] + (bemois && PRETAS.includes(pc) ? 1 : 0);
    return (Math.floor(midi / 12) - 1) * 7 + grau;
  };

  function linhasDaPauta(no, x1, x2) {
    const linhas = svg('g', { class: 'pauta__linhas' });
    [SOL_BASE, FA_BASE].forEach((base) => {
      for (let i = 0; i < 5; i++) linhas.appendChild(svg('line', { x1, x2, y1: base - i * E, y2: base - i * E }));
    });
    no.appendChild(linhas);
  }

  /* Painel fixo à esquerda: chave, claves e armadura. */
  function montarClaves(armadura) {
    claves.textContent = '';
    const quantos = Math.abs(armadura);
    const largura = 100 + quantos * 13 + 24;
    claves.setAttribute('width', largura);
    claves.setAttribute('viewBox', '0 0 ' + largura + ' 300');
    linhasDaPauta(claves, 22, largura);
    claves.appendChild(svg('line', { class: 'pauta__barra', x1: 22, x2: 22, y1: SOL_BASE - 4 * E, y2: FA_BASE }));
    claves.appendChild(svg('path', { class: 'pauta__chave', d: 'M14 70 C4 100 16 130 6 156 C16 182 4 212 14 242' }));
    claves.appendChild(svg('text', { class: 'pauta__simbolo', x: 34, y: SOL_BASE, 'font-size': 48, 'font-family': FONTE }, '\u{1D11E}'));
    claves.appendChild(svg('text', { class: 'pauta__simbolo', x: 34, y: FA_BASE - E, 'font-size': 48, 'font-family': FONTE }, '\u{1D122}'));
    const tabela = armadura >= 0 ? ARMADURA.sustenidos : ARMADURA.bemois;
    const sinal = armadura >= 0 ? '\u266F' : '\u266D';
    for (let i = 0; i < quantos; i++) {
      [[SOL_BASE, tabela.sol[i]], [FA_BASE, tabela.fa[i]]].forEach(([base, altura]) => {
        claves.appendChild(svg('text', { class: 'pauta__simbolo', x: 96 + i * 13, y: base - altura * E / 2 + 9, 'font-size': 26, 'font-family': FONTE }, sinal));
      });
    }
    return largura;
  }

  /* Acidente a desenhar antes da nota, quando ela foge da armadura. */
  function acidenteDe(midi, armadura) {
    const pc = midi % 12;
    const bemois = armadura < 0;
    const tabela = bemois ? ARMADURA.bemois : ARMADURA.sustenidos;
    const alterados = tabela.graus.slice(0, Math.abs(armadura));
    const grau = GRAU[pc] + (bemois && PRETAS.includes(pc) ? 1 : 0);
    if (PRETAS.includes(pc)) return alterados.includes(grau % 7) ? '' : (bemois ? '\u266D' : '\u266F');
    return alterados.includes(grau) ? '\u266E' : '';
  }

  /* Medidas da pauta de cada mão: a linha de baixo, o grau dela e o da linha do meio. */
  function medidas(mao) {
    const direita = mao === 'direita';
    const base = direita ? SOL_BASE : FA_BASE;
    const grauBase = direita ? 30 : 18;          // Mi 4 e Sol 2
    return { direita, base, grauBase, meio: grauBase + 4, y: (grau) => base - (grau - grauBase) * E / 2 };
  }

  /*
   * Junta as colcheias de um compasso em grupos que levam barra de ligação.
   * A barra mostra a pulsação: une as colcheias vizinhas do mesmo tempo e, quando
   * dois tempos seguidos da mesma metade do compasso são só de colcheias, une os quatro.
   * Pausas e notas de outra duração interrompem o grupo.
   */
  function agruparColcheias(figurasDaMao, passosPorTempo) {
    const meioCompasso = passosPorCompasso / 2;
    const porTempo = [];
    let atual = null;
    figurasDaMao.forEach((f) => {
      const colcheia = f.notas.length > 0 && f.tipo === 'eighth' && f.pontos === 0;
      const tempo = Math.floor(f.inicio / passosPorTempo);
      if (colcheia && atual && atual.tempo === tempo && atual.fim === f.inicio) {
        atual.figuras.push(f);
        atual.fim = f.inicio + f.dur;
      } else {
        atual = colcheia ? { tempo, figuras: [f], ini: f.inicio, fim: f.inicio + f.dur } : null;
        if (atual) porTempo.push(atual);
      }
    });
    const grupos = [];
    porTempo.forEach((g) => {
      g.cheio = g.fim - g.ini === passosPorTempo && g.ini % passosPorTempo === 0;
      const anterior = grupos[grupos.length - 1];
      const mesmaMetade = anterior && Math.floor(anterior.ini / meioCompasso) === Math.floor(g.ini / meioCompasso);
      if (g.cheio && anterior && anterior.cheio && anterior.fim === g.ini && mesmaMetade) {
        anterior.figuras.push(...g.figuras);
        anterior.fim = g.fim;
      } else {
        grupos.push(g);
      }
    });
    return grupos.filter((g) => g.figuras.length > 1).map((g) => g.figuras);
  }

  /*
   * Calcula a barra de um grupo: o lado das hastes, a inclinação e até onde vai
   * a haste de cada figura. Devolve o desenho da barra e guarda em "hastes" a
   * ponta de cada haste, que montarFigura usa no lugar da bandeirola.
   */
  function montarBarra(grupo, mao, xDe, armadura, hastes) {
    const m = medidas(mao);
    const bemois = armadura < 0;
    const itens = grupo.map((f) => {
      const graus = f.notas.map((n) => grauDe(n.midi, bemois));
      return { figura: f, x: xDe(f), grave: Math.min(...graus), aguda: Math.max(...graus) };
    });
    // O lado é decidido pela nota mais distante da linha do meio.
    const acima = Math.max(...itens.map((i) => i.aguda - m.meio));
    const abaixo = Math.max(...itens.map((i) => m.meio - i.grave));
    const paraCima = abaixo > acima;
    const lado = paraCima ? 1 : -1;
    itens.forEach((i) => {
      i.hx = i.x + lado * 6.8;
      i.cabeca = paraCima ? m.y(i.aguda) : m.y(i.grave); // de onde a haste parte
    });
    // A barra acompanha o contorno das notas, com inclinação limitada a um espaço da pauta.
    const primeiro = itens[0], ultimo = itens[itens.length - 1];
    const subida = Math.max(-E, Math.min(E, ultimo.cabeca - primeiro.cabeca));
    const inclinacao = subida / (ultimo.hx - primeiro.hx);
    let y0 = primeiro.cabeca - lado * 3.3 * E;
    const linha = (x) => y0 + inclinacao * (x - primeiro.hx);
    // Nenhuma haste pode ficar curta demais: a barra se afasta até todas caberem.
    const folgas = itens.map((i) => lado * ((i.cabeca - lado * 2.7 * E) - linha(i.hx)));
    const menor = Math.min(...folgas);
    if (menor < 0) y0 += lado * menor;
    itens.forEach((i) => hastes.set(i.figura, { paraCima, ponta: linha(i.hx) }));

    const espessura = lado * 5;
    const a = [primeiro.hx - 0.9, linha(primeiro.hx)], b = [ultimo.hx + 0.9, linha(ultimo.hx)];
    return svg('polygon', {
      class: 'figura__barra',
      points: [a, b, [b[0], b[1] + espessura], [a[0], a[1] + espessura]].map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')
    });
  }

  function montarFigura(figura, mao, x, armadura, haste) {
    const { direita, base, grauBase, meio, y } = medidas(mao);
    const bemois = armadura < 0;
    const no = svg('g', { class: 'figura figura--' + mao });

    if (!figura.notas.length) {
      no.classList.add('figura--pausa');
      const centro = figura.compassoInteiro ? x + (passosPorCompasso * PX) / 2 - 20 : x;
      if (figura.tipo === 'whole' || figura.tipo === 'half') {
        // Pausa de semibreve pende da quarta linha; a de mínima apoia na terceira.
        const topo = figura.tipo === 'whole' ? base - 3 * E : base - 2 * E - 6;
        no.appendChild(svg('rect', { x: centro - 8, y: topo, width: 16, height: 6 }));
      } else {
        const sinal = figura.tipo === 'quarter' ? '\u{1D13D}' : figura.tipo === 'eighth' ? '\u{1D13E}' : '\u{1D13F}';
        no.appendChild(svg('text', { class: 'pauta__simbolo', x: centro - 6, y: base - 2 * E + 10, 'font-size': 34, 'font-family': FONTE }, sinal));
      }
      return no;
    }

    const notas = figura.notas.map((n) => ({ midi: n.midi, dedo: n.dedo, grau: grauDe(n.midi, bemois) })).sort((a, b) => a.grau - b.grau);
    const grave = notas[0], aguda = notas[notas.length - 1];
    // Haste para cima abaixo da linha do meio; num grupo com barra, quem decide é o grupo.
    const paraCima = haste ? haste.paraCima : grave.grau + aguda.grau < 2 * meio;
    const oca = figura.tipo === 'whole' || figura.tipo === 'half';

    notas.forEach((nota) => {
      const cy = y(nota.grau);
      // Linhas suplementares, abaixo ou acima da pauta.
      for (let g = grauBase - 2; g >= nota.grau; g -= 2) no.appendChild(svg('line', { class: 'figura__suplementar', x1: x - 12, x2: x + 12, y1: y(g), y2: y(g) }));
      for (let g = grauBase + 10; g <= nota.grau; g += 2) no.appendChild(svg('line', { class: 'figura__suplementar', x1: x - 12, x2: x + 12, y1: y(g), y2: y(g) }));
      const acidente = acidenteDe(nota.midi, armadura);
      if (acidente) no.appendChild(svg('text', { class: 'figura__acidente', x: x - 22, y: cy + 8, 'font-size': 24, 'font-family': FONTE }, acidente));
      no.appendChild(svg('ellipse', { class: 'figura__cabeca' + (oca ? ' figura__cabeca--oca' : ''), cx: x, cy, rx: 7.4, ry: 5.2, transform: 'rotate(-20 ' + x + ' ' + cy + ')' }));
      for (let p = 0; p < figura.pontos; p++) {
        no.appendChild(svg('circle', { class: 'figura__ponto', cx: x + 14 + p * 6, cy: (nota.grau - grauBase) % 2 === 0 ? cy - E / 2 : cy, r: 2.2 }));
      }
      if (figura.ligaPara) {
        const x1 = x + 9, x2 = x + figura.dur * PX - 9, lado = paraCima ? 9 : -9;
        no.appendChild(svg('path', { class: 'figura__traco', d: 'M' + x1 + ' ' + (cy + lado) + ' Q' + (x1 + x2) / 2 + ' ' + (cy + 2 * lado) + ' ' + x2 + ' ' + (cy + lado) }));
      }
    });

    if (figura.tipo !== 'whole') {
      const hx = paraCima ? x + 6.8 : x - 6.8;
      const y1 = paraCima ? y(grave.grau) : y(aguda.grau);
      const y2 = haste ? haste.ponta : (paraCima ? y(aguda.grau) - 3.3 * E : y(grave.grau) + 3.3 * E);
      let d = 'M' + hx + ' ' + y1 + ' L' + hx + ' ' + y2;
      // Bandeirola só nas colcheias isoladas; as agrupadas vão até a barra.
      if (!haste && (figura.tipo === 'eighth' || figura.tipo === '16th')) d += paraCima ? ' c2 9 12 11 9 23' : ' c2 -9 12 -11 9 -23';
      if (!haste && figura.tipo === '16th') d += paraCima ? ' M' + hx + ' ' + (y2 + 8) + ' c2 9 12 11 9 23' : ' M' + hx + ' ' + (y2 - 8) + ' c2 -9 12 -11 9 -23';
      no.appendChild(svg('path', { class: 'figura__traco', d }));
    }

    // Dedos: acima da pauta de cima, com o da nota mais aguda no alto; abaixo da de baixo.
    const dedos = notas.filter((n) => n.dedo).reverse();
    dedos.forEach((nota, i) => {
      const yDedo = direita ? 44 - (dedos.length - 1 - i) * 13 : 274 + i * 13;
      no.appendChild(svg('text', { class: 'figura__dedo', x, y: yDedo }, String(nota.dedo)));
    });
    return no;
  }

  function montar(musica, notas) {
    const armadura = musica.armadura || 0;
    const convertida = window.Notacao.converter(musica, notas);
    passosPorCompasso = convertida.temposPorCompasso * convertida.passosPorTempo;
    const total = convertida.compassos.length;
    const largura = X0 + total * passosPorCompasso * PX + 60;

    montarClaves(armadura);
    faixa.textContent = '';
    faixa.setAttribute('width', largura);
    faixa.setAttribute('viewBox', '0 0 ' + largura + ' 300');
    linhasDaPauta(faixa, -2000, largura + 2000);

    figuras = [];
    porCompasso = [];
    grupos = [];
    soando = new Set();
    visiveis = [0, -1];

    convertida.compassos.forEach((compasso, c) => {
      const grupo = svg('g', { display: 'none' });
      const xBarra = X0 + c * passosPorCompasso * PX - 20;
      grupo.appendChild(svg('line', { class: 'pauta__barra', x1: xBarra, x2: xBarra, y1: SOL_BASE - 4 * E, y2: FA_BASE }));
      grupo.appendChild(svg('text', { class: 'pauta__numero', x: xBarra + 6, y: 16 }, String(c + 1)));
      const doCompasso = [];
      const xDe = (figura) => X0 + (c * passosPorCompasso + figura.inicio) * PX;
      ['direita', 'esquerda'].forEach((mao) => {
        // As barras são desenhadas antes, para as hastes saberem até onde ir.
        const hastes = new Map();
        agruparColcheias(compasso[mao], convertida.passosPorTempo).forEach((colcheias) => {
          grupo.appendChild(montarBarra(colcheias, mao, xDe, armadura, hastes));
        });
        compasso[mao].forEach((figura) => {
          const ini = c * passosPorCompasso + figura.inicio;
          const no = montarFigura(figura, mao, xDe(figura), armadura, hastes.get(figura));
          grupo.appendChild(no);
          if (figura.notas.length) {
            const registro = { ini, fim: ini + figura.dur, no };
            figuras.push(registro);
            doCompasso.push(registro);
          }
        });
      });
      porCompasso.push(doCompasso);
      grupos.push(grupo);
      faixa.appendChild(grupo);
    });
    // Barra final.
    const fim = X0 + total * passosPorCompasso * PX - 20;
    faixa.appendChild(svg('line', { class: 'pauta__barra', x1: fim, x2: fim, y1: SOL_BASE - 4 * E, y2: FA_BASE }));
  }

  /* Posiciona a faixa para o passo atual, mostra só os compassos próximos e acende as notas. */
  function desenhar(passo) {
    ultimoPasso = passo;
    if (!grupos.length) return;
    faixa.style.transform = 'translateX(' + (Math.round((LEITURA - X0 - passo * PX) * 10) / 10) + 'px)';

    // Desenhar os compassos todos de uma vez pesaria; ficam visíveis só os da janela.
    const escala = parseFloat(getComputedStyle(pauta).getPropertyValue('--escala')) || 1;
    const larguraEmPassos = (pauta.clientWidth / escala) / PX;
    const primeiro = Math.max(0, Math.floor((passo - LEITURA / PX) / passosPorCompasso) - 1);
    const ultimo = Math.min(grupos.length - 1, Math.floor((passo + larguraEmPassos) / passosPorCompasso) + 1);
    if (primeiro !== visiveis[0] || ultimo !== visiveis[1]) {
      for (let c = Math.min(primeiro, visiveis[0]); c <= Math.max(ultimo, visiveis[1]); c++) {
        if (grupos[c]) grupos[c].setAttribute('display', c >= primeiro && c <= ultimo ? 'inline' : 'none');
      }
      visiveis = [primeiro, ultimo];
    }

    // Uma nota dura no máximo alguns compassos; basta olhar os mais recentes.
    const agora = new Set();
    const atual = Math.floor(passo / passosPorCompasso);
    for (let c = Math.max(0, atual - 4); c <= Math.min(porCompasso.length - 1, atual); c++) {
      porCompasso[c].forEach((f) => { if (passo >= f.ini && passo < f.fim) agora.add(f); });
    }
    soando.forEach((f) => { if (!agora.has(f)) f.no.classList.remove('figura--soando'); });
    agora.forEach((f) => { if (!soando.has(f)) f.no.classList.add('figura--soando'); });
    soando = agora;
  }

  // O desenho tem 300px de altura. Quando a área é mais baixa que isso, ele encolhe
  // para caber inteiro, com os números de compasso e os dedos.
  let ultimoPasso = 0;
  function ajustarEscala() {
    if (!pauta.clientHeight) return;
    pauta.style.setProperty('--escala', Math.min(1, pauta.clientHeight / 300).toFixed(3));
    visiveis = [0, -1]; // a janela de compassos visíveis muda com a escala
    grupos.forEach((g) => g.setAttribute('display', 'none'));
    desenhar(ultimoPasso);
  }
  if (window.ResizeObserver) new ResizeObserver(ajustarEscala).observe(pauta);

  // A roda do mouse e o arrasto com o dedo percorrem a música.
  const api = { montar, desenhar, aoPercorrer: null };
  const percorrer = (passos) => { if (api.aoPercorrer) api.aoPercorrer(passos); };

  pauta.addEventListener('wheel', (e) => {
    if (e.ctrlKey) return;
    e.preventDefault();
    const fator = e.deltaMode === 1 ? 32 : 1;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    percorrer((delta * fator) / PX);
  }, { passive: false });

  let toqueX = null;
  pauta.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    toqueX = e.clientX;
    pauta.setPointerCapture(e.pointerId);
  });
  pauta.addEventListener('pointermove', (e) => {
    if (toqueX === null) return;
    const escala = parseFloat(getComputedStyle(pauta).getPropertyValue('--escala')) || 1;
    percorrer((toqueX - e.clientX) / (PX * escala)); // arrastar para a esquerda avança
    toqueX = e.clientX;
  });
  const soltar = () => { toqueX = null; };
  pauta.addEventListener('pointerup', soltar);
  pauta.addEventListener('pointercancel', soltar);

  return api;
})();

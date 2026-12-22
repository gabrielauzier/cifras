(function () {
  'use strict';

  const CORDAS = ['e', 'B', 'G', 'D', 'A', 'E'];
  const PIXELS_POR_SEGUNDO = 40; // velocidade da rolagem em 1×
  const VEL_MIN = 0.25;
  const VEL_MAX = 4;
  const VEL_PASSO = 0.25;

  const MUSICAS = window.MUSICAS || [];
  const pista = document.getElementById('pista');
  const nav = document.getElementById('nav');

  /* ---------- Montagem da página ---------- */

  function el(tag, classe, texto) {
    const no = document.createElement(tag);
    if (classe) no.className = classe;
    if (texto !== undefined) no.textContent = texto;
    return no;
  }

  function lerColuna(texto) {
    const [acorde, notasTexto, seta] = texto.split('|');
    const notas = {};
    (notasTexto || '').split(',').forEach((n) => { if (n) notas[n[0]] = n.slice(1); });
    return { acorde: acorde || '', notas, seta: seta || '' };
  }

  /* Ritmo de uma coluna: "5" ou "5:2,3" (passos até a próxima; passos dos ligados). */
  function lerRitmo(texto) {
    const [passos, ligados] = String(texto).split(':');
    return { passos: parseFloat(passos), ligados: ligados ? ligados.split(',').map(parseFloat) : [] };
  }

  // Colunas de tablatura da música montada, na ordem em que aparecem na página.
  let colunasDaMusica = [];

  function montarColuna(coluna) {
    const col = el('div', 'tab__coluna');
    coluna.numeros = {};
    const rotulo = el('span', 'tab__acorde');
    if (coluna.acorde) rotulo.appendChild(el('span', '', coluna.acorde));
    col.appendChild(rotulo);
    CORDAS.forEach((corda) => {
      const casa = el('span', 'tab__casa');
      if (coluna.notas[corda]) {
        const numero = el('span', '', coluna.notas[corda]);
        casa.appendChild(numero);
        coluna.numeros[corda] = numero;
      }
      col.appendChild(casa);
    });
    col.appendChild(el('span', 'tab__seta', coluna.seta));
    coluna.el = col;
    colunasDaMusica.push(coluna);
    return col;
  }

  /* ---------- Diagramas de acordes ---------- */

  const SVG = 'http://www.w3.org/2000/svg';

  // Formas válidas para o trecho que está sendo montado: o dicionário geral,
  // mais as formas próprias da música, mais as do trecho.
  let acordesAtuais = window.ACORDES || {};

  function svg(tag, atributos) {
    const no = document.createElementNS(SVG, tag);
    Object.entries(atributos).forEach(([k, v]) => no.setAttribute(k, v));
    return no;
  }

  /* Desenha o diagrama de um acorde do dicionário window.ACORDES. */
  function montarDiagrama(nome) {
    const forma = acordesAtuais[nome];
    if (!forma) {
      console.warn('Acorde sem diagrama no dicionário:', nome);
      return null;
    }
    const [casasTexto, pestanaTexto] = forma.split(' p');
    const casas = casasTexto.split('').map((c) => (c === 'x' ? null : parseInt(c, 10)));
    const pestana = pestanaTexto ? parseInt(pestanaTexto, 10) : 0;
    const presas = casas.filter((c) => c > 0);
    const maior = Math.max(0, ...presas);
    const base = maior > 5 ? Math.min(...presas) : 1; // primeira casa desenhada

    const X0 = 14, PASSO_X = 8, Y0 = 8, PASSO_Y = 12, TRASTES = 5;
    const x = (corda) => X0 + corda * PASSO_X;
    const y = (casa) => Y0 + (casa - base + 0.5) * PASSO_Y;
    const fundo = Y0 + TRASTES * PASSO_Y;

    const desenho = svg('svg', { class: 'diagrama', width: 64, height: 92, viewBox: '0 0 64 92', role: 'img', 'aria-label': 'Diagrama do acorde ' + nome });

    for (let i = 0; i < 6; i++) desenho.appendChild(svg('line', { class: 'diagrama__grade', x1: x(i), y1: Y0, x2: x(i), y2: fundo }));
    for (let t = 0; t <= TRASTES; t++) {
      const yy = Y0 + t * PASSO_Y;
      desenho.appendChild(svg('line', { class: 'diagrama__grade', x1: x(0), y1: yy, x2: x(5), y2: yy }));
    }
    if (base === 1) {
      desenho.appendChild(svg('line', { class: 'diagrama__pestana-topo', x1: x(0) - 0.5, y1: Y0, x2: x(5) + 0.5, y2: Y0 }));
    } else {
      const rotulo = svg('text', { class: 'diagrama__casa', x: x(0) - 5, y: y(base) + 3, 'text-anchor': 'end' });
      rotulo.textContent = String(base);
      desenho.appendChild(rotulo);
    }

    if (pestana) {
      const cordas = casas.map((c, i) => (c !== null && c >= pestana ? i : -1)).filter((i) => i >= 0);
      desenho.appendChild(svg('rect', {
        class: 'diagrama__dedo', x: x(cordas[0]) - 3.5, y: y(pestana) - 3, width: x(cordas[cordas.length - 1]) - x(cordas[0]) + 7, height: 6, rx: 3
      }));
    }

    const baixo = casas.findIndex((c) => c !== null);
    casas.forEach((casa, i) => {
      if (casa > 0 && casa !== pestana) {
        desenho.appendChild(svg('circle', { class: 'diagrama__dedo', cx: x(i), cy: y(casa), r: 3.5 }));
      }
      // Linha de baixo: x = não toca, bolinha cheia = baixo, bolinha vazia = toca.
      const yy = fundo + 12;
      if (casa === null) {
        desenho.appendChild(svg('path', { class: 'diagrama__muda', d: `M${x(i) - 2.5} ${yy - 2.5}l5 5M${x(i) + 2.5} ${yy - 2.5}l-5 5` }));
      } else {
        desenho.appendChild(svg('circle', { class: i === baixo ? 'diagrama__baixo' : 'diagrama__solta', cx: x(i), cy: yy, r: 2.6 }));
      }
    });
    return desenho;
  }

  /* Bloco de um acorde: diagrama em cima, cifra e letra embaixo. */
  function montarBloco(pedaco, classeExtra) {
    const bloco = el('div', 'bloco' + (pedaco.acorde ? ' bloco--acorde' : '') + (classeExtra ? ' ' + classeExtra : ''));
    const diagrama = el('div', 'bloco__diagrama');
    if (pedaco.acorde) {
      const desenho = montarDiagrama(pedaco.acorde);
      if (desenho) diagrama.appendChild(desenho);
    }
    bloco.appendChild(diagrama);
    const cifra = el('div', 'bloco__cifra');
    cifra.appendChild(el('span', 'bloco__acorde', pedaco.acorde));
    cifra.appendChild(el('span', 'bloco__letra', pedaco.letra));
    bloco.appendChild(cifra);
    return bloco;
  }

  const VAZIO = { acorde: '', letra: '' };

  /*
   * Quebra os versos em pedaços, um por acorde: cada acorde fica com a letra
   * cantada a partir dele. A letra que vem antes do primeiro acorde de um verso
   * é cantada ainda sobre o acorde anterior, então vai para o pedaço anterior.
   */
  function pedacosDaCifra(versos) {
    const pedacos = [];
    versos.forEach(([acordes, letra]) => {
      // Parênteses soltos, como em "( G/B  A9/C# )", não são acordes.
      const marcas = [...acordes.matchAll(/\S+/g)].filter((m) => m[0] !== '(' && m[0] !== ')');
      if (!marcas.length) return;
      const inicio = letra.slice(0, marcas[0].index);
      const antes = inicio.trim();
      // O primeiro acorde cai no meio de uma palavra?
      const cortaPalavra = /\S$/.test(inicio) && /^\S/.test(letra.slice(marcas[0].index));
      if (antes) {
        if (pedacos.length) {
          const anterior = pedacos[pedacos.length - 1];
          anterior.letra = (anterior.letra ? anterior.letra.trimEnd() + '  ' : '') + antes;
          anterior.colado = cortaPalavra;
        } else {
          pedacos.push({ acorde: '', letra: antes, colado: cortaPalavra });
        }
      }
      marcas.forEach((marca, i) => {
        const fim = i + 1 < marcas.length ? marcas[i + 1].index : letra.length;
        const trecho = letra.slice(marca.index, fim);
        pedacos.push({
          acorde: marca[0],
          letra: i === 0 && !antes ? trecho.trimStart() : trecho,
          colado: i + 1 < marcas.length && /\S$/.test(trecho) && /^\S/.test(letra.slice(fim))
        });
      });
    });
    // Hífen onde o acorde cai no meio de uma palavra.
    pedacos.forEach((p) => { if (p.colado && p.letra) p.letra += '-'; });
    return pedacos;
  }

  /* Agrupa as colunas das tablaturas por acorde e casa cada grupo com a cifra. */
  function montarFaixa(frases) {
    const pedacos = pedacosDaCifra(frases.flatMap((f) => f.versos));
    const grupos = [];
    frases.forEach((frase) => {
      const lidas = frase.tab.split(' ').map(lerColuna);
      const ritmo = frase.ritmo ? frase.ritmo.split(' ').map(lerRitmo) : null;
      if (ritmo && ritmo.length !== lidas.length) {
        console.warn('Ritmo e tablatura com tamanhos diferentes:', frase.nota, ritmo.length, 'x', lidas.length);
      }
      lidas.forEach((coluna, i) => {
        coluna.ritmo = ritmo && ritmo.length === lidas.length ? ritmo[i] : null;
        if (i === 0 || coluna.acorde || !grupos.length) {
          grupos.push({ acorde: coluna.acorde, nota: i === 0 ? frase.nota : '', colunas: [] });
        }
        grupos[grupos.length - 1].colunas.push(coluna);
      });
    });

    const faixa = el('div', 'faixa');
    const espaco = () => {
      const bloco = montarBloco(VAZIO, 'bloco--espaco');
      bloco.appendChild(el('div', 'bloco__tab'));
      return bloco;
    };
    faixa.appendChild(espaco());

    // Letra que vem antes do primeiro acorde do trecho: bloco só de cifra.
    if (pedacos.length && !pedacos[0].acorde) grupos.unshift({ acorde: '', nota: '', colunas: [], soLetra: true });

    grupos.forEach((grupo) => {
      let pedaco = { acorde: '', letra: '' };
      if (grupo.acorde || grupo.soLetra) {
        pedaco = pedacos.shift() || pedaco;
        if (pedaco.acorde !== grupo.acorde) {
          console.warn('Cifra e tablatura fora de sincronia:', pedaco.acorde, 'x', grupo.acorde);
        }
      }
      const bloco = montarBloco(pedaco);

      const tab = el('div', 'bloco__tab');
      tab.appendChild(el('p', 'bloco__nota', grupo.nota));
      const colunas = el('div', 'bloco__colunas');
      colunas.setAttribute('aria-hidden', 'true');
      grupo.colunas.forEach((c) => colunas.appendChild(montarColuna(c)));
      tab.appendChild(colunas);
      bloco.appendChild(tab);
      faixa.appendChild(bloco);
    });
    if (pedacos.length) console.warn('Sobraram acordes da cifra sem tablatura:', pedacos.map((p) => p.acorde));

    faixa.appendChild(espaco());
    return faixa;
  }

  function montarBatida(spec) {
    const grupos = el('div', 'batidas');
    spec.split(' ').forEach((grupo) => {
      const corte = grupo.lastIndexOf(':');
      const rotulo = grupo.slice(0, corte).replace(/_/g, ' ');
      const setas = grupo.slice(corte + 1).split('');

      const caixa = el('div', 'batida');
      caixa.appendChild(el('span', 'batida__acorde', rotulo));
      const linha = el('span', 'batida__setas');
      linha.setAttribute('role', 'img');
      linha.setAttribute('aria-label', setas.map((s) => (s === '↓' ? 'baixo' : 'cima')).join(', '));
      setas.forEach((s) => {
        const seta = el('span', '', s);
        seta.setAttribute('aria-hidden', 'true');
        linha.appendChild(seta);
      });
      caixa.appendChild(linha);
      grupos.appendChild(caixa);
    });
    return grupos;
  }

  function montarFrase(frase) {
    const no = el('div', 'frase');

    // Cada acorde do verso é um bloco, com o diagrama alinhado sobre a cifra.
    const cima = el('div', 'frase__cima');
    cima.appendChild(montarBloco(VAZIO, 'bloco--espaco'));
    frase.versos.forEach((verso, i) => {
      if (i > 0) cima.appendChild(montarBloco(VAZIO, 'bloco--respiro'));
      pedacosDaCifra([verso]).forEach((pedaco) => cima.appendChild(montarBloco(pedaco)));
    });
    cima.appendChild(montarBloco(VAZIO, 'bloco--espaco'));
    no.appendChild(cima);

    const tab = el('div', 'frase__tab');
    tab.appendChild(el('p', 'frase__nota', frase.nota));
    if (frase.batida) tab.appendChild(montarBatida(frase.batida));
    no.appendChild(tab);
    return no;
  }

  function montarTrecho(musica, trecho, indice) {
    acordesAtuais = Object.assign({}, window.ACORDES, musica.acordes, trecho.acordes);
    const secao = el('section', 'trecho');
    secao.id = 'trecho-' + indice;
    secao.setAttribute('aria-label', trecho.titulo);

    const cabecalho = el('div', 'trecho__cabecalho');
    cabecalho.appendChild(el('span', 'trecho__numero', String(indice + 1).padStart(2, '0')));
    const nome = el('div', 'trecho__nome');
    nome.appendChild(el('h2', '', trecho.titulo));
    nome.appendChild(el('p', '', trecho.descricao));
    cabecalho.appendChild(nome);
    secao.appendChild(cabecalho);

    // Trechos com tablatura viram uma faixa alinhada por acorde; os de batida, frases.
    if (trecho.frases.every((f) => f.tab)) {
      secao.appendChild(montarFaixa(trecho.frases));
    } else {
      const frases = el('div', 'trecho__frases');
      trecho.frases.forEach((f) => frases.appendChild(montarFrase(f)));
      secao.appendChild(frases);
    }
    return secao;
  }

  const cordas = document.getElementById('cordas');
  CORDAS.forEach((nome) => {
    const corda = el('span', 'tab__corda');
    corda.appendChild(el('span', '', nome));
    cordas.appendChild(corda);
  });

  // Distância entre a borda esquerda da pista e o começo do trecho posicionado:
  // o trilho fixo mais a folga, para os primeiros acordes não sumirem ao dar play.
  const trilho = pista.querySelector('.trilho');
  const folga = document.getElementById('folga');
  function recuoDoTrecho() {
    return trilho.offsetWidth + folga.offsetWidth;
  }

  let secoes = [];
  let atalhos = [];
  const semAnimacao = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Troca a música da página: desmonta os trechos atuais e monta os novos. */
  function carregarMusica(musica) {
    pausar();
    secoes.forEach((secao) => secao.remove());
    nav.textContent = '';
    secoes = [];
    atalhos = [];
    colunasDaMusica = [];
    linhaDoTempo = [];

    document.title = musica.titulo + ' · Cifras';
    document.getElementById('titulo').textContent = musica.titulo;
    musicaAtual = musica;

    musica.trechos.forEach((trecho, i) => {
      const secao = montarTrecho(musica, trecho, i);
      pista.appendChild(secao);
      secoes.push(secao);

      const botao = el('button', '', trecho.atalho);
      botao.type = 'button';
      botao.addEventListener('click', () => {
        // Com a rolagem automática ligada, a animação suave seria interrompida a cada quadro.
        const direto = tocando || semAnimacao.matches;
        pista.scrollTo({ left: secao.offsetLeft - recuoDoTrecho(), behavior: direto ? 'auto' : 'smooth' });
      });
      nav.appendChild(botao);
      atalhos.push(botao);
    });

    pista.scrollLeft = 0;
    marcarTrechoAtual();
    botaoSom.hidden = !colunasDaMusica.some((c) => c.ritmo);
    botaoTimbre.hidden = botaoSom.hidden;
  }

  /* ---------- Instrumentos: violão (cifra e tablatura) ou teclado (notas descendo) ---------- */

  const TECLADOS = window.TECLADOS || [];
  const palco = document.getElementById('palco');
  const instrumentos = document.getElementById('instrumentos');
  let instrumento = 'violao';
  let musicaAtual = null;

  function tecladoDe(musica) {
    return TECLADOS.find((t) => t.id === musica.id) || null;
  }

  /* O violão vem dos trechos da própria música: sem trechos, não há o que mostrar. */
  function temViolao(musica) {
    return !!(musica.trechos && musica.trechos.length);
  }

  const VOZES = window.VOZES || [];
  const canto = document.getElementById('canto');

  function vozDe(musica) {
    return VOZES.find((v) => v.id === musica.id) || null;
  }

  /*
   * A letra de cada nota, quando ela existe nesta máquina.
   *
   * As letras têm direito autoral e não vão para este repositório, como diz o README. Mas a
   * tela de voz sabe desenhar a sílaba em cada barra, e localmente isso vale a pena. Então a
   * letra vem de fora: "musicas/<id>-voz-letra.json", um arquivo com { "notas": ... } no mesmo
   * formato do campo "notas", já com a sílaba em cada nota. Aceita o texto inteiro ou uma
   * lista de linhas, que é como os arquivos do repositório se escrevem; a tela quer o texto.
   *
   * Se o arquivo não estiver lá, o pedido falha e nada muda: a tela fica sem letra, que é o
   * que acontece no site publicado. A música é montada antes de pedir a letra, para a tela
   * não esperar por um arquivo que quase nunca existe; se ela vier, a tela é montada de novo.
   */
  const letrasPedidas = new Map();
  function temSilaba(voz) {
    const texto = Array.isArray(voz.notas) ? voz.notas.join(' ') : String(voz.notas || '');
    // O "~" da ligadura também ocupa o quarto campo, e não é sílaba: as músicas têm dezenas
    // deles e nenhuma letra, então contá-los faria a letra nunca ser pedida.
    return texto.trim().split(/\s+/).some((n) => {
      const silaba = n.split(':')[3];
      return Boolean(silaba) && silaba !== '~';
    });
  }
  function letraLocal(voz) {
    // Os exercícios já trazem a sílaba no próprio arquivo: pedir letra para eles seria um
    // 404 à toa em toda abertura. Só as músicas, que foram extraídas por altura, ficam sem.
    if (!voz || voz.comLetra || temSilaba(voz)) return Promise.resolve(false);
    if (!letrasPedidas.has(voz.id)) {
      letrasPedidas.set(voz.id, fetch('musicas/' + voz.id + '-voz-letra.json', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((dados) => {
          const cru = dados && dados.notas;
          const texto = Array.isArray(cru) ? cru.join(' ') : cru;
          if (typeof texto !== 'string' || !texto.trim()) return false;
          voz.notas = texto;
          voz.comLetra = true;
          return true;
        })
        .catch(() => false));
    }
    return letrasPedidas.get(voz.id);
  }

  /* Mostra a tela do instrumento pedido, se a música tiver uma versão para ele. */
  function mostrarInstrumento(qual) {
    pausar();
    inicio.hidden = true;
    seletorCaixa.hidden = false;
    botaoVoltar.hidden = false;
    const violao = temViolao(musicaAtual);
    const teclado = tecladoDe(musicaAtual);
    const voz = vozDe(musicaAtual);
    // O endereço manda, quando a música tem o instrumento pedido. Quando não tem
    // — um exercício de canto só existe no teclado —, abre no primeiro que ela tem,
    // em vez de cair no violão e mostrar uma tela vazia.
    instrumento =
      qual === 'teclado' && teclado ? 'teclado' :
      qual === 'voz' && voz ? 'voz' :
      violao ? 'violao' :
      teclado ? 'teclado' :
      voz ? 'voz' : 'violao';
    const noTeclado = instrumento === 'teclado';
    const naVoz = instrumento === 'voz';
    const foraDoViolao = noTeclado || naVoz;

    const tem = { violao: violao, teclado: !!teclado, voz: !!voz };
    // Com um instrumento só não há para onde alternar, e o grupo inteiro some.
    instrumentos.hidden = Object.keys(tem).filter((id) => tem[id]).length < 2;
    instrumentos.querySelectorAll('button').forEach((botao) => {
      botao.setAttribute('aria-pressed', String(botao.dataset.instrumento === instrumento));
      botao.hidden = !tem[botao.dataset.instrumento];
    });
    pista.hidden = foraDoViolao;
    nav.hidden = foraDoViolao;
    palco.hidden = !noTeclado;
    canto.hidden = !naVoz;
    definirTela(instrumento);

    // Sem barra, o transporte é a mesma pílula flutuante nas três telas. No teclado
    // e na voz ela fica sempre à mão; no violão, só quando "Rolagem" a chama.
    // No teclado e na voz o transporte está sempre lá: não há o que fechar.
    controle.classList.toggle('controle--fixo', foraDoViolao);
    controle.hidden = !foraDoViolao;
    botaoRolagem.hidden = foraDoViolao;
    botaoSom.hidden = foraDoViolao || !colunasDaMusica.some((c) => c.ritmo);
    botaoTimbre.hidden = botaoSom.hidden;
    botaoRolagem.setAttribute('aria-expanded', 'false');

    if (noTeclado) {
      window.Teclado.montar(teclado);
      document.getElementById('subtitulo').textContent =
        teclado.artista + ' · teclado · tom de ' + teclado.tom + ' · ' + teclado.bpm + ' bpm';
    } else if (naVoz) {
      window.Voz.montar(voz, teclado);
      document.getElementById('subtitulo').textContent = voz.artista + ' · voz · tom de ' + voz.tom;
      // Se a letra existir nesta máquina, remonta com ela. Ver letraLocal().
      letraLocal(voz).then((veio) => {
        if (veio && musicaAtual && musicaAtual.id === voz.id) window.Voz.montar(voz, teclado);
      });
    } else {
      document.getElementById('subtitulo').textContent =
        musicaAtual.subtitulo + (musicaAtual.capotraste ? ' · capotraste na ' + musicaAtual.capotraste : '');
    }
  }

  window.Teclado.aoTerminar = () => pausar();
  window.Voz.aoTerminar = () => pausar();

  /* ---------- Rolagem: a roda vertical do mouse move na horizontal ---------- */

  pista.addEventListener('wheel', (e) => {
    if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    e.preventDefault();
    const fator = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? pista.clientWidth : 1;
    pista.scrollLeft += e.deltaY * fator;
  }, { passive: false });

  function marcarTrechoAtual() {
    let atual = 0;
    secoes.forEach((secao, i) => { if (secao.offsetLeft - recuoDoTrecho() - 60 <= pista.scrollLeft) atual = i; });
    atalhos.forEach((botao, i) => {
      if (i === atual) botao.setAttribute('aria-current', 'true');
      else botao.removeAttribute('aria-current');
    });
  }

  pista.addEventListener('scroll', marcarTrechoAtual, { passive: true });

  /* ---------- Rolagem automática ---------- */

  const botaoRolagem = document.getElementById('botao-rolagem');
  const controle = document.getElementById('controle');
  const tocar = document.getElementById('tocar');
  const campoVelocidade = document.getElementById('velocidade');
  const valorVelocidade = document.getElementById('valor-velocidade');

  let velocidade = 1;
  let tocando = false;
  let quadro = 0;
  let ultimoInstante = null;
  let resto = 0; // fração de pixel que sobra entre um quadro e outro

  function noFim() {
    return pista.scrollLeft + pista.clientWidth >= pista.scrollWidth - 1;
  }

  /*
   * ---------- Reprodução das tablaturas com ritmo ----------
   *
   * Quando as frases têm "ritmo", a rolagem deixa de ter velocidade fixa: um
   * relógio anda no tempo da música e a página acompanha, de modo que a coluna
   * tocada passa sempre pela mesma posição da tela, a linha de leitura. A
   * linha do tempo guarda, para cada coluna, onde ela está na página (x) e
   * quando é tocada (t). Fora das colunas com ritmo, a página anda na
   * velocidade de sempre.
   */
  const botaoSom = document.getElementById('som-violao');
  let linhaDoTempo = [];   // pontos { x, t, coluna }, em ordem
  let leitura = 0;         // distância da borda da pista até a linha de leitura
  let relogio = 0;         // segundos de música, em 1×
  let proximaSom = 0;      // próxima coluna a mandar para o som
  let proximaLuz = 0;      // próxima coluna a acender
  let rolagemEsperada = 0;
  let colunaAtual = null;
  const soando = {};       // corda -> número aceso

  function medirLinhaDoTempo() {
    linhaDoTempo = [];
    if (!colunasDaMusica.some((c) => c.ritmo)) return;
    leitura = trilho.offsetWidth + Math.min(220, pista.clientWidth * 0.25);
    const origem = pista.getBoundingClientRect().left - pista.scrollLeft;
    const passoEmSegundos = 60 / (musicaAtual.andamento || 72) / (musicaAtual.passosPorTempo || 4);
    let ponto = { x: leitura, t: 0, coluna: null };
    linhaDoTempo.push(ponto);
    let anterior = null;   // coluna com ritmo imediatamente antes
    colunasDaMusica.forEach((coluna) => {
      if (!coluna.ritmo) { anterior = null; return; }
      const x = coluna.el.getBoundingClientRect().left - origem + 12;
      const t = anterior
        ? ponto.t + anterior.ritmo.passos * passoEmSegundos
        : ponto.t + (x - ponto.x) / PIXELS_POR_SEGUNDO;
      ponto = { x, t, coluna };
      coluna.segundos = coluna.ritmo.passos * passoEmSegundos;
      coluna.passoEmSegundos = passoEmSegundos;
      linhaDoTempo.push(ponto);
      anterior = coluna;
    });
  }

  /* Onde a página está no instante t, e o inverso. Depois do último ponto, velocidade fixa. */
  function xNoTempo(t) {
    const pontos = linhaDoTempo;
    for (let i = 1; i < pontos.length; i++) {
      if (t <= pontos[i].t) {
        const a = pontos[i - 1];
        const b = pontos[i];
        return a.x + (b.x - a.x) * (t - a.t) / Math.max(1e-6, b.t - a.t);
      }
    }
    const fim = pontos[pontos.length - 1];
    return fim.x + (t - fim.t) * PIXELS_POR_SEGUNDO;
  }

  function tempoNoX(x) {
    const pontos = linhaDoTempo;
    for (let i = 1; i < pontos.length; i++) {
      if (x <= pontos[i].x) {
        const a = pontos[i - 1];
        const b = pontos[i];
        return a.t + (b.t - a.t) * (x - a.x) / Math.max(1e-6, b.x - a.x);
      }
    }
    const fim = pontos[pontos.length - 1];
    return fim.t + (x - fim.x) / PIXELS_POR_SEGUNDO;
  }

  function apagarNotas() {
    if (colunaAtual) colunaAtual.el.classList.remove('tab__coluna--atual');
    colunaAtual = null;
    Object.keys(soando).forEach((corda) => {
      soando[corda].classList.remove('soando');
      delete soando[corda];
    });
  }

  /* Acerta o relógio pela posição da página: no começo e quando o usuário rola. */
  function acertarRelogio() {
    relogio = tempoNoX(pista.scrollLeft + leitura);
    proximaSom = linhaDoTempo.findIndex((p) => p.coluna && p.t >= relogio - 0.001);
    if (proximaSom < 0) proximaSom = linhaDoTempo.length;
    proximaLuz = proximaSom;
    rolagemEsperada = pista.scrollLeft;
    window.Violao.silenciar();
    apagarNotas();
  }

  /* Manda as notas da coluna para o som, daqui a "espera" segundos. */
  function tocarColuna(coluna, espera) {
    const cordas = CORDAS.filter((c) => coluna.notas[c]);
    // Na troca de acorde, a mão esquerda sai da posição: o que soava é abafado.
    if (coluna.acorde) window.Violao.abafar(espera, cordas);
    // Batida para baixo vai do bordão para a prima; dedilhado sai junto.
    const ordem = coluna.seta === '↑' ? cordas : cordas.slice().reverse();
    const arrasto = coluna.seta ? 0.018 : 0.004;
    ordem.forEach((corda, i) => {
      const casas = coluna.notas[corda].split(/[hp]/).map((c) => parseInt(c, 10));
      const baixo = corda === ordem[0] && 'EAD'.indexOf(corda) >= 0 && !coluna.seta;
      const forca = coluna.seta ? 0.55 : baixo ? 0.95 : 0.75;
      window.Violao.tocar(corda, casas[0], espera + i * arrasto / velocidade, forca);
      // Ligados (hammer-on e pull-off): a mão direita não toca de novo, então soam mais fracos.
      casas.slice(1).forEach((casa, k) => {
        const passos = coluna.ritmo.ligados[k] !== undefined
          ? coluna.ritmo.ligados[k]
          : Math.min(k + 1, coluna.ritmo.passos * (k + 1) / casas.length);
        window.Violao.tocar(corda, casa, espera + passos * coluna.passoEmSegundos / velocidade, forca * 0.6);
      });
    });
  }

  /* Muda a cor dos números: a coluna tocada agora e as cordas que continuam soando. */
  function acenderColuna(coluna) {
    if (colunaAtual) colunaAtual.el.classList.remove('tab__coluna--atual');
    colunaAtual = coluna;
    coluna.el.classList.add('tab__coluna--atual');
    Object.keys(soando).forEach((corda) => {
      if (coluna.acorde || coluna.numeros[corda]) {
        soando[corda].classList.remove('soando');
        delete soando[corda];
      }
    });
    Object.keys(coluna.numeros).forEach((corda) => {
      soando[corda] = coluna.numeros[corda];
      soando[corda].classList.add('soando');
    });
  }

  function passoComRitmo(dt) {
    // Se a página saiu de onde o relógio a deixou, o usuário rolou: recomeça dali.
    if (Math.abs(pista.scrollLeft - rolagemEsperada) > 2) acertarRelogio();
    relogio += velocidade * dt / 1000;
    // O som é agendado um pouco antes, para não depender do instante exato do quadro.
    while (proximaSom < linhaDoTempo.length && linhaDoTempo[proximaSom].t <= relogio + 0.1 * velocidade) {
      const ponto = linhaDoTempo[proximaSom++];
      if (ponto.coluna) tocarColuna(ponto.coluna, Math.max(0, ponto.t - relogio) / velocidade);
    }
    while (proximaLuz < linhaDoTempo.length && linhaDoTempo[proximaLuz].t <= relogio) {
      const ponto = linhaDoTempo[proximaLuz++];
      if (ponto.coluna) acenderColuna(ponto.coluna);
    }
    pista.scrollLeft = xNoTempo(relogio) - leitura;
    rolagemEsperada = pista.scrollLeft;
    if (noFim()) pausar();
  }

  // Timbre do violão: nylon ou aço. A escolha fica guardada no navegador.
  const botaoTimbre = document.getElementById('timbre-violao');
  const NOMES_DOS_TIMBRES = { nylon: 'Nylon', aco: 'Aço' };

  function mostrarTimbre(nome) {
    const outro = nome === 'nylon' ? 'aco' : 'nylon';
    window.Violao.definirTimbre(nome);
    botaoTimbre.textContent = NOMES_DOS_TIMBRES[nome];
    botaoTimbre.setAttribute('aria-label',
      'Timbre: ' + NOMES_DOS_TIMBRES[nome].toLowerCase() + '. Trocar para ' + NOMES_DOS_TIMBRES[outro].toLowerCase());
  }

  botaoTimbre.addEventListener('click', () => {
    const novo = window.Violao.timbre() === 'nylon' ? 'aco' : 'nylon';
    mostrarTimbre(novo);
    try { localStorage.setItem('cifras.timbre', novo); } catch (erro) { /* sem armazenamento */ }
  });
  try {
    if (localStorage.getItem('cifras.timbre') === 'aco') mostrarTimbre('aco');
  } catch (erro) { /* sem armazenamento */ }

  botaoSom.addEventListener('click', () => {
    const mudo = botaoSom.getAttribute('aria-pressed') !== 'true';
    botaoSom.setAttribute('aria-pressed', String(mudo));
    botaoSom.setAttribute('aria-label', mudo ? 'Ativar som' : 'Silenciar');
    window.Violao.definirMudo(mudo);
  });

  function passo(instante) {
    if (!tocando) return;
    if (ultimoInstante !== null && linhaDoTempo.length) {
      passoComRitmo(Math.min(100, instante - ultimoInstante));
      if (!tocando) return;
    } else if (ultimoInstante !== null) {
      const dt = Math.min(100, instante - ultimoInstante);
      resto += velocidade * PIXELS_POR_SEGUNDO * dt / 1000;
      const pixels = Math.floor(resto);
      if (pixels > 0) {
        resto -= pixels;
        pista.scrollLeft += pixels;
        if (noFim()) { pausar(); return; }
      }
    }
    ultimoInstante = instante;
    quadro = requestAnimationFrame(passo);
  }

  function iniciar() {
    // Em telas baixas, o CSS usa esta classe para esconder o topo enquanto toca.
    document.querySelector('.app').classList.add('app--tocando');
    if (instrumento !== 'violao') {
      (instrumento === 'voz' ? window.Voz : window.Teclado).tocar();
      tocando = true;
      tocar.classList.add('tocando');
      tocar.setAttribute('aria-label', 'Pausar');
      acordar();
      return;
    }
    if (noFim()) pista.scrollLeft = 0;
    medirLinhaDoTempo();
    if (linhaDoTempo.length) {
      // O som só pode ser ligado a partir de um toque do usuário, como este.
      const usadas = [];
      colunasDaMusica.forEach((c) => Object.keys(c.notas).forEach((corda) => {
        c.notas[corda].split(/[hp]/).forEach((casa) => usadas.push(window.Violao.SOLTAS[corda] + parseInt(casa, 10)));
      }));
      window.Violao.preparar(usadas);
      acertarRelogio();
    }
    tocando = true;
    ultimoInstante = null;
    resto = 0;
    tocar.classList.add('tocando');
    tocar.setAttribute('aria-label', 'Pausar rolagem');
    acordar();
    quadro = requestAnimationFrame(passo);
  }

  function pausar() {
    document.querySelector('.app').classList.remove('app--tocando');
    tocando = false;
    window.Teclado.pausar();
    window.Voz.pausar();
    window.Violao.silenciar();
    cancelAnimationFrame(quadro);
    tocar.classList.remove('tocando');
    tocar.setAttribute('aria-label', 'Iniciar rolagem');
    acordar();
  }

  function definirVelocidade(valor) {
    velocidade = Math.min(VEL_MAX, Math.max(VEL_MIN, valor));
    window.Teclado.definirVelocidade(velocidade);
    window.Voz.definirVelocidade(velocidade);
    campoVelocidade.value = String(velocidade);
    valorVelocidade.textContent = velocidade.toFixed(2).replace('.', ',') + '×';
  }

  function mostrarControle(mostrar) {
    if (!mostrar) pausar();
    controle.hidden = !mostrar;
    botaoRolagem.setAttribute('aria-expanded', String(mostrar));
  }

  botaoRolagem.addEventListener('click', () => mostrarControle(controle.hidden));
  document.getElementById('fechar').addEventListener('click', () => mostrarControle(false));
  tocar.addEventListener('click', () => (tocando ? pausar() : iniciar()));
  campoVelocidade.addEventListener('input', () => definirVelocidade(parseFloat(campoVelocidade.value) || 1));
  document.getElementById('mais-devagar').addEventListener('click', () => definirVelocidade(velocidade - VEL_PASSO));
  document.getElementById('mais-rapido').addEventListener('click', () => definirVelocidade(velocidade + VEL_PASSO));

  definirVelocidade(1);

  /* ---------- Tela cheia ---------- */

  // O iPhone não permite tela cheia para páginas; lá, o caminho é instalar o site
  // pela opção "Adicionar à Tela de Início". O botão só aparece onde funciona.
  const botaoTelaCheia = document.getElementById('tela-cheia');
  const raizDaPagina = document.documentElement;
  const pedirTelaCheia = raizDaPagina.requestFullscreen || raizDaPagina.webkitRequestFullscreen;
  const emTelaCheia = () => Boolean(document.fullscreenElement || document.webkitFullscreenElement);

  if (pedirTelaCheia && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) {
    botaoTelaCheia.hidden = false;
    botaoTelaCheia.addEventListener('click', () => {
      if (emTelaCheia()) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        return;
      }
      Promise.resolve(pedirTelaCheia.call(raizDaPagina)).then(() => {
        // Deitar a tela só é permitido em tela cheia, e nem todo aparelho aceita.
        if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
      }).catch(() => {});
    });
    const aoMudar = () => {
      botaoTelaCheia.setAttribute('aria-pressed', String(emTelaCheia()));
      botaoTelaCheia.setAttribute('aria-label', emTelaCheia() ? 'Sair da tela cheia' : 'Tela cheia');
    };
    document.addEventListener('fullscreenchange', aoMudar);
    document.addEventListener('webkitfullscreenchange', aoMudar);
  }

  /* ---------- Página inicial: a lista de músicas, com filtro por instrumento ---------- */

  const inicio = document.getElementById('inicio');
  const listaInicio = document.getElementById('inicio-lista');
  const chipsInicio = document.getElementById('inicio-chips');
  const resumoInicio = document.getElementById('inicio-resumo');
  const botaoVoltar = document.getElementById('voltar');
  const seletorCaixa = document.getElementById('seletor-caixa');

  // Cada instrumento com o seu ícone, desenhado em um traço só.
  const INSTRUMENTOS = [
    { id: 'violao', nome: 'Violão', desenho: 'M21 3.5l-3.4 3.4 M12.6 11.4L17 7 M15 15a6 6 0 1 1-12 0 6 6 0 0 1 12 0 M10.6 15a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 0 1 3.2 0' },
    { id: 'teclado', nome: 'Teclado', desenho: 'M2.5 7.5h19v9h-19z M7.5 7.5v5.5 M12 7.5v5.5 M16.5 7.5v5.5' },
    { id: 'voz', nome: 'Voz', desenho: 'M12 3.5a2.6 2.6 0 0 1 2.6 2.6v4.3a2.6 2.6 0 0 1-5.2 0V6.1A2.6 2.6 0 0 1 12 3.5z M5.5 11a6.5 6.5 0 0 0 13 0 M12 17.5v3' }
  ];
  const DESENHO_TODOS = 'M4 7h16 M4 12h16 M4 17h16';
  let linhasDaLista = [];

  function icone(desenho, tamanho) {
    const no = document.createElementNS(SVG, 'svg');
    Object.entries({ viewBox: '0 0 24 24', width: tamanho, height: tamanho, fill: 'none', stroke: 'currentColor',
      'stroke-width': '1.7', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })
      .forEach(([k, v]) => no.setAttribute(k, v));
    const traco = document.createElementNS(SVG, 'path');
    traco.setAttribute('d', desenho);
    no.appendChild(traco);
    return no;
  }

  /* Os instrumentos que a música já tem: o violão vem dos trechos, os outros dos arquivos próprios. */
  function instrumentosDe(musica) {
    const tem = [];
    if (temViolao(musica)) tem.push('violao');
    if (tecladoDe(musica)) tem.push('teclado');
    if (vozDe(musica)) tem.push('voz');
    return tem;
  }

  function montarInicio() {
    [{ id: 'todos', nome: 'Todos', desenho: DESENHO_TODOS }].concat(INSTRUMENTOS).forEach((opcao) => {
      const botao = el('button');
      botao.type = 'button';
      botao.dataset.filtro = opcao.id;
      // No celular o nome some e fica só o ícone, então o rótulo vai por extenso aqui.
      botao.setAttribute('aria-label', opcao.id === 'todos' ? 'Mostrar todas as músicas' : 'Mostrar só as músicas com ' + opcao.nome.toLowerCase());
      botao.appendChild(icone(opcao.desenho, 17));
      botao.appendChild(el('span', 'chip__nome', opcao.nome));
      chipsInicio.appendChild(botao);
    });

    linhasDaLista = MUSICAS.map((musica) => {
      const tem = instrumentosDe(musica);
      const item = el('li', 'lista__item');
      const esquerda = el('div', 'lista__musica');
      const numero = el('span', 'lista__numero');
      numero.setAttribute('aria-hidden', 'true');
      const texto = el('div', 'lista__texto');
      const titulo = el('a', 'lista__titulo', musica.titulo);
      titulo.href = '#' + musica.id;
      texto.appendChild(titulo);
      texto.appendChild(el('span', 'lista__artista', musica.artista));
      esquerda.appendChild(numero);
      esquerda.appendChild(texto);
      item.appendChild(esquerda);

      const botoes = el('div', 'lista__instrumentos');
      const links = {};
      tem.forEach((id) => {
        const dados = INSTRUMENTOS.find((x) => x.id === id);
        const link = el('a', 'inst');
        link.href = '#' + musica.id + (id === 'violao' ? '' : '/' + id);
        link.setAttribute('aria-label', musica.titulo + ', ' + dados.nome);
        link.appendChild(icone(dados.desenho, 16));
        link.appendChild(el('span', 'inst__nome', dados.nome));
        botoes.appendChild(link);
        links[id] = link;
      });
      item.appendChild(botoes);
      listaInicio.appendChild(item);
      return { tem, item, numero, links };
    });
    filtrarInicio('todos');
  }

  /* Deixa na lista só as músicas que têm o instrumento, e marca o botão dele em cada linha. */
  function filtrarInicio(qual) {
    chipsInicio.querySelectorAll('button').forEach((botao) => {
      botao.setAttribute('aria-pressed', String(botao.dataset.filtro === qual));
    });
    let visiveis = 0;
    linhasDaLista.forEach((linha) => {
      const mostra = qual === 'todos' || linha.tem.indexOf(qual) >= 0;
      linha.item.hidden = !mostra;
      if (mostra) linha.numero.textContent = String(++visiveis).padStart(2, '0');
      Object.keys(linha.links).forEach((id) => linha.links[id].classList.toggle('inst--marcado', id === qual));
    });
    const quantas = visiveis === 1 ? '1 música' : visiveis + ' músicas';
    const instrumento = INSTRUMENTOS.find((x) => x.id === qual);
    resumoInicio.textContent = quantas + (instrumento ? ' · só com ' + instrumento.nome.toLowerCase() : ' · todos os instrumentos');
  }

  chipsInicio.addEventListener('click', (e) => {
    const botao = e.target.closest('button[data-filtro]');
    if (botao) filtrarInicio(botao.dataset.filtro);
  });

  /* A lista no lugar das telas de tocar: é o que aparece quando o endereço não tem música. */
  function mostrarInicio() {
    pausar();
    inicio.hidden = false;
    pista.hidden = true;
    palco.hidden = true;
    canto.hidden = true;
    nav.hidden = true;
    instrumentos.hidden = true;
    seletorCaixa.hidden = true;
    botaoVoltar.hidden = true;
    botaoRolagem.hidden = true;
    botaoSom.hidden = true;
    botaoTimbre.hidden = true;
    controle.hidden = true;
    definirTela('inicio');
    document.getElementById('titulo').textContent = 'Cifras';
    document.getElementById('subtitulo').textContent = 'Escolha a música e o instrumento para abrir a tela de tocar.';
    document.title = 'Cifras';
  }

  botaoVoltar.addEventListener('click', () => { location.hash = ''; });

  /* ---------- Repertório: a música escolhida fica no endereço, depois do # ---------- */

  const seletor = document.getElementById('seletor-musica');
  MUSICAS.forEach((musica) => {
    const opcao = el('option', '', musica.titulo + ' · ' + musica.artista);
    opcao.value = musica.id;
    seletor.appendChild(opcao);
  });

  // O endereço guarda a música e, se for o caso, o instrumento: #all-of-me/teclado, #ressuscita-me/voz
  function lerEndereco() {
    const [id, qual] = decodeURIComponent(location.hash.slice(1)).split('/');
    // Sem música no endereço, a página mostra a lista.
    return { musica: MUSICAS.find((m) => m.id === id), instrumento: qual || 'violao' };
  }

  function mostrarMusicaDoEndereco() {
    const pedido = lerEndereco();
    if (!pedido.musica) { mostrarInicio(); return; }
    seletor.value = pedido.musica.id;
    if (pedido.musica !== musicaAtual) carregarMusica(pedido.musica);
    mostrarInstrumento(pedido.instrumento);
  }

  seletor.addEventListener('change', () => {
    // Mantém o instrumento ao trocar de música, se a nova música também tiver.
    const nova = MUSICAS.find((m) => m.id === seletor.value);
    const mantem = (instrumento === 'teclado' && tecladoDe(nova)) || (instrumento === 'voz' && vozDe(nova));
    location.hash = seletor.value + (mantem ? '/' + instrumento : '');
  });
  instrumentos.addEventListener('click', (e) => {
    const botao = e.target.closest('button[data-instrumento]');
    if (!botao) return;
    location.hash = musicaAtual.id + (botao.dataset.instrumento === 'violao' ? '' : '/' + botao.dataset.instrumento);
  });
  /* ---------- "Saiba mais" ----------
   *
   * Sem barra, cada controle mora junto do que ele muda: a posição é o fio no alto do
   * palco, o transporte é a pílula flutuante, a guia fica ao lado da régua de alturas,
   * o acompanhamento na faixa dele e a leitura das notas ao pé do teclado. O que
   * sobra é explicação, e explicação mora na folha — uma seção por tela.
   */
  const folha = document.getElementById('folha-ajuda');
  const botaoAjuda = document.getElementById('ajuda');
  const secoesDaFolha = folha.querySelectorAll('[data-tela]');
  const NOMES_DA_TELA = { inicio: 'Lista de músicas', violao: 'Violão', teclado: 'Teclado', voz: 'Voz' };
  let telaAtual = 'inicio';

  /* Guarda em que tela estamos: é o que a folha segue. */
  function definirTela(qual) {
    telaAtual = qual;
    if (!folha.hidden) mostrarFolha(true);
    acordar();
  }

  function mostrarFolha(mostrar) {
    folha.hidden = !mostrar;
    botaoAjuda.setAttribute('aria-expanded', String(mostrar));
    if (!mostrar) return;
    secoesDaFolha.forEach((secao) => { secao.hidden = secao.dataset.tela !== telaAtual; });
    document.getElementById('folha-titulo').textContent = 'Saiba mais · ' + (NOMES_DA_TELA[telaAtual] || '');
    document.getElementById('folha-fechar').focus();
  }

  botaoAjuda.addEventListener('click', () => mostrarFolha(folha.hidden));
  document.getElementById('folha-fechar').addEventListener('click', () => {
    mostrarFolha(false);
    botaoAjuda.focus();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !folha.hidden) { mostrarFolha(false); botaoAjuda.focus(); }
  });

  /* ---------- Sossego: os controles somem enquanto a música anda ----------
   *
   * Flutuando sobre o palco, eles tapariam notas. Então seguem a regra de qualquer
   * tocador de vídeo: enquanto a música anda e ninguém mexe no mouse, eles desaparecem;
   * qualquer movimento, toque, tecla ou pausa os traz de volta. O fio da posição fica,
   * porque é fino e é o que diz onde a música está.
   */
  const ESPERA_ATE_SUMIR = 2600;
  const app = document.querySelector('.app');
  let contagemDoSossego = null;

  function acordar() {
    app.classList.remove('app--quieto');
    clearTimeout(contagemDoSossego);
    // Parado, os controles ficam: não há o que tapar que o usuário não possa reler.
    if (!tocando || instrumento === 'violao') return;
    contagemDoSossego = setTimeout(sossegar, ESPERA_ATE_SUMIR);
  }

  /*
   * Só o foco do teclado segura os controles em cena. O do mouse não serve: clicar em
   * "tocar" deixa o foco no próprio botão, e tratar isso como uso prenderia os
   * controles para sempre — justo na hora em que eles deviam sair da frente.
   */
  function pelaTecla(elemento) {
    try { return elemento.matches(':focus-visible'); } catch (erro) { return false; }
  }

  function sossegar() {
    if (!tocando || instrumento === 'violao') return;
    const foco = document.activeElement;
    const emUso = !folha.hidden ||
      Boolean(foco && foco.closest('.flutua, .controle, .regua') && pelaTecla(foco));
    // Em uso, não some: volta a perguntar mais tarde, em vez de desistir.
    if (emUso) { contagemDoSossego = setTimeout(sossegar, ESPERA_ATE_SUMIR); return; }
    app.classList.add('app--quieto');
  }

  ['pointermove', 'pointerdown', 'keydown', 'wheel', 'focusin'].forEach((evento) => {
    document.addEventListener(evento, acordar, { passive: true });
  });
  window.Cifras = Object.assign(window.Cifras || {}, { acordar: acordar });

  montarInicio();
  window.addEventListener('hashchange', mostrarMusicaDoEndereco);
  mostrarMusicaDoEndereco();
})();

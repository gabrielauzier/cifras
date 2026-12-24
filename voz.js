/*
 * Tela de voz: as notas da melodia passam na horizontal, cada uma na linha da
 * sua altura, e devem ser cantadas quando tocam a linha de leitura. Uma guia
 * sintetizada toca a melodia para servir de referência.
 *
 * O acompanhamento vem de um de dois lugares, escolhidos no seletor "Acompanhamento":
 * - a versão de teclado da mesma música, quando a voz diz como as duas se encaixam
 *   ("acompanhamento.teclado"): o teclado aparece embaixo, na mesma linha de leitura,
 *   e toca com som de piano;
 * - a própria gravação de onde a melodia saiu, sem o canto ("acompanhamento.gravado"):
 *   um arquivo de áudio que toca junto. Como é a mesma execução, ele já nasce no tempo
 *   certo, sem encaixe a medir, e por isso não tem notas para desenhar.
 */
window.Voz = (function () {
  'use strict';

  const NOMES = ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Lá♯', 'Si'];
  const PX_POR_SEGUNDO = 140;
  const RESPIRO = 0.8;   // pausa, em segundos, a partir da qual começa uma frase nova
  const SVG = 'http://www.w3.org/2000/svg';

  const tela = document.querySelector('.app');
  const corpo = document.getElementById('voz-corpo');
  const rolo = document.getElementById('voz-rolo');
  const camada = document.getElementById('voz-notas');
  const camadaLetra = document.getElementById('voz-letra-fichas');
  const faixas = document.getElementById('voz-faixas');
  const nomes = document.getElementById('voz-nomes');
  const campoPosicao = document.getElementById('voz-posicao');
  const tempoAtual = document.getElementById('voz-tempo');
  const tempoTotal = document.getElementById('voz-total');
  const botaoMudo = document.getElementById('voz-mudo');
  const campoVolume = document.getElementById('voz-volume');
  const rotuloOitava = document.getElementById('voz-oitava');
  // Acompanhamento
  const camadaAcomp = document.getElementById('voz-acomp-notas');   // sobre a grade da voz (edição)
  const faixaAcomp = document.getElementById('voz-acomp-faixa');    // faixa própria, abaixo da grade
  const teclasAcomp = document.getElementById('voz-acomp-teclas');
  const vazioAcomp = document.getElementById('voz-acomp-vazio');
  const opcoesAcomp = document.getElementById('voz-acomp-opcoes');
  const avisoTransposicao = document.getElementById('voz-acomp-transposicao');
  const mudoAcomp = document.getElementById('voz-acomp-mudo');
  const volumeAcomp = document.getElementById('voz-acomp-volume');

  let notas = [];        // voz: { ini, fim, midi, linha, el }
  let pontes = [];       // ligaduras: { de, para, el }, entre duas notas da mesma sílaba
  let cantando = new Set(); // notas cuja sílaba está soando, nela mesma ou em uma nota ligada
  // Modo de edição
  let vozAtual = null;
  let editando = false;
  let selecionada = null;   // a nota escolhida para alterar
  let historico = [];       // estados anteriores, para desfazer
  let linhaEscolhida = null; // altura (MIDI) da linha destacada pelo clique no nome da nota
  let faixasDaVoz = [];      // as faixas de fundo, na mesma ordem dos nomes
  let acomp = [];        // acompanhamento: { ini, fim, midi, mao, el }
  let comAcomp = false;  // a música tem acompanhamento de teclado?
  let acompLigado = true;
  let encaixeGravado = null;  // o que o arquivo da música diz: { audio, audioInicio }
  let acompAtual = 'teclado';
  let comeco = 0;        // o acompanhamento pode começar antes da voz (tempo negativo)
  let duracao = 0;
  let maisAguda = 0;
  let linhas = [];       // elementos dos nomes, da mais aguda para a mais grave
  let tempo = 0;
  let tocando = false;
  let velocidade = 1;
  let quadro = 0;
  let ultimoInstante = null;
  let oitava = 0;
  let acesas = new Set();      // índices das notas da voz sobre a linha de leitura
  let acesasAcomp = new Set(); // idem, do acompanhamento
  let compassosDoAcomp = [];   // instante em que começa cada compasso do acompanhamento
  let teclas = {};             // midi -> tecla do teclado em pé, ao lado da faixa

  function el(tag, classe, texto) {
    const no = document.createElement(tag);
    if (classe) no.className = classe;
    if (texto !== undefined) no.textContent = texto;
    return no;
  }

  function relogio(segundos) {
    const s = Math.max(0, Math.round(segundos));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  function lerNotas(texto) {
    return texto.split(' ').filter(Boolean).map((item) => {
      const [ini, dur, midi, silaba] = item.split(':');
      // Um til no lugar da sílaba: a nota continua a sílaba da anterior (ligadura).
      const ligada = silaba === '~';
      return { ini: parseFloat(ini), fim: parseFloat(ini) + parseFloat(dur), midi: parseInt(midi, 10), ligada, silaba: ligada ? '' : (silaba || '').replace(/_/g, ' ') };
    }).sort((a, b) => a.ini - b.ini);
  }

  /* ---------- Montagem ---------- */

  /* Lê o acompanhamento: as notas do teclado no tempo e no tom da voz. O desenho vem depois. */
  function montarAcompanhamento(voz, teclado) {
    const encaixe = voz.acompanhamento && voz.acompanhamento.teclado;
    descartarGravado();
    encaixeGravado = (voz.acompanhamento && voz.acompanhamento.gravado) || null;
    acomp = [];
    compassosDoAcomp = [];
    comAcomp = Boolean(encaixe && teclado && window.Notacao);
    // A barra do acompanhamento some só quando não há nem teclado nem gravação.
    corpo.classList.toggle('canto__corpo--sem-acomp', !comAcomp && !encaixeGravado);
    tela.classList.toggle('app--sem-acomp', !comAcomp && !encaixeGravado);
    if (!comAcomp) return;

    const transpor = encaixe.transpor || 0;
    acomp = window.Notacao.lerNotas(teclado).map((n) => ({
      ini: encaixe.inicio + n.ini * encaixe.passo,
      fim: encaixe.inicio + (n.ini + n.dur) * encaixe.passo,
      midi: n.midi + transpor,
      mao: n.mao
    }));
    const porCompasso = teclado.temposPorCompasso * teclado.passosPorTempo;
    const total = Math.ceil(Math.max(...acomp.map((n) => n.fim - encaixe.inicio)) / (porCompasso * encaixe.passo));
    for (let c = 0; c < total; c++) compassosDoAcomp.push(encaixe.inicio + c * porCompasso * encaixe.passo);

    avisoTransposicao.hidden = transpor === 0;
    if (transpor !== 0) {
      const semitons = Math.abs(transpor) + (Math.abs(transpor) === 1 ? ' semitom' : ' semitons');
      avisoTransposicao.textContent = 'Transposto ' + (transpor > 0 ? '+' : '−') + semitons + ' · de ' + teclado.tom + ' para ' + voz.tom;
    }
  }

  /*
   * O acompanhamento tem dois jeitos de aparecer:
   * - no modo normal, em uma faixa própria abaixo da grade, com as duas mãos em cores diferentes
   *   e um teclado em pé que acende as teclas que soam;
   * - no modo de edição, no fundo da grade da voz, para comparar nota a nota com a melodia.
   */
  function desenharAcompanhamento() {
    camadaAcomp.textContent = '';
    faixaAcomp.textContent = '';
    teclasAcomp.textContent = '';
    teclas = {};
    acesasAcomp = new Set();
    corpo.classList.toggle('canto__corpo--acomp-no-fundo', comAcomp && editando);
    tela.classList.toggle('app--acomp-no-fundo', comAcomp && editando);
    if (!comAcomp) return;
    if (editando) desenharAcompanhamentoNaGrade();
    else desenharFaixaDoAcompanhamento();
  }

  /* Modo normal: a faixa abaixo da grade, nas alturas reais do teclado. */
  function desenharFaixaDoAcompanhamento() {
    const alturas = acomp.map((n) => n.midi);
    const aguda = Math.max(...alturas);
    const grave = Math.min(...alturas);
    const total = aguda - grave + 1;
    corpo.style.setProperty('--teclas', String(total));
    for (let midi = aguda; midi >= grave; midi--) {
      const preta = NOMES[midi % 12].indexOf('♯') >= 0;
      const tecla = el('span', 'acomp__tecla' + (preta ? ' acomp__tecla--preta' : ''));
      teclasAcomp.appendChild(tecla);
      teclas[midi] = tecla;
      if (midi % 12 === 0) {
        const rotulo = el('span', 'acomp__oitava', 'Dó ' + (midi / 12 - 1));
        rotulo.style.top = 'calc(5px + (100% - 22px) * ' + ((aguda - midi + 0.5) / total) + ')';
        teclasAcomp.appendChild(rotulo);
      }
    }
    compassosDoAcomp.forEach((inicio, c) => {
      const linha = el('span', 'acomp__divisa');
      linha.style.left = (inicio * PX_POR_SEGUNDO) + 'px';
      linha.appendChild(el('span', '', String(c + 1)));
      faixaAcomp.appendChild(linha);
    });
    acomp.forEach((nota) => {
      const tira = el('span', 'acomp__tira acomp__tira--' + nota.mao);
      tira.style.left = (nota.ini * PX_POR_SEGUNDO) + 'px';
      tira.style.width = Math.max(5, (nota.fim - nota.ini) * PX_POR_SEGUNDO - 2) + 'px';
      tira.style.setProperty('--i', String(aguda - nota.midi));
      faixaAcomp.appendChild(tira);
      nota.el = tira;
      nota.linha = -1;
      nota.passada = undefined;
    });
  }

  /*
   * Modo de edição: cada nota é um bloco que preenche a linha inteira da sua altura, no fundo
   * da grade da voz. O teclado toca em outras oitavas (a melodia acima, o baixo abaixo), então
   * cada nota vai para a linha de mesmo nome, na oitava mais próxima da voz.
   */
  function desenharAcompanhamentoNaGrade() {
    const maisGrave = maisAguda - linhas.length + 1;
    compassosDoAcomp.forEach((inicio, c) => {
      const linha = el('span', 'acomp__compasso');
      linha.style.left = (inicio * PX_POR_SEGUNDO) + 'px';
      linha.appendChild(el('span', '', String(c + 1)));
      camadaAcomp.appendChild(linha);
    });
    // A oitava escolhida é a mais próxima do que a voz canta naquele instante, para a melodia do
    // teclado cair sobre a da voz. Sem voz por perto, vale a altura mais comum da voz.
    const ordenadas = notas.map((n) => n.midi).sort((x, y) => x - y);
    const centro = ordenadas.length ? ordenadas[Math.floor(ordenadas.length / 2)] : 60;
    let v = 0;
    acomp.forEach((nota) => {
      while (v < notas.length - 1 && notas[v].fim < nota.ini - 0.5) v++;
      let referencia = centro, perto = Infinity;
      for (let k = v; k < notas.length && notas[k].ini < nota.fim + 0.5; k++) {
        const distancia = Math.max(0, notas[k].ini - nota.fim, nota.ini - notas[k].fim);
        if (distancia < perto) { perto = distancia; referencia = notas[k].midi; }
      }
      let altura = nota.midi + 12 * Math.round((referencia - nota.midi) / 12);
      while (altura > maisAguda) altura -= 12;
      while (altura < maisGrave) altura += 12;
      nota.linha = altura <= maisAguda ? maisAguda - altura : -1;   // -1: a grade não tem essa nota
      nota.passada = undefined;
      const bloco = el('span', 'acomp__nota');
      bloco.style.left = (nota.ini * PX_POR_SEGUNDO) + 'px';
      bloco.style.width = Math.max(5, (nota.fim - nota.ini) * PX_POR_SEGUNDO - 2) + 'px';
      bloco.style.setProperty('--i', String(nota.linha));
      if (nota.linha >= 0) camadaAcomp.appendChild(bloco);
      nota.el = bloco;
    });
  }

  /*
   * Ligaduras: quando uma sílaba passa por mais de uma nota, um traço fino sai do fim de
   * uma barra e entra no começo da seguinte. A sílaba fica escrita só na primeira.
   */
  function montarPontes() {
    pontes = [];
    let dona = null;   // a nota que traz a sílaba do grupo
    notas.forEach((nota, i) => {
      const anterior = notas[i - 1];
      if (!nota.ligada || !anterior) { dona = nota; nota.dona = nota; return; }
      nota.dona = dona || anterior;
      const desenho = document.createElementNS(SVG, 'svg');
      desenho.setAttribute('class', 'canto__ponte');
      desenho.setAttribute('viewBox', '0 0 100 100');
      desenho.setAttribute('preserveAspectRatio', 'none');
      desenho.setAttribute('aria-hidden', 'true');
      const traco = document.createElementNS(SVG, 'path');
      const sobe = nota.linha < anterior.linha;
      const igual = nota.linha === anterior.linha;
      // Na caixa do desenho, 0 é o alto e 100 é embaixo; a curva vai de uma barra à outra.
      traco.setAttribute('d', igual ? 'M0 50H100' : sobe ? 'M0 100C50 100 50 0 100 0' : 'M0 0C50 0 50 100 100 100');
      desenho.appendChild(traco);
      const x1 = anterior.fim * PX_POR_SEGUNDO - 5;
      const x2 = nota.ini * PX_POR_SEGUNDO + 2;
      desenho.style.left = x1 + 'px';
      desenho.style.width = Math.max(8, x2 - x1) + 'px';
      desenho.style.setProperty('--i', String(Math.min(nota.linha, anterior.linha)));
      desenho.style.setProperty('--salto', String(Math.abs(nota.linha - anterior.linha)));
      camada.appendChild(desenho);
      pontes.push({ de: anterior, para: nota, el: desenho });
    });
  }

  /* Monta as linhas de altura e as barras da voz a partir da lista "notas". */
  function construirVoz() {
    const alturas = notas.length ? notas.map((n) => n.midi) : [60];
    // No modo de edição sobram linhas acima e abaixo, para dar onde pôr uma nota fora da extensão.
    const folga = editando ? 2 : 1;
    maisAguda = Math.max(...alturas) + folga;
    const maisGrave = Math.min(...alturas) - folga;
    const total = maisAguda - maisGrave + 1;

    nomes.textContent = '';
    faixas.textContent = '';
    camada.textContent = '';
    linhas = [];
    faixasDaVoz = [];
    corpo.style.setProperty('--linhas', String(total));
    for (let midi = maisAguda; midi >= maisGrave; midi--) {
      const nome = NOMES[midi % 12];
      const sustenido = nome.indexOf('♯') >= 0;
      // O nome é um botão: clicar nele destaca a linha inteira daquela altura.
      const rotulo = el('button', 'canto__nome' + (sustenido ? ' canto__nome--sustenido' : ''));
      rotulo.type = 'button';
      rotulo.dataset.midi = String(midi);
      rotulo.setAttribute('aria-label', 'Destacar a linha de ' + nome + ' ' + (Math.floor(midi / 12) - 1));
      rotulo.appendChild(el('span', '', nome));
      nomes.appendChild(rotulo);
      linhas.push(rotulo);
      const faixa = el('span', 'canto__faixa' + (sustenido ? ' canto__faixa--sustenido' : ''));
      faixas.appendChild(faixa);
      faixasDaVoz.push(faixa);
    }
    marcarLinhaEscolhida();

    let fimAnterior = -Infinity;
    notas.forEach((nota) => {
      nota.linha = maisAguda - nota.midi;
      nota.passada = undefined;
      // Vírgula de respiração no começo de cada frase.
      if (nota.ini - fimAnterior > RESPIRO) {
        const respiro = document.createElementNS(SVG, 'svg');
        respiro.setAttribute('class', 'canto__respiro');
        respiro.setAttribute('viewBox', '0 0 14 20');
        respiro.setAttribute('aria-hidden', 'true');
        const traco = document.createElementNS(SVG, 'path');
        traco.setAttribute('d', 'M5 1h8l-3 11c-1 4-4 6-8 7 3-3 4-5 4-8H5z');
        respiro.appendChild(traco);
        respiro.style.left = (nota.ini * PX_POR_SEGUNDO - 26) + 'px';
        camada.appendChild(respiro);
      }
      fimAnterior = nota.fim;

      const barra = el('div', 'canto__nota' + (nota === selecionada ? ' canto__nota--selecionada' : ''));
      barra.style.left = (nota.ini * PX_POR_SEGUNDO) + 'px';
      barra.style.width = Math.max(14, (nota.fim - nota.ini) * PX_POR_SEGUNDO - 3) + 'px';
      barra.style.setProperty('--i', String(nota.linha));
      if (nota.silaba) barra.appendChild(el('span', 'canto__silaba', nota.silaba));
      barra.appendChild(el('span', 'canto__barra'));
      barra.appendChild(el('span', 'canto__alca'));   // no modo de edição, a ponta que estica a nota
      camada.appendChild(barra);
      nota.el = barra;
    });
    montarPontes();
    montarLetra();
    desenharAcompanhamento();
    acesas = new Set();
    cantando = new Set();
  }

  /*
   * Linha Letra: acima das linhas de altura, cada nota aparece de novo como uma ficha com a
   * sílaba, com o mesmo começo e a mesma largura, todas na mesma altura. A letra se lê em
   * linha reta, e clicar na ficha escolhe a nota no diagrama.
   */
  function montarLetra() {
    camadaLetra.textContent = '';
    // Sem letra nenhuma, a linha só aparece no modo de edição, que é onde ela pode ser escrita.
    corpo.classList.toggle('canto__corpo--sem-letra', !editando && !notas.some((n) => n.silaba));
    notas.forEach((nota, i) => {
      const anterior = notas[i - 1];
      const ligada = nota.ligada && Boolean(anterior);
      if (ligada) {   // elo: esta ficha continua a sílaba da anterior
        const elo = el('span', 'canto__elo');
        elo.style.left = (anterior.fim * PX_POR_SEGUNDO - 3) + 'px';
        elo.style.width = Math.max(2, (nota.ini - anterior.fim) * PX_POR_SEGUNDO + 3) + 'px';
        camadaLetra.appendChild(elo);
        nota.elo = elo;
      } else nota.elo = null;
      const vazia = !nota.silaba && !ligada;
      const ficha = el('button', 'canto__ficha' + (ligada ? ' canto__ficha--ligada' : '') + (vazia ? ' canto__ficha--vazia' : ''), nota.silaba || (vazia && editando ? '?' : ''));
      ficha.type = 'button';
      ficha.setAttribute('aria-label', 'Letra da nota ' + NOMES[nota.midi % 12] + ': ' + (nota.silaba || (ligada ? 'continua a sílaba anterior' : 'sem sílaba')));
      ficha.style.left = (nota.ini * PX_POR_SEGUNDO) + 'px';
      ficha.style.width = Math.max(14, (nota.fim - nota.ini) * PX_POR_SEGUNDO - 3) + 'px';
      camadaLetra.appendChild(ficha);
      nota.ficha = ficha;
    });
    marcarSelecao();
  }

  /* A nota escolhida: contorno na barra e na ficha, e uma linha tracejada ligando as duas. */
  let guia = null;
  function marcarSelecao() {
    notas.forEach((nota) => {
      const escolhida = nota === selecionada;
      nota.el.classList.toggle('canto__nota--selecionada', escolhida);
      if (nota.ficha) { nota.ficha.classList.toggle('canto__ficha--selecionada', escolhida); nota.ficha.setAttribute('aria-pressed', String(escolhida)); }
    });
    if (guia) guia.remove();
    guia = null;
    if (selecionada && selecionada.el) {
      guia = el('span', 'canto__guia');
      guia.style.left = ((selecionada.ini + selecionada.fim) / 2 * PX_POR_SEGUNDO - 1) + 'px';
      guia.style.setProperty('--i', String(selecionada.linha));
      camada.appendChild(guia);
    }
  }

  // Pelo teclado (Tab até a ficha, Enter): escolhe a nota. Com o mouse, quem trata é o rolo.
  camadaLetra.addEventListener('click', (e) => {
    const ficha = e.target.closest('.canto__ficha');
    const nota = ficha && notas.find((n) => n.ficha === ficha);
    if (nota && nota !== selecionada) { selecionar(nota); ouvir(nota); }
  });

  /* Destaca, no nome e na faixa, a linha escolhida pelo clique no nome da nota. */
  function marcarLinhaEscolhida() {
    linhas.forEach((rotulo, i) => {
      const escolhida = parseInt(rotulo.dataset.midi, 10) === linhaEscolhida;
      rotulo.classList.toggle('canto__nome--escolhida', escolhida);
      rotulo.setAttribute('aria-pressed', String(escolhida));
      faixasDaVoz[i].classList.toggle('canto__faixa--escolhida', escolhida);
    });
  }

  // Clicar no nome de uma nota destaca a linha dela e toca a altura; clicar de novo tira o destaque.
  nomes.addEventListener('click', (e) => {
    const rotulo = e.target.closest('.canto__nome');
    if (!rotulo) return;
    const midi = parseInt(rotulo.dataset.midi, 10);
    linhaEscolhida = linhaEscolhida === midi ? null : midi;
    marcarLinhaEscolhida();
    if (linhaEscolhida !== null) {
      ligarAudio();
      if (audio) tocarGuia({ midi, fim: tempo + 0.45 * velocidade });
    }
  });

  /* Onde a música começa e termina: com acompanhamento, começa na introdução dele. */
  function medirTempo() {
    const todas = notas.concat(acomp);
    comeco = comAcomp ? Math.min(0, Math.min(...acomp.map((n) => n.ini)) - 1.5) : 0;
    // A gravação costuma ter uma cauda depois da última nota cantada: a música vai até lá.
    const fimGravado = gravado && gravado.som.duration ? gravado.inicio + gravado.som.duration : 0;
    duracao = Math.max(todas.length ? Math.max(...todas.map((n) => n.fim)) : 0, fimGravado) + 1.5;
    campoPosicao.min = String(Math.floor(comeco));
    campoPosicao.max = String(Math.ceil(duracao));
    tempoTotal.textContent = relogio(duracao - comeco);
  }

  function montar(voz, teclado) {
    pausar();
    vozAtual = voz;
    linhaEscolhida = null;
    selecionada = null;
    historico = [];
    // Alterações feitas no modo de edição e ainda não gravadas no arquivo ficam no navegador.
    notas = lerNotas(lerRascunho() || voz.notas);
    prepararTipos(voz);
    montarAcompanhamento(voz, teclado);   // primeiro os dados: a grade desenha o acompanhamento no fundo
    construirVoz();
    escolherAcompanhamento(encaixeGravado ? 'gravado' : comAcomp ? 'teclado' : 'nenhum');
    medirTempo();
    tempo = comeco;
    acesasAcomp = new Set();
    desenhar(true);
    atualizarEditor();
  }

  /* ---------- Desenho ---------- */

  function marcar(lista, anteriores, tudo, aoChegar) {
    const agora = new Set();
    lista.forEach((nota, i) => {
      const sobre = tempo >= nota.ini && tempo < nota.fim;
      const passada = tempo >= nota.fim;
      if (sobre) agora.add(i);
      if (tudo || sobre !== anteriores.has(i) || passada !== nota.passada) {
        nota.el.classList.toggle(nota.el.classList[0] + '--agora', sobre);
        nota.el.classList.toggle(nota.el.classList[0] + '--passada', passada);
        if (nota.ficha) {
          nota.ficha.classList.toggle('canto__ficha--agora', sobre);
          nota.ficha.classList.toggle('canto__ficha--passada', passada);
          if (nota.elo) nota.elo.classList.toggle('canto__elo--passada', passada || sobre);
        }
        nota.passada = passada;
      }
      // Nota que acabou de chegar à linha: toca.
      if (sobre && !anteriores.has(i) && tocando) aoChegar(nota);
    });
    return agora;
  }

  function desenhar(tudo) {
    const desloc = 'translateX(' + (-tempo * PX_POR_SEGUNDO) + 'px)';
    camada.style.transform = desloc;
    camadaLetra.style.transform = desloc;
    // Com a voz original, quem canta é a gravação: a guia só soa ao clicar numa nota ou linha.
    acesas = marcar(notas, acesas, tudo, (nota) => { if (!comOriginal()) tocarGuia(nota); });
    // A sílaba fica acesa enquanto qualquer nota do grupo soa, e também na passagem entre elas.
    const agora = new Set([...acesas].map((i) => notas[i].dona));
    pontes.forEach((ponte) => {
      const passando = tempo >= ponte.de.fim && tempo < ponte.para.ini;
      const acesa = passando || (tempo >= ponte.para.ini && tempo < ponte.para.fim);
      const passada = tempo >= ponte.para.fim;
      if (passando) agora.add(ponte.para.dona);
      if (tudo || acesa !== ponte.acesa || passada !== ponte.passada) {
        ponte.el.classList.toggle('canto__ponte--agora', acesa);
        ponte.el.classList.toggle('canto__ponte--passada', passada);
        ponte.acesa = acesa;
        ponte.passada = passada;
      }
    });
    cantando.forEach((nota) => { if (!agora.has(nota)) nota.el.classList.remove('canto__nota--cantando'); });
    agora.forEach((nota) => nota.el.classList.add('canto__nota--cantando'));
    cantando = agora;
    const linhasAcesas = new Set([...acesas].map((i) => notas[i].linha));
    linhas.forEach((rotulo, i) => rotulo.classList.toggle('canto__nome--acesa', linhasAcesas.has(i)));

    if (comAcomp) {
      camadaAcomp.style.transform = desloc;
      faixaAcomp.style.transform = desloc;
      const antes = acesasAcomp;
      acesasAcomp = marcar(acomp, antes, tudo, tocarPiano);
      // Na faixa própria, o teclado em pé acende as teclas que soam, na cor da mão.
      if (!editando && (tudo || antes.size !== acesasAcomp.size || [...acesasAcomp].some((i) => !antes.has(i)))) {
        Object.keys(teclas).forEach((midi) => teclas[midi].classList.remove('acomp__tecla--direita', 'acomp__tecla--esquerda'));
        if (acompLigado) acesasAcomp.forEach((i) => teclas[acomp[i].midi].classList.add('acomp__tecla--' + acomp[i].mao));
      }
      // O nome da linha fica roxo enquanto o acompanhamento soa nela (a voz, em laranja, tem prioridade).
      const comFundo = new Set(acompLigado && editando ? [...acesasAcomp].map((i) => acomp[i].linha) : []);
      linhas.forEach((rotulo, i) => rotulo.classList.toggle('canto__nome--fundo', comFundo.has(i)));
    }
    campoPosicao.value = String(Math.round(tempo));
    tempoAtual.textContent = relogio(tempo - comeco);
  }

  function irPara(segundos) {
    tempo = Math.min(duracao, Math.max(comeco, segundos));
    silenciar();
    // Ao percorrer, as notas sob a linha não devem disparar som.
    const estava = tocando;
    tocando = false;
    desenhar(true);
    tocando = estava;
    seguirOriginal(true);
    seguirGravado(true);
  }

  /* ---------- Som: a guia da voz (sintetizada) e o acompanhamento (piano gravado) ---------- */

  let audio = null;
  let saida = null;        // guia da voz
  let saidaAcomp = null;   // acompanhamento
  let vozDaGuia = null;
  const pianos = new Set();          // notas de piano soando
  const amostras = new Map();        // midi -> gravação pronta
  const decodificando = new Set();
  let pedidoDoPiano = null;

  const ganho = (botao, campo) => (botao.getAttribute('aria-pressed') === 'true' ? 0 : Math.pow(parseInt(campo.value, 10) / 100, 2));

  function ligarAudio() {
    if (!audio) {
      const Contexto = window.AudioContext || window.webkitAudioContext;
      if (!Contexto) return;
      audio = new Contexto();
      const limitador = audio.createDynamicsCompressor();
      limitador.connect(audio.destination);
      saida = audio.createGain();
      saida.gain.value = ganho(botaoMudo, campoVolume);
      saida.connect(limitador);
      saidaAcomp = audio.createGain();
      saidaAcomp.gain.value = ganho(mudoAcomp, volumeAcomp);
      saidaAcomp.connect(limitador);
    }
    if (audio.state === 'suspended') audio.resume();
    if (comAcomp && acompLigado) prepararPiano();
  }

  /* O piano é o mesmo arquivo da tela de teclado; só é baixado quando o som é ligado. */
  function prepararPiano() {
    if (!pedidoDoPiano) {
      pedidoDoPiano = new Promise((resolver) => {
        if (window.SONS && window.SONS.piano) { resolver(true); return; }
        const script = document.createElement('script');
        script.src = window.comVersao('sons/piano.js');
        script.onload = () => resolver(Boolean(window.SONS && window.SONS.piano));
        script.onerror = () => resolver(false);
        document.head.appendChild(script);
      });
    }
    pedidoDoPiano.then((ok) => {
      if (!ok || !audio) return;
      const banco = window.SONS.piano.notas;
      new Set(acomp.map((n) => n.midi)).forEach((midi) => {
        if (amostras.has(midi) || decodificando.has(midi) || !banco[midi]) return;
        decodificando.add(midi);
        const binario = atob(banco[midi]);
        const bytes = new Uint8Array(binario.length);
        for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
        audio.decodeAudioData(bytes.buffer, (gravacao) => amostras.set(midi, gravacao), () => {});
      });
    });
  }

  function tocarPiano(nota) {
    if (!audio || !acompLigado) return;
    const gravacao = amostras.get(nota.midi);
    if (!gravacao) return;   // enquanto o piano não chega, o acompanhamento fica em silêncio
    const agora = audio.currentTime;
    const fim = agora + Math.max(0.12, (nota.fim - tempo) / velocidade);
    const envelope = audio.createGain();
    envelope.gain.setValueAtTime(nota.mao === 'esquerda' ? 0.6 : 0.5, agora);
    envelope.gain.setTargetAtTime(0.0001, fim, 0.09);
    envelope.connect(saidaAcomp);
    const fonte = audio.createBufferSource();
    fonte.buffer = gravacao;
    fonte.connect(envelope);
    fonte.start(agora);
    fonte.stop(fim + 0.6);
    const voz = { envelope, fonte };
    pianos.add(voz);
    fonte.onended = () => pianos.delete(voz);
  }

  function silenciar() {
    if (!audio) return;
    if (vozDaGuia) {
      vozDaGuia.envelope.gain.cancelScheduledValues(audio.currentTime);
      vozDaGuia.envelope.gain.setTargetAtTime(0.0001, audio.currentTime, 0.02);
      vozDaGuia.fontes.forEach((f) => { try { f.stop(audio.currentTime + 0.2); } catch (erro) { /* já parou */ } });
      vozDaGuia = null;
    }
    pianos.forEach((voz) => {
      voz.envelope.gain.cancelScheduledValues(audio.currentTime);
      voz.envelope.gain.setTargetAtTime(0.0001, audio.currentTime, 0.03);
      try { voz.fonte.stop(audio.currentTime + 0.25); } catch (erro) { /* já parou */ }
    });
    pianos.clear();
  }

  /*
   * Guia suave (experimento): aproxima a guia de uma voz cantada.
   * - legato: dentro de uma frase o som não para entre uma nota e a seguinte, como na voz
   *   · mesma sílaba (melisma): a altura escorrega da nota anterior para esta, sem rearticular
   *   · outra sílaba: a altura troca rápido e o volume dá uma queda breve, como uma consoante
   * - só depois de uma pausa (respiração) a nota recomeça: entra em rampa, vinda um pouco de baixo
   * - nas notas longas, depois de sustentar um pouco, a altura oscila bem de leve (vibrato)
   * - o timbre passa por três filtros nas regiões de uma vogal aberta, em vez de ser uma onda pura
   * Os números são um ponto de partida para ajustar de ouvido.
   */
  const SUAVE = {
    emendar: 0.12,       // pausa máxima, em segundos de música, para duas notas soarem emendadas
    escorregar: 0.035,   // constante de tempo da troca de altura no melisma, em segundos
    trocar: 0.006,       // idem, entre sílabas diferentes: troca limpa, sem escorregar
    mordida: 0.3,        // até quanto o volume cai na troca de sílaba (1 = não cai)
    ataque: 0.07,        // tempo de entrada da nota
    soltar: 0.07,        // constante de tempo da saída
    deBaixo: 40,         // a nota nova começa tantos centésimos de semitom abaixo
    vibratoHz: 5.2,
    vibratoCents: 9,      // profundidade; 22 soou exagerado
    vibratoDepois: 0.45,  // o vibrato só começa depois de sustentar este tempo
    vibratoCresce: 0.6,   // e leva este tempo para chegar à profundidade toda
    vibratoMinimo: 0.8,   // notas mais curtas que isto não têm vibrato
    trinadoHz: 25,        // "brr": quantas vezes por segundo os lábios abrem e fecham
    trinadoQuanto: 0.35,  // e quanto isso faz o volume pulsar
    formantes: [[650, 6, 1], [1080, 9, 0.5], [2650, 10, 0.18]]   // frequência, estreiteza e peso
  };
  /*
   * A fonte. Uma onda dente de serra é o atalho: tem os harmônicos caindo a -6 dB por oitava,
   * como uma voz, mas com uma quina infinitamente afiada, e é daí que vem o som de apito.
   * A prega vocal não faz uma quina: abre devagar, fecha depressa e fica fechada um tempo. O que
   * chega aos lábios é a derivada desse fluxo, porque a irradiação na boca deriva o sinal, e essa
   * derivada tem um mergulho só, no instante em que a prega fecha.
   *
   * Modelo de Rosenberg B. A derivada é calculada uma vez, virada em harmônicos e guardada como
   * onda do oscilador. [?] Os dois números são os típicos da literatura, para ajustar de ouvido.
   */
  const GLOTE = {
    abrir: 0.4,        // quanto do período a prega passa abrindo
    fechar: 0.16,      // e fechando; no resto do período ela fica fechada
    harmonicos: 48     // quantos harmônicos descrevem o pulso
  };
  let ondaGlotica = null;

  /* Os harmônicos da derivada do pulso glótico. Um contexto de áudio só, então calcula uma vez. */
  function ondaDaGlote() {
    if (ondaGlotica) return ondaGlotica;
    const { abrir, fechar, harmonicos } = GLOTE;
    const N = 2048;
    const pulso = new Float32Array(N);
    for (let k = 0; k < N; k++) {
      const t = k / N;
      // Abrindo: meia senoide subindo. Fechando: o mergulho, que termina na quina do fechamento.
      if (t < abrir) pulso[k] = (Math.PI / (2 * abrir)) * Math.sin(Math.PI * t / abrir);
      else if (t < abrir + fechar) pulso[k] = -(Math.PI / (2 * fechar)) * Math.sin(Math.PI * (t - abrir) / (2 * fechar));
    }
    const real = new Float32Array(harmonicos + 1);
    const imag = new Float32Array(harmonicos + 1);
    for (let n = 1; n <= harmonicos; n++) {
      let a = 0, b = 0;
      for (let k = 0; k < N; k++) {
        const angulo = 2 * Math.PI * n * k / N;
        a += pulso[k] * Math.cos(angulo);
        b += pulso[k] * Math.sin(angulo);
      }
      real[n] = 2 * a / N;
      imag[n] = 2 * b / N;
    }
    ondaGlotica = audio.createPeriodicWave(real, imag);
    return ondaGlotica;
  }

  /*
   * As vogais do português. Numa síntese de formantes, trocar de vogal é mover os filtros: é só
   * isso que separa um "ó" de um "ê". Quem diz qual vogal é são F1 e F2; F3 quase não entra.
   *
   * F1 e F2 em hertz: medianas de 40 homens na tarefa de vogal sustentada, que é o que uma guia
   * de canto faz, de Viegas, Viegas, Guimarães, Souza, Luiz, Simões-Zenari e Nemr, Rev. CEFAC
   * 21(6), 2019, de acesso aberto: https://doi.org/10.1590/1982-0216/201921612819
   * F3 vem de Leme, Marcelino e Prado, CoDAS 28(5), 2016, que o mede e o anterior não:
   * https://doi.org/10.1590/2317-1782/20162015104
   *
   * A primeira versão desta tabela tirava F1 e F2 do CoDAS também, e o "ó" saía com som de "é".
   * Os dois estudos concordam nas vogais anteriores (o /i/ bate em 276 Hz nos dois), mas o CoDAS
   * põe as posteriores com F2 alto demais — 1667 Hz no /ɔ/, contra 969 aqui —, e é F2 baixo que
   * faz uma vogal soar posterior. A margem de tolerância que o próprio CoDAS publica para essas
   * três é de 650 a 866 Hz, contra 222 nas anteriores: o estudo avisa que ali não dá pé.
   * [?] Provavelmente o LPC de oito coeficientes a 11 kHz não separa F1 de F2 quando as duas
   * estão juntas, que é justamente o caso das posteriores.
   *
   * A estreiteza e o peso de cada filtro não vêm de estudo nenhum: são os de SUAVE.formantes,
   * ajustados de ouvido.
   */
  const VOGAIS = {
    a: [753, 1346, 3053],
    'é': [540, 1973, 2873],
    'ê': [346, 2189, 3081],
    i: [276, 2239, 3251],
    'ó': [544, 969, 3338],
    'ô': [394, 813, 3208],
    u: [343, 797, 3235]
  };
  const PADRAO = SUAVE.formantes.map(([f]) => f);          // o timbre de quem não tem sílaba
  const MOLDE = SUAVE.formantes.map(([, q, peso]) => [q, peso]);
  /*
   * [?] A ressonância do nariz não é medida: o estudo acima cobre só as sete vogais orais.
   * Estes dois números são um ponto de partida para ajustar de ouvido, não um dado.
   */
  const NASAL = [270, 4];   // frequência e estreiteza da ressonância grave do nariz

  /* Cada letra: a vogal que ela vale e se ela já vem nasal. */
  const LETRAS = {
    a: ['a', false], 'á': ['a', false], 'à': ['a', false], 'â': ['a', false], 'ã': ['a', true],
    e: ['ê', false], 'é': ['é', false], 'ê': ['ê', false],
    i: ['i', false], 'í': ['i', false], y: ['i', false],
    o: ['ô', false], 'ó': ['ó', false], 'ô': ['ô', false], 'õ': ['ô', true],
    u: ['u', false], 'ú': ['u', false]
  };

  /*
   * O que a sílaba pede da boca. Fica com a última vogal da sílaba, que nestes exercícios é
   * a única e nas músicas é a tônica da maioria das sílabas de uma nota só.
   */
  function bocaDe(silaba) {
    const s = (silaba || '').toLowerCase().trim();
    if (!s) return null;                             // sem sílaba: o timbre de antes
    if (/^b?r+$/.test(s)) return { trinado: true };  // "brr": vibração de lábio
    const letras = s.split('');
    let vogal = null, nasal = false;
    letras.forEach((letra, i) => {
      const par = LETRAS[letra];
      if (!par) return;
      vogal = par[0];
      nasal = par[1];
      // Vogal seguida de M ou N que não abre outra sílaba: a vogal é nasal ("nem", mas não "nenê").
      if ((letras[i + 1] === 'm' || letras[i + 1] === 'n') && !LETRAS[letras[i + 2]]) nasal = true;
    });
    if (!vogal) return /^[mn]+$/.test(s) ? { murmurio: true } : null;   // "mmm": só o nariz
    return { freq: VOGAIS[vogal], nasal: nasal };
  }

  /*
   * As quatro camadas do filtro — F1, F2, F3 e o nariz —, cada uma com frequência, estreiteza
   * e peso. Peso 0 desliga a camada, e são sempre quatro para que trocar de vogal no meio de
   * uma frase seja mover filtros que já existem, em vez de refazer a voz.
   */
  function camadas(timbre) {
    const t = timbre || {};
    const freq = t.freq || PADRAO;
    // Nasalizar não é trocar a vogal: é abrir o nariz em paralelo à boca, o que acrescenta uma
    // ressonância grave e abafa o primeiro formante. No murmúrio a boca fecha e sobra só o nariz.
    const nariz = t.murmurio ? 1.1 : t.nasal ? 0.55 : 0;
    const boca = t.murmurio ? 0 : 1;
    return [
      [freq[0], MOLDE[0][0], MOLDE[0][1] * boca * (t.nasal ? 0.6 : 1)],
      [freq[1], MOLDE[1][0], MOLDE[1][1] * boca],
      [freq[2], MOLDE[2][0], MOLDE[2][1] * boca],
      [NASAL[0], NASAL[1], nariz]
    ];
  }

  /* Troca a vogal sem recomeçar a nota: move os filtros, que é o que a boca faz. */
  function moldar(v, timbre, agora) {
    if (!v.camadas) return;
    camadas(timbre).forEach(([f, q, peso], i) => {
      v.camadas[i].filtro.frequency.setTargetAtTime(f, agora, 0.02);
      v.camadas[i].filtro.Q.setTargetAtTime(q, agora, 0.02);
      v.camadas[i].parte.gain.setTargetAtTime(peso * 2.2, agora, 0.02);
    });
    if (v.trinado) v.trinado.gain.setTargetAtTime(timbre && timbre.trinado ? SUAVE.trinadoQuanto : 0, agora, 0.02);
    v.timbre = timbre;
  }
  /*
   * Tipo da guia: "sintetizado" (som simples), "suave" (o experimento acima) ou "original",
   * uma voz de verdade em vez de uma guia calculada. Ela só existe quando o arquivo da música
   * diz onde está o áudio ("audio"), e o áudio fica sempre fora do repositório: o .gitignore
   * exclui musicas/*.wav, *.mp3 e *.m4a, então nada disso vai para o site publicado.
   *
   * São dois casos, e o motivo de ficarem de fora é diferente em cada um:
   *   - nas músicas, é a gravação original, que tem direito autoral;
   *   - nos exercícios, é um render de voz sintetizada (OpenUtau), cuja licença não permite
   *     redistribuir a voz.
   * Por isso "audioRotulo" existe: chamar de "Voz original" um render seria mentira.
   */
  const seletorGuia = document.getElementById('voz-guia-tipo');
  const GUARDADO = 'cifras:voz-guia';
  let tipoGuia = seletorGuia.value;
  try { tipoGuia = localStorage.getItem(GUARDADO) || tipoGuia; } catch (erro) { /* sem armazenamento */ }
  const opcaoOriginal = document.createElement('option');
  opcaoOriginal.value = 'original';
  seletorGuia.addEventListener('change', () => {
    const estava = tocando;
    if (estava) pausar();
    tipoGuia = seletorGuia.value;
    try { localStorage.setItem(GUARDADO, tipoGuia); } catch (erro) { /* sem armazenamento */ }
    if (tipoGuia === 'original') carregarOriginal();
    if (estava) tocar();
  });

  /* Mostra a opção da voz gravada só quando a música tem o áudio, e escolhe o tipo guardado. */
  function prepararTipos(voz) {
    descartarOriginal();
    opcaoOriginal.textContent = voz.audioRotulo || 'Voz original';
    if (voz.audio) seletorGuia.appendChild(opcaoOriginal);
    else opcaoOriginal.remove();
    const valido = [...seletorGuia.options].some((o) => o.value === tipoGuia);
    seletorGuia.value = valido ? tipoGuia : 'suave';
    if (seletorGuia.value === 'original') carregarOriginal();
  }
  const comOriginal = () => seletorGuia.value === 'original' && Boolean(original);

  /*
   * ---------- Voz original ----------
   * O áudio é baixado inteiro e tocado de um endereço local (blob): assim dá para pular para
   * qualquer ponto mesmo no servidor simples, que não entrega pedaços do arquivo. Ele passa pelo
   * mesmo volume da guia, e a velocidade muda o andamento sem mudar o tom.
   * "audioInicio" (opcional) é o instante da melodia em que o áudio começa; o padrão é 0.
   */
  let original = null;   // { som: <audio>, inicio, endereco }
  let pedidoOriginal = null;

  function carregarOriginal() {
    if (!vozAtual || !vozAtual.audio || original || pedidoOriginal) return;
    const voz = vozAtual;
    pedidoOriginal = fetch('musicas/' + voz.audio, { cache: 'no-store' })
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); })
      .then((dados) => {
        if (vozAtual !== voz) return;
        const endereco = URL.createObjectURL(dados);
        const som = new Audio(endereco);
        som.preload = 'auto';
        som.preservesPitch = true;
        som.webkitPreservesPitch = true;
        som.playbackRate = velocidade;
        original = { som, inicio: voz.audioInicio || 0, endereco, ligado: false };
        if (tocando) seguirOriginal(true);
      })
      .catch(() => {
        // Sem o áudio, a opção não serve: volta para a guia suave.
        if (vozAtual !== voz) return;
        opcaoOriginal.remove();
        if (seletorGuia.value !== 'suave') { seletorGuia.value = 'suave'; }
      })
      .finally(() => {
        pedidoOriginal = null;
        // Trocou de música durante o download: busca o áudio da música nova.
        if (vozAtual !== voz && seletorGuia.value === 'original') carregarOriginal();
      });
  }

  function descartarOriginal() {
    if (!original) return;
    original.som.pause();
    URL.revokeObjectURL(original.endereco);
    original = null;
  }

  /* Liga o áudio ao volume da guia; precisa do contexto de som já criado. */
  function ligarOriginalAoVolume() {
    if (!original || original.ligado || !audio) return;
    try {
      audio.createMediaElementSource(original.som).connect(saida);
    } catch (erro) { /* sem ligação, o áudio toca no volume do próprio elemento */ }
    original.ligado = true;
  }

  /*
   * Mantém o áudio no ponto da tela. Com "forcar", reposiciona; senão, só começa ou para o
   * áudio quando a música entra ou sai do trecho em que ele existe.
   */
  function seguirOriginal(forcar) {
    if (!original) return;
    const som = original.som;
    const ponto = tempo - original.inicio;
    const dentro = ponto >= 0 && (!som.duration || ponto < som.duration);
    if (!tocando || !comOriginal() || !dentro) {
      if (!som.paused) som.pause();
      return;
    }
    ligarOriginalAoVolume();
    som.playbackRate = velocidade;
    if (forcar || som.paused) som.currentTime = ponto;
    if (som.paused) som.play().catch(() => {});
  }

  /*
   * Com a voz original tocando, o relógio da tela segue o áudio. A correção é gradual, para a
   * rolagem não dar trancos quando o navegador atualiza a posição do áudio aos saltos.
   */
  function acertarPeloOriginal() {
    if (!comOriginal() || original.som.paused || original.som.seeking) return;
    const erro = original.som.currentTime + original.inicio - tempo;
    if (Math.abs(erro) > 0.25) tempo += erro;
    else tempo += erro * 0.1;
  }


  /*
   * ---------- Acompanhamento gravado ----------
   * Um lado do áudio da própria gravação: o instrumento, sem o canto. Como a melodia da voz
   * saiu desse mesmo áudio, os dois já andam juntos, e não há encaixe a medir. "audioInicio"
   * (opcional) é o instante da melodia em que o arquivo começa; o padrão é 0.
   *
   * Como a voz original, o arquivo é baixado inteiro e tocado de um endereço local (blob),
   * para dar para pular para qualquer ponto. Ele passa pelo volume do acompanhamento, e a
   * velocidade muda o andamento sem mudar o tom. A gravação tem direito autoral: ela não vai
   * para o repositório público, e o campo só existe nas versões servidas no computador.
   */
  let gravado = null;        // { som, inicio, endereco, ligado }
  let pedidoGravado = null;

  function carregarGravado() {
    if (!vozAtual || !encaixeGravado || gravado || pedidoGravado) return;
    const voz = vozAtual;
    const encaixe = encaixeGravado;
    pedidoGravado = fetch('musicas/' + encaixe.audio, { cache: 'no-store' })
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); })
      .then((dados) => {
        if (vozAtual !== voz) return;
        const endereco = URL.createObjectURL(dados);
        const som = new Audio(endereco);
        som.preload = 'auto';
        som.preservesPitch = true;
        som.webkitPreservesPitch = true;
        som.playbackRate = velocidade;
        gravado = { som, inicio: encaixe.audioInicio || 0, endereco, ligado: false };
        // Com a duração conhecida, a música passa a ir até o fim da gravação.
        som.addEventListener('loadedmetadata', () => { if (gravado && gravado.som === som) medirTempo(); });
        if (tocando) seguirGravado(true);
      })
      .catch(() => {
        // Sem o arquivo, a opção não serve: sai da tela e o acompanhamento volta ao que houver.
        if (vozAtual !== voz) return;
        encaixeGravado = null;
        escolherAcompanhamento(comAcomp ? 'teclado' : 'nenhum');
      })
      .finally(() => { pedidoGravado = null; });
  }

  function descartarGravado() {
    if (!gravado) return;
    gravado.som.pause();
    URL.revokeObjectURL(gravado.endereco);
    gravado = null;
  }

  /* Liga o áudio ao volume do acompanhamento; precisa do contexto de som já criado. */
  function ligarGravadoAoVolume() {
    if (!gravado || gravado.ligado || !audio) return;
    try {
      audio.createMediaElementSource(gravado.som).connect(saidaAcomp);
    } catch (erro) { /* sem ligação, o áudio toca no volume do próprio elemento */ }
    gravado.ligado = true;
  }

  /* Mantém a gravação no ponto da tela, como seguirOriginal faz com a voz original. */
  function seguirGravado(forcar) {
    if (!gravado) return;
    const som = gravado.som;
    const ponto = tempo - gravado.inicio;
    const dentro = ponto >= 0 && (!som.duration || ponto < som.duration);
    if (!tocando || acompAtual !== 'gravado' || !dentro) {
      if (!som.paused) som.pause();
      return;
    }
    ligarGravadoAoVolume();
    som.playbackRate = velocidade;
    if (forcar || som.paused) som.currentTime = ponto;
    if (som.paused) som.play().catch(() => {});
  }

  /* Vibrato só em nota longa: começa do zero, depois de um tempo sustentando, e cresce devagar. */
  function vibrar(profundidade, agora, segundos) {
    profundidade.gain.cancelScheduledValues(agora);
    profundidade.gain.setTargetAtTime(0, agora, 0.03);
    if (segundos < SUAVE.vibratoMinimo) return;
    profundidade.gain.setValueAtTime(0, agora + SUAVE.vibratoDepois);
    profundidade.gain.linearRampToValueAtTime(SUAVE.vibratoCents, agora + SUAVE.vibratoDepois + SUAVE.vibratoCresce);
  }

  function tocarGuiaSuave(nota) {
    const agora = audio.currentTime;
    const segundos = Math.max(0.08, (nota.fim - tempo) / velocidade);
    const frequencia = 440 * Math.pow(2, (nota.midi + 12 * oitava - 69) / 12);
    const v = vozDaGuia;
    // Nota ligada continua a sílaba anterior, e com ela a vogal; só uma sílaba nova muda a boca.
    const timbre = nota.ligada ? (v && v.suave ? v.timbre : null) : bocaDe(nota.silaba);
    // Legato: a voz ainda está soando e esta nota vem logo depois da anterior, na mesma frase.
    const emenda = v && v.suave && agora < v.fim + 0.25 && nota.ini !== undefined && nota.ini - v.fimDaNota < SUAVE.emendar;
    if (emenda) {
      v.oscilador.frequency.cancelScheduledValues(agora);
      v.envelope.gain.cancelScheduledValues(agora);
      if (nota.ligada) {   // melisma: desliza, sem rearticular
        v.oscilador.frequency.setTargetAtTime(frequencia, agora, SUAVE.escorregar);
        v.envelope.gain.setTargetAtTime(1, agora, 0.02);
      } else {             // outra sílaba: troca limpa de altura e uma "mordida" de consoante
        v.oscilador.frequency.setTargetAtTime(frequencia, agora, SUAVE.trocar);
        v.envelope.gain.setTargetAtTime(SUAVE.mordida, agora, 0.008);
        v.envelope.gain.setTargetAtTime(1, agora + 0.03, 0.02);
        moldar(v, timbre, agora);
      }
      v.envelope.gain.setTargetAtTime(0.0001, agora + segundos, SUAVE.soltar);
      v.fim = agora + segundos;
      v.fimDaNota = nota.fim;
      vibrar(v.profundidade, agora, segundos);
      return;
    }
    if (v) {
      v.envelope.gain.cancelScheduledValues(agora);
      v.envelope.gain.setTargetAtTime(0.0001, agora, 0.03);
      v.fontes.forEach((f) => { try { f.stop(agora + 0.3); } catch (erro) { /* já parou */ } });
    }
    const envelope = audio.createGain();
    envelope.gain.setValueAtTime(0.0001, agora);
    envelope.gain.linearRampToValueAtTime(1, agora + SUAVE.ataque);
    envelope.gain.setTargetAtTime(0.0001, agora + segundos, SUAVE.soltar);
    envelope.connect(saida);
    const brilho = audio.createBiquadFilter();
    brilho.type = 'lowpass';
    brilho.frequency.value = 3600;
    brilho.connect(envelope);

    const oscilador = audio.createOscillator();
    oscilador.setPeriodicWave(ondaDaGlote());   // a prega vocal, para os filtros terem o que moldar
    oscilador.frequency.value = frequencia;
    oscilador.detune.setValueAtTime(-SUAVE.deBaixo, agora);
    oscilador.detune.linearRampToValueAtTime(0, agora + SUAVE.ataque);
    const camadasDaVoz = camadas(timbre).map(([f, q, peso]) => {
      const filtro = audio.createBiquadFilter();
      filtro.type = 'bandpass';
      filtro.frequency.value = f;
      filtro.Q.value = q;
      const parte = audio.createGain();
      parte.gain.value = peso * 2.2;
      oscilador.connect(filtro);
      filtro.connect(parte);
      parte.connect(brilho);
      return { filtro: filtro, parte: parte };
    });
    // "brr" não é vogal: os lábios abrem e fecham, e é o volume que pulsa. Fica sempre montado,
    // com profundidade zero nas outras sílabas, para a troca no meio da frase ser só um número.
    const trinado = audio.createOscillator();
    trinado.frequency.value = SUAVE.trinadoHz;
    const quantoTrina = audio.createGain();
    quantoTrina.gain.value = timbre && timbre.trinado ? SUAVE.trinadoQuanto : 0;
    trinado.connect(quantoTrina);
    quantoTrina.connect(envelope.gain);
    // Vibrato: um oscilador lento mexe na afinação, com a profundidade crescendo aos poucos.
    const lento = audio.createOscillator();
    lento.frequency.value = SUAVE.vibratoHz;
    const profundidade = audio.createGain();
    vibrar(profundidade, agora, segundos);
    lento.connect(profundidade);
    profundidade.connect(oscilador.detune);
    oscilador.start(agora);
    lento.start(agora);
    trinado.start(agora);
    // Sem parada marcada: uma nota ligada pode esticar esta voz. Ela para ao ser trocada ou silenciada.
    vozDaGuia = { envelope, oscilador, profundidade, fontes: [oscilador, lento, trinado], camadas: camadasDaVoz, trinado: quantoTrina, timbre: timbre, fim: agora + segundos, fimDaNota: nota.fim, suave: true };
  }

  function tocarGuia(nota) {
    if (!audio) return;
    if (seletorGuia.value === 'suave') { tocarGuiaSuave(nota); return; }
    if (vozDaGuia) {
      vozDaGuia.envelope.gain.cancelScheduledValues(audio.currentTime);
      vozDaGuia.envelope.gain.setTargetAtTime(0.0001, audio.currentTime, 0.02);
      vozDaGuia.fontes.forEach((f) => { try { f.stop(audio.currentTime + 0.2); } catch (erro) { /* já parou */ } });
    }
    const agora = audio.currentTime;
    const segundos = Math.max(0.08, (nota.fim - tempo) / velocidade);
    const frequencia = 440 * Math.pow(2, (nota.midi + 12 * oitava - 69) / 12);
    const envelope = audio.createGain();
    envelope.gain.setValueAtTime(0.0001, agora);
    envelope.gain.exponentialRampToValueAtTime(0.5, agora + 0.03);
    envelope.gain.setTargetAtTime(0.0001, agora + segundos, 0.04);
    const filtro = audio.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.value = Math.min(4000, frequencia * 4);
    filtro.connect(envelope);
    envelope.connect(saida);
    // Triangular com um pouco da oitava acima: som cheio, mas sem ataque duro.
    const fontes = [[1, 'triangle', 1], [2, 'sine', 0.25]].map(([multiplo, forma, parteDoSom]) => {
      const oscilador = audio.createOscillator();
      oscilador.type = forma;
      oscilador.frequency.value = frequencia * multiplo;
      const parte = audio.createGain();
      parte.gain.value = parteDoSom;
      oscilador.connect(parte);
      parte.connect(filtro);
      oscilador.start(agora);
      oscilador.stop(agora + segundos + 0.4);
      return oscilador;
    });
    vozDaGuia = { envelope, fontes };
  }

  function ligarMudo(botao, campo, destino, rotulos) {
    botao.addEventListener('click', () => {
      const mudo = botao.getAttribute('aria-pressed') !== 'true';
      botao.setAttribute('aria-pressed', String(mudo));
      botao.setAttribute('aria-label', mudo ? rotulos[0] : rotulos[1]);
      if (destino()) destino().gain.setTargetAtTime(ganho(botao, campo), audio.currentTime, 0.02);
    });
    campo.addEventListener('input', () => {
      if (destino()) destino().gain.setTargetAtTime(ganho(botao, campo), audio.currentTime, 0.02);
    });
  }
  ligarMudo(botaoMudo, campoVolume, () => saida, ['Ativar a guia', 'Silenciar a guia']);
  ligarMudo(mudoAcomp, volumeAcomp, () => saidaAcomp, ['Ativar o acompanhamento', 'Silenciar o acompanhamento']);

  function definirOitava(valor) {
    oitava = Math.min(2, Math.max(-2, valor));
    rotuloOitava.textContent = oitava === 0 ? 'Original' : (oitava > 0 ? '+' : '−') + Math.abs(oitava) + ' oitava' + (Math.abs(oitava) > 1 ? 's' : '');
  }
  document.getElementById('voz-oitava-menos').addEventListener('click', () => definirOitava(oitava - 1));
  document.getElementById('voz-oitava-mais').addEventListener('click', () => definirOitava(oitava + 1));

  /*
   * Escolhe de onde vem o acompanhamento: o teclado (notas, com som de piano), a gravação
   * sem o canto (um arquivo de áudio) ou nenhum. A gravação não tem notas para desenhar,
   * então a faixa fica com um recado no lugar das barras.
   */
  function escolherAcompanhamento(qual) {
    acompAtual = qual;
    acompLigado = qual === 'teclado' && comAcomp;
    const noGravado = qual === 'gravado' && Boolean(encaixeGravado);
    opcoesAcomp.querySelectorAll('button[data-acomp]').forEach((botao) => {
      const nome = botao.dataset.acomp;
      if (nome === 'teclado') botao.hidden = !comAcomp;
      if (nome === 'gravado') botao.hidden = !encaixeGravado;
      botao.setAttribute('aria-pressed', String(nome === qual));
    });
    camadaAcomp.hidden = !acompLigado;
    faixaAcomp.hidden = !acompLigado;
    vazioAcomp.hidden = acompLigado;
    vazioAcomp.textContent = noGravado
      ? 'Acompanhamento da própria gravação, sem o canto: não há notas a mostrar.'
      : 'Sem acompanhamento: só a guia da voz toca.';
    // Sem notas de teclado, o teclado em pé ao lado da faixa não tem o que acender.
    corpo.classList.toggle('canto__corpo--acomp-gravado', noGravado || !comAcomp);
    tela.classList.toggle('app--acomp-gravado', noGravado || !comAcomp);
    if (!acompLigado && audio) {
      pianos.forEach((voz) => voz.envelope.gain.setTargetAtTime(0.0001, audio.currentTime, 0.03));
    }
    if (acompLigado && audio && comAcomp) prepararPiano();
    if (noGravado) carregarGravado(); else seguirGravado(false);
    if (notas.length) desenhar(true);
  }
  opcoesAcomp.addEventListener('click', (e) => {
    const botao = e.target.closest('button[data-acomp]');
    if (botao) escolherAcompanhamento(botao.dataset.acomp);
  });

  /* ---------- Relógio ---------- */

  function passo(instante) {
    if (!tocando) return;
    if (ultimoInstante !== null) {
      tempo += velocidade * Math.min(100, instante - ultimoInstante) / 1000;
      if (original) { acertarPeloOriginal(); seguirOriginal(false); }
      if (gravado) seguirGravado(false);
      if (tempo >= duracao) {
        tempo = duracao;
        desenhar();
        pausar();
        if (api.aoTerminar) api.aoTerminar();
        return;
      }
      desenhar();
    }
    ultimoInstante = instante;
    quadro = requestAnimationFrame(passo);
  }

  function tocar() {
    if (tocando || !notas.length) return;
    if (tempo >= duracao) irPara(comeco);
    ligarAudio();
    tocando = true;
    ultimoInstante = null;
    seguirOriginal(true);
    seguirGravado(true);
    quadro = requestAnimationFrame(passo);
  }

  function pausar() {
    tocando = false;
    cancelAnimationFrame(quadro);
    silenciar();
    seguirOriginal(false);
    seguirGravado(false);
  }

  /* ---------- Percorrer a música: barra de posição, roda do mouse e arrasto ---------- */

  campoPosicao.addEventListener('input', () => irPara(parseFloat(campoPosicao.value)));

  rolo.addEventListener('wheel', (e) => {
    if (e.ctrlKey) return;
    e.preventDefault();
    const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    irPara(tempo + delta * (e.deltaMode === 1 ? 32 : 1) / PX_POR_SEGUNDO);
  }, { passive: false });

  let arrasto = null;
  rolo.addEventListener('pointerdown', (e) => {
    const ficha = e.target.closest('.canto__ficha');
    if (ficha) {
      const daFicha = notas.find((n) => n.ficha === ficha);
      if (daFicha) { selecionar(daFicha === selecionada && !editando ? null : daFicha); if (selecionada) ouvir(daFicha); }
      rolo.focus({ preventScroll: true });
      return;
    }
    if (editando && pegarNota(e)) return;
    arrasto = { x: e.clientX, tempo };
    rolo.setPointerCapture(e.pointerId);
  });
  rolo.addEventListener('pointermove', (e) => {
    if (pega) arrastarNota(e);
    else if (arrasto) irPara(arrasto.tempo - (e.clientX - arrasto.x) / PX_POR_SEGUNDO);
  });
  ['pointerup', 'pointercancel'].forEach((tipo) => rolo.addEventListener(tipo, (e) => {
    if (pega) soltarNota(e);
    arrasto = null;
  }));

  /*
   * ---------- Modo de edição ----------
   *
   * Corrige a melodia na própria tela: escolher uma nota, arrastar para mudar o tempo e a
   * altura, esticar pela ponta, criar com dois cliques, excluir, trocar a sílaba e ligar à
   * nota anterior. Cada alteração fica guardada no navegador (rascunho) até ser gravada no
   * arquivo: direto, quando o site roda pelo servidor local, ou baixando o arquivo.
   */
  const canto = document.getElementById('canto');
  const botaoEditar = document.getElementById('voz-editar');
  const editor = document.getElementById('voz-editor');
  const campoSilaba = document.getElementById('voz-ed-silaba');
  const campoLigada = document.getElementById('voz-ed-ligada');
  const rotuloNota = document.getElementById('voz-ed-nota');
  const campoInicio = document.getElementById('voz-ed-inicio');
  const campoDuracao = document.getElementById('voz-ed-duracao');
  const estado = document.getElementById('voz-ed-estado');
  const botaoGravar = document.getElementById('voz-ed-gravar');
  const DUR_MINIMA = 0.05;
  let servidorGrava = false;   // o servidor local sabe gravar o arquivo?
  let pega = null;             // nota sendo arrastada

  const chaveDoRascunho = () => 'cifras.voz.' + (vozAtual ? vozAtual.id : '');
  function lerRascunho() {
    try { return localStorage.getItem(chaveDoRascunho()); } catch (erro) { return null; }
  }

  /* As notas no formato do arquivo: início:duração:nota[:sílaba], oito por linha. */
  function serializar() {
    const itens = notas.map((n) => {
      const marca = n.ligada ? '~' : n.silaba.trim().replace(/\s+/g, '_').replace(/:/g, '');
      return n.ini.toFixed(2) + ':' + (n.fim - n.ini).toFixed(2) + ':' + n.midi + (marca ? ':' + marca : '');
    });
    const linhasDoArquivo = [];
    for (let i = 0; i < itens.length; i += 8) linhasDoArquivo.push(itens.slice(i, i + 8).join(' '));
    return linhasDoArquivo;
  }

  const normal = (texto) => texto.split(' ').filter(Boolean).join(' ');
  const alterada = () => Boolean(vozAtual) && serializar().join(' ') !== normal(vozAtual.notas);

  function guardarRascunho() {
    try {
      if (alterada()) localStorage.setItem(chaveDoRascunho(), serializar().join(' '));
      else localStorage.removeItem(chaveDoRascunho());
    } catch (erro) { /* sem armazenamento: as alterações valem só até recarregar */ }
  }

  /* Redesenha depois de uma alteração, mantendo o ponto da música e a nota escolhida. */
  function refazer() {
    notas.sort((a, b) => a.ini - b.ini);
    construirVoz();
    medirTempo();
    tempo = Math.min(duracao, Math.max(comeco, tempo));
    const estava = tocando;
    tocando = false;       // redesenhar não dispara som
    desenhar(true);
    tocando = estava;
    guardarRascunho();
    atualizarEditor();
  }

  /* Toda alteração passa por aqui, para poder ser desfeita. */
  function alterar(mudanca) {
    historico.push({ notas: serializar().join(' '), selecionada: notas.indexOf(selecionada) });
    if (historico.length > 200) historico.shift();
    mudanca();
    refazer();
  }

  function desfazer() {
    const anterior = historico.pop();
    if (!anterior) return;
    notas = lerNotas(anterior.notas);
    selecionada = notas[anterior.selecionada] || null;
    refazer();
  }

  function selecionar(nota) {
    selecionada = nota;
    marcarSelecao();
    atualizarEditor();
  }

  function ouvir(nota) {
    ligarAudio();
    if (audio) tocarGuia({ midi: nota.midi, fim: tempo + 0.45 * velocidade });
  }

  const nomeDaNota = (midi) => NOMES[midi % 12] + ' ' + (Math.floor(midi / 12) - 1);

  /*
   * As ilhas de controle do alto pousam logo abaixo da barra do editor. A altura dela
   * muda quando os campos quebram linha, então é medida em vez de chutada.
   */
  function medirEditor() {
    if (!editor) return;
    canto.style.setProperty('--alto-editor', editando ? editor.offsetHeight + 'px' : '0px');
  }
  window.addEventListener('resize', medirEditor);

  function atualizarEditor() {
    if (!editor) return;
    canto.classList.toggle('canto--editando', editando);
    editor.hidden = !editando;
    medirEditor();
    botaoEditar.setAttribute('aria-pressed', String(editando));
    const tem = Boolean(selecionada);
    editor.querySelectorAll('[data-precisa-nota]').forEach((campo) => { campo.disabled = !tem; });
    document.getElementById('voz-ed-desfazer').disabled = !historico.length;
    rotuloNota.textContent = tem ? nomeDaNota(selecionada.midi) : '—';
    if (document.activeElement !== campoSilaba) campoSilaba.value = tem ? selecionada.silaba : '';
    campoSilaba.disabled = !tem || selecionada.ligada;
    campoLigada.checked = tem && selecionada.ligada;
    if (document.activeElement !== campoInicio) campoInicio.value = tem ? selecionada.ini.toFixed(2) : '';
    if (document.activeElement !== campoDuracao) campoDuracao.value = tem ? (selecionada.fim - selecionada.ini).toFixed(2) : '';
    const mudou = alterada();
    estado.textContent = mudou ? 'Alterações guardadas só neste navegador' : 'Igual ao arquivo';
    estado.classList.toggle('editor__estado--pendente', mudou);
    botaoGravar.hidden = !servidorGrava;
    botaoGravar.disabled = !mudou;
    document.getElementById('voz-ed-baixar').disabled = !mudou;
    document.getElementById('voz-ed-descartar').disabled = !mudou;
  }

  function entrarOuSair() {
    editando = !editando;
    if (!editando) selecionada = null;
    refazer();
  }
  botaoEditar.addEventListener('click', entrarOuSair);

  /* ----- com o mouse ou o dedo: escolher, mover, mudar a altura e esticar ----- */

  const alturaDaLinha = () => camada.clientHeight / linhas.length;

  function pegarNota(e) {
    const barra = e.target.closest('.canto__nota');
    const nota = barra && notas.find((n) => n.el === barra);
    if (!nota) { selecionar(null); return false; }
    selecionar(nota);
    pega = { nota, x: e.clientX, y: e.clientY, ini: nota.ini, fim: nota.fim, midi: nota.midi,
      esticar: e.target.classList.contains('canto__alca'), mexeu: false };
    rolo.setPointerCapture(e.pointerId);
    rolo.focus({ preventScroll: true });
    return true;
  }

  function destinoDaPega(e) {
    const dt = (e.clientX - pega.x) / PX_POR_SEGUNDO;
    if (pega.esticar) return { ini: pega.ini, fim: Math.max(pega.ini + DUR_MINIMA, pega.fim + dt), midi: pega.midi };
    const linhasDeSalto = Math.round((e.clientY - pega.y) / alturaDaLinha());
    return { ini: pega.ini + dt, fim: pega.fim + dt, midi: pega.midi - linhasDeSalto };
  }

  function arrastarNota(e) {
    if (Math.abs(e.clientX - pega.x) + Math.abs(e.clientY - pega.y) > 3) pega.mexeu = true;
    if (!pega.mexeu) return;
    // Durante o arrasto só a barra se mexe; a alteração vale ao soltar.
    const d = destinoDaPega(e);
    pega.nota.el.style.left = (d.ini * PX_POR_SEGUNDO) + 'px';
    pega.nota.el.style.width = Math.max(14, (d.fim - d.ini) * PX_POR_SEGUNDO - 3) + 'px';
    pega.nota.el.style.setProperty('--i', String(maisAguda - d.midi));
  }

  function soltarNota(e) {
    const feita = pega;
    pega = null;
    if (!feita.mexeu) { ouvir(feita.nota); return; }
    pega = feita;
    const d = destinoDaPega(e);
    pega = null;
    alterar(() => {
      feita.nota.ini = Math.round(d.ini * 100) / 100;
      feita.nota.fim = Math.round(d.fim * 100) / 100;
      feita.nota.midi = Math.min(108, Math.max(21, d.midi));
    });
    if (d.midi !== feita.midi) ouvir(feita.nota);
  }

  function criarNota(ini, midi) {
    const nova = { ini: Math.round(ini * 100) / 100, fim: Math.round((ini + 0.3) * 100) / 100, midi, ligada: false, silaba: '' };
    alterar(() => { notas.push(nova); selecionada = nova; });
    ouvir(nova);
  }

  // Dois cliques em um ponto vazio criam uma nota ali.
  rolo.addEventListener('dblclick', (e) => {
    if (!editando || e.target.closest('.canto__nota') || !e.target.closest('.canto__voz')) return;
    const caixa = camada.getBoundingClientRect();
    const linha = Math.floor((e.clientY - caixa.top) / alturaDaLinha());
    criarNota((e.clientX - caixa.left) / PX_POR_SEGUNDO, maisAguda - Math.min(linhas.length - 1, Math.max(0, linha)));
  });

  /* ----- com o teclado, quando o diagrama está em foco ----- */

  rolo.addEventListener('keydown', (e) => {
    if (!editando) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); desfazer(); return; }
    if (!selecionada) return;
    const passo = e.altKey ? 0.01 : 0.05;
    const acoes = {
      Delete: () => { notas.splice(notas.indexOf(selecionada), 1); selecionada = null; },
      Backspace: () => { notas.splice(notas.indexOf(selecionada), 1); selecionada = null; },
      ArrowUp: () => { selecionada.midi += 1; },
      ArrowDown: () => { selecionada.midi -= 1; },
      ArrowLeft: () => { if (e.shiftKey) selecionada.fim = Math.max(selecionada.ini + DUR_MINIMA, selecionada.fim - passo); else { selecionada.ini -= passo; selecionada.fim -= passo; } },
      ArrowRight: () => { if (e.shiftKey) selecionada.fim += passo; else { selecionada.ini += passo; selecionada.fim += passo; } }
    };
    if (e.key === 'Escape') { selecionar(null); return; }
    if (!acoes[e.key]) return;
    e.preventDefault();
    const nota = selecionada;
    alterar(acoes[e.key]);
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') ouvir(nota);
  });

  /* ----- pela barra de edição ----- */

  campoSilaba.addEventListener('change', () => {
    if (selecionada) alterar(() => { selecionada.silaba = campoSilaba.value.trim(); });
  });
  campoLigada.addEventListener('change', () => {
    if (selecionada) alterar(() => { selecionada.ligada = campoLigada.checked; if (selecionada.ligada) selecionada.silaba = ''; });
  });
  campoInicio.addEventListener('change', () => {
    const valor = parseFloat(campoInicio.value.replace(',', '.'));
    if (selecionada && !isNaN(valor)) alterar(() => { const dur = selecionada.fim - selecionada.ini; selecionada.ini = valor; selecionada.fim = valor + dur; });
  });
  campoDuracao.addEventListener('change', () => {
    const valor = parseFloat(campoDuracao.value.replace(',', '.'));
    if (selecionada && valor >= DUR_MINIMA) alterar(() => { selecionada.fim = selecionada.ini + valor; });
  });
  document.getElementById('voz-ed-desce').addEventListener('click', () => { if (selecionada) { alterar(() => { selecionada.midi -= 1; }); ouvir(selecionada); } });
  document.getElementById('voz-ed-sobe').addEventListener('click', () => { if (selecionada) { alterar(() => { selecionada.midi += 1; }); ouvir(selecionada); } });
  document.getElementById('voz-ed-ouvir').addEventListener('click', () => { if (selecionada) ouvir(selecionada); });
  document.getElementById('voz-ed-excluir').addEventListener('click', () => {
    if (selecionada) alterar(() => { notas.splice(notas.indexOf(selecionada), 1); selecionada = null; });
  });
  // Nota nova na linha de leitura: na linha destacada, senão na altura da nota escolhida,
  // senão no meio da extensão.
  document.getElementById('voz-ed-nova').addEventListener('click', () => {
    const altura = linhaEscolhida !== null ? linhaEscolhida : selecionada ? selecionada.midi : maisAguda - Math.floor(linhas.length / 2);
    criarNota(tempo, altura);
  });
  document.getElementById('voz-ed-desfazer').addEventListener('click', desfazer);

  // Descartar pede um segundo clique no próprio botão, em vez de uma janela de confirmação,
  // que alguns navegadores embutidos não mostram. Dá para desfazer com Ctrl+Z.
  const botaoDescartar = document.getElementById('voz-ed-descartar');
  let descarteArmado = 0;
  botaoDescartar.addEventListener('click', () => {
    if (!descarteArmado) {
      botaoDescartar.textContent = 'Clique de novo para descartar';
      descarteArmado = setTimeout(() => { descarteArmado = 0; botaoDescartar.textContent = 'Descartar'; }, 4000);
      return;
    }
    clearTimeout(descarteArmado);
    descarteArmado = 0;
    botaoDescartar.textContent = 'Descartar';
    historico.push({ notas: serializar().join(' '), selecionada: -1 });
    notas = lerNotas(vozAtual.notas);
    selecionada = null;
    refazer();
  });

  /* O arquivo da música com as notas novas no lugar das antigas. */
  function arquivoNovo(texto) {
    const bloco = 'notas: [\n' + serializar().map((l) => '      ' + JSON.stringify(l)).join(',\n') + "\n  ].join(' ')";
    const trocado = texto.replace(/notas: \[[\s\S]*?\]\.join\(' '\)/, () => bloco);
    return trocado === texto ? null : trocado;
  }

  document.getElementById('voz-ed-baixar').addEventListener('click', () => {
    const nome = vozAtual.id + '-voz.js';
    fetch('musicas/' + nome, { cache: 'no-store' }).then((r) => (r.ok ? r.text() : Promise.reject())).then(arquivoNovo).catch(() => null).then((texto) => {
      // Sem acesso ao arquivo original (página aberta direto do disco), baixa só as notas.
      const conteudo = texto || serializar().map((l) => JSON.stringify(l)).join(',\n') + '\n';
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([conteudo], { type: 'text/javascript' }));
      link.download = texto ? nome : vozAtual.id + '-notas.txt';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    });
  });

  // O servidor local (servir-com-letra.py) grava direto nos arquivos; o site publicado, não.
  fetch('_salvar', { cache: 'no-store' }).then((r) => (r.ok ? r.text() : '')).then((texto) => {
    servidorGrava = texto.trim() === 'ok';
    atualizarEditor();
  }).catch(() => {});

  botaoGravar.addEventListener('click', () => {
    const linhasDoArquivo = serializar();
    botaoGravar.disabled = true;
    fetch('_salvar/voz/' + vozAtual.id, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ notas: linhasDoArquivo }) })
      .then((r) => r.json()).then((resposta) => {
        if (!resposta.ok) throw new Error(resposta.erro || 'falhou');
        vozAtual.notas = linhasDoArquivo.join(' ');   // agora o arquivo é isto
        guardarRascunho();
        atualizarEditor();
        estado.textContent = 'Gravado: ' + resposta.arquivos.join(' e ');
      }).catch((erro) => {
        atualizarEditor();
        estado.textContent = 'Não consegui gravar: ' + erro.message;
      });
  });

  const api = {
    montar,
    tocar,
    pausar,
    definirVelocidade: (valor) => {
      velocidade = valor;
      if (original) original.som.playbackRate = valor;
      if (gravado) gravado.som.playbackRate = valor;
    },
    aoTerminar: null,
    get tocando() { return tocando; }
  };
  return api;
})();

/*
 * Tela de voz: as notas da melodia passam na horizontal, cada uma na linha da
 * sua altura, e devem ser cantadas quando tocam a linha de leitura. Uma guia
 * sintetizada toca a melodia para servir de referência.
 */
window.Voz = (function () {
  'use strict';

  const NOMES = ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Lá♯', 'Si'];
  const PX_POR_SEGUNDO = 140;
  const RESPIRO = 0.8;   // pausa, em segundos, a partir da qual começa uma frase nova
  const SVG = 'http://www.w3.org/2000/svg';

  const rolo = document.getElementById('voz-rolo');
  const camada = document.getElementById('voz-notas');
  const faixas = document.getElementById('voz-faixas');
  const nomes = document.getElementById('voz-nomes');
  const campoPosicao = document.getElementById('voz-posicao');
  const tempoAtual = document.getElementById('voz-tempo');
  const tempoTotal = document.getElementById('voz-total');
  const botaoMudo = document.getElementById('voz-mudo');
  const campoVolume = document.getElementById('voz-volume');
  const rotuloOitava = document.getElementById('voz-oitava');

  let notas = [];        // { ini, fim, midi, linha, el }
  let duracao = 0;
  let maisAguda = 0;
  let linhas = [];       // elementos dos nomes, da mais aguda para a mais grave
  let tempo = 0;
  let tocando = false;
  let velocidade = 1;
  let quadro = 0;
  let ultimoInstante = null;
  let oitava = 0;
  let acesas = new Set(); // índices das notas que estão sobre a linha de leitura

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
      return { ini: parseFloat(ini), fim: parseFloat(ini) + parseFloat(dur), midi: parseInt(midi, 10), silaba: (silaba || '').replace(/_/g, ' ') };
    }).sort((a, b) => a.ini - b.ini);
  }

  /* ---------- Montagem ---------- */

  function montar(voz) {
    pausar();
    notas = lerNotas(voz.notas);
    duracao = notas.length ? notas[notas.length - 1].fim + 1.5 : 0;
    const alturas = notas.map((n) => n.midi);
    maisAguda = Math.max(...alturas) + 1;
    const maisGrave = Math.min(...alturas) - 1;
    const total = maisAguda - maisGrave + 1;

    nomes.textContent = '';
    faixas.textContent = '';
    camada.textContent = '';
    linhas = [];
    rolo.parentElement.style.setProperty('--linhas', String(total));
    for (let midi = maisAguda; midi >= maisGrave; midi--) {
      const nome = NOMES[midi % 12];
      const sustenido = nome.indexOf('♯') >= 0;
      const rotulo = el('span', 'canto__nome' + (sustenido ? ' canto__nome--sustenido' : ''));
      rotulo.appendChild(el('span', '', nome));
      nomes.appendChild(rotulo);
      linhas.push(rotulo);
      faixas.appendChild(el('span', 'canto__faixa' + (sustenido ? ' canto__faixa--sustenido' : '')));
    }

    let fimAnterior = -Infinity;
    notas.forEach((nota) => {
      nota.linha = maisAguda - nota.midi;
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

      const barra = el('div', 'canto__nota');
      barra.style.left = (nota.ini * PX_POR_SEGUNDO) + 'px';
      barra.style.width = Math.max(14, (nota.fim - nota.ini) * PX_POR_SEGUNDO - 3) + 'px';
      barra.style.setProperty('--i', String(nota.linha));
      if (nota.silaba) barra.appendChild(el('span', 'canto__silaba', nota.silaba));
      barra.appendChild(el('span', 'canto__barra'));
      camada.appendChild(barra);
      nota.el = barra;
    });

    campoPosicao.max = String(Math.ceil(duracao));
    tempoTotal.textContent = relogio(duracao);
    tempo = 0;
    acesas = new Set();
    desenhar(true);
  }

  /* ---------- Desenho ---------- */

  function desenhar(tudo) {
    camada.style.transform = 'translateX(' + (-tempo * PX_POR_SEGUNDO) + 'px)';
    const agora = new Set();
    notas.forEach((nota, i) => {
      const sobre = tempo >= nota.ini && tempo < nota.fim;
      if (sobre) agora.add(i);
      if (tudo || sobre !== acesas.has(i) || nota.el.classList.contains('canto__nota--passada') !== (tempo >= nota.fim)) {
        nota.el.classList.toggle('canto__nota--agora', sobre);
        nota.el.classList.toggle('canto__nota--passada', tempo >= nota.fim);
      }
      // Nota que acabou de chegar à linha: a guia toca.
      if (sobre && !acesas.has(i) && tocando) tocarGuia(nota);
    });
    const linhasAcesas = new Set([...agora].map((i) => notas[i].linha));
    linhas.forEach((rotulo, i) => rotulo.classList.toggle('canto__nome--acesa', linhasAcesas.has(i)));
    acesas = agora;
    campoPosicao.value = String(Math.round(tempo));
    tempoAtual.textContent = relogio(tempo);
  }

  function irPara(segundos) {
    tempo = Math.min(duracao, Math.max(0, segundos));
    silenciar();
    // Ao percorrer, as notas sob a linha não devem disparar a guia.
    const estava = tocando;
    tocando = false;
    desenhar(true);
    tocando = estava;
  }

  /* ---------- Guia: a melodia em um som simples, para acompanhar ---------- */

  let audio = null;
  let saida = null;
  let vozDaGuia = null;

  function volumeAtual() {
    if (botaoMudo.getAttribute('aria-pressed') === 'true') return 0;
    return Math.pow(parseInt(campoVolume.value, 10) / 100, 2);
  }

  function ligarAudio() {
    if (!audio) {
      const Contexto = window.AudioContext || window.webkitAudioContext;
      if (!Contexto) return;
      audio = new Contexto();
      saida = audio.createGain();
      saida.gain.value = volumeAtual();
      saida.connect(audio.destination);
    }
    if (audio.state === 'suspended') audio.resume();
  }

  function silenciar() {
    if (!vozDaGuia) return;
    vozDaGuia.envelope.gain.cancelScheduledValues(audio.currentTime);
    vozDaGuia.envelope.gain.setTargetAtTime(0.0001, audio.currentTime, 0.02);
    vozDaGuia.fontes.forEach((f) => { try { f.stop(audio.currentTime + 0.2); } catch (erro) { /* já parou */ } });
    vozDaGuia = null;
  }

  function tocarGuia(nota) {
    if (!audio) return;
    silenciar();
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
    const fontes = [[1, 'triangle', 1], [2, 'sine', 0.25]].map(([multiplo, forma, ganho]) => {
      const oscilador = audio.createOscillator();
      oscilador.type = forma;
      oscilador.frequency.value = frequencia * multiplo;
      const parte = audio.createGain();
      parte.gain.value = ganho;
      oscilador.connect(parte);
      parte.connect(filtro);
      oscilador.start(agora);
      oscilador.stop(agora + segundos + 0.4);
      return oscilador;
    });
    vozDaGuia = { envelope, fontes };
  }

  botaoMudo.addEventListener('click', () => {
    const mudo = botaoMudo.getAttribute('aria-pressed') !== 'true';
    botaoMudo.setAttribute('aria-pressed', String(mudo));
    botaoMudo.setAttribute('aria-label', mudo ? 'Ativar a guia' : 'Silenciar a guia');
    if (saida) saida.gain.setTargetAtTime(volumeAtual(), audio.currentTime, 0.02);
  });
  campoVolume.addEventListener('input', () => {
    if (saida) saida.gain.setTargetAtTime(volumeAtual(), audio.currentTime, 0.02);
  });

  function definirOitava(valor) {
    oitava = Math.min(2, Math.max(-2, valor));
    rotuloOitava.textContent = oitava === 0 ? 'Original' : (oitava > 0 ? '+' : '−') + Math.abs(oitava) + ' oitava' + (Math.abs(oitava) > 1 ? 's' : '');
  }
  document.getElementById('voz-oitava-menos').addEventListener('click', () => definirOitava(oitava - 1));
  document.getElementById('voz-oitava-mais').addEventListener('click', () => definirOitava(oitava + 1));

  /* ---------- Relógio ---------- */

  function passo(instante) {
    if (!tocando) return;
    if (ultimoInstante !== null) {
      tempo += velocidade * Math.min(100, instante - ultimoInstante) / 1000;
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
    if (tempo >= duracao) irPara(0);
    ligarAudio();
    tocando = true;
    ultimoInstante = null;
    quadro = requestAnimationFrame(passo);
  }

  function pausar() {
    tocando = false;
    cancelAnimationFrame(quadro);
    silenciar();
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
    arrasto = { x: e.clientX, tempo };
    rolo.setPointerCapture(e.pointerId);
  });
  rolo.addEventListener('pointermove', (e) => {
    if (arrasto) irPara(arrasto.tempo - (e.clientX - arrasto.x) / PX_POR_SEGUNDO);
  });
  ['pointerup', 'pointercancel'].forEach((tipo) => rolo.addEventListener(tipo, () => { arrasto = null; }));

  const api = {
    montar,
    tocar,
    pausar,
    definirVelocidade: (valor) => { velocidade = valor; },
    aoTerminar: null,
    get tocando() { return tocando; }
  };
  return api;
})();

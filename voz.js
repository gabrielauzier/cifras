/*
 * Tela de voz: as notas da melodia passam na horizontal, cada uma na linha da
 * sua altura, e devem ser cantadas quando tocam a linha de leitura. Uma guia
 * sintetizada toca a melodia para servir de referência.
 *
 * Quando a música tem versão de teclado e a voz diz como as duas se encaixam
 * ("acompanhamento" nos dados), o teclado aparece embaixo, na mesma linha de
 * leitura, e toca junto com som de piano.
 */
window.Voz = (function () {
  'use strict';

  const NOMES = ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Lá♯', 'Si'];
  const PX_POR_SEGUNDO = 140;
  const RESPIRO = 0.8;   // pausa, em segundos, a partir da qual começa uma frase nova
  const SVG = 'http://www.w3.org/2000/svg';

  const corpo = document.getElementById('voz-corpo');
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
  // Acompanhamento
  const camadaAcomp = document.getElementById('voz-acomp-notas');
  const teclasAcomp = document.getElementById('voz-acomp-teclas');
  const opcoesAcomp = document.getElementById('voz-acomp-opcoes');
  const avisoTransposicao = document.getElementById('voz-acomp-transposicao');
  const vazioAcomp = document.getElementById('voz-acomp-vazio');
  const mudoAcomp = document.getElementById('voz-acomp-mudo');
  const volumeAcomp = document.getElementById('voz-acomp-volume');

  let notas = [];        // voz: { ini, fim, midi, linha, el }
  let pontes = [];       // ligaduras: { de, para, el }, entre duas notas da mesma sílaba
  let cantando = new Set(); // notas cuja sílaba está soando, nela mesma ou em uma nota ligada
  let acomp = [];        // acompanhamento: { ini, fim, midi, mao, el }
  let teclas = {};       // midi -> elemento do teclado em pé
  let comAcomp = false;  // a música tem acompanhamento?
  let acompLigado = true;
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

  function montarAcompanhamento(voz, teclado) {
    const encaixe = voz.acompanhamento && voz.acompanhamento.teclado;
    acomp = [];
    teclas = {};
    camadaAcomp.textContent = '';
    teclasAcomp.textContent = '';
    comAcomp = Boolean(encaixe && teclado && window.Notacao);
    corpo.classList.toggle('canto__corpo--sem-acomp', !comAcomp);
    if (!comAcomp) return;

    const transpor = encaixe.transpor || 0;
    acomp = window.Notacao.lerNotas(teclado).map((n) => ({
      ini: encaixe.inicio + n.ini * encaixe.passo,
      fim: encaixe.inicio + (n.ini + n.dur) * encaixe.passo,
      midi: n.midi + transpor,
      mao: n.mao
    }));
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

    // Linhas de compasso, com o número, a cada compasso do teclado.
    const porCompasso = teclado.temposPorCompasso * teclado.passosPorTempo;
    const compassos = Math.ceil(Math.max(...acomp.map((n) => n.fim - encaixe.inicio)) / (porCompasso * encaixe.passo));
    for (let c = 0; c < compassos; c++) {
      const linha = el('span', 'acomp__compasso');
      linha.style.left = ((encaixe.inicio + c * porCompasso * encaixe.passo) * PX_POR_SEGUNDO) + 'px';
      linha.appendChild(el('span', '', String(c + 1)));
      camadaAcomp.appendChild(linha);
    }
    acomp.forEach((nota) => {
      const barra = el('span', 'acomp__nota acomp__nota--' + nota.mao);
      barra.style.left = (nota.ini * PX_POR_SEGUNDO) + 'px';
      barra.style.width = Math.max(5, (nota.fim - nota.ini) * PX_POR_SEGUNDO - 2) + 'px';
      barra.style.setProperty('--i', String(aguda - nota.midi));
      camadaAcomp.appendChild(barra);
      nota.el = barra;
    });

    avisoTransposicao.hidden = transpor === 0;
    if (transpor !== 0) {
      const semitons = Math.abs(transpor) + (Math.abs(transpor) === 1 ? ' semitom' : ' semitons');
      avisoTransposicao.textContent = 'Transposto ' + (transpor > 0 ? '+' : '−') + semitons + ' · de ' + teclado.tom + ' para ' + voz.tom;
    }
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

  function montar(voz, teclado) {
    pausar();
    notas = lerNotas(voz.notas);
    const alturas = notas.map((n) => n.midi);
    maisAguda = Math.max(...alturas) + 1;
    const maisGrave = Math.min(...alturas) - 1;
    const total = maisAguda - maisGrave + 1;

    nomes.textContent = '';
    faixas.textContent = '';
    camada.textContent = '';
    linhas = [];
    corpo.style.setProperty('--linhas', String(total));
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
    montarPontes();

    montarAcompanhamento(voz, teclado);
    escolherAcompanhamento('teclado');

    // Com acompanhamento, a música começa na introdução dele, antes da primeira nota cantada.
    const todas = notas.concat(acomp);
    comeco = comAcomp ? Math.min(0, Math.min(...acomp.map((n) => n.ini)) - 1.5) : 0;
    duracao = todas.length ? Math.max(...todas.map((n) => n.fim)) + 1.5 : 0;
    campoPosicao.min = String(Math.floor(comeco));
    campoPosicao.max = String(Math.ceil(duracao));
    tempoTotal.textContent = relogio(duracao - comeco);
    tempo = comeco;
    acesas = new Set();
    acesasAcomp = new Set();
    desenhar(true);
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
    acesas = marcar(notas, acesas, tudo, tocarGuia);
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
      const antes = acesasAcomp;
      acesasAcomp = marcar(acomp, antes, tudo, tocarPiano);
      if (tudo || antes.size !== acesasAcomp.size || [...acesasAcomp].some((i) => !antes.has(i))) {
        Object.keys(teclas).forEach((midi) => teclas[midi].classList.remove('acomp__tecla--direita', 'acomp__tecla--esquerda'));
        if (acompLigado) acesasAcomp.forEach((i) => teclas[acomp[i].midi].classList.add('acomp__tecla--' + acomp[i].mao));
      }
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
        script.src = 'sons/piano.js';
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

  function tocarGuia(nota) {
    if (!audio) return;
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

  /* Liga ou desliga o acompanhamento: sem ele, as notas somem e o piano se cala. */
  function escolherAcompanhamento(qual) {
    acompLigado = qual === 'teclado';
    opcoesAcomp.querySelectorAll('button').forEach((botao) => {
      botao.setAttribute('aria-pressed', String(botao.dataset.acomp === qual));
    });
    camadaAcomp.hidden = !acompLigado;
    vazioAcomp.hidden = acompLigado;
    if (!acompLigado && audio) {
      pianos.forEach((voz) => voz.envelope.gain.setTargetAtTime(0.0001, audio.currentTime, 0.03));
    }
    if (acompLigado && audio && comAcomp) prepararPiano();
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
    // Os controles do acompanhamento ficam dentro do rolo: neles, o clique é do controle.
    if (e.target.closest('.acomp__barra')) return;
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

/*
 * Som do violão. O app.js sabe quando cada coluna da tablatura é tocada; este
 * arquivo só cuida de fazer a nota soar: uma voz por corda, que fica soando até
 * a mesma corda ser tocada de novo ou até ser abafada.
 *
 * Há dois timbres gravados, nylon (sons/violao.js) e aço (sons/violao-aco.js).
 * Cada arquivo só é baixado quando o timbre é usado pela primeira vez. Enquanto ele não chega, ou se
 * faltar, as notas saem por um sintetizador simples.
 */
(function () {
  const SOLTAS = { E: 40, A: 45, D: 50, G: 55, B: 59, e: 64 }; // número MIDI de cada corda solta
  const VOLUME = 0.9;

  let audio = null;
  let saida = null;
  let mudo = false;
  const vozes = {};               // corda -> { envelope, fonte }
  // Cada timbre tem o próprio arquivo e as próprias gravações.
  const TIMBRES = {
    nylon: { arquivo: 'sons/violao.js', banco: 'violao' },
    aco: { arquivo: 'sons/violao-aco.js', banco: 'violaoAco' }
  };
  Object.keys(TIMBRES).forEach((nome) => {
    TIMBRES[nome].amostras = new Map();      // midi -> gravação pronta para tocar
    TIMBRES[nome].decodificando = new Set();
    TIMBRES[nome].pedido = null;
  });
  let timbre = 'nylon';
  let ultimasNotas = [];

  function ligar() {
    if (!audio) {
      const Contexto = window.AudioContext || window.webkitAudioContext;
      if (!Contexto) return false;
      audio = new Contexto();
      const limitador = audio.createDynamicsCompressor(); // evita estouro nos acordes
      saida = audio.createGain();
      saida.gain.value = mudo ? 0 : VOLUME;
      saida.connect(limitador);
      limitador.connect(audio.destination);
    }
    if (audio.state === 'suspended') audio.resume();
    return true;
  }

  function carregar(dados) {
    if (!dados.pedido) {
      dados.pedido = new Promise((resolver) => {
        if (window.SONS && window.SONS[dados.banco]) { resolver(true); return; }
        const script = document.createElement('script');
        script.src = window.comVersao(dados.arquivo);
        script.onload = () => resolver(Boolean(window.SONS && window.SONS[dados.banco]));
        script.onerror = () => resolver(false);
        document.head.appendChild(script);
      });
    }
    return dados.pedido;
  }

  /* Prepara as gravações das notas pedidas (números MIDI). */
  function preparar(midis) {
    ultimasNotas = midis;
    if (!ligar()) return;
    const dados = TIMBRES[timbre];
    carregar(dados).then((ok) => {
      if (!ok) return;
      const banco = window.SONS[dados.banco].notas;
      new Set(midis).forEach((midi) => {
        if (dados.amostras.has(midi) || dados.decodificando.has(midi) || !banco[midi]) return;
        dados.decodificando.add(midi);
        const binario = atob(banco[midi]);
        const bytes = new Uint8Array(binario.length);
        for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
        // A forma com funções de retorno funciona também em versões antigas do Safari.
        audio.decodeAudioData(bytes.buffer, (gravacao) => dados.amostras.set(midi, gravacao), () => {});
      });
    });
  }

  /* Corda dedilhada de sintetizador, para quando a gravação não está pronta. */
  function fonteSintetica(midi, quando, envelope) {
    const frequencia = 440 * Math.pow(2, (midi - 69) / 12);
    const filtro = audio.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.setValueAtTime(Math.min(6000, frequencia * 8), quando);
    filtro.frequency.exponentialRampToValueAtTime(frequencia * 1.5, quando + 0.6);
    const corpo = audio.createGain();
    corpo.gain.setValueAtTime(0.0001, quando);
    corpo.gain.exponentialRampToValueAtTime(0.5, quando + 0.005);
    corpo.gain.exponentialRampToValueAtTime(0.0001, quando + 2.5);
    const oscilador = audio.createOscillator();
    oscilador.type = 'sawtooth';
    oscilador.frequency.value = frequencia;
    oscilador.connect(filtro);
    filtro.connect(corpo);
    corpo.connect(envelope);
    oscilador.start(quando);
    oscilador.stop(quando + 2.6);
    return oscilador;
  }

  /* Faz a voz de uma corda morrer a partir de "quando". */
  function soltar(corda, quando, tempo) {
    const voz = vozes[corda];
    if (!voz) return;
    voz.envelope.gain.cancelScheduledValues(quando);
    voz.envelope.gain.setTargetAtTime(0.0001, quando, tempo);
    try { voz.fonte.stop(quando + tempo * 8); } catch (erro) { /* já parou */ }
    delete vozes[corda];
  }

  /*
   * Toca uma casa de uma corda daqui a "espera" segundos. "forca" vai de 0 a 1.
   * A nota anterior da mesma corda é cortada, como acontece no instrumento.
   */
  function tocar(corda, casa, espera, forca) {
    if (!audio) return;
    const midi = SOLTAS[corda] + casa;
    const quando = audio.currentTime + Math.max(0, espera || 0);
    soltar(corda, quando, 0.012);

    const envelope = audio.createGain();
    envelope.gain.setValueAtTime(forca === undefined ? 0.8 : forca, quando);
    envelope.connect(saida);

    let fonte;
    const gravacao = TIMBRES[timbre].amostras.get(midi);
    if (gravacao) {
      fonte = audio.createBufferSource();
      fonte.buffer = gravacao;
      fonte.connect(envelope);
      fonte.start(quando);
    } else {
      fonte = fonteSintetica(midi, quando, envelope);
    }
    vozes[corda] = { envelope, fonte };
  }

  /* Abafa as cordas que estão soando, menos as da lista "manter". */
  function abafar(espera, manter) {
    if (!audio) return;
    const quando = audio.currentTime + Math.max(0, espera || 0);
    Object.keys(vozes).forEach((corda) => {
      if (!manter || manter.indexOf(corda) < 0) soltar(corda, quando, 0.06);
    });
  }

  function silenciar() {
    if (!audio) return;
    Object.keys(vozes).forEach((corda) => soltar(corda, audio.currentTime, 0.03));
  }

  function definirMudo(valor) {
    mudo = valor;
    if (saida) saida.gain.setTargetAtTime(mudo ? 0 : VOLUME, audio.currentTime, 0.02);
  }

  /* Troca o timbre. Se o som já estiver ligado, prepara as mesmas notas no novo. */
  function definirTimbre(nome) {
    if (!TIMBRES[nome] || nome === timbre) return;
    timbre = nome;
    if (audio) preparar(ultimasNotas);
  }

  window.Violao = {
    SOLTAS,
    ligar,
    preparar,
    tocar,
    abafar,
    silenciar,
    definirMudo,
    definirTimbre,
    timbre: () => timbre,
    comGravacao: (midi) => TIMBRES[timbre].amostras.has(midi)
  };
})();

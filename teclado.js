/*
 * Tela de teclado: o teclado fica fixo embaixo e as notas descem até ele.
 * Lê os dados de window.TECLADOS (formato explicado em musicas/all-of-me-teclado.js)
 * e é comandado pelo app.js por meio de window.Teclado.
 */
window.Teclado = (function () {
  'use strict';

  const NOMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const PRETAS = [1, 3, 6, 8, 10];
  const PX_POR_PASSO = 40;  // altura de um passo (meio tempo) no rolo
  const SOLTAR_ANTES = 0.4; // passos antes do fim da nota em que a tecla sobe

  const rolo = document.getElementById('rolo');
  const camada = document.getElementById('rolo-notas');
  const teclasEl = document.getElementById('teclas');
  const campoPosicao = document.getElementById('posicao');
  const compassoAtual = document.getElementById('compasso-atual');
  const compassoTotal = document.getElementById('compasso-total');

  let dados = null;
  let notas = [];
  let totalPassos = 0;
  let passosPorCompasso = 8;
  let passo = 0;            // posição atual, em passos
  let velocidade = 1;
  let tocando = false;
  let quadro = 0;
  let ultimoInstante = null;
  let acesas = new Map();   // midi -> nota, das teclas acesas no último desenho
  const teclaPorMidi = new Map();
  const geometria = new Map();

  /* ---------- Som: gravações de piano, com um sintetizador simples de reserva ---------- */

  const botaoMudo = document.getElementById('mudo');
  const campoVolume = document.getElementById('volume');
  let audio = null;        // criado no primeiro play: o navegador exige uma ação do usuário
  let saida = null;        // volume geral
  let proxima = 0;         // índice da próxima nota a disparar
  const vozes = new Set(); // notas soando agora

  function volumeAtual() {
    if (botaoMudo.getAttribute('aria-pressed') === 'true') return 0;
    const v = parseInt(campoVolume.value, 10) / 100;
    return v * v; // curva quadrática: o ouvido percebe volume de forma não linear
  }

  function ligarAudio() {
    if (!audio) {
      const Contexto = window.AudioContext || window.webkitAudioContext;
      if (!Contexto) return;
      audio = new Contexto();
      const limitador = audio.createDynamicsCompressor(); // evita estouro em acordes
      saida = audio.createGain();
      saida.gain.value = volumeAtual();
      saida.connect(limitador);
      limitador.connect(audio.destination);
    }
    if (audio.state === 'suspended') audio.resume();
    prepararAmostras();
  }

  function aplicarVolume() {
    if (saida) saida.gain.setTargetAtTime(volumeAtual(), audio.currentTime, 0.02);
  }

  /*
   * Piano gravado. O arquivo sons/piano.js tem uma gravação por tecla e pesa alguns
   * megabytes, então só é baixado quando o som é ligado pela primeira vez. Enquanto
   * ele não chega, ou se faltar, as notas saem pelo sintetizador.
   */
  const amostras = new Map();     // midi -> gravação pronta para tocar
  const decodificando = new Set();
  let pedidoDoPiano = null;

  function carregarPiano() {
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
    return pedidoDoPiano;
  }

  /* Prepara as gravações das teclas que a música usa. */
  function prepararAmostras() {
    if (!audio) return;
    carregarPiano().then((ok) => {
      if (!ok) return;
      const banco = window.SONS.piano.notas;
      new Set(notas.map((n) => n.midi)).forEach((midi) => {
        if (amostras.has(midi) || decodificando.has(midi) || !banco[midi]) return;
        decodificando.add(midi);
        const binario = atob(banco[midi]);
        const bytes = new Uint8Array(binario.length);
        for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
        // A forma com funções de retorno funciona também em versões antigas do Safari.
        audio.decodeAudioData(bytes.buffer, (gravacao) => amostras.set(midi, gravacao), () => {});
      });
    });
  }

  /* Toca a gravação da tecla. Devolve false quando ela ainda não está pronta. */
  function tocarAmostra(midi, segundos) {
    const gravacao = amostras.get(midi);
    if (!gravacao) return false;
    const agora = audio.currentTime;
    const fim = agora + Math.max(0.12, segundos);
    const envelope = audio.createGain();
    envelope.gain.setValueAtTime(0.75, agora);
    // O piano decai sozinho; ao soltar a tecla, o som morre depressa, como com o abafador.
    envelope.gain.setTargetAtTime(0.0001, fim, 0.09);
    envelope.connect(saida);
    const fonte = audio.createBufferSource();
    fonte.buffer = gravacao;
    fonte.connect(envelope);
    fonte.start(agora);
    fonte.stop(fim + 0.6);
    const voz = { envelope, osciladores: [fonte] };
    vozes.add(voz);
    fonte.onended = () => { vozes.delete(voz); envelope.disconnect(); };
    return true;
  }

  /* Toca uma nota: a gravação de piano, se estiver pronta, ou o sintetizador. */
  function tocarNota(midi, segundos) {
    if (!audio) return;
    if (tocarAmostra(midi, segundos)) return;
    // Sintetizador: ataque rápido, queda até um nível de sustentação e soltura no fim.
    const agora = audio.currentTime;
    const fim = agora + Math.max(0.08, segundos);
    const frequencia = 440 * Math.pow(2, (midi - 69) / 12);
    const pico = midi < 60 ? 0.22 : 0.16; // graves um pouco mais fortes

    const envelope = audio.createGain();
    envelope.gain.setValueAtTime(0.0001, agora);
    envelope.gain.exponentialRampToValueAtTime(pico, agora + 0.008);
    // Em notas curtas, a queda termina junto com a nota, para os eventos ficarem em ordem.
    const sustentacao = Math.min(agora + 0.35, fim);
    envelope.gain.exponentialRampToValueAtTime(pico * 0.35, sustentacao);
    envelope.gain.setValueAtTime(pico * 0.35, fim);
    envelope.gain.exponentialRampToValueAtTime(0.0001, fim + 0.08);
    envelope.connect(saida);

    // Uma onda triangular para o corpo e uma senoide uma oitava acima para o brilho.
    const osciladores = [['triangle', 1, 1], ['sine', 2, 0.25]].map(([tipo, multiplo, nivel]) => {
      const osc = audio.createOscillator();
      const ganho = audio.createGain();
      osc.type = tipo;
      osc.frequency.value = frequencia * multiplo;
      ganho.gain.value = nivel;
      osc.connect(ganho);
      ganho.connect(envelope);
      osc.start(agora);
      osc.stop(fim + 0.1);
      return osc;
    });

    const voz = { envelope, osciladores };
    vozes.add(voz);
    osciladores[0].onended = () => { vozes.delete(voz); envelope.disconnect(); };
  }

  /* Corta as notas que estão soando, com uma queda curta para não dar estalo. */
  function silenciar() {
    if (!audio) return;
    const agora = audio.currentTime;
    vozes.forEach((voz) => {
      voz.envelope.gain.cancelScheduledValues(agora);
      voz.envelope.gain.setTargetAtTime(0.0001, agora, 0.015);
      voz.osciladores.forEach((osc) => osc.stop(agora + 0.1));
    });
    vozes.clear();
  }

  /* Depois de um salto, a próxima nota a disparar é a primeira que ainda não começou. */
  function reposicionarSom() {
    proxima = notas.findIndex((nota) => nota.ini >= passo);
    if (proxima < 0) proxima = notas.length;
  }

  botaoMudo.addEventListener('click', () => {
    const mudo = botaoMudo.getAttribute('aria-pressed') !== 'true';
    botaoMudo.setAttribute('aria-pressed', String(mudo));
    botaoMudo.setAttribute('aria-label', mudo ? 'Ativar som' : 'Silenciar');
    aplicarVolume();
  });
  campoVolume.addEventListener('input', aplicarVolume);

  function el(tag, classe, texto) {
    const no = document.createElement(tag);
    if (classe) no.className = classe;
    if (texto !== undefined) no.textContent = texto;
    return no;
  }

  function midiDe(nome) {
    const partes = /^([A-G]#?)(-?\d)$/.exec(nome);
    if (!partes) throw new Error('Nota inválida: ' + nome);
    return (parseInt(partes[2], 10) + 1) * 12 + NOMES.indexOf(partes[1]);
  }

  /*
   * Desenha só a faixa de teclas que a música usa, para cada tecla ficar o mais
   * larga possível, e guarda a posição de cada uma, em porcentagem.
   */
  function montarTeclas(maisGrave, maisAguda) {
    // A faixa começa e termina em tecla branca, com pelo menos duas oitavas.
    let primeira = PRETAS.includes(maisGrave % 12) ? maisGrave - 1 : maisGrave;
    let ultima = PRETAS.includes(maisAguda % 12) ? maisAguda + 1 : maisAguda;
    while (ultima - primeira < 24) {
      primeira -= PRETAS.includes((primeira - 1) % 12) ? 2 : 1;
      if (ultima - primeira < 24) ultima += PRETAS.includes((ultima + 1) % 12) ? 2 : 1;
    }

    teclasEl.textContent = '';
    rolo.querySelectorAll('.rolo__guia').forEach((guia) => guia.remove());
    teclaPorMidi.clear();
    geometria.clear();
    acesas = new Map();
    teclasEl.setAttribute('aria-label', 'Teclado, de ' + NOMES[primeira % 12] + (Math.floor(primeira / 12) - 1)
      + ' a ' + NOMES[ultima % 12] + (Math.floor(ultima / 12) - 1));

    const lista = [];
    let brancas = 0;
    for (let midi = primeira; midi <= ultima; midi++) {
      const preta = PRETAS.includes(midi % 12);
      lista.push({ midi, preta, indice: brancas });
      if (!preta) brancas++;
    }
    const largura = 100 / brancas;
    const larguraPreta = largura * 0.58;

    lista.forEach((tecla) => {
      const nome = NOMES[tecla.midi % 12];
      let no;
      if (tecla.preta) {
        const esquerda = tecla.indice * largura - larguraPreta / 2;
        no = el('span', 'tecla tecla--preta');
        no.style.left = esquerda + '%';
        no.style.width = larguraPreta + '%';
        geometria.set(tecla.midi, { esquerda, largura: larguraPreta });
      } else {
        no = el('span', 'tecla tecla--branca', nome === 'C' ? 'C' + (Math.floor(tecla.midi / 12) - 1) : '');
        // A barra é mais estreita que a tecla branca, para vizinhas não se tocarem.
        geometria.set(tecla.midi, { esquerda: tecla.indice * largura + largura * 0.14, largura: largura * 0.72 });
        if (nome === 'C' && tecla.indice > 0) {
          const guia = el('span', 'rolo__guia');
          guia.style.left = tecla.indice * largura + '%';
          rolo.insertBefore(guia, camada);
        }
      }
      teclasEl.appendChild(no);
      teclaPorMidi.set(tecla.midi, no);
    });
  }

  /* Lê os textos "passo:notas:duração" de cada compasso das duas mãos. */
  function lerNotas(musica) {
    const lista = [];
    Object.entries(musica.maos).forEach(([mao, compassos]) => {
      compassos.forEach((texto, compasso) => {
        texto.split(' ').filter(Boolean).forEach((evento) => {
          const [inicio, nomes, duracao] = evento.split(':');
          nomes.split('+').forEach((nome) => {
            lista.push({
              midi: midiDe(nome),
              nome: nome.replace(/-?\d$/, ''),
              mao,
              ini: compasso * passosPorCompasso + parseInt(inicio, 10),
              dur: parseInt(duracao, 10)
            });
          });
        });
      });
    });
    return lista.sort((a, b) => a.ini - b.ini);
  }

  function montar(musica) {
    pausar();
    dados = musica;
    passosPorCompasso = musica.temposPorCompasso * musica.passosPorTempo;
    notas = window.Dedilhado.calcular(lerNotas(musica));
    montarTeclas(Math.min(...notas.map((n) => n.midi)), Math.max(...notas.map((n) => n.midi)));
    window.Partitura.montar(musica, notas);
    carregarPiano();    // começa a baixar o piano ao abrir a tela, para estar pronto no play
    prepararAmostras(); // se o som já foi ligado, prepara as teclas da música nova
    mostrarModo(modoDoEndereco());
    const compassos = musica.maos.direita.length;
    totalPassos = compassos * passosPorCompasso;

    camada.textContent = '';
    camada.style.height = totalPassos * PX_POR_PASSO + 'px';
    for (let c = 0; c < compassos; c++) {
      const linha = el('span', 'rolo__compasso', String(c + 1));
      linha.style.bottom = c * passosPorCompasso * PX_POR_PASSO + 'px';
      camada.appendChild(linha);
    }
    notas.forEach((nota) => {
      const lugar = geometria.get(nota.midi);
      if (!lugar) {
        console.warn('Nota fora do teclado:', nota.nome, nota.midi);
        return;
      }
      // Notas em tecla preta (sustenidos) levam uma classe a mais, para a cor mais escura.
      const barra = el('span', 'nota nota--' + nota.mao + (PRETAS.includes(nota.midi % 12) ? ' nota--preta' : ''));
      barra.appendChild(el('span', 'nota__dedo', String(nota.dedo)));
      barra.appendChild(el('span', 'nota__nome', nota.nome));
      barra.style.left = lugar.esquerda + '%';
      barra.style.width = lugar.largura + '%';
      barra.style.bottom = nota.ini * PX_POR_PASSO + 'px';
      barra.style.height = nota.dur * PX_POR_PASSO - 3 + 'px';
      camada.appendChild(barra);
    });

    campoPosicao.max = String(compassos - 1);
    compassoTotal.textContent = String(compassos);
    irPara(-espera());
  }

  function desenhar() {
    camada.style.transform = 'translateY(' + passo * PX_POR_PASSO + 'px)';
    if (modo === 'partitura') window.Partitura.desenhar(passo);

    const agora = new Map();
    for (const nota of notas) {
      if (nota.ini > passo) break;
      // A tecla solta um pouco antes do fim da nota, para subir e descer de novo
      // quando a mesma tecla é tocada duas vezes seguidas.
      if (passo < nota.ini + nota.dur - SOLTAR_ANTES) agora.set(nota.midi, nota);
    }
    acesas.forEach((nota, midi) => {
      if (agora.get(midi) !== nota) {
        const tecla = teclaPorMidi.get(midi);
        tecla.classList.remove('tecla--' + nota.mao);
        delete tecla.dataset.dedo;
      }
    });
    agora.forEach((nota, midi) => {
      if (acesas.get(midi) !== nota) {
        const tecla = teclaPorMidi.get(midi);
        tecla.classList.add('tecla--' + nota.mao);
        tecla.dataset.dedo = String(nota.dedo);
      }
    });
    acesas = agora;
    acenderDedos(agora);

    const compasso = Math.min(dados.maos.direita.length - 1, Math.max(0, Math.floor(passo / passosPorCompasso)));
    compassoAtual.textContent = String(compasso + 1);
    if (document.activeElement !== campoPosicao) campoPosicao.value = String(compasso);
  }

  /* Nas mãos desenhadas abaixo do teclado, acende os dedos das notas que soam. */
  const maos = document.getElementById('maos');
  let dedosAcesos = '';

  function acenderDedos(soando) {
    const ativos = new Set();
    soando.forEach((nota) => ativos.add(nota.mao + nota.dedo));
    const chave = [...ativos].sort().join(' ');
    if (chave === dedosAcesos) return;
    dedosAcesos = chave;
    maos.querySelectorAll('.mao').forEach((mao) => {
      mao.querySelectorAll('[data-dedo]').forEach((parte) => {
        const ativo = ativos.has(mao.dataset.mao + parte.dataset.dedo);
        parte.classList.toggle(parte.classList.contains('dedo') ? 'dedo--ativo' : 'mao__numero--ativo', ativo);
      });
    });
  }

  /*
   * Passos vazios antes da primeira nota: o bastante para ela entrar pelo topo da
   * área de notas e descer o percurso inteiro, com no mínimo dois compassos.
   * Sem isso, a música começaria de repente, com a primeira nota já perto do teclado.
   */
  function espera() {
    const alturaEmPassos = Math.ceil(rolo.clientHeight / PX_POR_PASSO) + 2;
    return Math.max(2 * passosPorCompasso, alturaEmPassos);
  }

  function irPara(novoPasso) {
    passo = Math.min(totalPassos + 2, Math.max(-espera(), novoPasso));
    // Um salto não dispara as notas puladas e corta as que estavam soando.
    silenciar();
    reposicionarSom();
    desenhar();
  }

  function avancar(instante) {
    if (!tocando) return;
    if (ultimoInstante !== null) {
      const segundos = Math.min(100, instante - ultimoInstante) / 1000;
      const passosPorSegundo = (dados.bpm / 60) * dados.passosPorTempo;
      passo += segundos * passosPorSegundo * velocidade;
      // Dispara as notas cuja barra encostou no teclado desde o último quadro.
      while (proxima < notas.length && notas[proxima].ini <= passo) {
        const nota = notas[proxima++];
        tocarNota(nota.midi, nota.dur / (passosPorSegundo * velocidade));
      }
      if (passo >= totalPassos + 2) {
        irPara(totalPassos + 2);
        pausar();
        if (api.aoTerminar) api.aoTerminar();
        return;
      }
      desenhar();
    }
    ultimoInstante = instante;
    quadro = requestAnimationFrame(avancar);
  }

  function tocar() {
    if (!dados || tocando) return;
    if (passo >= totalPassos) irPara(-espera());
    ligarAudio();
    reposicionarSom();
    tocando = true;
    ultimoInstante = null;
    quadro = requestAnimationFrame(avancar);
  }

  function pausar() {
    tocando = false;
    cancelAnimationFrame(quadro);
    silenciar();
  }

  // A roda do mouse e a barra de posição percorrem a música.
  rolo.addEventListener('wheel', (e) => {
    if (e.ctrlKey || !dados) return;
    e.preventDefault();
    const fator = e.deltaMode === 1 ? 32 : 1;
    irPara(passo + (e.deltaY * fator) / PX_POR_PASSO);
  }, { passive: false });

  /* ---------- Modo de exibição: notas descendo (rolo) ou partitura ---------- */

  const pauta = document.getElementById('pauta');
  const modos = document.getElementById('modos');
  let modo = 'rolo';

  // O endereço guarda o modo como terceira parte: #all-of-me/teclado/partitura
  function modoDoEndereco() {
    return decodeURIComponent(location.hash).split('/')[2] === 'partitura' ? 'partitura' : 'rolo';
  }

  function mostrarModo(qual) {
    modo = qual === 'partitura' ? 'partitura' : 'rolo';
    rolo.hidden = modo !== 'rolo';
    pauta.hidden = modo !== 'partitura';
    modos.querySelectorAll('button').forEach((botao) => {
      botao.setAttribute('aria-pressed', String(botao.dataset.modo === modo));
    });
    if (dados) desenhar();
  }

  modos.addEventListener('click', (e) => {
    const botao = e.target.closest('button[data-modo]');
    if (!botao) return;
    mostrarModo(botao.dataset.modo);
    // Atualiza o endereço sem recarregar a música, para a posição não se perder.
    const partes = decodeURIComponent(location.hash.slice(1)).split('/').slice(0, 2);
    if (modo === 'partitura') partes[2] = 'partitura';
    history.replaceState(null, '', '#' + partes.join('/'));
  });

  window.Partitura.aoPercorrer = (passos) => { if (dados) irPara(passo + passos); };

  // Mostra ou esconde o dedo sugerido nas barras e nas teclas.
  const palco = document.getElementById('palco');
  const botaoDedos = document.getElementById('dedos');
  palco.classList.add('palco--dedos');
  botaoDedos.addEventListener('click', () => {
    const mostrar = botaoDedos.getAttribute('aria-pressed') !== 'true';
    botaoDedos.setAttribute('aria-pressed', String(mostrar));
    palco.classList.toggle('palco--dedos', mostrar);
  });

  // No toque, arrastar o dedo para baixo avança a música, como puxar as notas.
  let toqueY = null;
  rolo.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || !dados) return;
    toqueY = e.clientY;
    rolo.setPointerCapture(e.pointerId);
  });
  rolo.addEventListener('pointermove', (e) => {
    if (toqueY === null) return;
    irPara(passo + (e.clientY - toqueY) / PX_POR_PASSO);
    toqueY = e.clientY;
  });
  const soltarToque = () => { toqueY = null; };
  rolo.addEventListener('pointerup', soltarToque);
  rolo.addEventListener('pointercancel', soltarToque);

  campoPosicao.addEventListener('input', () => {
    if (dados) irPara(parseInt(campoPosicao.value, 10) * passosPorCompasso);
  });

  const api = {
    montar,
    tocar,
    pausar,
    reiniciar: () => irPara(-espera()),
    definirVelocidade: (valor) => { velocidade = valor; },
    aoTerminar: null,
    get tocando() { return tocando; }
  };
  return api;
})();

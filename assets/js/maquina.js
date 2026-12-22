/*
  O que acontece depois do clique.

  O botão manda um pedido pelo cano de vidro. Ele desce pela testa da coruja até o bico (a permissão),
  gira as engrenagens (a regra de negócio), é gravado em um módulo de memória (o banco) e volta como resposta.
  Pedido sem permissão ou repetido dá a volta pelo aro do peito, sem girar engrenagem nem gravar nada.

  Aqui ficam as decisões e o tempo de cada etapa. O desenho em 3D está no coruja3d.js e só é baixado
  depois que a página abriu, em aparelhos com placa de vídeo. Sem ele, fica uma foto da coruja e a tela
  de resposta continua funcionando igual.
*/
(function () {
  'use strict';

  const { criar, movimentoReduzido, estaEscuro } = window.Coruja;
  const abertura = document.getElementById('inicio');
  const poleiro = document.getElementById('poleiro');
  const comando = document.getElementById('comando');
  const botao = document.getElementById('enviar');
  const resposta = document.getElementById('resposta');
  const contato = document.getElementById('contato');
  if (!abertura || !comando) return;

  const FILA_MAXIMA = 6;
  const FOLGA = 0.46; // distância mínima entre dois pedidos no cano
  let rotas = { entrada: 7.3, saida: 2.8, desvio: 3.7 };
  let cena = null;

  // ---------- Tela de resposta ----------
  const led = document.getElementById('resposta-led');
  const texto = document.getElementById('resposta-texto');
  const anuncio = document.getElementById('resposta-anuncio'); // o que o leitor de tela fala: só a resposta final
  const etapas = [...resposta.querySelectorAll('.etapas li')];
  const RESPOSTAS = {
    novo: {
      led: '201', cor: 'azul', etapas: ['ok', 'ok', 'ok', 'ok'], titulo: (n) => `Pedido ${n} gravado`,
      contrata: 'Crachá conferido, regra aplicada, tudo salvo no banco.',
      programa: '201 Created. JWT válido, perfil autorizado, transação confirmada.',
    },
    negado: {
      led: '403', cor: 'vermelho', etapas: ['nao', '', '', 'nao'], titulo: (n) => `Pedido ${n} barrado`,
      contrata: 'Este crachá não abre esta porta. Nada foi executado lá dentro.',
      programa: '403 Forbidden. O token existe, mas o perfil não tem acesso à rota.',
    },
    repetido: {
      led: '201', cor: 'azul', etapas: ['ok', '', '', 'ok'], titulo: (n) => `Pedido ${n}, de novo`,
      contrata: 'Este pedido já tinha chegado. Devolvi a mesma resposta, sem cobrar duas vezes.',
      programa: 'Idempotency-Key já registrada: devolve a resposta salva e não grava nada.',
    },
    fila: {
      led: '429', cor: 'ambar', etapas: ['', '', '', 'ok'], titulo: () => 'Fila cheia',
      contrata: 'A coruja atende um por vez. Espere ela dar conta e mande de novo.',
      programa: '429 Too Many Requests. Limite atingido, tente em alguns segundos.',
    },
  };
  const ENTRA = { led: 'entra', acesas: 0, contrata: 'Descendo até a coruja.', programa: 'POST /pedidos a caminho da API.' };
  const VOLTA = { led: 'volta', acesas: 3, atual: 3, contrata: 'A resposta está voltando.', programa: 'Montando a resposta HTTP.' };
  const CAMINHO = {
    entrada: ENTRA,
    testa: ENTRA,
    portaria: { led: 'checa', acesas: 0, atual: 0, contrata: 'Conferindo o crachá.', programa: 'Validando o token e o perfil.' },
    miolo: { led: 'regra', acesas: 1, atual: 1, contrata: 'Aplicando as regras.', programa: 'Regra de negócio no service.' },
    gaveta: { led: 'grava', acesas: 2, atual: 2, contrata: 'Salvando no banco.', programa: 'INSERT dentro da transação.' },
    desvio: VOLTA,
    saida: VOLTA,
  };

  function escreverLed(palavra, cor) {
    if (led.textContent === palavra && led.dataset.cor === cor) return;
    led.textContent = palavra;
    led.dataset.cor = cor;
    led.className = `led led--${cor}`;
  }
  function pintarEtapas(estados) {
    etapas.forEach((no, i) => { if (no.dataset.estado !== estados[i]) no.dataset.estado = estados[i]; });
  }

  let escrito = '';
  function escreverTexto(titulo, contrata, programa) {
    if (escrito === titulo + contrata) return;
    escrito = titulo + contrata;
    texto.replaceChildren(
      criar('p', { classe: 'resposta__titulo' }, titulo),
      criar('p', { classe: 'para-contrata' }, contrata),
      criar('p', { classe: 'para-programa' }, programa));
  }

  let seguraAte = 0;
  function responder(tipo, numero) {
    const r = RESPOSTAS[tipo];
    escreverLed(r.led, r.cor);
    pintarEtapas(r.etapas);
    escreverTexto(r.titulo(numero), r.contrata, r.programa);
    anuncio.textContent = `${r.titulo(numero)}. ${document.documentElement.dataset.leitura === 'programa' ? r.programa : r.contrata}`;
    seguraAte = performance.now() + 1100;
  }
  // Enquanto o pedido anda, a tela mostra em que etapa ele está.
  function acompanhar(agora) {
    const p = ativas[0];
    if (!p || agora < seguraAte) return;
    const c = CAMINHO[p.fase];
    escreverLed(c.led, 'ambar');
    escreverTexto(`Pedido ${p.numero}`, c.contrata, c.programa);
    const passou = p.tipo === 'novo' ? c.acesas : p.julgado ? 1 : 0;
    pintarEtapas(etapas.map((_, i) => {
      if (c.atual === i) return 'atual';
      if (i >= passou) return '';
      return i === 0 && p.tipo === 'negado' ? 'nao' : 'ok';
    }));
  }

  // ---------- Expressões ----------
  const CARAS = {
    atenta: { pupila: 0.2, cima: 0.08, baixo: 0.06 },
    contente: { forma: 1, mistura: 1, cor: 'azul' },
    barrado: { forma: 2, mistura: 1, cor: 'vermelho' },
    espera: { forma: 3, mistura: 1, cor: 'ambar' },
    lembrou: { pupila: 0.46, cima: 0, baixo: 0.26 },
  };
  let cara = null;
  let caraAte = 0;
  const expressar = (nome, ms) => { cara = CARAS[nome]; caraAte = performance.now() + ms; };

  // ---------- Pedidos ----------
  const ativas = [];
  let numero = 1041;
  let ultimoNovo = 1041;
  const ondas = [];
  const espalhar = (cor) => { if (cena) ondas.unshift({ cor, inicio: performance.now() }); if (ondas.length > 4) ondas.pop(); };

  function enviar(tipo) {
    if (tipo !== 'repetido') numero += 1;
    if (tipo === 'novo') ultimoNovo = numero;
    const n = tipo === 'repetido' ? ultimoNovo : numero;
    if (movimentoReduzido.matches) { responder(tipo, n); return; } // sem animação: a resposta sai na hora
    if (ativas.filter((p) => p.fase === 'entrada').length >= FILA_MAXIMA) {
      responder('fila');
      expressar('espera', 1300);
      return;
    }
    ativas.push({ tipo, numero: n, fase: 'entrada', s: 0, v: 0, t: 0, julgado: false });
    acordar();
  }

  const mudar = (p, fase) => { p.fase = fase; p.t = 0; p.s = 0; p.v = 0; };
  const livreNaSaida = () => !ativas.some((p) => p.fase === 'saida' && p.s < FOLGA);

  function simular(dt) {
    const V = rotas.entrada / 1.15; // o cano inteiro em pouco mais de um segundo, em qualquer tela
    const ocupado = ativas.some((p) => p.fase === 'testa' || p.fase === 'portaria');
    let limite = rotas.entrada - (ocupado ? FOLGA : 0);
    ativas.filter((p) => p.fase === 'entrada').forEach((p) => {
      p.v = Math.min(V, p.v + (V * dt) / 300);
      const s = Math.min(p.s + (p.v * dt) / 1000, limite);
      if (s >= limite - 0.01) p.v *= 0.5;
      p.s = Math.max(p.s, s);
      limite = p.s - FOLGA;
      if (!ocupado && p.s >= rotas.entrada - 0.02) mudar(p, 'testa');
    });

    ativas.slice().forEach((p) => {
      p.t += dt;
      if (p.fase === 'testa') {
        if (p.t > 340) { mudar(p, 'portaria'); expressar('atenta', 480); }
      } else if (p.fase === 'portaria') {
        if (p.t > 440 && !p.julgado) {
          p.julgado = true;
          if (p.tipo === 'negado') { expressar('barrado', 1500); espalhar('vermelho'); }
          if (p.tipo === 'repetido') { expressar('lembrou', 900); espalhar('ambar'); }
        }
        if (p.t > (p.tipo === 'novo' ? 560 : 700)) mudar(p, p.tipo === 'novo' ? 'miolo' : 'desvio');
      } else if (p.fase === 'miolo') {
        if (p.t > 820) {
          mudar(p, 'gaveta');
          const usados = ativas.map((o) => o.modulo);
          const livres = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => !usados.includes(i));
          p.modulo = livres[Math.floor(Math.random() * livres.length)];
          espalhar('azul');
        }
      } else if (p.fase === 'gaveta') {
        if (p.t > 560 && livreNaSaida()) { mudar(p, 'saida'); expressar('contente', 1200); }
      } else if (p.fase === 'desvio') {
        p.s = rotas.desvio * (0.25 + 0.5 * Math.min(1, p.t / 620));
        if (p.t > 620 && livreNaSaida()) mudar(p, 'saida');
      } else if (p.fase === 'saida') {
        p.v = Math.min(V * 0.8, p.v + (V * dt) / 260);
        p.s += (p.v * dt) / 1000;
        if (p.s >= rotas.saida) {
          responder(p.tipo, p.numero);
          ativas.splice(ativas.indexOf(p), 1);
        }
      }
    });
  }

  // ---------- Desenho ----------
  const seguir = (de, para, dt, ms) => de + (para - de) * (1 - Math.exp(-dt / ms));
  const rosto = { olhar: [0, 0], pupila: 0.34, cima: 0, baixo: 0, giro: 0, forma: 0, mistura: 0, tempo: 0 };
  const pose = { corpo: -0.2, cabeca: 0, tomba: 0, altura: 0 };
  let engrenagem = 0.1;
  let calor = 0;
  let bico = 0;
  let piscarEm = 2600;
  let palco = 'abertura';
  let ponteiro = null;
  let ponteiroEm = -1e9;
  let vago = [0, 0];
  let vagoEm = 0;
  let giroInteiro = 0; // brincadeira: um clique na coruja faz a cabeça dar a volta
  // No contato aparece só este tanto da coruja, em unidades dela, e mais um pouco quando alguém escreve.
  const ESPIANDO = 1.74;
  const ESTICA = 0.36;
  let espiando = 0;

  function alvoDoOlhar(agora) {
    if (palco === 'abertura') {
      const p = ativas.find((o) => o.fase === 'entrada' || o.fase === 'saida');
      if (p && cena) {
        const [x, y] = cena.naTela(cena.pontoDaRota(p.fase, p.s));
        return [x, y];
      }
      if (ativas.length) return null;
    }
    if (agora - ponteiroEm < 4200) return ponteiro;
    if (agora > vagoEm) { vago = [Math.random() * 1.7 - 0.95, Math.random() * 0.9 - 0.4]; vagoEm = agora + 1600 + Math.random() * 2600; }
    return undefined;
  }

  function desenhar(agora, dt) {
    const alvo = alvoDoOlhar(agora);
    const [fx, fy] = cena.naTela(cena.face);
    let [ox, oy] = alvo ? [(alvo[0] - fx) / 420, (fy - alvo[1]) / 340] : alvo === null ? [0, -0.35] : vago;
    const tamanho = Math.hypot(ox, oy);
    if (tamanho > 1) { ox /= tamanho; oy /= tamanho; }
    rosto.olhar[0] = seguir(rosto.olhar[0], ox, dt, 90);
    rosto.olhar[1] = seguir(rosto.olhar[1], oy, dt, 90);
    pose.cabeca = seguir(pose.cabeca, ox * 0.52 - pose.corpo * 0.55, dt, 240);
    pose.tomba = seguir(pose.tomba, -oy * 0.13, dt, 240);
    pose.corpo = seguir(pose.corpo, (palco === 'abertura' ? -0.2 : 0) + ox * 0.08, dt, 500);

    // Pálpebras: pisca de vez em quando, a não ser que esteja mostrando uma forma.
    if (cara && agora > caraAte) cara = null;
    const c = cara || {};
    const base = estaEscuro() ? 0.38 : 0.27;
    rosto.pupila = seguir(rosto.pupila, c.pupila ?? base, dt, 110);
    rosto.mistura = seguir(rosto.mistura, c.mistura ?? 0, dt, 70);
    if (c.forma) { rosto.forma = c.forma; rosto.cor = c.cor; }
    if (agora > piscarEm) piscarEm = agora + 2200 + Math.random() * 4200;
    const falta = piscarEm - agora;
    const piscada = falta < 190 ? 0.5 * Math.sin((falta / 190) * Math.PI) : 0;
    rosto.cima = Math.max(piscada, seguir(rosto.cima, c.cima ?? 0, dt, 80));
    rosto.baixo = Math.max(piscada, seguir(rosto.baixo, c.baixo ?? 0, dt, 80));
    rosto.tempo = agora / 1000;

    if (giroInteiro > 0) giroInteiro = Math.max(0, giroInteiro - dt / 1100);
    const volta = giroInteiro ? (1 - (1 - giroInteiro) ** 3) * Math.PI * 2 : 0;
    const naRegra = ativas.some((p) => p.fase === 'miolo');
    const noBico = ativas.some((p) => (p.fase === 'portaria' && p.t > 440 && p.tipo === 'novo') || (p.fase === 'miolo' && p.t < 260));
    calor = seguir(calor, naRegra ? 1 : 0, dt, 140);
    bico = seguir(bico, noBico ? 1 : 0, dt, 60);
    engrenagem += (calor * 0.0052 + 0.00012) * dt;

    cena.girar(engrenagem);
    cena.interior(calor, calor > 0.05 ? 'ambar' : null);
    cena.abrirBico(bico);
    for (let i = 0; i < 8; i += 1) {
      const p = ativas.find((o) => o.modulo === i && o.fase === 'gaveta');
      cena.modulo(i, p ? Math.sin(Math.min(1, p.t / 560) * Math.PI) : 0, p && p.t > 260 ? 'azul' : p ? 'ambar' : 'azul');
    }
    const respiro = Math.sin(agora / 1500) * 0.012;
    espiando = seguir(espiando, palco === 'contato' && document.activeElement?.id === 'mensagem' ? 1 : 0, dt, 260);
    cena.pose({ corpo: pose.corpo, cabeca: pose.cabeca + volta, tomba: pose.tomba, subida: respiro, altura: espiando * ESTICA });
    cena.rosto(rosto);
    cena.pulsos(ativas.flatMap((p) => {
      const volta2 = p.tipo === 'negado' ? 'vermelho' : 'azul';
      if (p.fase === 'entrada') return [{ rota: 'entrada', s: p.s, cor: 'ambar' }];
      if (p.fase === 'testa') return [{ rota: 'testa', s: p.t / 340, cor: 'ambar' }];
      if (p.fase === 'portaria') return [{ rota: 'testa', s: 1, cor: p.julgado ? volta2 : 'ambar' }];
      if (p.fase === 'desvio' || p.fase === 'saida') return [{ rota: p.fase, s: p.s, cor: volta2 }];
      return [];
    }));
    cena.ondas(ondas.map((o) => ({ cor: o.cor, raio: ((agora - o.inicio) / 1000) * 4.4 })));
    if (ponteiro && palco === 'abertura') cena.ponteiro(ponteiro[0], ponteiro[1], Math.max(0, 1 - (agora - ponteiroEm) / 1600));
    cena.desenhar();
  }

  // ---------- Relógio ----------
  // Só anda com a coruja na tela ou com pedido a caminho.
  const visiveis = { abertura: true, contato: false };
  let quadro = 0;
  let anterior = 0;
  const tempos = [];
  function passo(agora) {
    quadro = 0;
    const real = agora - anterior || 16;
    const dt = Math.min(48, real);
    anterior = agora;
    if (ativas.length) { simular(dt); acompanhar(agora); }
    if (cena && visiveis[palco]) { desenhar(agora, dt); aliviar(real); }
    if (ativas.length || (cena && visiveis[palco])) acordar();
  }
  function acordar() {
    if (!quadro && !movimentoReduzido.matches && !document.hidden) quadro = requestAnimationFrame(passo);
  }
  document.addEventListener('visibilitychange', acordar);

  // Se o aparelho não der conta, diminui a resolução do desenho até ficar fluido.
  let qualidade = 1;
  function aliviar(ms) {
    if (ms > 400) return;
    tempos.push(ms);
    if (tempos.length < 45) return;
    const mediana = tempos.sort((a, b) => a - b)[22];
    tempos.length = 0;
    if (mediana > 38 && qualidade > 0.5) { qualidade *= 0.8; medir(); }
  }

  // ---------- Encaixe na página ----------
  let tela = null;
  const relativo = (no, secao) => {
    const a = no.getBoundingClientRect();
    const s = secao.getBoundingClientRect();
    return { x: a.left - s.left, y: a.top - s.top, w: a.width, h: a.height };
  };
  function medir() {
    if (!cena) return;
    const secao = palco === 'abertura' ? abertura : contato;
    const [largura, altura] = [secao.clientWidth, secao.clientHeight];
    const densidade = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.7e6 / (largura * altura))) * qualidade;
    if (palco === 'contato') {
      const c = relativo(document.getElementById('espia'), secao);
      const k = Math.min(c.w / 2.25, c.h / (ESPIANDO + ESTICA));
      cena.enquadrar({ largura, altura, densidade, inclinacao: 3, caixa: { x: c.x, y: altura - ESPIANDO * k, w: c.w, h: 3.78 * k } });
      cena.desenhar(); // mudar o tamanho apaga a tela: redesenha antes de ela aparecer vazia
      return;
    }
    const caixa = relativo(poleiro, secao);
    const b = relativo(botao, secao);
    const r = relativo(resposta, secao);
    const fala = relativo(abertura.querySelector('.abertura__fala'), secao);
    const empilhado = caixa.y > b.y + b.h - 4;
    const m = cena.enquadrar({
      largura, altura, densidade, caixa, empilhado, limite: fala.x + fala.w,
      botao: { x: b.x + b.w - 30, y: b.y + b.h / 2 },
      visor: empilhado ? { x: r.x + 46, y: r.y + 10 } : { x: r.x + r.w - 6, y: r.y + r.h / 2 },
    });
    rotas = m.rotas;
    [['placa-pedido', m.placaPedido, m.vaoPedido > 150], ['placa-resposta', m.placaResposta, m.vaoResposta > 170]].forEach(([id, [x, y], cabe]) => {
      const no = document.getElementById(id);
      no.hidden = empilhado || !cabe;
      no.style.left = `${x}px`;
      no.style.top = `${y}px`;
    });
    cena.desenhar();
  }
  function mudarPalco(novo) {
    if (!cena || palco === novo) return;
    palco = novo;
    (novo === 'abertura' ? abertura : contato).prepend(tela);
    medir();
    acordar();
  }

  const olheiro = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => { visiveis[e.target === contato ? 'contato' : 'abertura'] = e.isIntersecting; });
    if (visiveis.contato && !visiveis.abertura) mudarPalco('contato');
    if (visiveis.abertura) mudarPalco('abertura');
    acordar();
  }, { rootMargin: '120px 0px' });
  [abertura, contato].forEach((no) => no && olheiro.observe(no));

  // ---------- Carregar o 3D ----------
  // "?3d=sim" no endereço liga o 3D mesmo sem placa de vídeo, para testar.
  const forcar3d = new URLSearchParams(location.search).get('3d') === 'sim';
  function temPlacaDeVideo() {
    if (movimentoReduzido.matches || navigator.connection?.saveData) return false;
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: !forcar3d });
    if (!gl) return false;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const placa = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return forcar3d || !/swiftshader|llvmpipe|software|basic render/i.test(placa); // desenhar 3D no processador trava a página
  }
  const baixar = (src) => new Promise((pronto, erro) => {
    const s = criar('script', { src });
    s.onload = pronto;
    s.onerror = erro;
    document.head.append(s);
  });
  const descansar = () => new Promise((pronto) => { setTimeout(pronto, 0); }); // deixa a página responder entre uma parte e outra

  async function ligar3d() {
    if (cena || !temPlacaDeVideo()) return;
    try {
      await baixar('assets/js/vendor/three.js');
      await baixar('assets/js/coruja3d.js');
      await descansar();
      const nova = criar('canvas', { classe: 'palco', 'aria-hidden': 'true' });
      const pronta = await window.Coruja.criarCena3d(nova, { descansar });
      tela = nova;
      cena = pronta;
      cena.tema(estaEscuro() ? 'noite' : 'dia');
      abertura.prepend(tela);
      medir();
      desenhar(performance.now(), 16);
      document.documentElement.classList.add('com-3d');
      tela.addEventListener('webglcontextlost', () => { cena = null; tela.remove(); document.documentElement.classList.remove('com-3d'); });
      const medida = new ResizeObserver(() => requestAnimationFrame(medir));
      [abertura, botao, poleiro, contato].forEach((no) => no && medida.observe(no));
      acordar();
    } catch (erro) {
      cena = null; // sem 3D: a foto da coruja continua no lugar
    }
  }

  // ---------- Eventos ----------
  const anotarPonteiro = (secao) => (evento) => {
    const s = secao.getBoundingClientRect();
    ponteiro = [evento.clientX - s.left, evento.clientY - s.top];
    ponteiroEm = performance.now();
  };
  abertura.addEventListener('pointermove', anotarPonteiro(abertura), { passive: true });
  contato?.addEventListener('pointermove', anotarPonteiro(contato), { passive: true });
  poleiro.addEventListener('click', () => { if (cena && !giroInteiro) { giroInteiro = 1; expressar('contente', 1300); espalhar('ambar'); } });

  comando.addEventListener('submit', (evento) => {
    evento.preventDefault();
    // No celular a tela de resposta fica abaixo da coruja: traz para dentro da janela.
    if (resposta.getBoundingClientRect().bottom > innerHeight) {
      resposta.scrollIntoView({ block: 'end', behavior: movimentoReduzido.matches ? 'auto' : 'smooth' });
    }
    enviar(new FormData(comando).get('tipo') || 'novo');
  });
  document.addEventListener('tema', () => { cena?.tema(estaEscuro() ? 'noite' : 'dia', true); acordar(); });

  addEventListener('load', async () => {
    await new Promise((pronto) => { if (window.requestIdleCallback) requestIdleCallback(pronto, { timeout: 1500 }); else setTimeout(pronto, 300); });
    await ligar3d();
    // Uma demonstração sozinha, uma vez, para mostrar que a máquina anda.
    if (!movimentoReduzido.matches) setTimeout(() => { if (numero === 1041 && visiveis.abertura && !document.hidden) enviar('novo'); }, 1300);
  });

  window.Coruja.maquina = {
    enviar, ativas, expressar,
    // Usado pelo contato: a coruja acompanha o ponto da tela onde a pessoa está escrevendo.
    olharPara(x, y) { const s = contato.getBoundingClientRect(); ponteiro = [x - s.left, y - s.top]; ponteiroEm = performance.now(); },
    get cena() { return cena; },
  };
})();

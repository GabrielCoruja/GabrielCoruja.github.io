/*
  O câmbio da trajetória: cada etapa é uma marcha, e a coruja é a manopla.
  Conforme a página rola, ela passa pelas marchas. Quem escolhe um número vai direto para a etapa.
*/
(function () {
  'use strict';

  const { figuras, ligarFiguras, criarMatriz, animarMatriz, movimentoReduzido } = window.Coruja;
  const grade = (...linhas) => linhas.map((l) => [...l.padEnd(13, '.')]);
  const texto = (linhas) => linhas.map((l) => l.join(''));
  const pinga = (t, vezes, passos) => Math.floor(t * vezes) % passos;

  // ---------- Um desenho para cada etapa ----------
  // t é o tempo desde que a etapa chegou; em repouso, t = 0.
  Object.assign(figuras, {
    // Duas engrenagens que giram juntas.
    mecanica(t) {
      const meia = Math.floor(t * 5) % 2; // meio dente por vez
      const roda = (cx, cy, miolo, raio, dentes, giro, cor) => (x, y) => {
        const r = Math.hypot(x - cx, y - cy);
        if (r < miolo || r > raio + 1.15) return null;
        return r < raio || Math.cos(dentes * Math.atan2(y - cy, x - cx) + giro * Math.PI) > 0.2 ? cor : null;
      };
      const [grande, pequena] = [roda(4, 8, 1.2, 3.4, 8, meia, 'a'), roda(10, 2, 0.5, 1.5, 4, 1 - meia, 'b')];
      return Array.from({ length: 13 }, (_, y) => Array.from({ length: 13 }, (_, x) => pequena(x, y) || grande(x, y) || '.').join(''));
    },
    // O primeiro código, com o cursor piscando.
    codigo(t) {
      const linhas = grade('', '..ggggggggg..', '..g.......g..', '..g.a...a.g..', '..ga.....ag..', '..g.a...a.g..', '..g.......g..', '..ggggggggg..', '', '.ggggggggggg.', 'ggggggggggggg', '', '');
      if (!(t > 0) || pinga(t, 3, 2)) [5, 6, 7].forEach((x) => { linhas[5][x] = 'b'; });
      return texto(linhas);
    },
    // A lousa enche, e a turma acompanha.
    aula(t) {
      const linhas = grade('ggggggggggggg', 'g...........g', 'g.bbbbbbbbb.g', 'g...........g', 'g.bbbbbb....g', 'g...........g', 'ggggggggggggg', '', '..a...a...a..', '.aaa.aaa.aaa.', '.aaa.aaa.aaa.', '', '');
      if (t > 0) { const n = pinga(t, 9, 20); [2, 4].forEach((y, i) => { for (let x = 2; x < 11; x += 1) if (x - 2 + i * 9 > n) linhas[y][x] = '.'; }); }
      return texto(linhas);
    },
    // Vários sistemas pequenos que se falam.
    rede(t) {
      const linhas = grade('bbb.......bbb', 'b.b.......b.b', 'bbb.......bbb', '...n.....n...', '....n...n....', '.....aaa.....', '.....a.a.....', '.....aaa.....', '....n...n....', '...n.....n...', 'bbb.......bbb', 'b.b.......b.b', 'bbb.......bbb');
      const caminhos = [[[3, 3], [4, 4]], [[9, 3], [8, 4]], [[3, 9], [4, 8]], [[9, 9], [8, 8]]];
      if (t > 0) { const n = pinga(t, 7, 16); const [x, y] = caminhos[Math.floor(n / 4) % 4][n % 4 < 2 ? n % 2 : 1 - (n % 2)]; linhas[y][x] = 'g'; } else caminhos.forEach(([[x, y]]) => { linhas[y][x] = 'g'; });
      return texto(linhas);
    },
    // O hospital, que a acreditação avalia.
    hospital(t) {
      const linhas = grade('....ggggg....', '....g...g....', '....g...g....', '....g...g....', 'ggggg...ggggg', 'g...........g', 'g.a.a...a.a.g', 'g...........g', 'g.a.a...a.a.g', 'g....ggg....g', 'g.a.ag.ga.a.g', 'g....g.g....g', 'ggggggggggggg');
      [[6, 1], [5, 2], [6, 2], [7, 2], [6, 3]].forEach(([x, y]) => { linhas[y][x] = 'b'; });
      if (t > 0) { const n = pinga(t, 5, 12); let i = 0; linhas.forEach((l, y) => l.forEach((c, x) => { if (y > 5 && c === 'a') { if ((i * 5) % 12 === n || (i * 5 + 4) % 12 === n) l[x] = 'l'; i += 1; } })); }
      return texto(linhas);
    },
    // A casa de onde o trabalho sai.
    remoto(t) {
      const linhas = grade('', '', '', '', '......a......', '....aaaaa....', '..aaaaaaaaa..', '.aaaaaaaaaaa.', '..a.......a..', '..a.gg.gg.a..', '..a.gg.gg.a..', '..a.......a..', '..aaaaaaaaa..');
      const ondas = [[[5, 2], [6, 2], [7, 2]], [[3, 1], [4, 0], [5, 0], [6, 0], [7, 0], [8, 0], [9, 1]]];
      const n = t > 0 ? pinga(t, 3, 4) : 2;
      ondas.slice(0, n).forEach((onda) => onda.forEach(([x, y]) => { linhas[y][x] = 'b'; }));
      return texto(linhas);
    },
    // O controle de videogame, para a hora de folga.
    controle(t) {
      const linhas = grade('', '', '..aaa...aaa..', '.aaaaaaaaaaa.', 'aaaaaaaaaaaaa', 'aaa.aaaaabaaa', 'aa...aaab.baa', 'aaa.aaaaabaaa', 'aaaaaaaaaaaaa', 'aaaa.....aaaa', '.aa.......aa.', '', '');
      [[8, 6], [9, 5], [10, 6], [9, 7]].forEach(([x, y], i) => { linhas[y][x] = t > 0 && pinga(t, 5, 4) === i ? 'g' : 'b'; });
      return texto(linhas);
    },
  });
  ligarFiguras();

  // ---------- O câmbio ----------
  const cambio = document.getElementById('cambio');
  if (!cambio) return;
  const NEUTRO = 12; // a linha do ponto morto
  const TRILHOS = [4, 11, 18, 25];
  const [CIMA, BAIXO] = [8, 16];
  const NUMEROS = {
    1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['###', '..#', '###', '#..', '###'], 3: ['###', '..#', '###', '..#', '###'],
    4: ['#.#', '#.#', '###', '..#', '..#'], 5: ['###', '#..', '###', '..#', '###'], 6: ['###', '#..', '###', '#.#', '###'],
    R: ['##.', '#.#', '##.', '#.#', '#.#'],
  };
  const CORUJA = ['g.....g', 'ggggggg', 'g.a.a.g', 'gg.l.gg', '.ggggg.'];
  const LUGARES = { 1: [0, CIMA], 2: [0, BAIXO], 3: [1, CIMA], 4: [1, BAIXO], 5: [2, CIMA], 6: [2, BAIXO], R: [3, BAIXO] };

  const tela = cambio.querySelector('canvas');
  const [ano, nome] = [cambio.querySelector('.cambio__ano'), cambio.querySelector('.cambio__nome')];
  const marchas = [...cambio.querySelectorAll('[data-marcha]')];
  const etapas = [...document.querySelectorAll('.marcha')];
  const matriz = criarMatriz(tela, 30, 25);
  const cor = (marcha) => (marcas.get(marcha) === 'estudo' ? 'b' : 'a');
  const marcas = new Map(etapas.map((etapa) => [etapa.dataset.marcha, etapa.dataset.tipo]));
  let engatada = null; // null é ponto morto
  let apontada = null; // número com o ponteiro ou o foco em cima
  let [x, y] = [TRILHOS[1], NEUTRO];

  function pintar() {
    const pontos = new Map();
    const por = (px, py, c) => pontos.set(px + py * 30, c);
    for (let px = TRILHOS[0]; px <= TRILHOS[3]; px += 1) por(px, NEUTRO, ['n', 0.55]);
    TRILHOS.forEach((px, i) => { for (let py = i === 3 ? NEUTRO : CIMA; py <= BAIXO; py += 1) por(px, py, ['n', 0.55]); });
    Object.entries(LUGARES).forEach(([marcha, [trilho, ponta]]) => {
      const acesa = marcha === engatada || marcha === apontada;
      const topo = ponta === CIMA ? 0 : 20;
      NUMEROS[marcha].forEach((linha, i) => [...linha].forEach((c, k) => { if (c === '#') por(TRILHOS[trilho] - 1 + k, topo + i, acesa ? [marcha === 'R' ? 'g' : cor(marcha), 1] : ['g', 0.5]); }));
    });
    CORUJA.forEach((linha, i) => [...linha].forEach((c, k) => por(x - 3 + k, y - 2 + i, c === '.' ? null : c)));
    matriz.pintar((px, py) => pontos.get(px + py * 30) ?? null);
  }

  // A manopla anda como em um câmbio de verdade: volta ao ponto morto, muda de trilho e engata.
  function andar() {
    const [px, py] = engatada ? [TRILHOS[LUGARES[engatada][0]], LUGARES[engatada][1]] : [TRILHOS[1], NEUTRO];
    for (let passo = 0; passo < 2; passo += 1) {
      if (x !== px && y !== NEUTRO) y += Math.sign(NEUTRO - y);
      else if (x !== px) x += Math.sign(px - x);
      else if (y !== py) y += Math.sign(py - y);
    }
    pintar();
    return x !== px || y !== py;
  }

  // O mostrador diz o ano e o nome da marcha engatada, ou da que está com o ponteiro em cima.
  function mostrar(marcha) {
    const { ano: quando, nome: qual, tipo } = [...etapas, ...marchas].find((item) => item.dataset.marcha === (marcha ?? 'N') && item.dataset.ano).dataset;
    ano.textContent = quando;
    ano.classList.toggle('led--azul', tipo === 'estudo');
    nome.textContent = qual;
  }

  function engatar(marcha) {
    if (marcha === engatada) return;
    engatada = marcha;
    marchas.forEach((link) => { if (link.dataset.marcha === marcha) link.setAttribute('aria-current', 'step'); else link.removeAttribute('aria-current'); });
    if (!apontada) mostrar(marcha);
    if (movimentoReduzido.matches) { while (andar()); return; }
    animarMatriz(tela, andar);
  }

  marchas.forEach((link) => {
    const { marcha } = link.dataset;
    const apontar = () => { apontada = marcha; mostrar(marcha); pintar(); };
    const largar = () => { apontada = null; mostrar(engatada); pintar(); };
    link.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') apontar(); });
    link.addEventListener('pointerleave', largar);
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) apontar(); });
    link.addEventListener('blur', largar);
  });

  // ---------- Qual etapa está na tela ----------
  let atual = null;
  function conferir() {
    const meio = innerHeight * 0.46;
    let perto = null;
    let menor = Infinity;
    etapas.forEach((etapa) => {
      const { top, bottom } = etapa.getBoundingClientRect();
      const longe = top > meio ? top - meio : bottom < meio ? meio - bottom : 0;
      if (longe < menor) { menor = longe; perto = etapa; }
    });
    if (perto === atual) return;
    atual = perto;
    etapas.forEach((etapa) => etapa.toggleAttribute('data-atual', etapa === atual));
    etapas.forEach((etapa) => etapa.toggleAttribute('data-passou', etapas.indexOf(etapa) < etapas.indexOf(atual)));
    engatar(atual.dataset.marcha === 'N' ? null : atual.dataset.marcha);
    const led = atual.querySelector('canvas');
    const desenhar = figuras[led.dataset.figura];
    const pintor = pintores.get(led);
    animarMatriz(led, (t) => { const [parado, agora] = [t > 4, desenhar(t > 4 ? 0 : t)]; pintor.pintar((px, py) => { const c = agora[py]?.[px]; return c && c !== '.' ? c : null; }); return !parado; });
  }
  const pintores = new Map(etapas.map((etapa) => { const led = etapa.querySelector('canvas'); return [led, criarMatriz(led, 13, 13)]; }));

  let pedido = 0;
  addEventListener('scroll', () => { pedido ||= requestAnimationFrame(() => { pedido = 0; conferir(); }); }, { passive: true });
  addEventListener('resize', conferir);
  new ResizeObserver(pintar).observe(tela);
  pintar();
  setTimeout(conferir, 500);
})();

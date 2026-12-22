/*
  Matriz de pontos: telas de LED desenhadas em canvas, com a mesma luz dos olhos da coruja.
  Usada nos ícones dos projetos e na caixa de ferramentas da trajetória.
*/
(function () {
  'use strict';

  const { movimentoReduzido } = window.Coruja;
  const CORES = { a: '#ffa51f', l: '#ff7424', v: '#ff5238', e: '#b3230d', b: '#5c9dff', n: '#2c5bd6', g: '#e9eeff' };
  const TAU = Math.PI * 2;

  // cor(x, y) devolve uma letra de CORES, um par [letra, brilho de 0 a 1] ou nada (ponto apagado).
  window.Coruja.criarMatriz = function criarMatriz(tela, colunas, linhas) {
    const ctx = tela.getContext('2d');
    let ultima = null;
    function medir() {
      const estilo = getComputedStyle(tela);
      const largura = tela.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight);
      if (largura <= 0) return 0;
      const passo = Math.max(2, Math.round((largura * Math.min(window.devicePixelRatio || 1, 2)) / colunas));
      if (tela.width !== passo * colunas) { tela.width = passo * colunas; tela.height = passo * linhas; }
      return passo;
    }
    function pintar(cor = ultima) {
      if (!cor) return;
      ultima = cor;
      const passo = medir();
      if (!passo) return;
      const grupos = new Map();
      for (let y = 0; y < linhas; y += 1) {
        for (let x = 0; x < colunas; x += 1) {
          const c = cor(x, y);
          const [letra, brilho] = Array.isArray(c) ? c : [c, 1];
          const nivel = letra ? Math.round(Math.max(0, Math.min(1, brilho)) * 6) : 0;
          const chave = nivel ? letra + nivel : '';
          if (!grupos.has(chave)) grupos.set(chave, []);
          grupos.get(chave).push(x, y);
        }
      }
      ctx.clearRect(0, 0, tela.width, tela.height);
      grupos.forEach((pontos, chave) => {
        const nivel = chave ? Number(chave.slice(1)) / 6 : 0;
        ctx.fillStyle = chave ? CORES[chave[0]] : '#a0b9ff';
        ctx.globalAlpha = chave ? 0.18 + 0.82 * nivel : 0.1;
        const raio = passo * (chave ? 0.3 + 0.13 * nivel : 0.28);
        ctx.beginPath();
        for (let i = 0; i < pontos.length; i += 2) {
          const [x, y] = [(pontos[i] + 0.5) * passo, (pontos[i + 1] + 0.5) * passo];
          ctx.moveTo(x + raio, y);
          ctx.arc(x, y, raio, 0, TAU);
        }
        ctx.fill();
      });
    }
    return { pintar, medir };
  };

  // Um relógio só para todas as matrizes em movimento, a 24 quadros por segundo.
  const vivas = new Map();
  let quadro = 0;
  let anterior = 0;
  function andar(agora) {
    quadro = vivas.size ? requestAnimationFrame(andar) : 0;
    if (agora - anterior < 40) return;
    anterior = agora;
    vivas.forEach((viva, chave) => { if (viva.desenhar((agora - viva.inicio) / 1000) === false) vivas.delete(chave); });
  }
  window.Coruja.animarMatriz = (chave, desenhar) => {
    if (movimentoReduzido.matches) return;
    vivas.set(chave, { desenhar, inicio: performance.now() });
    if (!quadro) quadro = requestAnimationFrame(andar);
  };
  window.Coruja.pararMatriz = (chave) => vivas.delete(chave);

  // ---------- Ícones ----------
  // t é o tempo com o ponteiro em cima; em repouso, t = 0.
  const FIGURAS = window.Coruja.figuras = {
    // O elevador sobe com o carro e desce de novo.
    elevador(t) {
      const altura = t > 0 ? Math.round(3 - 2 * Math.cos(t * 2.4)) : 4;
      const linhas = Array.from({ length: 13 }, () => Array(13).fill('.'));
      ['...aaaaaa....', '..aa.a..aa...', '.aaaaaaaaaaa.', '.aagaaaaagaa.', 'ggggggggggggg'].forEach((linha, i) => { linhas[7 - altura + i] = [...linha]; });
      for (let i = 0; i < altura; i += 1) {
        const x = altura > 1 ? Math.round((i * 6) / (altura - 1)) : 0;
        linhas[12 - altura + i][3 + x] = 'b';
        linhas[12 - altura + i][9 - x] = 'b';
      }
      linhas[12] = [...'.ggggggggggg.'];
      return linhas.map((linha) => linha.join(''));
    },
    // O carro anda e a faixa da rua corre.
    carro(t) {
      const n = Math.floor(t * 9) % 4;
      const pulo = t > 0 && Math.floor(t * 6) % 5 === 0;
      const corpo = ['....aaaaa....', '...a..a..a...', '..a...a...a..', '.aaaaaaaaaaa.', 'aaaaaaaaaaaag', 'aaaaaaaaaaaaa', 'aaggaaaaaggaa', '..gg.....gg..'];
      const vazia = '.............';
      return [vazia, ...(pulo ? [] : [vazia]), ...corpo, ...(pulo ? [vazia] : []), vazia, 'bb..bb..bb..bb..bb'.slice(n, n + 13), vazia];
    },
    // A bandeira quadriculada balança na chegada.
    bandeira(t) {
      const linhas = Array.from({ length: 13 }, (_, y) => Array.from({ length: 13 }, (_, x) => {
        if (x === 1) return 'a';
        const onda = t > 0 ? Math.round(Math.sin(x * 0.75 - t * 6) * 0.9) : 0;
        const [coluna, linha] = [x - 2, y - 2 - onda];
        if (coluna < 0 || coluna > 9 || linha < 0 || linha > 5) return '.';
        return (Math.floor(coluna / 2) + Math.floor(linha / 2)) % 2 ? 'n' : 'g';
      }));
      return linhas.map((linha) => linha.join(''));
    },
    // O recado entra na caixa, e a coruja pisca.
    recado(t) {
      const linhas = ['.............', 'aaaaaaaaaaaaa', 'aa.........aa', 'a.a.......a.a', 'a..a.....a..a', 'a...a...a...a', 'a....a.a....a', 'a.....a.....a', 'a...........a', 'a...........a', 'aaaaaaaaaaaaa', '.............', '.............'].map((l) => [...l]);
      if (t > 0) { const n = Math.floor(t * 8) % 13; for (let x = 0; x < 13; x += 1) if (x <= n && x > n - 4) linhas[12][x] = 'b'; } else linhas[12][6] = 'b';
      return linhas.map((l) => l.join(''));
    },
    // As compras caem na sacola.
    sacola(t) {
      const linhas = ['.............', '....ggggg....', '...g.....g...', '...g.....g...', '.aaaaaaaaaaa.', '.aaaaaaaaaaa.', '.aagaaaaagaa.', '.aagaaaaagaa.', '.aaagaaagaaa.', '.aaaagggaaaa.', '.aaaaaaaaaaa.', '.aaaaaaaaaaa.', '.............'].map((l) => [...l]);
      if (t > 0) { const y = Math.floor(t * 9) % 6; if (y < 4) { linhas[y][6] = 'b'; if (y) linhas[y - 1][6] = 'b'; } }
      return linhas.map((l) => l.join(''));
    },
  };

  // Acende os ícones que já têm desenho. Outros arquivos podem acrescentar figuras e chamar de novo.
  window.Coruja.ligarFiguras = () => document.querySelectorAll('canvas[data-figura]:not([data-ligada])').forEach((tela) => {
    if (!FIGURAS[tela.dataset.figura]) return;
    tela.dataset.ligada = '';
    const matriz = window.Coruja.criarMatriz(tela, 13, 13);
    const desenhar = (t) => {
      const linhas = FIGURAS[tela.dataset.figura](t);
      matriz.pintar((x, y) => { const c = linhas[y]?.[x]; return c && c !== '.' ? c : null; });
    };
    const alvo = tela.closest('a, button') || tela;
    const comecar = () => window.Coruja.animarMatriz(tela, desenhar);
    const parar = () => { window.Coruja.pararMatriz(tela); desenhar(0); };
    alvo.addEventListener('pointerenter', comecar);
    alvo.addEventListener('focus', comecar);
    alvo.addEventListener('pointerleave', parar);
    alvo.addEventListener('blur', parar);
    new ResizeObserver(() => desenhar(0)).observe(tela);
  });
  window.Coruja.ligarFiguras();
})();

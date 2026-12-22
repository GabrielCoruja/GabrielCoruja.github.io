/*
  A caixa de ferramentas da trajetória: um desenho em pontos para cada tecnologia e o painel que explica a escolhida.
  Cada desenho mostra o que a tecnologia faz, não a marca dela. t é o tempo com o ponteiro em cima; em repouso, t = 0.
*/
(function () {
  'use strict';

  const { criar, figuras, ligarFiguras, criarMatriz, animarMatriz, movimentoReduzido } = window.Coruja;
  const grade = (...linhas) => linhas.map((l) => [...l.padEnd(13, '.')]);
  const texto = (linhas) => linhas.map((l) => l.join(''));
  const VAZIA = '.............';
  const pinga = (t, vezes, passos) => Math.floor(t * vezes) % passos;

  // Peças que se repetem: as chaves do JavaScript e a tabela do banco.
  const CHAVES = [VAZIA, '...aa...aa...', '..a.......a..', '..a.......a..', '..a.......a..', '..a.......a..', '.a.........a.', '..a.......a..', '..a.......a..', '..a.......a..', '..a.......a..', '...aa...aa...', VAZIA];
  const TABELA = ['.....bbbbbbbb', '.....b..b...b', '.....bbbbbbbb', '.....b..b...b', '.....bbbbbbbb'];
  // O fio que leva o dado do código até a tabela.
  const FIO = [[8, 3], [9, 3], [10, 3], [11, 4], [11, 5], [11, 6]];
  const ligarNaTabela = (cima, t) => {
    const linhas = grade(...cima, ...TABELA);
    FIO.forEach(([x, y], i) => { linhas[y][x] = t > 0 && pinga(t, 9, FIO.length) === i ? 'a' : 'g'; });
    if (t > 0 && pinga(t, 9, FIO.length * 2) >= FIO.length) for (let x = 6; x < 12; x += 1) if (linhas[11][x] === '.') linhas[11][x] = 'a';
    return texto(linhas);
  };

  Object.assign(figuras, {
    // ---------- Linguagens ----------
    // Java é o nome de um café.
    java(t) {
      const linhas = grade(VAZIA, VAZIA, VAZIA, VAZIA, VAZIA, '.aaaaaaaaa...', '.aaaaaaaaaaa.', '.aaaaaaaaa.a.', '.aaaaaaaaa.a.', '.aaaaaaaaaaa.', '..aaaaaaa....', VAZIA, '.bbbbbbbbb...');
      const passo = Math.floor(t * 5);
      for (let y = 0; y < 4; y += 1) [3, 7].forEach((x) => { linhas[y][x + ((y + passo) % 2)] = 'g'; });
      return texto(linhas);
    },
    // As chaves do JavaScript, com o visto de quem confere os tipos.
    typescript(t) {
      const linhas = grade(...CHAVES);
      const visto = [[4, 6], [5, 7], [6, 6], [7, 5], [8, 4]];
      const quantos = t > 0 ? pinga(t, 7, 12) : 5;
      visto.slice(0, quantos).forEach(([x, y]) => { linhas[y][x] = 'b'; });
      return texto(linhas);
    },
    javascript(t) {
      const linhas = grade(...CHAVES);
      const quantos = t > 0 ? pinga(t, 5, 5) : 3;
      [4, 6, 8].slice(0, quantos).forEach((x) => { linhas[6][x] = 'g'; });
      return texto(linhas);
    },

    // ---------- Back-end ----------
    // A chave que dá a partida.
    partida(t) {
      const linhas = grade(VAZIA, VAZIA, '..aaa........', '.aaaaa.......', 'aa...aa......', 'aa...aagggggg', 'aa...aagggggg', 'aa...aa..g.gg', '.aaaaa...g..g', '..aaa........', VAZIA, VAZIA, VAZIA);
      if (t > 0 && pinga(t, 6, 2)) [[8, 2], [10, 3], [12, 2], [10, 10], [12, 10], [8, 10]].forEach(([x, y]) => { linhas[y][x] = 'b'; });
      return texto(linhas);
    },
    // O cadeado abre e fecha.
    cadeado(t) {
      const aberto = t > 0 && pinga(t, 2, 2) === 0;
      const alca = aberto ? ['....ggggg....', '...g.....g...', '...g.....g...', '...g.........', '...g.........'] : [VAZIA, '....ggggg....', '...g.....g...', '...g.....g...', '...g.....g...'];
      return [...alca, '.aaaaaaaaaaa.', '.aaaaaaaaaaa.', '.aaaa...aaaa.', '.aaaaa.aaaaa.', '.aaaaa.aaaaa.', '.aaaaaaaaaaa.', '.aaaaaaaaaaa.', VAZIA];
    },
    // Do café para a tabela.
    javabanco: (t) => ligarNaTabela(['.g.g.........', VAZIA, 'aaaaa........', 'aaaaaaa......', 'aaaaa.a......', 'aaaaaaa......', '.aaa.........', VAZIA], t),
    // Das chaves para a tabela.
    nodebanco: (t) => ligarNaTabela(['.aa.aa.......', '.a...a.......', '.a...a.......', 'a.....a......', '.a...a.......', '.a...a.......', '.aa.aa.......', VAZIA], t),
    // O servidor, com as luzes de quem está trabalhando.
    servidor(t) {
      const linhas = grade(VAZIA, '.ggggggggggg.', '.g.........g.', '.ggggggggggg.', VAZIA, '.ggggggggggg.', '.g.........g.', '.ggggggggggg.', VAZIA, '.ggggggggggg.', '.g.........g.', '.ggggggggggg.', VAZIA);
      [2, 6, 10].forEach((y, i) => {
        const luzes = t > 0 ? pinga(t + i * 0.37, 7, 4) + 1 : [2, 1, 3][i];
        for (let k = 0; k < luzes; k += 1) linhas[y][3 + k * 2] = 'a';
      });
      return texto(linhas);
    },
    // Um pedido chega e segue pela rota certa.
    rotas(t) {
      const linhas = grade(VAZIA, '..........bbb', '....aaaaaabbb', '....a.....bbb', '....a........', '....a.....bbb', 'gggggaaaaabbb', '....a.....bbb', '....a........', '....a.....bbb', '....aaaaaabbb', '..........bbb', VAZIA);
      if (t > 0) {
        const n = pinga(t, 14, 14);
        const fim = [2, 6, 10][Math.floor(t) % 3];
        const caminho = [[0, 6], [1, 6], [2, 6], [3, 6], [4, 6], [4, (fim + 6) / 2], [4, fim], [5, fim], [6, fim], [7, fim], [8, fim], [9, fim]];
        caminho.slice(Math.max(0, n - 2), n + 1).forEach(([x, y]) => { linhas[y][x] = 'g'; });
        if (n > 9) for (let y = fim - 1; y <= fim + 1; y += 1) for (let x = 10; x < 13; x += 1) linhas[y][x] = 'g';
      }
      return texto(linhas);
    },

    // ---------- Bancos de dados ----------
    // O cilindro de sempre, com um raio: consulta rápida.
    bancorapido(t) {
      const linhas = grade('.bbbbbb......', 'b......b.....', 'bb....bb.....', 'b.bbbb.b.....', 'b......b.....', 'bb....bb.....', 'b.bbbb.b.....', 'b......b.....', 'bb....bb.....', 'b.bbbb.b.....', 'b......b.....', 'bb....bb.....', '..bbbb.......');
      if (!(t > 0) || pinga(t, 8, 4) !== 1) ['..aa', '.aa.', '.aa.', 'aaaa', '..aa', '.aa.', '.a..'].forEach((l, i) => [...l].forEach((c, k) => { if (c === 'a') linhas[3 + i][9 + k] = 'a'; }));
      return texto(linhas);
    },
    // Linhas e colunas: uma linha acende por vez.
    tabela(t) {
      const linhas = grade('bbbbbbbbbbbbb', 'bbbbbbbbbbbbb', 'b...b.......b', 'b.g.b.ggggg.b', 'b...b.......b', 'bbbbbbbbbbbbb', 'b...b.......b', 'b.g.b.ggg...b', 'b...b.......b', 'bbbbbbbbbbbbb', 'b...b.......b', 'b.g.b.gggg..b', 'bbbbbbbbbbbbb');
      if (t > 0) { const y = 3 + pinga(t, 3, 3) * 4; for (let x = 1; x < 12; x += 1) if (linhas[y][x] === 'g') linhas[y][x] = 'a'; }
      return texto(linhas);
    },
    // Documentos inteiros, um atrás do outro.
    documentos(t) {
      const linhas = grade('....bbbbbbbb.', '....b......b.', '..bbbbbbb..b.', '..b.....bb.b.', '..b......b.b.', '..b.gggg.b.b.', '..b......b.b.', '..b.ggg..b.b.', '..b......b.b.', '..b.gggg.bbb.', '..b......b...', '..b......b...', '..bbbbbbbb...');
      if (t > 0) { const n = pinga(t, 9, 14); [5, 7, 9].forEach((y, i) => { for (let x = 4; x < 8; x += 1) if (linhas[y][x] === 'g' && x - 4 + i * 4 > n) linhas[y][x] = '.'; }); }
      return texto(linhas);
    },

    // ---------- Integração ----------
    // Recados andando em fila dentro do cano.
    fila(t) {
      const linhas = grade(VAZIA, VAZIA, 'nnnnnnnnnnnnn', VAZIA, VAZIA, VAZIA, VAZIA, VAZIA, VAZIA, VAZIA, 'nnnnnnnnnnnnn', VAZIA, VAZIA);
      const n = t > 0 ? pinga(t, 8, 6) : 0;
      ['aaaaa', 'aa.aa', 'a.a.a', 'a...a', 'aaaaa'].forEach((l, i) => { for (let x = 0; x < 13; x += 1) { const c = l[(((x - n - 1) % 6) + 6) % 6]; if (c && c !== '.') linhas[4 + i][x] = c; } });
      return texto(linhas);
    },
    // Documento com selo, que os dois lados conferem.
    oficio(t) {
      const linhas = grade('..gggggggg...', '..g.....gg...', '..g......gg..', '..g.......g..', '..g.ggggg.g..', '..g.......g..', '..g.ggggg.g..', '..g.......g..', '..g.ggg......', '..g.......g..', '..g..........', '..ggggg......', VAZIA);
      if (!(t > 0) || pinga(t, 3, 3)) [[8, 8], [9, 8], [10, 8], [7, 9], [8, 9], [9, 9], [10, 9], [11, 9], [8, 10], [9, 10], [10, 10], [8, 11], [10, 11], [8, 12], [10, 12]].forEach(([x, y]) => { linhas[y][x] = 'l'; });
      return texto(linhas);
    },

    // ---------- Nuvem e publicação ----------
    nuvem(t) {
      const linhas = grade(VAZIA, '....ggg......', '...ggggg.gg..', '..gggggggggg.', '.gggggggggggg', 'ggggggggggggg', '.ggggggggggg.', VAZIA, VAZIA, VAZIA, VAZIA, VAZIA, VAZIA);
      const sobe = t > 0 ? pinga(t, 7, 4) : 0;
      ['..a..', '.aaa.', 'a.a.a', '..a..', '..a..'].forEach((l, i) => [...l].forEach((c, k) => { const y = 8 + i - sobe; if (c === 'a' && y > 6) linhas[y][4 + k] = 'a'; }));
      return texto(linhas);
    },
    // Contêineres empilhados, e mais um descendo.
    conteiner(t) {
      const linhas = grade(VAZIA, VAZIA, VAZIA, VAZIA, VAZIA, VAZIA, VAZIA, 'aaaaaa.aaaaaa', 'a.a.aa.a.a.aa', 'aaaaaa.aaaaaa', 'llllll.llllll', 'l.l.ll.l.l.ll', 'llllll.llllll');
      const y = t > 0 ? [0, 1, 2, 3, 3, 3][pinga(t, 5, 6)] : 2;
      for (let i = 0; i < y; i += 1) linhas[i][6] = 'g';
      if (y > 0) { linhas[y - 1][5] = 'g'; linhas[y - 1][7] = 'g'; }
      ['.bbbbbbb.', '.b.b.b.b.', '.bbbbbbb.'].forEach((l, i) => [...l].forEach((c, k) => { if (c !== '.') linhas[y + i + 1][2 + k] = c; }));
      return texto(linhas);
    },
    // Um passo depois do outro: testou, montou, publicou.
    etapas(t) {
      const linhas = grade(VAZIA, VAZIA, '......ggggggg', VAZIA, VAZIA, VAZIA, '......ggggg..', VAZIA, VAZIA, VAZIA, '......ggggggg', VAZIA, VAZIA);
      const prontas = t > 0 ? pinga(t, 2.4, 4) : 2;
      [1, 5, 9].forEach((y, i) => {
        if (i < prontas) [[0, 1], [1, 2], [2, 1], [3, 0], [4, -1]].forEach(([x, d]) => { if (linhas[y + d]) linhas[y + d][x] = 'b'; });
        else [[2, 0], [1, 1], [3, 1], [2, 2]].forEach(([x, d]) => { linhas[y + d][x] = 'a'; });
      });
      return texto(linhas);
    },
    // A engrenagem gira sozinha a cada envio.
    engrenagem(t) {
      return Array.from({ length: 13 }, (_, y) => Array.from({ length: 13 }, (_, x) => {
        const [dx, dy] = [x - 6, y - 6];
        const r = Math.hypot(dx, dy);
        if (r < 2.3) return dx >= -1 && dx <= 1 && Math.abs(dy) <= 1 - dx ? 'g' : '.';
        if (r < 3) return '.';
        const dente = Math.cos(8 * (Math.atan2(dy, dx) + t * 0.9)) > 0.1;
        return r < 5.1 || (r < 6.8 && dente) ? 'a' : '.';
      }).join(''));
    },
    terminal(t) {
      const linhas = grade('ggggggggggggg', 'g.a.a.......g', 'ggggggggggggg', 'g...........g', 'g.a.........g', 'g..a........g', 'g...a.......g', 'g..a........g', 'g.a.........g', 'g...........g', 'ggggggggggggg', VAZIA, VAZIA);
      if (!(t > 0) || pinga(t, 3, 2)) for (let x = 6; x < 10; x += 1) linhas[8][x] = 'a';
      return [VAZIA, ...texto(linhas).slice(0, 12)];
    },

    // ---------- Front-end ----------
    // A tela montada com peças, e uma delas encaixando.
    pecas(t) {
      const fora = t > 0 ? [2, 1, 0, 0, 0, 0][pinga(t, 5, 6)] : 0;
      const linhas = grade(VAZIA, 'aaaaaaaaaaaaa', 'aaaaaaaaaaaaa', VAZIA, 'bbbb.gggggggg', 'bbbb.gggggggg', 'bbbb.gggggggg', 'bbbb.........', 'bbbb.ggg.....', 'bbbb.ggg.....', 'bbbb.ggg.....', VAZIA, VAZIA);
      for (let y = 8; y < 11; y += 1) for (let x = 9; x < 13; x += 1) if (linhas[y + fora]) linhas[y + fora][x] = 'l';
      return texto(linhas);
    },
    // Um lugar só no meio, e a volta que o dado dá.
    memoria(t) {
      const inicio = t * 3;
      return Array.from({ length: 13 }, (_, y) => Array.from({ length: 13 }, (_, x) => {
        const [dx, dy] = [x - 6, y - 6];
        if (Math.abs(dx) <= 2 && Math.abs(dy) <= 2) return Math.abs(dx) < 2 && Math.abs(dy) < 2 ? 'g' : 'b';
        const r = Math.hypot(dx, dy);
        if (r < 5 || r > 6.4) return '.';
        const volta = (((Math.atan2(dy, dx) - inicio) / (Math.PI * 2)) % 1 + 1) % 1;
        return volta < 0.8 ? 'a' : '.';
      }).join(''));
    },
    // A janela inteira, com menu e conteúdo.
    janela(t) {
      const linhas = grade(VAZIA, 'ggggggggggggg', 'g.a.a.......g', 'ggggggggggggg', 'g...g.......g', 'g.a.g.bbbbb.g', 'g...g.......g', 'g.a.g.bbbbb.g', 'g...g.......g', 'g.a.g.bbb...g', 'g...g.......g', 'ggggggggggggg', VAZIA);
      if (t > 0) { const n = pinga(t, 3, 3); [5, 7, 9].forEach((y, i) => { if (i !== n) return; linhas[y][1] = 'a'; linhas[y][2] = 'a'; linhas[y][3] = 'a'; }); }
      return texto(linhas);
    },
    // O sinal de fechar, que toda página tem.
    marcacao(t) {
      const linhas = grade(...Array(13).fill(VAZIA));
      const perto = t > 0 ? pinga(t, 4, 2) : 0;
      for (let y = 3; y < 10; y += 1) { const x = Math.abs(y - 6) + perto; linhas[y][x] = 'a'; linhas[y][12 - x] = 'a'; }
      for (let y = 2; y < 11; y += 1) linhas[y][Math.round(7.4 - (y - 2) * 0.35)] = 'b';
      return texto(linhas);
    },
  });
  ligarFiguras();

  // ---------- O visor ----------
  // Em tela larga, a escolhida aparece no visor ao lado. Nas outras, a explicação abre embaixo de cada peça.
  const visor = document.getElementById('visor');
  if (!visor) return;
  const [led, fala] = [document.getElementById('visor-led'), document.getElementById('visor-fala')];
  const caixa = visor.parentElement;
  const botoes = [...caixa.querySelectorAll('.peca__botao')];
  const largo = matchMedia('(min-width: 1241px)');
  const matriz = criarMatriz(led, 13, 13);
  const PASSAGEM = 0.38; // segundos para um desenho dar lugar ao outro, coluna por coluna
  const CENA = 7; // depois disso o desenho descansa
  let escolhida = botoes[0];
  let desenho = figuras[escolhida.querySelector('canvas').dataset.figura];
  let espera = 0;

  const pintar = (linhas) => matriz.pintar((x, y) => { const c = linhas[y]?.[x]; return c && c !== '.' ? c : null; });

  function acender(novo) {
    const antes = desenho(0);
    desenho = novo;
    if (movimentoReduzido.matches) { pintar(novo(0)); return; }
    animarMatriz(led, (t) => {
      if (t < PASSAGEM) {
        const [linhas, borda] = [novo(0), Math.floor((t / PASSAGEM) * 15) - 1];
        matriz.pintar((x, y) => {
          if (x === borda) return ['g', 0.3];
          const c = (x < borda ? linhas : antes)[y]?.[x];
          return c && c !== '.' ? c : null;
        });
        return true;
      }
      const agora = t - PASSAGEM;
      pintar(novo(agora < CENA ? agora : 0));
      return agora < CENA;
    });
  }

  function preencher(anunciar) {
    fala.setAttribute('aria-live', anunciar ? 'polite' : 'off');
    const nome = criar('p', { classe: 'visor__nome' }, escolhida.querySelector('.peca__nome').textContent);
    fala.replaceChildren(nome, ...[...escolhida.nextElementSibling.children].map((no) => no.cloneNode(true)));
    botoes.forEach((b) => { if (b === escolhida) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  }

  function escolher(botao, anunciar) {
    clearTimeout(espera);
    if (botao === escolhida) return;
    escolhida = botao;
    preencher(anunciar);
    acender(figuras[botao.querySelector('canvas').dataset.figura]);
  }

  function arrumar() {
    const comVisor = largo.matches;
    caixa.classList.toggle('com-visor', comVisor);
    visor.hidden = !comVisor;
    botoes.forEach((b) => {
      b.removeAttribute('aria-current');
      b.setAttribute('aria-controls', comVisor ? visor.id : b.nextElementSibling.id);
      if (comVisor) b.removeAttribute('aria-expanded'); else b.setAttribute('aria-expanded', 'false');
    });
    if (comVisor) { preencher(false); pintar(desenho(0)); }
  }

  // Pelo teclado, Enter leva até o visor, onde ficam os links. Tab no fim, ou Esc, volta para a mesma peça.
  let desvio = false;
  visor.addEventListener('keydown', (e) => {
    if (!desvio) return;
    const links = visor.querySelectorAll('a');
    const ponta = e.shiftKey ? [visor, links[0]] : [links[links.length - 1] || visor];
    if (e.key !== 'Escape' && !(e.key === 'Tab' && ponta.includes(document.activeElement))) return;
    e.preventDefault();
    escolhida.focus();
  });
  visor.addEventListener('focusout', (e) => { if (!visor.contains(e.relatedTarget)) desvio = false; });

  botoes.forEach((botao) => {
    botao.addEventListener('click', (e) => {
      if (!largo.matches) { botao.setAttribute('aria-expanded', String(botao.getAttribute('aria-expanded') !== 'true')); return; }
      escolher(botao, true);
      if (e.detail === 0) { visor.focus({ preventScroll: true }); desvio = true; }
    });
    botao.addEventListener('focus', () => { if (largo.matches && botao.matches(':focus-visible')) escolher(botao, false); });

    // O ponteiro também escolhe, mas só quando para: quem atravessa a lista rumo ao visor não troca nada.
    let [x, quando] = [0, 0];
    const agendar = (e) => { [x, quando] = [e.clientX, e.timeStamp]; clearTimeout(espera); espera = setTimeout(() => escolher(botao, false), 80); };
    const daParaEscolher = (e) => largo.matches && e.pointerType === 'mouse' && botao !== escolhida;
    botao.addEventListener('pointerenter', (e) => { if (daParaEscolher(e)) agendar(e); });
    botao.addEventListener('pointermove', (e) => {
      if (!daParaEscolher(e)) return;
      const pressa = Math.abs(e.clientX - x) / Math.max(1, e.timeStamp - quando); // pixels por milissegundo, só na horizontal
      if (pressa > 0.35) agendar(e); else [x, quando] = [e.clientX, e.timeStamp];
    });
    botao.addEventListener('pointerleave', () => clearTimeout(espera));
  });

  largo.addEventListener('change', arrumar);
  arrumar();
  new ResizeObserver(() => { if (largo.matches) matriz.pintar(); }).observe(led);
})();

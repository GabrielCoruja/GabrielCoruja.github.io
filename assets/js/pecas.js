/*
  As legendas da coruja aberta: quem é o Gabriel, peça por peça.
  Cada legenda aparece em um ponto da rolagem e um fio liga o texto à peça. Sem 3D, os fios vão até a foto.
*/
(function () {
  'use strict';

  const lista = document.getElementById('pecas');
  const fios = document.getElementById('fios');
  if (!lista) return;

  const preso = lista.closest('[data-preso]');
  const vaga = document.getElementById('vaga-quem');
  // Onde cada peça está na foto da coruja aberta, em partes da largura e da altura.
  const NA_FOTO = { olhos: [0.075, 0.254], engrenagens: [0.28, 0.541], canos: [0.659, 0.017], memoria: [0.614, 0.699] };
  const PROPORCAO = 1600 / 1243;
  // Em tela estreita aparece uma legenda por vez, sem fio: um ponto aceso na peça e o mesmo ponto ao lado do título.
  const estreita = matchMedia('(max-width: 980px), (max-aspect-ratio: 1/1)');

  const legendas = [...lista.children].map((no, i) => {
    const fio = fios.children[i];
    return { no, nome: no.dataset.peca, titulo: no.querySelector('h3'), fio, linha: fio.querySelector('path'), ponta: fio.querySelector('circle'), brilho: 0, de: [0, 0] };
  });
  const INICIO = 0.24; // antes disso ela ainda está se abrindo
  let sobre = null;
  legendas.forEach((l) => {
    l.no.addEventListener('pointerenter', () => { sobre = l.nome; });
    l.no.addEventListener('pointerleave', () => { sobre = null; });
  });

  // De onde sai cada fio: do lado do título que está virado para a coruja.
  function medir() {
    const p = preso.getBoundingClientRect();
    const v = vaga.getBoundingClientRect();
    const meio = v.left + v.width / 2;
    fios.setAttribute('viewBox', `0 0 ${p.width} ${p.height}`);
    legendas.forEach((l) => {
      const alcance = document.createRange();
      alcance.selectNodeContents(l.titulo);
      const t = alcance.getBoundingClientRect();
      l.direita = t.left > meio;
      l.de = [(l.direita ? t.left - 14 : t.right + 14) - p.left, t.top - p.top + t.height / 2];
      // O fio só faz a curva depois que passou do texto.
      l.curva = l.direita ? l.de[0] : Math.max(l.de[0], l.no.getBoundingClientRect().right - p.left);
    });
    if (!document.documentElement.classList.contains('com-3d')) {
      // A foto cabe inteira na vaga, centralizada e encostada embaixo.
      const largura = Math.min(v.width, v.height * PROPORCAO);
      const altura = largura / PROPORCAO;
      legendas.forEach((l) => {
        const [x, y] = NA_FOTO[l.nome];
        l.no.dataset.vez = estreita.matches ? 'texto' : 'sim';
        l.fio.dataset.vez = l.no.dataset.vez;
        ligar(l, meio - p.left + (x - 0.5) * largura, v.bottom - p.top - (1 - y) * altura);
      });
    }
  }

  function ligar(l, x, y) {
    const [a, b] = l.de;
    const c = l.direita ? Math.max(l.curva, x) : Math.min(l.curva, x);
    const [dx, dy] = [x - c, y - b];
    l.linha.setAttribute('d', `M${a} ${b}H${c}C${c + dx * 0.62} ${b} ${x - dx * 0.2} ${y - dy * 0.34} ${x} ${y}`);
    l.ponta.setAttribute('cx', x);
    l.ponta.setAttribute('cy', y);
  }

  // Chamado a cada quadro. Devolve quais peças devem chegar mais perto de quem olha.
  const destaque = {};
  function atualizar(estado, dt, ancora) {
    const quantas = estado.aberto > 0.9 ? Math.floor((estado.leitura - INICIO) / ((1 - INICIO) / (legendas.length + 0.6))) + 1 : 0;
    const visivel = estado.aberto > 0.72;
    legendas.forEach((l, i) => {
      const vez = i < quantas && visivel && (!estreita.matches || i === Math.min(quantas, legendas.length) - 1);
      const marca = vez ? 'sim' : 'nao';
      if (l.no.dataset.vez !== marca) { l.no.dataset.vez = marca; l.fio.dataset.vez = marca; if (vez) window.Coruja.maquina?.espiar(l.no); }
      const alvo = vez && (sobre === l.nome || (!sobre && estreita.matches)) ? 1 : 0;
      l.brilho += (alvo - l.brilho) * (1 - Math.exp(-dt / 160));
      destaque[l.nome] = l.brilho;
      if (!visivel) return;
      const [x, y] = ancora(l.nome);
      ligar(l, x, y + estado.topo - estado.desvio);
    });
    return destaque;
  }

  const medida = new ResizeObserver(medir); // o texto muda de tamanho com a tela e com o "Explicar para"
  [preso, ...lista.children].forEach((no) => medida.observe(no));
  document.fonts?.ready.then(medir);
  estreita.addEventListener('change', medir);
  window.Coruja.pecas = { atualizar, medir };
})();

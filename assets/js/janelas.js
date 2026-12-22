/*
  As janelas dos projetos. Cada uma começa como uma foto. Ao ligar, o sistema de verdade abre no mesmo lugar
  e continua ligado aos outros: o que acontece em uma janela aparece nas demais.
  No celular a foto é um link para a página inteira, onde há espaço para usar.
*/
(function () {
  'use strict';

  const { criar } = window.Coruja;
  const LARGURA = 1320; // os sistemas são desenhados nesta largura e encolhem para caber na janela
  const cabe = matchMedia('(min-width: 900px)');

  // O que cada sistema mostra quando termina de abrir. Até lá, a foto fica na frente.
  const PRONTO = '.station, .car, .drawer, [data-product], .gates button';
  const documento = (tela) => { try { return tela.contentDocument; } catch (e) { return null; } };

  // Links que saem da garagem, como o do código, abrem em outra aba. Dentro da janela eles não funcionariam.
  function soltarLinks(doc) {
    doc.addEventListener('click', (evento) => {
      const link = evento.composedPath().find((no) => no.tagName === 'A' && no.href);
      if (!link) return;
      const { origin, pathname } = new URL(link.href);
      if (origin !== location.origin || !pathname.includes('/garagem-')) { link.target = '_blank'; link.rel = 'noopener'; }
    }, true);
  }

  document.querySelectorAll('.janela').forEach((janela) => {
    const capa = janela.querySelector('.janela__capa');
    const botao = capa.querySelector('.botao');
    const { nome, titulo } = janela.dataset;
    let tela = null;

    const rotular = () => { if (!tela) botao.textContent = `${cabe.matches ? 'Ligar' : 'Abrir'} ${nome}`; };
    rotular();
    cabe.addEventListener('change', rotular);

    function ajustar() {
      if (!tela) return;
      const { clientWidth: largura, clientHeight: altura } = janela;
      const desenhada = largura >= 1000 ? Math.max(LARGURA, largura) : largura;
      const escala = largura / desenhada;
      tela.style.width = `${desenhada}px`;
      tela.style.height = `${altura / escala}px`;
      tela.style.transform = `scale(${escala})`;
    }
    new ResizeObserver(ajustar).observe(janela);

    function mostrar() {
      janela.dataset.estado = 'ligada';
      tela.focus({ preventScroll: true });
    }
    function esperar(limite) {
      const doc = documento(tela);
      if (!doc || doc.querySelector(PRONTO) || performance.now() > limite) setTimeout(mostrar, 350);
      else setTimeout(esperar, 80, limite);
    }
    function ligar() {
      janela.dataset.estado = 'ligando';
      botao.textContent = 'Ligando';
      tela = criar('iframe', { classe: 'janela__tela', title: titulo, src: capa.href });
      tela.addEventListener('load', () => {
        const doc = documento(tela);
        if (doc) soltarLinks(doc);
        if (janela.dataset.estado === 'ligando') esperar(performance.now() + 5000);
      });
      janela.prepend(tela);
      ajustar();
    }

    capa.addEventListener('click', (evento) => {
      if (!cabe.matches || evento.ctrlKey || evento.metaKey || evento.shiftKey) return; // segue o link
      evento.preventDefault();
      if (!tela) ligar();
    });
  });
})();

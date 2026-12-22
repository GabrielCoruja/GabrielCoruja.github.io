// Trajetória: a esteira dos primeiros projetos. O câmbio fica em cambio.js, e a caixa de ferramentas em ferramentas.js.
(function () {
  'use strict';

  const { movimentoReduzido } = window.Coruja;

  // ---------- Esteira ----------
  const esteira = document.getElementById('esteira');
  if (esteira) {
    const setas = [...document.querySelectorAll('[data-rolar]')];
    const passo = () => esteira.firstElementChild.getBoundingClientRect().width + 24;
    setas.forEach((seta) => seta.addEventListener('click', () => {
      esteira.scrollBy({ left: passo() * Number(seta.dataset.rolar), behavior: movimentoReduzido.matches ? 'auto' : 'smooth' });
    }));
    const conferir = () => {
      const fim = esteira.scrollWidth - esteira.clientWidth - 4;
      setas[0].disabled = esteira.scrollLeft < 4;
      setas[1].disabled = esteira.scrollLeft > fim;
    };
    esteira.addEventListener('scroll', conferir, { passive: true });
    new ResizeObserver(conferir).observe(esteira);
    conferir();
  }
})();

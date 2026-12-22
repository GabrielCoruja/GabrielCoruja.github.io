// Trajetória: a régua do N+1 e a esteira dos primeiros projetos. A caixa de ferramentas fica em ferramentas.js.
(function () {
  'use strict';

  const { movimentoReduzido } = window.Coruja;

  // ---------- N+1 ----------
  const regua = document.getElementById('n1-itens');
  if (regua) {
    const [valor, texto, idas] = ['n1-valor', 'n1-ruim', 'n1-idas'].map((id) => document.getElementById(id));
    const medir = () => {
      const n = Number(regua.value);
      valor.textContent = n;
      texto.textContent = `${n + 1} idas ao banco`;
      while (idas.children.length < n + 1) idas.append(document.createElement('i'));
      while (idas.children.length > n + 1) idas.lastChild.remove();
    };
    regua.addEventListener('input', medir);
    medir();
  }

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

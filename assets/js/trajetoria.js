// Trajetória: onde cada tecnologia foi usada, a régua do N+1 e a esteira dos primeiros projetos.
(function () {
  'use strict';

  const { criar, movimentoReduzido } = window.Coruja;

  // ---------- Tecnologias ----------
  const LUGARES = { trybe: 'na Trybe', ona: 'na ONA' };
  const PROJETOS = { springmarket: 'SpringMarket', locadora: 'Locadora de Carros', eventos: 'Eventos Culturais', loja: 'Loja Coruja', obras: 'Obras Ambientais' };
  const ENDERECOS = { springmarket: '#springmarket', locadora: '#locadora', eventos: '#eventos', loja: '#loja', obras: 'https://github.com/GabrielCoruja/gerenciamento-obras-ambientais' };
  const USOS = {
    Java: ['trybe', 'ona', 'springmarket', 'eventos'],
    'Spring Boot': ['trybe', 'ona', 'springmarket', 'eventos'],
    'Spring Security': ['ona', 'springmarket'],
    'JPA / Hibernate': ['springmarket', 'eventos'],
    PostgreSQL: ['ona', 'springmarket'],
    MySQL: ['trybe', 'locadora', 'eventos', 'obras'],
    AWS: ['ona'],
    SOAP: ['ona'],
    'Azure Pipelines': ['ona'],
    'GitHub Actions': ['springmarket', 'locadora', 'eventos', 'loja', 'obras'],
    Docker: ['springmarket', 'locadora', 'eventos', 'obras'],
    'Node.js': ['trybe', 'locadora', 'obras'],
    TypeScript: ['locadora', 'loja'],
    Express: ['locadora', 'obras'],
    Sequelize: ['locadora', 'obras'],
    React: ['trybe', 'loja'],
    Redux: ['trybe', 'loja'],
    Angular: ['eventos'],
  };

  const lista = document.getElementById('tecnologias');
  const resposta = document.getElementById('tecnologia-resposta');
  const secao = document.getElementById('trajetoria');
  if (lista) {
    const repouso = resposta.textContent;
    const juntar = (nos) => nos.flatMap((no, i) => [i === 0 ? '' : i === nos.length - 1 ? ' e ' : ', ', no]);
    let escolhida = null;

    const escolher = (nome) => {
      escolhida = escolhida === nome ? null : nome;
      [...lista.children].forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === escolhida)));
      const onde = escolhida ? USOS[escolhida] : [];
      secao.toggleAttribute('data-filtrando', Boolean(escolhida));
      secao.querySelectorAll('[data-onde]').forEach((no) => no.toggleAttribute('data-aceso', onde.includes(no.dataset.onde)));
      if (!escolhida) { resposta.textContent = repouso; return; }
      const trabalho = onde.filter((o) => LUGARES[o]).map((o) => LUGARES[o]);
      const projetos = onde.filter((o) => PROJETOS[o]).map((o) => criar('a', { href: ENDERECOS[o] }, PROJETOS[o]));
      const frases = [];
      if (trabalho.length) frases.push(`Usei ${escolhida} `, ...juntar(trabalho), '. ');
      if (projetos.length) frases.push(trabalho.length ? 'Também está em ' : `Usei ${escolhida} em `, ...juntar(projetos), '.');
      resposta.replaceChildren(...frases);
    };

    Object.keys(USOS).forEach((nome) => {
      const botao = criar('button', { type: 'button', 'aria-pressed': 'false' }, nome);
      botao.addEventListener('click', () => escolher(nome));
      lista.append(botao);
    });
  }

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

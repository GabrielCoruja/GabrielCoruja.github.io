// Trajetória: onde cada tecnologia foi usada, a régua do N+1 e a esteira dos primeiros projetos.
(function () {
  'use strict';

  const { criar, movimentoReduzido } = window.Coruja;

  // ---------- Tecnologias ----------
  const LUGARES = { trybe: 'na Trybe', ona: 'na ONA' };
  const PROJETOS = {
    locadora: ['na', 'Locadora', 'https://gabrielcoruja.github.io/garagem-locadora/'],
    oficina: ['na', 'Oficina', 'https://gabrielcoruja.github.io/garagem-oficina/'],
    loja: ['na', 'Loja', 'https://gabrielcoruja.github.io/garagem-loja/'],
    encontros: ['nos', 'Encontros', 'https://gabrielcoruja.github.io/garagem-encontros/'],
    central: ['na', 'Central da coruja', 'https://gabrielcoruja.github.io/garagem-central/'],
    obras: ['em', 'Obras Ambientais', 'https://github.com/GabrielCoruja/gerenciamento-obras-ambientais'],
  };
  const JAVA = ['oficina', 'loja', 'encontros'];
  const GARAGEM = ['locadora', ...JAVA, 'central'];
  const USOS = {
    Java: ['trybe', 'ona', ...JAVA],
    'Spring Boot': ['trybe', 'ona', ...JAVA],
    'Spring Security': ['ona', 'oficina'],
    'JPA / Hibernate': JAVA,
    RabbitMQ: GARAGEM,
    PostgreSQL: ['ona', 'oficina', 'loja'],
    MySQL: ['trybe', 'locadora', 'encontros', 'obras'],
    AWS: ['ona'],
    SOAP: ['ona'],
    'Azure Pipelines': ['ona'],
    'GitHub Actions': [...GARAGEM, 'obras'],
    Docker: [...GARAGEM, 'obras'],
    'Node.js': ['trybe', 'locadora', 'central', 'obras'],
    TypeScript: ['locadora', ...JAVA],
    Express: ['locadora', 'central', 'obras'],
    Sequelize: ['locadora', 'obras'],
    React: ['trybe', 'locadora', 'loja'],
    Redux: ['trybe', 'loja'],
    Angular: ['oficina', 'encontros'],
  };

  const lista = document.getElementById('tecnologias');
  const resposta = document.getElementById('tecnologia-resposta');
  const secao = document.getElementById('trajetoria');
  if (lista) {
    const repouso = resposta.textContent;
    const juntar = (partes) => partes.flatMap((parte, i) => [i === 0 ? '' : i === partes.length - 1 ? ' e ' : ', ', ...[parte].flat()]);
    let escolhida = null;

    const escolher = (nome) => {
      escolhida = escolhida === nome ? null : nome;
      [...lista.children].forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === escolhida)));
      const onde = escolhida ? USOS[escolhida] : [];
      secao.toggleAttribute('data-filtrando', Boolean(escolhida));
      secao.querySelectorAll('[data-onde]').forEach((no) => no.toggleAttribute('data-aceso', onde.includes(no.dataset.onde)));
      if (!escolhida) { resposta.textContent = repouso; return; }
      const trabalho = onde.filter((o) => LUGARES[o]).map((o) => LUGARES[o]);
      const projetos = onde.filter((o) => PROJETOS[o]).map((o) => {
        const [preposicao, nome, endereco] = PROJETOS[o];
        return [`${preposicao} `, criar('a', { href: endereco }, nome)];
      });
      const frases = [];
      if (trabalho.length) frases.push(`Usei ${escolhida} `, ...juntar(trabalho), '. ');
      if (projetos.length) frases.push(trabalho.length ? 'Também está ' : `Usei ${escolhida} `, ...juntar(projetos), '.');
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

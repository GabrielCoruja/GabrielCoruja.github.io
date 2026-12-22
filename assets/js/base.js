// Peças comuns da página: ajudantes, tema, modo de leitura e menu.
(function () {
  'use strict';

  const raiz = document.documentElement;
  const movimentoReduzido = matchMedia('(prefers-reduced-motion: reduce)');

  const guardar = (chave, valor) => {
    try { localStorage.setItem(chave, valor); } catch (e) { /* sem localStorage: vale só nesta visita */ }
  };

  // Cria um elemento HTML. Texto entra sempre como texto, nunca como marcação.
  const criar = (etiqueta, atributos = {}, ...filhos) => {
    const no = document.createElement(etiqueta);
    Object.entries(atributos).forEach(([nome, valor]) => {
      if (valor === false || valor == null) return;
      if (nome === 'classe') no.className = valor;
      else no.setAttribute(nome, valor === true ? '' : valor);
    });
    no.append(...filhos.filter((filho) => filho != null));
    return no;
  };

  const criarSvg = (etiqueta, atributos = {}) => {
    const no = document.createElementNS('http://www.w3.org/2000/svg', etiqueta);
    Object.entries(atributos).forEach(([nome, valor]) => no.setAttribute(nome, valor));
    return no;
  };

  // ---------- Tema ----------
  // O site abre no escuro, onde a coruja enxerga melhor. O botão do olho acende a luz.
  const botaoTema = document.getElementById('tema');
  const corDoNavegador = document.querySelector('meta[name="theme-color"]');
  const estaEscuro = () => raiz.dataset.theme !== 'light';
  const rotularTema = () => {
    botaoTema?.setAttribute('aria-label', estaEscuro() ? 'Mudar para o tema claro' : 'Mudar para o tema escuro');
    corDoNavegador?.setAttribute('content', estaEscuro() ? '#081046' : '#e9ecf3');
  };
  botaoTema?.addEventListener('click', () => {
    raiz.dataset.theme = estaEscuro() ? 'light' : 'dark';
    guardar('tema', raiz.dataset.theme);
  });
  // O tema mora no atributo da raiz. Quando ele muda, avisa quem desenha em canvas ou 3D.
  new MutationObserver(() => {
    rotularTema();
    document.dispatchEvent(new CustomEvent('tema'));
  }).observe(raiz, { attributes: true, attributeFilter: ['data-theme'] });
  rotularTema();

  // ---------- Modo de leitura ----------
  // Todos os seletores "Explicar para" da página andam juntos.
  const seletores = [...document.querySelectorAll('.leitura input')];
  const aplicarLeitura = (valor) => {
    raiz.dataset.leitura = valor;
    seletores.forEach((campo) => { campo.checked = campo.value === valor; });
  };
  seletores.forEach((campo) => campo.addEventListener('change', () => {
    aplicarLeitura(campo.value);
    guardar('leitura', campo.value);
  }));
  aplicarLeitura(raiz.dataset.leitura === 'programa' ? 'programa' : 'contrata');

  // ---------- Menu em telas estreitas ----------
  const botaoMenu = document.querySelector('.topo__menu');
  const navegacao = document.getElementById('navegacao');
  const abrirMenu = (aberto) => {
    botaoMenu.setAttribute('aria-expanded', String(aberto));
    botaoMenu.textContent = aberto ? 'Fechar' : 'Menu';
    navegacao.toggleAttribute('data-aberto', aberto);
  };
  if (botaoMenu && navegacao) {
    botaoMenu.addEventListener('click', () => abrirMenu(botaoMenu.getAttribute('aria-expanded') !== 'true'));
    navegacao.addEventListener('click', (evento) => { if (evento.target.closest('a')) abrirMenu(false); });
    document.addEventListener('keydown', (evento) => {
      if (evento.key === 'Escape' && navegacao.hasAttribute('data-aberto')) { abrirMenu(false); botaoMenu.focus(); }
    });
  }

  // No alto da página a barra é transparente. Rolou, vira vidro.
  const sentinela = document.getElementById('sentinela');
  if (sentinela) {
    const topo = document.getElementById('topo');
    new IntersectionObserver(([entrada]) => topo.toggleAttribute('data-vidro', !entrada.isIntersecting)).observe(sentinela);
  }

  // Marca no menu a seção que está na tela.
  const links = [...document.querySelectorAll('.topo__links a')];
  const alvos = links.map((link) => document.querySelector(link.hash)).filter(Boolean);
  if (alvos.length) {
    const observador = new IntersectionObserver((entradas) => {
      entradas.forEach((entrada) => {
        const link = links.find((item) => item.hash === `#${entrada.target.id}`);
        if (entrada.isIntersecting) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    alvos.forEach((alvo) => observador.observe(alvo));
  }

  // ---------- Pedido e resposta HTTP ----------
  const NOMES_STATUS = { 200: 'OK', 201: 'Created', 204: 'No Content', 400: 'Bad Request', 403: 'Forbidden', 404: 'Not Found', 409: 'Conflict' };

  // JSON compacto: um objeto por linha dentro de listas, e preço sempre com casa decimal, como o Java escreve.
  const emLinha = (valor, chave) => {
    if (Array.isArray(valor)) return `[${valor.map((v) => emLinha(v)).join(', ')}]`;
    if (valor instanceof Date) return JSON.stringify(valor.toISOString());
    if (valor && typeof valor === 'object') return `{ ${Object.entries(valor).map(([k, v]) => `"${k}": ${emLinha(v, k)}`).join(', ')} }`;
    if (chave === 'price' && Number.isInteger(valor)) return valor.toFixed(1);
    return JSON.stringify(valor);
  };
  const emJson = (valor) => {
    if (Array.isArray(valor) && valor.length) return `[\n${valor.map((v) => `  ${emLinha(v)}`).join(',\n')}\n]`;
    const linha = emLinha(valor);
    if (linha.length < 48 || !valor || typeof valor !== 'object' || Array.isArray(valor)) return linha;
    return `{\n${Object.entries(valor).map(([k, v]) => `  "${k}": ${emLinha(v, k)}`).join(',\n')}\n}`;
  };

  const http = ({ metodo, rota, corpo, status, resposta }, { cabecalho } = {}) => {
    const no = criar('pre', { classe: 'console', tabindex: '0', 'aria-label': 'Pedido e resposta' });
    no.append(criar('b', {}, metodo), ` ${rota}\n`);
    if (cabecalho) no.append(criar('i', {}, cabecalho), '\n');
    if (corpo) no.append(`${emJson(corpo)}\n`);
    no.append('\n', criar(status < 400 ? 'u' : 's', {}, `${status} ${NOMES_STATUS[status] || ''}`), '\n');
    no.append(resposta ? emJson(resposta) : criar('i', {}, 'sem corpo'));
    return no;
  };

  window.Coruja = { criar, criarSvg, guardar, movimentoReduzido, estaEscuro, http };
})();

// Guia do Ninho: paleta clicável, os olhos de LED e o botão de copiar em cada trecho de código.
(function () {
  'use strict';

  const { criar, movimentoReduzido } = window.Coruja;
  const aviso = document.getElementById('copiado');

  const copiar = async (texto, aoCopiar, aoFalhar) => {
    try { await navigator.clipboard.writeText(texto); aoCopiar(); } catch (e) { aoFalhar(); }
  };

  // Nome, para que serve e a cor do texto por cima
  const CORES = [
    ['fundo', 'O ambiente da página', 'tinta'], ['fundo-2', 'Faixa alternada', 'tinta'], ['placa', 'Painel sobre o fundo', 'tinta'], ['tinta', 'Texto e linhas fortes', 'fundo'],
    ['ambar', 'O que se aperta e o que está a caminho', '#0a0f28'], ['led-azul', 'O que deu certo', '#0a0f28'], ['led-vermelho', 'O que foi barrado', '#0a0f28'], ['ceramica', 'Casca da coruja, botão secundário', '#0a0f28'],
    ['vidro', 'Telas, visor e console', '#eef1fa'], ['vidro-2', 'Campo dentro da tela', '#eef1fa'], ['grafite', 'Peças de metal', '#eef1fa'], ['tinta-2', 'Texto de apoio', 'fundo'],
  ];
  document.getElementById('paleta').append(...CORES.map(([nome, papel, texto]) => {
    const botao = criar('button', { type: 'button', style: `--c:var(--${nome});--t:${texto.startsWith('#') ? texto : `var(--${texto})`}` }, criar('strong', {}, nome), criar('span', {}, papel));
    botao.addEventListener('click', () => copiar(`var(--${nome})`, () => { aviso.textContent = `Copiado: var(--${nome})`; }, () => { aviso.textContent = `A variável é var(--${nome})`; }));
    return botao;
  }));

  // ---------- Os olhos ----------
  // A mesma espiral de pontos da coruja em 3D, desenhada em canvas: segue o ponteiro e pisca.
  const tela = document.getElementById('olhos');
  if (tela) {
    const ctx = tela.getContext('2d');
    const OURO = Math.PI * (3 - Math.sqrt(5));
    const LEDS = 460;
    let [x, y, alvoX, alvoY, piscar] = [0, 0, 0, 0, 2400];
    let visivel = true;
    const desenhar = (agora) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const [L, A] = [tela.clientWidth, tela.clientHeight];
      if (tela.width !== Math.round(L * dpr)) { tela.width = Math.round(L * dpr); tela.height = Math.round(A * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, L, A);
      x += (alvoX - x) * 0.14;
      y += (alvoY - y) * 0.14;
      if (agora > piscar) piscar = agora + 2200 + Math.random() * 3600;
      const fecha = piscar - agora < 180 ? Math.sin(((piscar - agora) / 180) * Math.PI) : 0;
      const R = Math.min(A * 0.44, L * 0.225);
      [L / 2 - R * 1.13, L / 2 + R * 1.13].forEach((cx) => {
        for (let i = 0; i < LEDS; i += 1) {
          const r = Math.sqrt((i + 0.5) / LEDS);
          const [px, py] = [r * Math.cos(i * OURO), r * Math.sin(i * OURO)];
          const d = Math.hypot(px - x * 0.27, py - y * 0.27);
          const brilho = Math.hypot(px - x * 0.27 + 0.2, py - y * 0.27 + 0.22) < 0.12;
          let b = d < 0.33 ? 0 : Math.min(1, 1.25 - d * 0.62);
          if (Math.abs(py) > 1 - fecha) b = 0;
          ctx.fillStyle = brilho && !fecha ? '#fff6e6' : `rgb(255 ${Math.round(150 + b * 32)} ${Math.round(20 + b * 30)} / ${0.1 + 0.9 * b})`;
          ctx.beginPath();
          ctx.arc(cx + px * R, A / 2 + py * R, R * (0.027 + 0.0125 * b), 0, Math.PI * 2);
          ctx.fill();
        }
      });
    };
    desenhar(0);
    new ResizeObserver(() => desenhar(performance.now())).observe(tela);
    if (!movimentoReduzido.matches) {
      addEventListener('pointermove', (evento) => {
        const c = tela.getBoundingClientRect();
        [alvoX, alvoY] = [(evento.clientX - c.left - c.width / 2) / 380, (evento.clientY - c.top - c.height / 2) / 300];
        const m = Math.hypot(alvoX, alvoY);
        if (m > 1) { alvoX /= m; alvoY /= m; }
      }, { passive: true });
      const passo = (agora) => { desenhar(agora); if (visivel) requestAnimationFrame(passo); };
      new IntersectionObserver(([e]) => { const antes = visivel; visivel = e.isIntersecting; if (visivel && !antes) requestAnimationFrame(passo); }).observe(tela);
      requestAnimationFrame(passo);
    }
  }

  document.querySelectorAll('.peca > .console, .usar .console').forEach((codigo) => {
    const moldura = criar('div', { classe: 'com-copia' });
    codigo.replaceWith(moldura);
    const botao = criar('button', { type: 'button', classe: 'copiar' }, 'Copiar');
    botao.addEventListener('click', () => {
      copiar(codigo.textContent, () => { botao.textContent = 'Copiado'; }, () => { botao.textContent = 'Não deu'; });
      setTimeout(() => { botao.textContent = 'Copiar'; }, 1800);
    });
    moldura.append(botao, codigo);
  });
})();

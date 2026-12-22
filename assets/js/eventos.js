// Eventos Culturais: o formulário é o próprio cartaz, e a arte nasce do nome do evento.
(function () {
  'use strict';

  const { criar, criarMatriz, animarMatriz, pararMatriz, movimentoReduzido } = window.Coruja;
  const { CATEGORIAS, criarAgenda, somarDias } = window.Regras.eventos;
  const muro = document.getElementById('muro');
  const filtro = document.getElementById('filtro-eventos');
  const rotaFiltro = document.getElementById('filtro-rota');
  const formulario = document.getElementById('novo-evento');
  if (!muro) return;

  const agenda = criarAgenda();
  let categoriaAtiva = 0;
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

  // ---------- Arte ----------
  // Sorteio com semente: o mesmo nome sempre gera o mesmo desenho.
  function sortear(texto) {
    let h = 1779033703;
    for (let i = 0; i < texto.length; i += 1) h = Math.imul(h ^ texto.charCodeAt(i), 3432918353) >>> 0;
    return () => {
      h = (h + 0x6d2b79f5) >>> 0;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Cada cartaz é um painel de 30 por 33 LEDs. A função recebe o ponto (x, y) e o tempo, e devolve a cor dele.
  const COLUNAS = 30;
  const LINHAS = 33;
  const { abs, sin, cos, hypot, floor, atan2, PI } = Math;
  const ARTES = {
    // Música: ondas de som e as barras do grave ao agudo.
    1(n) {
      const [cx, cy] = [18 + n() * 7, 22 + n() * 4];
      const barras = Array.from({ length: 6 }, () => [4 + n() * 9, 1.5 + n() * 2, n() * 6]);
      return (x, y, t) => {
        const i = (x - 1) / 2;
        if (Number.isInteger(i) && i >= 0 && i < 6) {
          const [alto, ritmo, fase] = barras[i];
          if (LINHAS - y <= alto * (0.75 + 0.25 * sin(t * ritmo * 2.4 + fase))) return 'g';
        }
        const d = hypot(x - cx, y - cy);
        if (d < 1.6) return 'g';
        if (d < 3.4) return 'a';
        if (d > 15) return null;
        const onda = 0.5 + 0.5 * sin(d * 1.5 - t * 4.5);
        return onda > 0.42 ? [floor(d / 4.2) % 2 ? 'a' : 'l', onda * (1.15 - d / 17)] : null;
      };
    },
    // Teatro: a cortina abre e o refletor acende.
    2(n) {
      const luz = 11 + n() * 8;
      const vao = 8 + n() * 3;
      return (x, y, t) => {
        if (y < 11) return null;
        const meio = abs(x - 14.5);
        if (y < 14) return y - 11 < 1.6 + 1.3 * abs(sin((x + 0.5) * 0.52)) ? (floor(x / 3) % 2 ? 'v' : 'e') : null;
        const abre = vao * (0.72 + 0.28 * sin(t * 1.1 - PI / 2 + (t ? 0 : PI))) + (y - 14) * 0.16;
        if (meio > abre) return floor(meio - abre) % 3 === 2 ? 'e' : 'v';
        if (y > 29) return hypot((x - luz) / 7, (y - 31) / 1.8) < 1 ? 'a' : null;
        const cone = 1 + (y - 13) * 0.34;
        return abs(x - luz) < cone ? ['a', 0.5 - 0.22 * (abs(x - luz) / cone)] : null;
      };
    },
    // Dança: quatro fitas no ar.
    3(n) {
      const fitas = ['b', 'g', 'l', 'n'].map((cor, i) => [cor, 15 + i * 4.3, 1.8 + n() * 2.4, n() * 6, 0.2 + n() * 0.16]);
      return (x, y, t) => {
        for (let i = 0; i < 4; i += 1) {
          const [cor, base, alto, fase, passo] = fitas[i];
          const d = abs(y - (base + alto * sin(x * passo + fase + t * 1.9)));
          if (d < 1.35) return [cor, 1.1 - d * 0.45];
        }
        return null;
      };
    },
    // Cinema: a contagem no começo do rolo.
    4(n) {
      const parada = 0.18 + n() * 0.6;
      return (x, y, t) => {
        if ((x === 0 || x === 1 || x === 28 || x === 29)) return y > 10 && y % 4 < 2 ? ['g', 0.75] : null;
        const [dx, dy] = [x - 14.5, y - 22];
        const d = hypot(dx, dy);
        if (abs(d - 9.4) < 0.55) return 'g';
        if (d < 8.6) {
          const giro = (atan2(dx, -dy) / (2 * PI) + 1) % 1;
          const ate = t ? (t * 0.55 + parada) % 1 : parada;
          if (giro < ate) return 'a';
          return abs(dx) < 0.6 || abs(dy) < 0.6 ? ['g', 0.35] : null;
        }
        return y > 10 && (abs(dx) < 0.6 || abs(dy) < 0.6) && d < 13 ? ['g', 0.3] : null;
      };
    },
    // Literatura: um soneto visto de longe, em quatro, quatro, três e três versos.
    5(n) {
      const versos = [];
      let y = 11;
      [4, 4, 3, 3].forEach((quantos) => {
        for (let i = 0; i < quantos; i += 1) { versos.push([y, 12 + floor(n() * 15)]); y += 1.25; }
        y += 1.5;
      });
      const mapa = new Map();
      versos.forEach(([linha, tamanho], i) => mapa.set(Math.round(linha), [tamanho, i]));
      const destaque = floor(n() * 14);
      return (x, y2, t) => {
        const verso = mapa.get(y2);
        if (!verso || x < 2 || x > verso[0]) return null;
        const lido = t ? (t * 5) % 17 : 99; // com o ponteiro em cima, alguém declama
        if (verso[1] > lido || (verso[1] === floor(lido) && x > (lido % 1) * 30)) return ['b', 0.25];
        return verso[1] === destaque ? 'a' : ['g', 0.8];
      };
    },
    // Artes visuais: formas recortadas, uma por quadro.
    6(n) {
      const pecas = Array.from({ length: 20 }, () => [floor(n() * 5), 'vbagl'[floor(n() * 5)], floor(n() * 4), n() * 4]);
      return (x, y, t) => {
        if (y < 9) return null;
        const [c, l] = [floor(x / 6), floor((y - 9) / 6)];
        const peca = pecas[l * 5 + c];
        if (!peca) return null;
        const [forma, cor, volta, fase] = peca;
        let [u, v] = [(x % 6) - 2.5, ((y - 9) % 6) - 2.5];
        for (let i = 0; i < (volta + floor(t * 0.9 + fase * (t ? 1 : 0))) % 4; i += 1) [u, v] = [v, -u];
        const dentro = [hypot(u + 2.5, v + 2.5) < 5.6, hypot(u, v) < 2.9, u + v < 0.6, hypot(u, v + 2.5) < 3, false][forma];
        return dentro ? cor : null;
      };
    },
  };

  const artes = new WeakMap();
  function desenharArte(categoria, nome) {
    const tela = criar('canvas', { classe: 'cartaz-evento__arte', 'aria-hidden': 'true' });
    const matriz = criarMatriz(tela, COLUNAS, LINHAS);
    trocarArte(tela, categoria, nome, matriz);
    new ResizeObserver(() => artes.get(tela).desenhar(0)).observe(tela);
    return tela;
  }
  function trocarArte(tela, categoria, nome, matriz = artes.get(tela).matriz) {
    const ponto = ARTES[categoria]?.(sortear(nome || ' ')) || (() => null);
    const desenhar = (t) => matriz.pintar((x, y) => ponto(x, y, t));
    artes.set(tela, { matriz, desenhar });
    desenhar(0);
  }

  // A fonte do título encolhe conforme o tamanho do nome.
  const tamanhoDoTitulo = (nome) => (nome.length <= 13 ? 11.6 : nome.length <= 24 ? 10 : nome.length <= 38 ? 8.4 : 7);
  const ajustarTitulo = (no, nome) => no.style.setProperty('--titulo-cartaz', `${tamanhoDoTitulo(nome)}cqi`);
  const nomeCategoria = (id) => CATEGORIAS.find((c) => c.id === id).name;

  // ---------- Muro ----------
  function montarCartaz(evento) {
    const arte = desenharArte(evento.categoryIds[0], evento.name);
    const no = criar('article', { classe: 'cartaz-evento' },
      arte,
      criar('h3', {}, evento.name),
      criar('div', { classe: 'cartaz-evento__faixa' },
        criar('p', { classe: 'cartaz-evento__data' }, criar('strong', {}, String(evento.eventDate.getDate())), criar('span', {}, MESES[evento.eventDate.getMonth()])),
        criar('p', { classe: 'cartaz-evento__local' }, criar('strong', {}, evento.location), criar('span', {}, evento.categoryIds.map(nomeCategoria).join(', ')))));
    ajustarTitulo(no, evento.name);
    no.style.viewTransitionName = `evento-${evento.id}`;
    // O painel ganha vida com o ponteiro em cima. Em tela de toque, quando chega ao meio da janela.
    if (matchMedia('(hover: hover)').matches) {
      no.addEventListener('pointerenter', () => animarMatriz(arte, (t) => artes.get(arte).desenhar(t)));
      no.addEventListener('pointerleave', () => { pararMatriz(arte); artes.get(arte).desenhar(0); });
    } else if (emCena) emCena.observe(no);
    return no;
  }

  const emCena = 'IntersectionObserver' in window ? new IntersectionObserver((entradas) => entradas.forEach((e) => {
    const arte = e.target.firstElementChild;
    if (e.isIntersecting) animarMatriz(arte, (t) => arte.isConnected && artes.get(arte).desenhar(t));
    else { pararMatriz(arte); artes.get(arte).desenhar(0); }
  }), { rootMargin: '-30% 0px -30% 0px' }) : null;

  function renderizar() {
    const lista = categoriaAtiva ? agenda.porCategoria(categoriaAtiva) : agenda.listar();
    // O mais novo primeiro só entre os criados aqui; os de exemplo ficam na ordem da API.
    const ordenados = [...lista.filter((e) => e.id > 6).reverse(), ...lista.filter((e) => e.id <= 6)];
    [...muro.children].forEach((no) => pararMatriz(no.firstElementChild));
    muro.replaceChildren(...ordenados.map(montarCartaz));
    [...filtro.children].forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.categoria) === categoriaAtiva)));
    rotaFiltro.textContent = `GET ${categoriaAtiva ? `/categories/${categoriaAtiva}` : '/events'}, 200, ${lista.length} ${lista.length === 1 ? 'evento' : 'eventos'}`;
  }

  function trocar(acao) {
    if (document.startViewTransition && !movimentoReduzido.matches) document.startViewTransition(acao);
    else acao();
  }

  [{ id: 0, name: 'Todos' }, ...CATEGORIAS].forEach((c) => {
    const botao = criar('button', { type: 'button', 'data-categoria': c.id }, c.name);
    botao.addEventListener('click', () => { categoriaAtiva = c.id; trocar(renderizar); });
    filtro.append(botao);
  });

  // ---------- Cartaz editável ----------
  const SUGESTOES = [
    ['Festival de Choro', 'Praça da Liberdade', 1], ['Noite de Curtas', 'Cineclube', 4], ['Slam da Estação', 'Biblioteca Municipal', 5],
    ['Oficina de Xilogravura', 'Galeria de Arte', 6], ['Forró no Mercado', 'Mercado Central', 3], ['Auto da Lua Cheia', 'Teatro Municipal', 2],
  ];
  const doisDigitos = (n) => String(n).padStart(2, '0');
  const paraCampo = (d) => `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`;
  const deCampo = (texto) => { if (!texto) return null; const [a, m, d] = texto.split('-').map(Number); return new Date(a, m - 1, d, 20, 0); };

  const nome = criar('textarea', { id: 'evento-nome', name: 'name', rows: '2', maxlength: '60', 'aria-label': 'Nome do evento', placeholder: 'Nome do evento', spellcheck: 'false' });
  const local = criar('input', { id: 'evento-local', name: 'location', type: 'text', maxlength: '40', 'aria-label': 'Local', placeholder: 'Local', autocomplete: 'off' });
  const data = criar('input', { id: 'evento-data', name: 'eventDate', type: 'date', 'aria-label': 'Data' });
  const opcoes = criar('fieldset', { classe: 'escolha-categoria' }, criar('legend', {}, 'Categorias'), criar('div', {}, ...CATEGORIAS.map((c) => (
    criar('label', {}, criar('input', { type: 'checkbox', name: 'categoryIds', value: c.id, id: `evento-categoria-${c.id}` }), criar('span', {}, c.name))
  ))));
  const arteNova = desenharArte(0, '');
  const palco = criar('div', { classe: 'cartaz-evento cartaz-evento--editavel' }, arteNova, nome,
    criar('div', { classe: 'cartaz-evento__faixa' }, data, local));
  const erros = criar('ul', { classe: 'eventos__erros', role: 'alert' });
  const publicar = criar('button', { type: 'submit', classe: 'botao' }, 'Publicar cartaz');
  const outro = criar('button', { type: 'button', classe: 'botao botao--ceramica' }, 'Sortear outro');
  formulario.append(criar('p', { classe: 'eventos__dica' }, criar('strong', {}, 'Escreva no cartaz.'), ' A arte muda conforme o nome.'), opcoes, palco, erros, criar('div', { classe: 'eventos__botoes' }, publicar, outro));

  // A primeira categoria marcada decide a arte.
  let marcadas = [];
  const caixas = [...formulario.querySelectorAll('[name="categoryIds"]')];
  function redesenhar() {
    ajustarTitulo(palco, nome.value);
    trocarArte(arteNova, marcadas[0], nome.value);
  }
  caixas.forEach((caixa) => caixa.addEventListener('change', () => {
    const id = Number(caixa.value);
    marcadas = caixa.checked ? [...marcadas, id] : marcadas.filter((m) => m !== id);
    redesenhar();
  }));
  nome.addEventListener('input', redesenhar);
  nome.addEventListener('keydown', (evento) => { if (evento.key === 'Enter') { evento.preventDefault(); formulario.requestSubmit(); } });

  let sugestao = 0;
  function sugerir() {
    const [n, l, categoria] = SUGESTOES[sugestao % SUGESTOES.length];
    sugestao += 1;
    nome.value = n;
    local.value = l;
    data.value = paraCampo(somarDias(new Date(), 9 + sugestao * 5));
    marcadas = [categoria];
    caixas.forEach((c) => { c.checked = Number(c.value) === categoria; });
    mostrarErros({});
    redesenhar();
  }
  outro.addEventListener('click', sugerir);

  // Cada erro aparece como o visitante entende e como a API responde.
  const EM_PORTUGUES = {
    'Name is Required': 'Dê um nome ao evento.', 'Name must have at least 3 characters': 'O nome precisa de pelo menos 3 letras.',
    'Event date must be in the future': 'A data já passou. Escolha uma data futura.', 'Location is required': 'Diga onde vai ser.',
    'At least one category must be provided': 'Marque pelo menos uma categoria.',
  };
  const CAMPOS = { name: nome, eventDate: data, location: local };
  function mostrarErros(lista) {
    Object.entries(CAMPOS).forEach(([chave, campo]) => campo.setAttribute('aria-invalid', String(Boolean(lista[chave]))));
    erros.replaceChildren(...Object.entries(lista).map(([chave, texto]) => criar('li', {},
      criar('span', { classe: 'para-contrata' }, EM_PORTUGUES[texto]), criar('code', { classe: 'para-programa' }, `400 "${chave}": "${texto}"`))));
  }

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const r = agenda.criar({ name: nome.value.trim(), location: local.value.trim(), eventDate: deCampo(data.value), categoryIds: marcadas.slice() });
    if (r.status === 400) {
      mostrarErros(r.resposta.errors);
      (CAMPOS[Object.keys(r.resposta.errors)[0]] || caixas[0]).focus();
      return;
    }
    if (!r.resposta.eventDate) r.resposta.eventDate = somarDias(new Date(), 14);
    mostrarErros({});
    categoriaAtiva = 0;
    trocar(() => {
      renderizar();
      const primeiro = muro.firstElementChild;
      if (!movimentoReduzido.matches) primeiro.classList.add('cartaz-evento--colado');
      sugerir();
    });
    if (matchMedia('(max-width: 980px)').matches) muro.scrollIntoView({ block: 'start', behavior: movimentoReduzido.matches ? 'auto' : 'smooth' });
  });

  // O cartaz em criação fica aceso enquanto aparece na tela.
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) animarMatriz(arteNova, (t) => artes.get(arteNova).desenhar(t));
    else pararMatriz(arteNova);
  }).observe(palco);

  sugerir();
  renderizar();
})();

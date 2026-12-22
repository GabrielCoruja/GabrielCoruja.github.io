// Pátio da Locadora: escolher motorista, tirar carro da vaga e devolver.
(function () {
  'use strict';

  const { criar, criarSvg, http, movimentoReduzido } = window.Coruja;
  const { CARROS, MOTORISTAS, criarLocadora } = window.Regras.locadora;
  const patio = document.getElementById('patio');
  const quadro = document.getElementById('motoristas');
  const saida = document.getElementById('locadora-resposta');
  if (!patio) return;

  const { min } = Math;
  const locadora = criarLocadora();
  let motorista = 3; // Maria começa livre
  const vagas = new Map();

  // ---------- Carros vistos de cima (frente para o alto) ----------
  // Os clássicos da frota em versão elétrica: teto de vidro, faixa de luz na frente e atrás.
  // l: comprimento, f e t: meia largura na frente e atrás, rf e rt: quanto as pontas são redondas, v: onde começa e acaba o vidro.
  const CARROCERIAS = {
    seda: { l: 122, f: 27, t: 27, rf: 24, rt: 18, v: [30, 100] },
    curto: { l: 106, f: 27, t: 28, rf: 24, rt: 14, v: [24, 97] },
    redondo: { l: 106, f: 25, t: 27, rf: 40, rt: 38, v: [30, 84] },
    caixa: { l: 120, f: 28, t: 28, rf: 12, rt: 10, v: [6, 113] },
    longo: { l: 127, f: 28, t: 27, rf: 20, rt: 16, v: [44, 108] },
  };
  const MODELO = { Corsa: 'curto', Opala: 'longo', Chevette: 'seda', Monza: 'seda', Fusca: 'redondo', Brasilia: 'curto', Kombi: 'caixa', Corcel: 'seda', Maverick: 'longo', Fiesta: 'curto' };
  // Cada tinta: sombra, cor e brilho
  const TINTAS = { red: ['#7d1408', '#e8402a', '#ff8a72'], gray: ['#5d6579', '#b9c1d3', '#f2f5fb'], blue: ['#12327e', '#3b7af0', '#93bcff'], green: ['#16433f', '#3f857b', '#94c5ba'] };

  // Os degradês ficam em um SVG só, usado por todos os carros.
  const tintas = criarSvg('svg', { width: 0, height: 0, 'aria-hidden': 'true', style: 'position:absolute' });
  const degrade = (id, paradas, vertical) => {
    const g = criarSvg('linearGradient', { id, x1: 0, y1: 0, x2: vertical ? 0 : 1, y2: vertical ? 1 : 0 });
    paradas.forEach(([onde, cor, opacidade = 1]) => g.append(criarSvg('stop', { offset: onde, 'stop-color': cor, 'stop-opacity': opacidade })));
    tintas.append(g);
  };
  Object.entries(TINTAS).forEach(([nome, [sombra, cor, brilho]]) => degrade(`tinta-${nome}`, [[0, sombra], [0.14, cor], [0.3, brilho], [0.42, cor], [0.82, cor], [1, sombra]]));
  degrade('vidro-carro', [[0, '#3a4a86'], [0.25, '#0b1024'], [1, '#05070f']], true);
  degrade('facho', [[0, '#dfeaff', 0], [1, '#dfeaff', 0.55]], true);
  patio.append(tintas);

  function desenharCarro({ name, color }) {
    const c = CARROCERIAS[MODELO[name]];
    const y0 = (130 - c.l) / 2;
    const y1 = y0 + c.l;
    const svg = criarSvg('svg', { viewBox: '0 0 80 130', class: 'carro', 'aria-hidden': 'true' });
    const por = (etiqueta, atributos) => svg.append(criarSvg(etiqueta, atributos));
    // Contorno de cima a baixo pela direita e de volta pela esquerda
    const casca = (topo, base, f, t, rf, rt) => {
      const [a, b] = [topo + rf, base - rt];
      const [p, q] = [a + (b - a) * 0.34, b - (b - a) * 0.34];
      return `M40 ${topo}C${40 + f * 0.66} ${topo} ${40 + f} ${topo + rf * 0.34} ${40 + f} ${a}`
        + `C${40 + f + 1} ${p} ${40 + t + 1} ${q} ${40 + t} ${b}C${40 + t} ${base - rt * 0.34} ${40 + t * 0.7} ${base} 40 ${base}`
        + `C${40 - t * 0.7} ${base} ${40 - t} ${base - rt * 0.34} ${40 - t} ${b}C${40 - t - 1} ${q} ${40 - f - 1} ${p} ${40 - f} ${a}`
        + `C${40 - f} ${topo + rf * 0.34} ${40 - f * 0.66} ${topo} 40 ${topo}Z`;
    };
    const corpo = casca(y0, y1, c.f, c.t, c.rf, c.rt);
    por('path', { class: 'carro__facho', d: `M${40 - c.f * 0.7} ${y0 + 4}L${40 - c.f * 1.5} ${y0 - 66}H${40 + c.f * 1.5}L${40 + c.f * 0.7} ${y0 + 4}Z`, fill: 'url(#facho)' });
    por('path', { d: corpo, fill: '#02030a', opacity: '.55', transform: 'translate(0 5) scale(1.03)', 'transform-origin': '40 65' });
    por('path', { d: corpo, fill: `url(#tinta-${color})` });
    const [v0, v1] = c.v.map((v) => v + y0);
    por('path', { d: casca(v0, v1, c.f * 0.78, c.t * 0.76, min(c.rf, 26) * 0.8, min(c.rt, 26) * 0.8), fill: 'url(#vidro-carro)' });
    const m = (v0 + v1) / 2;
    por('path', { d: `M${40 - c.f * 0.76} ${m - 9}H${40 + c.f * 0.76}M${40 - c.t * 0.76} ${m + 15}H${40 + c.t * 0.76}`, stroke: '#4d5f9e', 'stroke-width': 0.9, opacity: '.7' });
    por('circle', { cx: 40, cy: m + 3, r: 4.4, fill: '#05070f', stroke: '#4d5f9e', 'stroke-width': 0.9 });
    por('circle', { cx: 40, cy: m + 3, r: 1.8, fill: '#ffa51f' });
    const faixa = (y, dy, f, cor) => [[8, 0.28], [2.6, 1]].forEach(([w, o]) => por('path', { d: `M${40 - f * 0.74} ${y + dy}Q40 ${y - dy * 0.55} ${40 + f * 0.74} ${y + dy}`, stroke: cor, 'stroke-width': w, opacity: o, fill: 'none', 'stroke-linecap': 'round' }));
    faixa(y0 + 3.4, c.rf * 0.17, c.f, '#eef4ff');
    faixa(y1 - 3.6, -c.rt * 0.17, c.t, '#ff4326');
    return svg;
  }

  // ---------- Pátio ----------
  // Como a gente fala: a Kombi e a Brasília, o Fusca e o Opala.
  const FEMININOS = { Kombi: 'a', Brasilia: 'a' };
  const NOME_NA_TELA = { Brasilia: 'Brasília' };
  const alto = criar('div', { classe: 'patio__fila patio__fila--alto' });
  const baixo = criar('div', { classe: 'patio__fila patio__fila--baixo' });
  const rua = criar('div', { classe: 'patio__rua', 'aria-hidden': 'true' }, criar('span', { classe: 'led' }, 'saída >>'));
  patio.append(alto, rua, baixo);

  CARROS.forEach((carro, i) => {
    const desenho = desenharCarro(carro);
    const situacao = criar('span', { classe: 'vaga__situacao' });
    const placa = criar('span', { classe: 'placa-carro' }, carro.licensePlateId.replace('-', ' '));
    const vaga = criar('button', { type: 'button', classe: 'vaga', 'data-placa': carro.licensePlateId },
      criar('span', { classe: 'vaga__placa' }, placa, ' ', criar('span', { classe: 'vaga__modelo' }, NOME_NA_TELA[carro.name] || carro.name)), ' ',
      criar('span', { classe: 'vaga__piso' }, desenho, situacao));
    vaga.addEventListener('click', () => alugar(motorista, carro));
    vagas.set(carro.licensePlateId, { vaga, desenho, situacao, carro, noAlto: i < 5 });
    (i < 5 ? alto : baixo).append(vaga);
  });

  const comArtigo = (carro) => `${FEMININOS[carro.name] || 'o'} ${NOME_NA_TELA[carro.name] || carro.name}`;
  const nomeDe = (id) => MOTORISTAS.find((m) => m.id === id).fullname;
  const primeiroNome = (id) => nomeDe(id).split(' ')[0];
  const carroDe = (placa) => CARROS.find((c) => c.licensePlateId === placa);

  function dirigir(item, saindo) {
    if (movimentoReduzido.matches || !item.desenho.animate) return;
    const larguraPatio = patio.clientWidth;
    const caixa = item.vaga.getBoundingClientRect();
    const r = rua.getBoundingClientRect();
    const d = item.desenho.getBoundingClientRect();
    const dy = r.top + r.height / 2 - (d.top + d.height / 2);
    const base = item.noAlto ? 180 : 0;
    const t = (x, y, a) => ({ transform: `translate(${x}px, ${y}px) rotate(${a}deg)` });
    const quadros = saindo
      ? [{ ...t(0, 0, base), offset: 0, easing: 'ease-in' }, { ...t(0, dy * 0.62, base), offset: 0.3 }, { ...t(26, dy, 90), offset: 0.52 }, { ...t(larguraPatio - (caixa.left - patio.getBoundingClientRect().left) + 60, dy, 90), offset: 1 }]
      : [{ ...t(-(caixa.left - patio.getBoundingClientRect().left) - 140, dy, 90), offset: 0, easing: 'ease-out' }, { ...t(34, dy, 90), offset: 0.5 }, { ...t(0, dy * 0.6, base), offset: 0.76 }, { ...t(0, 0, base), offset: 1 }];
    item.vaga.classList.add('vaga--manobra');
    const animacao = item.desenho.animate(quadros, { duration: saindo ? 1150 : 1500, easing: 'linear' });
    animacao.onfinish = () => item.vaga.classList.remove('vaga--manobra');
    animacao.oncancel = animacao.onfinish;
  }

  function atualizar() {
    vagas.forEach(({ vaga, situacao, carro }) => {
      const uso = locadora.doCarro(carro.licensePlateId);
      vaga.classList.toggle('vaga--vazia', Boolean(uso));
      situacao.textContent = uso ? `com ${nomeDe(uso.driverId)}` : '';
      vaga.setAttribute('aria-label', `${carro.licensePlateId.replace('-', ' ')} ${NOME_NA_TELA[carro.name] || carro.name}${uso ? ` com ${nomeDe(uso.driverId)}` : ''}. Entregar para ${nomeDe(motorista)}`);
    });
    quadro.replaceChildren(...MOTORISTAS.map((m) => {
      const uso = locadora.doMotorista(m.id);
      const chave = criar('button', { type: 'button', classe: 'chave', 'aria-pressed': String(m.id === motorista), 'data-motorista': m.id },
        criar('strong', {}, m.fullname), criar('span', {}, uso ? `com ${comArtigo(carroDe(uso.licensePlateId))}` : 'sem carro'));
      chave.addEventListener('click', () => { motorista = m.id; atualizar(); quadro.querySelector(`[data-motorista="${m.id}"]`).focus({ preventScroll: true }); });
      prepararArraste(chave, m.id);
      const item = criar('li', {}, chave);
      if (uso) {
        const devolver = criar('button', { type: 'button', classe: 'botao botao--vidro botao--menor', 'aria-label': `Devolver o carro de ${m.fullname}` }, 'Devolver');
        devolver.addEventListener('click', () => entregar(m.id));
        item.append(devolver);
      }
      return item;
    }));
  }

  function responder(r, contrata, programa) {
    const ok = r.status < 400;
    saida.replaceChildren(
      criar('div', { classe: 'locadora__frase' },
        criar('span', { classe: `lampada lampada--${ok ? 'ok' : 'nao'}` }, String(r.status)),
        criar('p', { classe: 'para-contrata' }, contrata), criar('p', { classe: 'para-programa' }, programa)),
      http(r));
  }

  function alugar(id, carro) {
    const placa = carro.licensePlateId;
    const doMotorista = locadora.doMotorista(id);
    const doCarro = locadora.doCarro(placa);
    const r = { metodo: 'POST', rota: '/rentals', corpo: { driverId: id, licensePlateId: placa, description: 'job' }, ...locadora.alugar(id, placa) };
    const item = vagas.get(placa);
    if (r.status === 201) {
      dirigir(item, true);
      responder(r, `${nomeDe(id)} saiu com ${comArtigo(carro)}.`, 'O caso de uso não achou uso em aberto para o motorista nem para a placa, e gravou o registro com endDate nulo.');
    } else {
      item.vaga.classList.remove('vaga--recusa');
      requestAnimationFrame(() => item.vaga.classList.add('vaga--recusa'));
      const motivo = doMotorista
        ? `${primeiroNome(id)} já está com ${comArtigo(carroDe(doMotorista.licensePlateId))}. Precisa devolver antes de pegar outro.`
        : `${nomeDe(doCarro.driverId)} já saiu com ${comArtigo(carro)}.`;
      responder(r, motivo, `A consulta por endDate nulo achou um uso em aberto ${doMotorista ? 'do motorista' : 'da placa'}, e o caso de uso devolveu null.`);
    }
    atualizar();
  }

  function entregar(id) {
    const uso = locadora.doMotorista(id);
    const r = { metodo: 'PUT', rota: `/rentals/${id}`, corpo: null, ...locadora.devolver(id) };
    motorista = id;
    atualizar();
    dirigir(vagas.get(uso.licensePlateId), false);
    responder(r, `${nomeDe(id)} devolveu ${comArtigo(carroDe(uso.licensePlateId))}. Pessoa e carro estão livres de novo.`, 'O registro em aberto recebeu endDate. A partir daqui, motorista e placa voltam a passar na consulta.');
    quadro.querySelector(`[data-motorista="${id}"]`).focus({ preventScroll: true });
  }

  // ---------- Arrastar a chave até o carro (além do clique) ----------
  function prepararArraste(chave, id) {
    chave.addEventListener('pointerdown', (inicio) => {
      if (inicio.button !== 0 || inicio.pointerType === 'touch') return;
      let fantasma = null;
      let alvo = null;
      const mover = (evento) => {
        if (!fantasma) {
          if (Math.hypot(evento.clientX - inicio.clientX, evento.clientY - inicio.clientY) < 7) return;
          fantasma = chave.cloneNode(true);
          fantasma.classList.add('chave--fantasma');
          fantasma.style.width = `${chave.offsetWidth}px`;
          document.body.append(fantasma);
        }
        fantasma.style.transform = `translate(${evento.clientX - 40}px, ${evento.clientY - 24}px) rotate(-3deg)`;
        const novo = document.elementFromPoint(evento.clientX, evento.clientY)?.closest('.vaga') || null;
        if (novo !== alvo) { alvo?.classList.remove('vaga--alvo'); novo?.classList.add('vaga--alvo'); alvo = novo; }
      };
      const soltar = () => {
        window.removeEventListener('pointermove', mover);
        window.removeEventListener('pointerup', soltar);
        window.removeEventListener('pointercancel', soltar);
        fantasma?.remove();
        alvo?.classList.remove('vaga--alvo');
        if (fantasma && alvo) { motorista = id; alugar(id, carroDe(alvo.dataset.placa)); }
      };
      window.addEventListener('pointermove', mover);
      window.addEventListener('pointerup', soltar);
      window.addEventListener('pointercancel', soltar);
    });
  }

  atualizar();
  const aberto = locadora.doMotorista(1);
  responder({ metodo: 'POST', rota: '/rentals', corpo: { driverId: 1, licensePlateId: 'MNO-7890', description: 'job' }, status: 400, resposta: { message: 'Car or Driver already in use' } },
    `Exemplo: Lucas pediu o Fusca, mas já está com ${comArtigo(carroDe(aberto.licensePlateId))}. A API recusou.`,
    'Exemplo: a consulta por endDate nulo achou um uso em aberto do motorista 1.');
})();

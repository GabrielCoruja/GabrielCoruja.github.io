/*
  Tente quebrar: a lista de desafios e o placar.

  Cada projeto abre em outra aba com "?desafio" no endereço. Quando a pessoa tenta furar a regra, o projeto anota o
  resultado no navegador e esta página muda o placar: na hora, se estiver aberta, ou quando a pessoa voltar.
*/
(function () {
  'use strict';

  const { maquina, movimentoReduzido } = window.Coruja;
  const RESULTADOS = 'coruja-desafios'; // { loja: { fim: 'segurou' | 'furou', nota: '15 pedidos, 1 motor', em: 1766430000000 } }
  const VISTOS = 'coruja-desafios-vistos'; // { loja: 1766430000000 }
  const led = document.getElementById('placar-led');
  const placar = document.getElementById('placar');
  const anuncio = document.getElementById('placar-anuncio');
  const chamada = document.getElementById('desafios-texto');
  const cartoes = [...document.querySelectorAll('[data-desafio]')];
  if (!led) return;

  const ler = (chave) => { try { return JSON.parse(localStorage.getItem(chave)) || {}; } catch (e) { return {}; } };
  const guardar = (chave, valor) => { try { localStorage.setItem(chave, JSON.stringify(valor)); } catch (e) { /* sem armazenamento: vale só nesta visita */ } };

  function contar(resultados) {
    const fins = cartoes.map((c) => resultados[c.dataset.desafio]?.fim);
    return ['segurou', 'furou'].map((fim) => fins.filter((f) => f === fim).length);
  }
  function escreverPlacar([coruja, pessoa]) {
    led.textContent = `${coruja} x ${pessoa}`;
    anuncio.textContent = coruja + pessoa ? `Placar: coruja ${coruja}, você ${pessoa}.` : '';
    if (coruja === cartoes.length) chamada.textContent = 'Você tentou os cinco, e nenhuma regra caiu.';
    else if (pessoa) chamada.textContent = 'Você achou uma falha de verdade. Me conta como foi?';
  }
  function escreverCartao(cartao, resultado, novo) {
    if (!resultado) return;
    cartao.dataset.fim = resultado.fim;
    const fim = cartao.querySelector('.recado__fim');
    fim.textContent = resultado.nota;
    fim.hidden = false;
    if (novo) {
      cartao.setAttribute('data-novo', '');
      setTimeout(() => cartao.removeAttribute('data-novo'), 1700);
    }
  }

  // Se a coruja em 3D ainda está chegando, espera por ela para comemorar.
  function comACoruja(fazer, tentativas = 26) {
    const { classList } = document.documentElement;
    if (tentativas && classList.contains('vai-3d') && !classList.contains('com-3d')) setTimeout(() => comACoruja(fazer, tentativas - 1), 150);
    else setTimeout(fazer, 600);
  }

  let vistos = ler(VISTOS);
  // Mostra o que já foi visto na hora. O que é novo espera a página estar à vista, para a coruja comemorar na frente da pessoa.
  function atualizar() {
    const resultados = ler(RESULTADOS);
    const novos = cartoes.filter((c) => { const r = resultados[c.dataset.desafio]; return r && r.em !== vistos[c.dataset.desafio]; });
    const antigos = Object.fromEntries(Object.entries(resultados).filter(([nome, r]) => r.em === vistos[nome]));
    cartoes.forEach((c) => escreverCartao(c, antigos[c.dataset.desafio], false));
    if (!novos.length) { escreverPlacar(contar(resultados)); return; }
    if (!led.dataset.pronto) escreverPlacar(contar(antigos));
    led.dataset.pronto = 'sim';
    if (document.hidden) return;
    vistos = Object.fromEntries(Object.entries(resultados).map(([nome, r]) => [nome, r.em]));
    guardar(VISTOS, vistos);
    comACoruja(() => {
      novos.forEach((c) => escreverCartao(c, resultados[c.dataset.desafio], true));
      escreverPlacar(contar(resultados));
      if (!movimentoReduzido.matches) { placar.setAttribute('data-virou', ''); setTimeout(() => placar.removeAttribute('data-virou'), 950); }
      const furou = novos.some((c) => resultados[c.dataset.desafio].fim === 'furou');
      maquina?.expressar(furou ? 'barrado' : 'contente', 2600);
      maquina?.espalhar(furou ? 'vermelho' : 'azul');
    });
  }

  addEventListener('storage', (evento) => { if (evento.key === RESULTADOS || evento.key === null) atualizar(); });
  document.addEventListener('visibilitychange', atualizar);
  addEventListener('pageshow', atualizar);
  atualizar();
})();

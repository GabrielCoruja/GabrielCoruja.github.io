/*
  O percurso.

  A mesma coruja acompanha a página inteira. Cada tela guarda uma vaga para ela, um espaço vazio no HTML,
  e aqui se calcula, para cada ponto da rolagem, em que lugar ela fica, para que lado se vira e o quanto está aberta.
  Nada aqui desenha: quem move a coruja é o maquina.js.
*/
(function () {
  'use strict';

  const { criar } = window.Coruja;
  const percurso = document.getElementById('conteudo');
  const palco = document.getElementById('palco');
  if (!palco) return;

  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
  const misturar = (a, b, t) => a + (b - a) * t;
  const suave = (a, b, v) => { const t = limitar((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  // corpo: para que lado ela fica virada. olha: para onde olha quando ninguém mexe em nada.
  // chao: até onde os pontos do piso acendem em volta dela, em tamanhos da coruja. Perto de texto, só um círculo pequeno.
  const TELAS = [
    { id: 'inicio', vaga: 'poleiro', corpo: -0.2, comCanos: true, olha: [-0.1, 0.05], chao: 12.4 },
    { id: 'quem', vaga: 'vaga-quem', abre: true, olha: [0, 0], chao: 4.6 },
    { id: 'projetos', vaga: 'vaga-projetos', corpo: -0.34, olha: [-0.72, -0.12], chao: 4.6 },
    { id: 'contato', vaga: 'vaga-contato', corpo: -0.12, olha: [-0.2, 0], chao: 4.6 },
  ].map((t) => ({ ...t, secao: document.getElementById(t.id), espaco: document.getElementById(t.vaga) }));
  const [abertura, quem] = TELAS;

  // No celular a barra do navegador aparece e some. O palco usa a tela maior; as seções presas, a menor.
  const reguas = ['100lvh', '100svh'].map((altura) => criar('i', { classe: 'regua', style: `height:${altura}` }));
  percurso.append(...reguas);

  let medidas = { largura: 0, altura: 0, maior: 0, menor: 0, base: 0, fim: 0, modo: 'deitada' };

  function medir() {
    const rolagem = scrollY;
    const [maior, menor] = reguas.map((r) => r.offsetHeight || innerHeight);
    // O palco precisa cobrir a abertura inteira, que no celular é mais alta que a tela.
    palco.style.setProperty('--altura', `${Math.max(maior, abertura.secao.offsetHeight)}px`);
    const r = percurso.getBoundingClientRect();
    medidas = { largura: palco.clientWidth, altura: palco.offsetHeight, maior, menor, base: r.top + rolagem, fim: r.bottom + rolagem };
    TELAS.forEach((t) => {
      const secao = t.secao.getBoundingClientRect();
      const preso = t.espaco.closest('[data-preso]');
      t.presa = Boolean(preso) && getComputedStyle(preso).position === 'sticky';
      const borda = t.presa ? preso.getBoundingClientRect() : secao;
      const v = t.espaco.getBoundingClientRect();
      t.caixa = { x: v.left, y: v.top - borda.top, w: v.width, h: v.height };
      t.topo = t.chega = secao.top + rolagem;
    });
    // Em tela alta a página acaba antes de a última seção encostar no topo.
    const ultima = TELAS[TELAS.length - 1];
    ultima.chega = Math.min(ultima.topo, document.documentElement.scrollHeight - innerHeight);
    TELAS.forEach((t, i) => { t.sai = i < TELAS.length - 1 ? Math.max(t.chega, TELAS[i + 1].chega - menor) : Infinity; });
    medidas.modo = quem.caixa.w / quem.caixa.h > 0.95 ? 'deitada' : 'emPe';
    return medidas;
  }

  // Onde o alto do palco está na janela. Ele desce com a página, gruda e, no fim, sobe com ela.
  const topoDoPalco = (rolagem) => {
    const { base, fim, altura, maior } = medidas;
    return Math.min(Math.max(base - rolagem, maior - altura), fim - altura - rolagem);
  };

  // A vaga de uma tela, em pixels do palco.
  function vagaEm(t, rolagem, topo) {
    const s = limitar(rolagem, t.chega, t.sai);
    return { x: t.caixa.x, y: t.caixa.y + (t.presa ? 0 : t.topo - s) - topo, w: t.caixa.w, h: t.caixa.h };
  }

  /*
    rolagem é a posição exata da página; macia é a mesma posição, um pouco atrasada, para a coruja ter peso.
    Devolve: tela (qual é), passo (0 a 1, quanto falta para a próxima), mira (câmera), corpo, aberto (0 a 1),
    leitura (0 a 1, enquanto a coruja aberta está presa na tela) e topo (do palco, na janela).
  */
  function em(rolagem, macia, cena) {
    let i = 0;
    while (i < TELAS.length - 1 && macia >= TELAS[i + 1].chega) i += 1;
    const [a, b] = [TELAS[i], TELAS[i + 1]];
    const passo = b ? limitar((macia - a.sai) / Math.max(1, b.chega - a.sai), 0, 1) : 0;
    const topo = topoDoPalco(rolagem);
    const { modo, menor } = medidas;
    const mirarEm = (t) => cena.encaixar(vagaEm(t, rolagem, topo), { aberta: t.abre ? modo : null, comCanos: t.comCanos });
    const corpoDe = (t) => (t.abre ? cena.ABERTA[modo].giro : t.corpo);

    const mira = mirarEm(a);
    let corpo = corpoDe(a);
    // De pé, no celular, a lista e os textos ficam embaixo dela: olha para baixo e o piso acende menos.
    const dePe = modo === 'emPe';
    const olhaDe = (t) => (dePe && t.id === 'projetos' ? [0, -0.6] : t.olha);
    const chaoDe = (t) => (dePe ? Math.min(t.chao, 9) * 0.68 : t.chao);
    let olha = olhaDe(a);
    let chao = chaoDe(a);
    if (passo > 0) {
      const e = suave(0, 1, passo);
      const n = mirarEm(b);
      mira.k *= (n.k / mira.k) ** e;
      ['cx', 'cy', 'inclinacao'].forEach((c) => { mira[c] = misturar(mira[c], n[c], e); });
      corpo = misturar(corpo, corpoDe(b), e);
      chao = misturar(chao, chaoDe(b), e);
      if (e > 0.5) olha = olhaDe(b);
    }

    const preso = quem.sai - quem.chega;
    const abre = limitar((macia - quem.chega + menor * 0.55) / (menor * 0.55 + preso * 0.26), 0, 1);
    const fecha = limitar((macia - quem.sai) / (menor * 0.8), 0, 1);
    return {
      tela: a.id, passo, mira, corpo, olha, chao, modo, topo,
      aberto: abre * (1 - fecha),
      leitura: preso > 4 ? limitar((macia - quem.chega) / preso, 0, 1) : Number(macia >= quem.chega - menor * 0.1),
      // As legendas ficam presas com a tela: antes de prender e depois de soltar, andam com a página.
      desvio: Math.max(0, quem.chega - rolagem) - Math.max(0, rolagem - quem.sai),
    };
  }

  window.Coruja.percurso = { medir, em, suave, get medidas() { return medidas; } };
})();

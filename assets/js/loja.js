// Loja Coruja: etiquetas de gôndola e um cupom que soma em centavos.
(function () {
  'use strict';

  const { criar } = window.Coruja;
  const { PRODUTOS, FRETE_GRATIS_A_PARTIR, CUPONS, acharCupom, cupomVale, calcular } = window.Regras.loja;
  const gondola = document.getElementById('etiquetas');
  const papel = document.getElementById('cupom');
  if (!gondola) return;

  const LUZES = 24; // lâmpadas da barra do frete grátis
  const carrinho = new Map([[5, 1], [3, 2]]);
  let cupom = null;
  let aviso = '';
  let recente = null;

  const real = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const emReais = (centavos) => real.format(centavos / 100);

  // ---------- Etiquetas ----------
  const etiquetas = new Map();
  PRODUTOS.forEach((p) => {
    const [inteiro, centavos] = [Math.floor(p.centavos / 100), String(p.centavos % 100).padStart(2, '0')];
    const conta = criar('span', { classe: 'etiqueta__conta' });
    const no = criar('button', { type: 'button', classe: 'etiqueta' },
      criar('span', { classe: 'etiqueta__nome' }, p.nome),
      criar('span', { classe: 'etiqueta__preco', 'aria-hidden': 'true' }, criar('small', {}, 'R$'), String(inteiro), criar('sup', {}, `,${centavos}`)),
      criar('span', { classe: 'so-leitor' }, emReais(p.centavos)), conta);
    no.addEventListener('click', () => mudar(p, 1));
    etiquetas.set(p.id, { no, conta });
    gondola.append(no);
  });

  function mudar(produto, passo) {
    const atual = carrinho.get(produto.id) || 0;
    const novo = Math.max(0, Math.min(produto.estoque, atual + passo));
    if (novo === 0) carrinho.delete(produto.id);
    else carrinho.set(produto.id, novo);
    recente = passo > 0 && atual === 0 ? produto.id : null;
    aviso = '';
    renderizar();
  }

  // ---------- Cupom ----------
  const linha = (rotulo, valor) => criar('div', { classe: 'cupom__soma' }, criar('dt', {}, rotulo), criar('dd', {}, valor));

  function renderizar(focar) {
    const itens = [...carrinho].map(([id, quantidade]) => ({ ...PRODUTOS.find((p) => p.id === id), quantidade }));
    const subtotal = itens.reduce((soma, i) => soma + i.centavos * i.quantidade, 0);
    const conta = calcular(subtotal, cupom);
    const falta = FRETE_GRATIS_A_PARTIR - subtotal;
    // A mesma soma em reais com ponto flutuante, só para mostrar o erro que os centavos evitam.
    const flutuante = itens.reduce((soma, i) => { let s = soma; for (let n = 0; n < i.quantidade; n += 1) s += i.centavos / 100; return s; }, 0);

    etiquetas.forEach(({ no, conta: texto }, id) => {
      const p = PRODUTOS.find((item) => item.id === id);
      const q = carrinho.get(id) || 0;
      texto.textContent = q === p.estoque ? `${q} no cupom, acabou` : q ? `${q} no cupom` : '';
      no.toggleAttribute('data-no-cupom', q > 0);
      no.disabled = q === p.estoque;
    });

    const lista = criar('ul', { classe: 'cupom__itens' }, ...itens.map((i) => {
      const tirar = criar('button', { type: 'button', 'aria-label': `Tirar um: ${i.nome}`, 'data-foco': `menos-${i.id}` }, '−');
      const por = criar('button', { type: 'button', 'aria-label': `Pôr mais um: ${i.nome}`, 'data-foco': `mais-${i.id}` }, '+');
      tirar.addEventListener('click', () => { mudar(i, -1); });
      por.addEventListener('click', () => { mudar(i, 1); });
      por.disabled = i.quantidade === i.estoque;
      return criar('li', { classe: i.id === recente ? 'cupom__novo' : null },
        criar('span', { classe: 'cupom__qtd' }, tirar, criar('b', {}, String(i.quantidade)), por),
        criar('span', {}, i.nome), criar('span', { classe: 'cupom__valor' }, emReais(i.centavos * i.quantidade)));
    }));

    const somas = criar('dl', {},
      linha('Subtotal', emReais(conta.subtotal)),
      cupom && conta.desconto ? linha(`Cupom ${cupom.codigo}`, `−${emReais(conta.desconto)}`) : null,
      linha('Frete', conta.frete === 0 && subtotal ? 'grátis' : emReais(conta.frete)));
    const visor = criar('div', { classe: 'cupom__visor' }, criar('p', {}, 'Total'), criar('strong', { classe: 'led' }, emReais(conta.total).replace(/\s/g, ' ')));

    const barra = criar('div', { classe: 'cupom__frete' },
      criar('p', {}, !subtotal ? 'Frete grátis a partir de R$ 199.' : conta.frete === 0 ? 'Você ganhou frete grátis.' : `Faltam ${emReais(falta)} para o frete grátis.`),
      criar('span', { classe: 'cupom__barra', 'aria-hidden': 'true' }, ...Array.from({ length: LUZES }, (_, i) => criar('i', { style: `--n:${i}`, 'data-aceso': i < Math.floor(Math.min(1, subtotal / FRETE_GRATIS_A_PARTIR) * LUZES) }))));

    const campo = criar('input', { id: 'codigo-cupom', type: 'text', placeholder: 'Código do cupom', 'aria-label': 'Código do cupom', autocomplete: 'off', autocapitalize: 'characters', maxlength: '20', value: cupom?.codigo || '' });
    const aplicar = (codigo) => {
      const achado = codigo.trim() ? acharCupom(codigo) : null;
      cupom = achado || null;
      aviso = !codigo.trim() ? '' : !achado ? `O cupom "${codigo.trim().toUpperCase()}" não existe.` : cupomVale(achado, subtotal) ? `Cupom aplicado: ${achado.descricao}.` : `Este cupom vale a partir de ${emReais(achado.minimo)}.`;
      renderizar('aplicar');
    };
    const formulario = criar('form', { classe: 'cupom__codigo' }, campo, criar('button', { type: 'submit', classe: 'botao botao--ceramica botao--menor', 'data-foco': 'aplicar' }, 'Aplicar'));
    formulario.addEventListener('submit', (evento) => { evento.preventDefault(); aplicar(campo.value); });
    const dicas = criar('p', { classe: 'cupom__dicas' }, 'Teste ', ...CUPONS.flatMap((c, i) => {
      const b = criar('button', { type: 'button' }, c.codigo);
      b.addEventListener('click', () => aplicar(c.codigo));
      return [i ? (i === CUPONS.length - 1 ? ' ou ' : ', ') : '', b];
    }), '.');

    const exato = (subtotal / 100).toFixed(2);
    const nota = criar('div', { classe: 'cupom__nota' },
      criar('p', { classe: 'para-contrata' }, 'A loja soma em centavos inteiros. Assim a conta nunca erra por um centavo.'),
      criar('p', { classe: 'para-programa' }, String(flutuante) === String(Number(exato))
        ? `Em centavos inteiros: ${subtotal}. Em ponto flutuante esta soma bate por sorte (${flutuante}). Adicione mais itens.`
        : `Em centavos inteiros: ${subtotal}. Em ponto flutuante daria ${flutuante}.`));

    const focoAnterior = focar || document.activeElement?.dataset?.foco;
    papel.replaceChildren(
      criar('p', { classe: 'cupom__cabeca' }, 'Loja Coruja'), criar('p', { classe: 'cupom__sub' }, 'Demonstração, sem valor fiscal'), visor,
      itens.length ? lista : criar('p', { classe: 'cupom__vazio' }, 'Cupom vazio. Toque em uma etiqueta para começar.'),
      somas, barra, formulario, criar('p', { classe: 'cupom__aviso', role: 'status' }, aviso), dicas, nota);
    if (focoAnterior) papel.querySelector(`[data-foco="${focoAnterior}"]`)?.focus({ preventScroll: true });
    recente = null;
  }

  renderizar();
})();

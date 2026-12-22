/*
  Regras da Loja Coruja: mesmos produtos, cupons, frete e arredondamento.
  Origem: github.com/GabrielCoruja/shopping_cart (src/data/products.ts e src/utils/pricing.ts).
  Todos os valores em centavos.
*/
(function (exportar) {
  'use strict';

  const PRODUTOS = [
    [1, 'Fone de ouvido', 20989, 5], [2, 'Vinho do Porto', 15700, 5], [3, 'Copo Lagoinha', 3445, 10],
    [4, 'Teclado mecânico', 34990, 3], [5, 'Café especial', 4990, 8], [6, 'Bola de futebol', 12990, 4],
    [7, 'Mochila urbana', 18990, 6], [8, 'Panela de ferro', 21900, 2], [9, 'Tênis de corrida', 39990, 3],
    [10, 'Óculos de sol', 15990, 5], [11, 'Controle de videogame', 29990, 4], [12, 'Garrafa térmica', 8990, 7],
  ].map(([id, nome, centavos, estoque]) => ({ id, nome, centavos, estoque }));

  const FRETE = 1990;
  const FRETE_GRATIS_A_PARTIR = 19900;
  const CUPONS = [
    { codigo: 'CORUJA10', descricao: '10% de desconto', tipo: 'percentual', valor: 10 },
    { codigo: 'BEMVINDO20', descricao: 'R$ 20 a partir de R$ 100', tipo: 'fixo', valor: 2000, minimo: 10000 },
    { codigo: 'FRETEGRATIS', descricao: 'frete grátis', tipo: 'frete' },
  ];

  const acharCupom = (codigo) => CUPONS.find((c) => c.codigo === codigo.trim().toUpperCase());
  const cupomVale = (cupom, subtotal) => subtotal >= (cupom.minimo ?? 0);

  function calcular(subtotal, cupom) {
    if (subtotal === 0) return { subtotal: 0, desconto: 0, frete: 0, total: 0 };
    const ativo = cupom && cupomVale(cupom, subtotal) ? cupom : undefined;
    let desconto = 0;
    if (ativo?.tipo === 'percentual') desconto = Math.round((subtotal * ativo.valor) / 100);
    if (ativo?.tipo === 'fixo') desconto = Math.min(ativo.valor, subtotal);
    const gratis = subtotal >= FRETE_GRATIS_A_PARTIR || ativo?.tipo === 'frete';
    const frete = gratis ? 0 : FRETE;
    return { subtotal, desconto, frete, total: subtotal - desconto + frete };
  }

  exportar.loja = { PRODUTOS, FRETE, FRETE_GRATIS_A_PARTIR, CUPONS, acharCupom, cupomVale, calcular };
})(typeof module !== 'undefined' ? module.exports : (window.Regras = window.Regras || {}));

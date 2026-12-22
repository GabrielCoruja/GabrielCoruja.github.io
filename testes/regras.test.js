// Testes das regras que as demonstrações da página usam.
// Rodar na raiz do repositório: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const { springmarket } = require('../assets/js/regras/springmarket.js');
const { locadora } = require('../assets/js/regras/locadora.js');
const { eventos } = require('../assets/js/regras/eventos.js');
const { loja } = require('../assets/js/regras/loja.js');

test('SpringMarket: cada rota responde conforme a tabela de acesso do README', () => {
  const esperado = {
    //                 sem login, USER, MANAGER, ADMIN
    'criar-usuario': [201, 201, 201, 201],
    login: [200, 200, 200, 200],
    'listar-usuarios': [403, 403, 403, 200],
    'ver-usuario': [403, 403, 403, 200],
    'listar-produtos': [403, 403, 200, 200],
    'ver-produto': [403, 403, 200, 200],
    'criar-produto': [403, 403, 201, 201],
    'alterar-produto': [403, 403, 200, 200],
    'excluir-produto': [403, 403, 404, 404],
    'listar-vendas': [403, 403, 200, 200],
    'ver-venda': [403, 403, 200, 200],
    'criar-venda': [403, 403, 200, 200],
  };
  assert.deepEqual(springmarket.ROTAS.map((r) => r.id).sort(), Object.keys(esperado).sort());
  const api = springmarket.criarApi();
  Object.entries(esperado).forEach(([id, codigos]) => {
    assert.deepEqual(springmarket.PERFIS.map((p) => api.prever(id, p)), codigos, id);
  });
});

test('SpringMarket: prever não altera os dados', () => {
  const api = springmarket.criarApi();
  api.prever('criar-produto', 'ADMIN');
  assert.equal(api.chamar('listar-produtos', 'ADMIN').resposta.length, 2);
});

test('SpringMarket: cadastro público nunca vira ADMIN e não aceita nome repetido', () => {
  const api = springmarket.criarApi();
  const novo = api.chamar('criar-usuario', 'anonimo');
  assert.equal(novo.corpo.role, 'ADMIN');
  assert.equal(novo.resposta.role, 'USER');
  assert.equal(api.chamar('criar-usuario', 'anonimo').status, 409);
  assert.equal(api.chamar('criar-usuario', 'ADMIN').resposta.role, 'MANAGER');
});

test('SpringMarket: produto criado aparece na lista, pode ser excluído e depois dá 404', () => {
  const api = springmarket.criarApi();
  assert.equal(api.chamar('criar-produto', 'MANAGER').resposta.id, 3);
  assert.equal(api.chamar('listar-produtos', 'MANAGER').resposta.length, 3);
  assert.equal(api.chamar('excluir-produto', 'MANAGER').status, 204);
  assert.equal(api.chamar('excluir-produto', 'MANAGER').status, 404);
});

test('Locadora: um carro por motorista e um motorista por carro', () => {
  const l = locadora.criarLocadora();
  const emUso = { status: 400, resposta: { message: 'Car or Driver already in use' } };
  assert.deepEqual(l.alugar(1, 'MNO-7890'), emUso); // Lucas já está com o Monza
  assert.deepEqual(l.alugar(3, 'DEF-5678'), emUso); // o Opala já está com João
  assert.equal(l.alugar(3, 'MNO-7890').status, 201);
  assert.deepEqual(l.alugar(4, 'MNO-7890'), emUso);
  assert.equal(l.devolver(3).status, 200);
  assert.deepEqual(l.devolver(3), { status: 404, resposta: { message: 'Driver not found' } });
  assert.equal(l.alugar(4, 'MNO-7890').status, 201);
});

test('Eventos: valida nome, data, local e categoria com as mensagens da API', () => {
  const agora = new Date(2026, 11, 22, 9, 0);
  assert.deepEqual(eventos.validar({ name: ' ', eventDate: new Date(2020, 0, 1), location: '', categoryIds: [] }, agora), {
    name: 'Name is Required', eventDate: 'Event date must be in the future', location: 'Location is required', categoryIds: 'At least one category must be provided',
  });
  assert.deepEqual(eventos.validar({ name: 'Oi', eventDate: new Date(2027, 0, 1), location: 'Praça', categoryIds: [1] }, agora), { name: 'Name must have at least 3 characters' });
});

test('Eventos: filtra por categoria e publica o que passa na validação', () => {
  const agenda = eventos.criarAgenda(new Date(2026, 11, 22));
  assert.equal(agenda.listar().length, 6);
  assert.deepEqual(agenda.porCategoria(3).map((e) => e.name), ['Show de Jazz', 'Espetáculo de Ballet']);
  const r = agenda.criar({ name: 'Festival de Choro', eventDate: new Date(2027, 0, 5), location: 'Praça', categoryIds: [1] }, new Date(2026, 11, 22));
  assert.equal(r.status, 201);
  assert.equal(agenda.porCategoria(1).length, 3);
});

test('Loja: frete, cupons e total em centavos', () => {
  const [dez, vinte, gratis] = ['coruja10 ', 'BEMVINDO20', 'fretegratis'].map(loja.acharCupom);
  assert.deepEqual(loja.calcular(0), { subtotal: 0, desconto: 0, frete: 0, total: 0 });
  assert.deepEqual(loja.calcular(10000), { subtotal: 10000, desconto: 0, frete: 1990, total: 11990 });
  assert.equal(loja.calcular(19900).frete, 0);
  assert.deepEqual(loja.calcular(3445, dez), { subtotal: 3445, desconto: 345, frete: 1990, total: 5090 });
  assert.equal(loja.calcular(9999, vinte).desconto, 0);
  assert.equal(loja.calcular(10000, vinte).desconto, 2000);
  assert.equal(loja.calcular(1000, gratis).frete, 0);
  assert.equal(loja.acharCupom('NADA'), undefined);
});

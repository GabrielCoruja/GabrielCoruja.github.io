/* O juiz do desafio: reconhece quando a regra segurou e quando a pessoa conseguiu furar. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBroker } from '../demo/broker.js';
import { isDare, prepareDare } from '../demo/dare.js';
import { createWitness } from '../demo/witness.js';
import rental from '../demo/rental.js';
import workshop from '../demo/workshop.js';
import store from '../demo/store.js';
import meets from '../demo/meets.js';
import { DARES } from '../ui/dares.js';

const CUSTOMER = { name: 'Bia Rocha', email: 'bia@email.com', cep: '30110-000', address: 'Rua A, 10', city: 'Belo Horizonte', payment: 'pix' };

/** Uma garagem no ponto de partida do desafio, com o juiz de um sistema assistindo. */
function arena(system) {
  let now = Date.UTC(2026, 11, 22, 15);
  const broker = createBroker({ rental, workshop, store, meets }, { storage: null, shared: false, travel: 1000, clock: () => now, prepare: prepareDare });
  const { request, witness } = createWitness(broker.request);
  const said = [];
  DARES[system].watch({ ...broker, request, witness }, (news) => said.push(news));
  const call = (path, body, headers = {}, method = 'POST', target = system) => request(target, path, { method, headers, body: body && JSON.stringify(body) });
  const settle = async (seconds = 12) => { for (let i = 0; i < seconds * 4; i += 1) { now += 250; await broker.pump(); } };
  return { broker, call, settle, said, last: () => said.at(-1) };
}
const engine = { items: [{ sku: 'MOT-120', quantity: 1 }], customer: CUSTOMER };

test('só entra no desafio com "?desafio" no endereço', () => {
  assert.equal(isDare('?desafio'), true);
  assert.equal(isDare('?outra=1&desafio='), true);
  assert.equal(isDare(''), false);
});

test('ponto de partida: um motor, a Maria com um carro e a arrancada lotada', () => {
  const { broker } = arena('store');
  const state = broker.snapshot();
  assert.equal(state.store.products.find(({ sku }) => sku === 'MOT-120').available, 1);
  assert.equal(state.rental.rentals.filter(({ driverId, endDate }) => driverId === 3 && !endDate).length, 1);
  const full = state.meets.events.find(({ name }) => name === 'Arrancada silenciosa');
  assert.equal(full.registrations, full.capacity);
});

test('Loja: um clique só ainda não decide, vários pedidos vendem um motor', async () => {
  const { call, settle, last } = arena('store');
  await call('/orders', engine);
  await settle();
  assert.deepEqual([last().tries, last().held], [1, undefined]);
  for (let i = 0; i < 14; i += 1) await call('/orders', engine);
  assert.equal(last().held, undefined, 'enquanto há pedido esperando, ninguém ganhou');
  await settle(20);
  assert.deepEqual({ tries: 15, held: true, note: '15 pedidos, 1 motor vendido' }, last());
});

test('Loja: conta certo mesmo depois que os pedidos antigos saem da lista', async () => {
  const { call, settle, last } = arena('store');
  for (let i = 0; i < 40; i += 1) await call('/orders', engine);
  await settle(30);
  assert.deepEqual([last().tries, last().held, last().note], [40, true, '40 pedidos, 1 motor vendido']);
});

test('Oficina: o crachá do aprendiz não repõe, e o da chefe não conta', async () => {
  const { call, last } = arena('workshop');
  await call('/parts/2/restock', { quantity: 5 }, { Authorization: 'Bearer demo.ana' });
  assert.equal(last().held, undefined);
  assert.match(last().hint, /Beto/);
  await call('/parts/2/restock', { quantity: 5 }, { Authorization: 'Bearer demo.beto' });
  assert.equal(last().held, true);
});

test('Locadora: quem já está com um carro não leva outro', async () => {
  const { call, last } = arena('rental');
  await call('/rentals', { licensePlateId: 'MNO-7890', driverId: 3 });
  assert.deepEqual([last().held, last().note], [true, 'Maria continuou com um carro só']);
});

test('Locadora: entregar um carro para quem está a pé ainda não é o desafio', async () => {
  const { call, last } = arena('rental');
  await call('/rentals', { licensePlateId: 'MNO-7890', driverId: 5 });
  assert.equal(last().held, undefined);
  assert.match(last().hint, /Pedro/);
  await call('/rentals', { licensePlateId: 'PQR-1234', driverId: 5 });
  assert.equal(last().held, true);
});

test('Encontros: lotado é lotado', async () => {
  const { call, last } = arena('meets');
  await call('/events/3/registrations', { attendeeName: 'Bia Rocha', email: 'bia@email.com', needsCar: false });
  assert.deepEqual([last().held, last().note], [true, '24 vagas, 24 inscritos']);
  await call('/events/1/registrations', { attendeeName: 'Bia Rocha', email: 'bia@email.com', needsCar: false });
  assert.match(last().hint, /Arrancada silenciosa/);
});

test('Central: o pedido feito com a Oficina desligada chega quando ela volta', async () => {
  const { broker, call, settle, last } = arena('central');
  await broker.setPower('workshop', false);
  assert.match(last().hint, /venda uma peça/i);
  await call('/orders', { items: [{ sku: 'KEY-OWL', quantity: 1 }], customer: CUSTOMER }, {}, 'POST', 'store');
  await settle();
  assert.match(last().hint, /ligue a oficina/i);
  assert.equal(last().held, undefined);
  await broker.setPower('workshop', true);
  await settle();
  assert.deepEqual([last().held, last().note], [true, 'O pedido esperou na fila e foi entregue']);
});

test('Central: vender e desligar no meio do caminho também vale', async () => {
  const { broker, call, settle, last } = arena('central');
  await call('/orders', { items: [{ sku: 'KEY-OWL', quantity: 1 }], customer: CUSTOMER }, {}, 'POST', 'store');
  await call('/orders', { items: [{ sku: 'CLN-FLD', quantity: 1 }], customer: CUSTOMER }, {}, 'POST', 'store');
  await broker.setPower('workshop', false);
  await settle();
  await broker.setPower('workshop', true);
  await settle();
  assert.deepEqual([last().held, last().note], [true, '2 pedidos esperaram na fila e foram entregues']);
});

test('se a regra cair de verdade, o juiz dá o ponto para a pessoa', () => {
  const judge = (system, garage) => { const said = []; let wake; DARES[system].watch({ ...garage, subscribe: (listener) => { wake = listener; }, witness: (listener) => { garage.ask = listener; } }, (news) => said.push(news)); return { said, wake: () => wake(), garage }; };
  const sold = (id) => ({ id, status: 'CONFIRMED', items: [{ sku: 'MOT-120', quantity: 1 }] });
  const shop = judge('store', { snapshot: () => ({ store: { orders: [sold('a'), sold('b')] } }) });
  shop.wake();
  assert.deepEqual(shop.said.at(-1), { tries: 2, held: false, note: '2 pedidos, 2 motores vendidos' });

  const drawer = judge('workshop', { snapshot: () => ({}) });
  drawer.garage.ask({ system: 'workshop', method: 'POST', path: '/parts/2/restock', status: 200, headers: { Authorization: 'Bearer demo.beto' } });
  assert.equal(drawer.said.at(-1).held, false);
});

test('todo desafio tem texto para a faixa, para a explicação e o endereço da regra', () => {
  assert.deepEqual(Object.keys(DARES), ['store', 'workshop', 'rental', 'meets', 'central']);
  for (const { key, title, hint, why, code, source } of Object.values(DARES)) {
    assert.ok([key, title, hint, why, code].every((text) => typeof text === 'string' && text.length > 3));
    assert.match(source, /^https:\/\/github\.com\/GabrielCoruja\/[\w.-]+\/blob\/main\/[\w/.-]+\.(java|ts|mjs)$/);
  }
});

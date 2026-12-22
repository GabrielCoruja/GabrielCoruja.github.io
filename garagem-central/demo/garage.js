/*
  Garagem Coruja, modo demonstração.

  Os quatro back-ends e a fila rodam no navegador de quem visita, com as mesmas rotas e mensagens
  dos serviços de verdade. Os fronts carregam este módulo quando não existe um endereço de API:

    const { request, subscribe } = await import('https://gabrielcoruja.github.io/garagem-central/demo/garage.js');
    const response = await request('store', '/products');
*/
import { createBroker, SYSTEMS } from './broker.js';
import { isDare, prepareDare } from './dare.js';
import { createWitness } from './witness.js';
import rental from './rental.js';
import workshop from './workshop.js';
import store from './store.js';
import meets from './meets.js';

const services = { rental, workshop, store, meets };
const broker = createBroker(services, isDare() ? { storage: null, shared: false, prepare: prepareDare } : {});
const watched = createWitness(broker.request);
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/** Mesma assinatura do fetch, com o nome do sistema na frente. A espera imita a rede. */
export async function request(system, path, options) {
  await wait(70 + Math.random() * 110);
  return watched.request(system, path, options);
}

/** Avisa quando algo mudou, nesta aba ou em outra. Devolve a função que cancela o aviso. */
export const subscribe = broker.subscribe;
/** Avisa a resposta de cada pedido feito nesta aba. O juiz do desafio usa isto. */
export const witness = watched.witness;
export const snapshot = broker.snapshot;
export const setPower = broker.setPower;
export const retryDead = broker.retryDead;
export const dropDead = broker.dropDead;
export const reset = broker.reset;

/** Publica um pedido sem itens, que a Oficina não consegue ler, para mostrar a fila de erros. */
export const sendBrokenMessage = () => broker.publishAs('store', 'order.created', { orderId: 'pedido-estragado' });

export const consumers = Object.fromEntries(SYSTEMS.map((name) => [name, Object.keys(services[name].consumes)]));

(function beat() {
  broker.pump().catch((error) => console.error(error)).finally(() => setTimeout(beat, 160));
})();

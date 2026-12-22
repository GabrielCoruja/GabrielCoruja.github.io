/*
  O desafio do portfólio. Com "?desafio" no endereço, a garagem recomeça do zero, só na memória desta página,
  em um ponto bom para tentar furar uma regra. A demonstração de sempre, guardada no navegador, fica como estava.
*/
export const isDare = (search = globalThis.location?.search ?? '') => new URLSearchParams(search).has('desafio');

export const DARED_DRIVER = 3; // Maria Silva
export const DARED_CAR = 'YZA-3456'; // Maverick
export const FULL_MEET = 'Arrancada silenciosa';

/** A Maria já saiu com um carro e a arrancada está lotada. O motor da Loja já começa com uma unidade só. */
export function prepareDare(state) {
  const { rental, meets } = state;
  rental.nextRental += 1;
  rental.rentals.push({ id: rental.nextRental, licensePlateId: DARED_CAR, driverId: DARED_DRIVER, startDate: new Date(state.createdAt - 2 * 3_600_000).toISOString(), endDate: null, distanceKm: null, description: 'job' });
  const full = meets.events.find(({ name }) => name === FULL_MEET);
  full.registrations = full.capacity;
}

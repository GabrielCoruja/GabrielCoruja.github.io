/*
  Onde fica o código de cada sistema no GitHub.
  Os quatro repositórios já existiam antes da garagem e guardam os nomes de antes. A central mora no repositório do portfólio.
*/
const GITHUB = 'https://github.com/GabrielCoruja/';
const REPOSITORIES = { rental: 'drive-rental-control', workshop: 'java-spring-ecommerce-api', store: 'shopping_cart', meets: 'cultural-events' };
const HOME = 'GabrielCoruja.github.io';

/** A página do sistema no GitHub. Sem nome conhecido, a da central. */
export const repository = (name) => `${GITHUB}${REPOSITORIES[name] ?? `${HOME}/tree/main/garagem-central`}`;

/** Um arquivo do sistema no GitHub. */
export const sourceFile = (name, path) => `${GITHUB}${REPOSITORIES[name] ? `${REPOSITORIES[name]}/blob/main/` : `${HOME}/blob/main/garagem-central/`}${path}`;

#!/bin/sh
# Monta a tela de cada sistema e copia para cá, de onde o GitHub Pages publica.
# Uso, com os quatro repositórios clonados ao lado deste: ferramentas/copiar-telas.sh
set -e
cd "$(dirname "$0")/.."

copiar() { # pasta publicada, repositório
  (cd "../$2/frontend" && npm ci --silent && npm run build)
  rm -rf "$1"
  cp -r "../$2/frontend/dist" "$1"
  echo "$1: pronta"
}

copiar garagem-loja shopping_cart
copiar garagem-oficina java-spring-ecommerce-api
copiar garagem-locadora drive-rental-control
copiar garagem-encontros cultural-events

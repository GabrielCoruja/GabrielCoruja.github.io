#!/bin/sh
# Monta a tela de cada sistema e copia para cá, de onde o GitHub Pages publica.
# Uso, com os quatro repositórios clonados ao lado deste: ferramentas/copiar-telas.sh
set -e
cd "$(dirname "$0")/.."

for tela in garagem-loja garagem-oficina garagem-locadora garagem-encontros; do
  (cd "../$tela/frontend" && npm ci --silent && npm run build)
  rm -rf "$tela"
  cp -r "../$tela/frontend/dist" "$tela"
  echo "$tela: pronta"
done

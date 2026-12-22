#!/usr/bin/env bash
# Obtém a imagem PostGIS antes de arrancar serviços ou testes, com novas tentativas e duas fontes.
#
# Porquê: um pedido isolado falha de vez em quando na integração contínua (limite do Docker Hub para pedidos anónimos,
# indisponibilidade momentânea do espelho do Google). O Compose e o Testcontainers não tentam outra fonte.
# A imagem é pedida pelo digest, por isso é a mesma venha de onde vier; no fim fica com as etiquetas locais que o
# docker-compose.dev.yml, os testes de integração e a CI usam, e nenhum deles precisa de a voltar a pedir.
#
# Variáveis: POSTGIS_PULL_ROUNDS (voltas às fontes, por omissão 5), POSTGIS_PULL_DELAY (segundos antes da segunda
# volta, por omissão 5; duplica em cada volta).
# Código de saída: 0 se a imagem ficar disponível; 1 caso contrário.

set -euo pipefail

TAG="16-3.7"
# Digest do índice postgis/postgis:16-3.7, igual no Docker Hub e em mirror.gcr.io (verificado em 2026-12-22).
DIGEST="sha256:7c8b8ae51a120441fc62a8ff5a3109dd9d8f5f118394092b43d35615bc42bfbf"
REPOSITORIES=("mirror.gcr.io/postgis/postgis" "postgis/postgis")

rounds="${POSTGIS_PULL_ROUNDS:-5}"
delay="${POSTGIS_PULL_DELAY:-5}"

for ((round = 1; round <= rounds; round++)); do
  for repository in "${REPOSITORIES[@]}"; do
    echo "A obter $repository@$DIGEST (volta $round de $rounds)"
    # A imagem só existe para linux/amd64 (ver README.md).
    if timeout 180 docker pull --quiet --platform linux/amd64 "$repository@$DIGEST"; then
      for name in "${REPOSITORIES[@]}"; do
        docker tag "$repository@$DIGEST" "$name:$TAG"
      done
      echo "Imagem PostGIS disponível (origem: $repository)."
      exit 0
    fi
  done
  if ((round < rounds)); then
    echo "Nenhuma fonte respondeu; nova tentativa dentro de $delay s." >&2
    sleep "$delay"
    delay=$((delay * 2))
  fi
done

echo "Não foi possível obter a imagem PostGIS de nenhuma fonte." >&2
exit 1

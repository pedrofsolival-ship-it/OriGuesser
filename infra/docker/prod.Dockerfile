# syntax=docker/dockerfile:1
# Imagens de produção (DEP-01): `api` (Node.js) e `web` (Caddy, com o site e o proxy para a API).
# Construção: ver infra/deploy/docker-compose.yml. Imagens de base fixadas por digest (verificado em 2026-12-22).

ARG NODE_IMAGE=node:26-bookworm-slim@sha256:91800df00693b328158b9ed5ed77eb28d63afdba500fed37789eed57dc17e214
ARG CADDY_IMAGE=caddy:2.11-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0

FROM ${NODE_IMAGE} AS build
RUN npm install --global pnpm@10.28.0
WORKDIR /app
# Primeiro só os manifestos: as dependências ficam em cache enquanto não mudarem.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
COPY packages/theme/package.json packages/theme/
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm --filter @origuesser/api --filter @origuesser/web build \
  && node infra/docker/csp.mjs apps/web/dist/index.html > /csp.caddy \
  && pnpm --filter @origuesser/api deploy --prod --legacy /deploy

FROM ${NODE_IMAGE} AS api
ENV NODE_ENV=production
# A mesma estrutura do repositório: os comandos encontram as migrações e a demonstração por caminhos relativos.
WORKDIR /app/apps/api
COPY --from=build /deploy/node_modules node_modules
COPY --from=build /deploy/package.json package.json
COPY --from=build /app/apps/api/dist dist
COPY --from=build /app/infra/db/migrations /app/infra/db/migrations
COPY --from=build /app/apps/web/public/demo /app/apps/web/public/demo
# O volume com as imagens herda este dono na primeira utilização.
RUN mkdir /data && chown node:node /data
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=5s --start-period=20s --retries=6 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "--enable-source-maps", "dist/server.js"]

FROM ${CADDY_IMAGE} AS web
COPY infra/docker/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /csp.caddy /etc/caddy/csp.caddy
COPY --from=build /app/apps/web/dist /srv
HEALTHCHECK --interval=10s --timeout=5s --start-period=10s --retries=6 \
  CMD ["wget", "--quiet", "--spider", "http://127.0.0.1:8081/"]

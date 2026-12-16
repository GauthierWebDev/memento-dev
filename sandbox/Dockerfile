# Construit depuis la racine du dépôt (le lockfile pnpm est commun au site et à la sandbox) :
#   docker build -f sandbox/Dockerfile .
FROM node:24-alpine AS build
WORKDIR /repository
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY sandbox ./sandbox
# Seule la sandbox et ses dépendances de production partent dans l'image.
RUN pnpm install --frozen-lockfile --filter memento-sandbox \
	&& pnpm --filter memento-sandbox deploy --prod --legacy /application

FROM node:24-alpine
LABEL org.opencontainers.image.source="https://github.com/GauthierWebDev/memento-dev" \
	org.opencontainers.image.description="Sandbox SQL de Memento Dev (PostgreSQL et MariaDB)"
WORKDIR /application
ENV NODE_ENV=production
COPY --from=build /application/package.json ./
COPY --from=build /application/node_modules ./node_modules
COPY --from=build /application/src ./src
COPY --from=build /application/public ./public
COPY --from=build /application/seeds ./seeds
USER node
EXPOSE 3100
CMD ["node", "src/main.ts"]

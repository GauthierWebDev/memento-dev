# Memento Dev — production image: Node.js 24 serving the pre-rendered pages, the
# assets and the SSR application (Vike + Hono).

FROM node:24-alpine AS base
WORKDIR /app
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Build with every dependency (Vite, Tailwind, Shiki, sharp…).
FROM base AS build
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

# Runtime dependencies only.
FROM base AS runtime-dependencies
RUN pnpm install --frozen-lockfile --prod

FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000
COPY --from=runtime-dependencies /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://localhost:3000/robots.txt').then((response) => process.exit(response.ok ? 0 : 1), () => process.exit(1))"
CMD ["node", "dist/server/index.mjs"]

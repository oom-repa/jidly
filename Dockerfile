# Záložní cesta mimo Vercel (např. Cloud Run). Při startu proběhnou migrace a založí se ukázkový účet.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
COPY --from=build /app/migrations ./migrations
COPY --from=build /app/scripts ./scripts
COPY --from=build /app/lib/demo-account.ts /app/lib/demo-account-public.ts ./lib/
CMD ["sh", "-c", "node scripts/migrate.mjs && node scripts/demo-account.mjs && node server.js"]

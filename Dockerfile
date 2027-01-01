ARG NODE_IMAGE=node:24-bookworm-slim
FROM ${NODE_IMAGE} AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY index.html tsconfig.json vite.config.ts ./
COPY docs/CONTRACT.ts ./docs/CONTRACT.ts
COPY src ./src
COPY public ./public
COPY server ./server
COPY migrations ./migrations
COPY data/catalog.json ./data/catalog.json
RUN npm run setup

FROM ${NODE_IMAGE} AS release
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4173
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY --from=build /app/server/index.mjs /app/server/api.mjs /app/server/database.mjs /app/server/source-health.mjs ./server/
COPY --from=build /app/var/roadledger.sqlite ./var/roadledger.sqlite
USER node
EXPOSE 4173
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health',{signal:AbortSignal.timeout(4000)}).then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "--experimental-sqlite", "server/index.mjs"]

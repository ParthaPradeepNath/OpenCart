FROM oven/bun:1.2.23-alpine AS base

WORKDIR /app

COPY package.json bun.lock ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
COPY shared/package.json shared/
RUN bun install --frozen-lockfile --production --filter '@opencart/api'

COPY tsconfig.base.json ./
COPY shared/src shared/src
COPY backend/src backend/src
COPY backend/db backend/db
COPY backend/drizzle.config.ts backend/
COPY backend/tsconfig.json backend/

RUN addgroup -S app && adduser -S -G app -h /home/app app \
  && chown -R app:app /app
USER app

WORKDIR /app/backend
ENV NODE_ENV=production
EXPOSE 4000

CMD ["sh", "-c", "bun src/migrate.ts && bun src/index.ts"]

FROM oven/bun:1.2.23-alpine AS build

WORKDIR /app

COPY package.json bun.lock ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
COPY shared/package.json shared/
RUN bun install --frozen-lockfile

COPY tsconfig.base.json ./
COPY shared/src shared/src
COPY frontend frontend
RUN bun run --filter @opencart/frontend build

FROM nginx:1.27-alpine

COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html

EXPOSE 80

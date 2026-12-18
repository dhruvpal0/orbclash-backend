# Multi-stage production Dockerfile for @orbclash/backend + @orbclash/shared
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY backend/package.json backend/
COPY frontend/package.json frontend/
COPY website/package.json website/
COPY admin/package.json admin/

RUN npm ci --workspace=@orbclash/shared --workspace=@orbclash/backend --include-workspace-root=false --ignore-scripts || npm install

COPY shared ./shared
COPY backend ./backend

RUN npm run build --workspace=@orbclash/shared
RUN npm run db:generate --workspace=@orbclash/backend
RUN npm run build --workspace=@orbclash/backend

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/shared/package.json ./shared/
COPY --from=builder /app/shared/dist ./shared/dist
COPY --from=builder /app/backend/package.json ./backend/
COPY --from=builder /app/backend/dist ./backend/dist
COPY --from=builder /app/backend/prisma ./backend/prisma

EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT:-4000}/api/health || exit 1

CMD ["node", "backend/dist/index.js"]

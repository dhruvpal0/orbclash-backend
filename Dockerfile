# Standalone & Render-ready Dockerfile for @orbclash/backend (works directly from backend/ root!)
FROM node:22-alpine AS builder
WORKDIR /app
RUN apk add --no-cache openssl

COPY package.json ./
RUN node -e "const fs=require('fs'),p=JSON.parse(fs.readFileSync('package.json','utf8')); if(p.dependencies) delete p.dependencies['@orbclash/shared']; fs.writeFileSync('package.json', JSON.stringify(p,null,2));"
RUN npm install --no-audit --no-fund

COPY vendor/shared ./vendor/shared
RUN cd vendor/shared && /app/node_modules/.bin/tsc && mkdir -p /app/node_modules/@orbclash/shared && cp package.json /app/node_modules/@orbclash/shared/ && cp -r dist /app/node_modules/@orbclash/shared/

COPY prisma ./prisma
COPY tsconfig.json ./
COPY src ./src

RUN npx prisma generate
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
RUN apk add --no-cache openssl
ENV NODE_ENV=production

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma

EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT:-4000}/api/health || exit 1

CMD ["node", "dist/index.js"]

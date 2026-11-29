FROM node:18-alpine AS base
WORKDIR /app

# ─── Dependencies ─────────────────────────────────────────────────────────
FROM base AS deps
COPY package*.json ./
COPY prisma ./prisma/
RUN npm ci --only=production
RUN npx prisma generate

# ─── Final Image ──────────────────────────────────────────────────────────
FROM base AS runner
ENV NODE_ENV=production

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/prisma ./prisma
COPY . .

EXPOSE 3000

# Push schema + seed + start (seed is idempotent — safe to run every time)
CMD ["sh", "-c", "npx prisma db push && node prisma/seed.js && node src/app.js"]

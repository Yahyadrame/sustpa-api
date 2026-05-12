# ─────────────────────────────────────────
# Étape 1 : Builder
# ─────────────────────────────────────────
FROM node:20.19.1-alpine3.21 AS builder

WORKDIR /app

# Copier uniquement les fichiers nécessaires aux dépendances
COPY package*.json ./

# Installation propre et reproductible
RUN npm ci

# Audit de sécurité (ne bloque pas le build)
RUN npm audit --omit=dev || true

# Copier le reste du projet
COPY . .

# Build de l'application NestJS
RUN npm run build

# Installer uniquement les dépendances de production
RUN npm ci --omit=dev


# ─────────────────────────────────────────
# Étape 2 : Production
# ─────────────────────────────────────────
FROM gcr.io/distroless/nodejs20-debian12

WORKDIR /app

# Copier seulement ce qui est nécessaire
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./package.json

ENV NODE_ENV=production
ENV PORT=3002

EXPOSE 3002

# distroless utilise node comme entrypoint
CMD ["dist/src/main.js"]
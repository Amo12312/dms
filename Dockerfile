# ─── Multi-Stage Dockerfile for DMS ──────────────────
FROM node:20-alpine AS frontend-builder

WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

# ─── Production Server ──────────────────────────────────
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5000

# Install production backend dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy backend source
COPY src/ ./src/
COPY server.js .
COPY uploads/ ./uploads/

# Copy built frontend assets to serve or distribute
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

EXPOSE 5000

CMD ["node", "server.js"]


# ---------- Build stage ----------
FROM node:22-slim AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ---------- Runtime stage (distroless, non-root) ----------
FROM gcr.io/distroless/nodejs22:latest AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/dist ./dist
USER nonroot
EXPOSE 8080
CMD ["dist/server.js"]
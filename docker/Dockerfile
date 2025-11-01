# Stage 1: Builder
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .

# Stage 2: Production
FROM node:18-alpine
ENV NODE_ENV=production
WORKDIR /app
RUN apk add --no-cache curl
COPY --from=builder /app/package*.json ./
RUN npm ci --only=production && \
    npm cache clean --force
COPY --from=builder /app/src ./src
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s \
  CMD curl -f http://localhost:3000/health || exit 1
CMD ["node", "src/index.js"]

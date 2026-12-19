# syntax=docker/dockerfile:1.7
# The report agent as a service (src/server.ts).
FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-fund --no-audit
COPY src ./src
USER node
EXPOSE 8090
HEALTHCHECK --interval=10s --timeout=3s --start-period=15s --retries=5 \
  CMD wget -qO- http://127.0.0.1:8090/health >/dev/null || exit 1
CMD ["npx", "tsx", "src/server.ts"]

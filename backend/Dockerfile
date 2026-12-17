# ---- Build stage ----
FROM node:24-alpine AS build
WORKDIR /app
COPY --chmod=0644 package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ---- Runtime stage ----
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --chmod=0644 package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
# SQLite database lives on a volume so scores/messages survive restarts.
RUN mkdir -p /data && chown node:node /data
USER node
ENV PORT=4000
ENV DB_PATH=/data/arcade.db
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 4000) + '/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["node", "dist/index.js"]

# ---- Build stage ----
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ---- Runtime stage ----
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
# SQLite database lives on a volume so scores/messages survive restarts.
RUN mkdir -p /data && chown node:node /data
USER node
ENV PORT=4000
ENV DB_PATH=/data/arcade.db
EXPOSE 4000
CMD ["node", "dist/index.js"]

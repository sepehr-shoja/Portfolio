# syntax=docker/dockerfile:1

# ---- 1) build the frontend (site + admin SPA) -------------------------------
FROM node:22-alpine AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY vite.config.js ./
COPY app ./app
RUN npm run build

# ---- 2) web: nginx serves static assets, proxies pages/API to the backend ---
FROM nginx:1.27-alpine AS web
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY proxy_params /etc/nginx/proxy_params
COPY --from=build /src/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1/healthz || exit 1

# ---- 3) backend microservice (API + admin auth + SSR) -----------------------
FROM node:22-alpine AS backend
ENV NODE_ENV=production DATA_DIR=/data BACKEND_PORT=4000 MANIFEST_PATH=/app/dist/.vite/manifest.json
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY backend/src ./src
# the backend only needs the Vite manifest (hashed asset names) from the frontend build
COPY --from=build /src/dist/.vite/manifest.json /app/dist/.vite/manifest.json
RUN mkdir -p /data && chown -R node:node /data
USER node
VOLUME /data
EXPOSE 4000
HEALTHCHECK --interval=15s --timeout=3s --start-period=5s CMD wget -qO- http://127.0.0.1:4000/healthz || exit 1
CMD ["node", "src/server.js"]

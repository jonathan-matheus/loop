# Loop: everything runs in containers, nothing is installed on the host.

# ---- dev: Next.js dev server (code comes from a bind mount) ----
FROM node:22-alpine AS dev
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# the node_modules volume inherits this owner (uid 1000)
RUN mkdir -p /app/node_modules && chown node:node /app/node_modules
USER node
EXPOSE 3000
CMD ["npm", "run", "dev", "--", "-H", "0.0.0.0"]

# ---- build: static export into /app/out ----
FROM node:22-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---- prod: serve the static site the way it runs in production ----
FROM nginx:1.27-alpine AS prod
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/out /usr/share/nginx/html
EXPOSE 8080

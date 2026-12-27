# Loop: everything runs in containers, nothing is installed on the host.

# ---- dev: Next.js dev server (code comes from a bind mount) ----
FROM node:22-alpine AS dev
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# husky needs git to register the hooks (npm install → "prepare")
RUN apk add --no-cache git
# the node_modules volume inherits this owner (uid 1000)
RUN mkdir -p /app/node_modules && chown node:node /app/node_modules
USER node
EXPOSE 3000
CMD ["npm", "run", "dev", "--", "-H", "0.0.0.0"]

# ---- build: standalone Node.js server into /app/.next/standalone ----
FROM node:22-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# ---- prod: only the traced files, run as the unprivileged "node" user ----
FROM node:22-alpine AS prod
# npm/npx are not needed to run the server: fewer tools inside the container
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx /opt/yarn* /usr/local/bin/yarn*
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=8080 HOSTNAME=0.0.0.0
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
# SQL migrations (applied at startup) and the script that creates the user
COPY --from=build /app/drizzle ./drizzle
COPY --from=build /app/scripts ./scripts
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO /dev/null "http://127.0.0.1:${PORT}/login" || exit 1
CMD ["node", "server.js"]

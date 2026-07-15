# =============================================================================
# Stage 1 – base: Node.js + pnpm
# =============================================================================
FROM node:22-slim AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable pnpm
WORKDIR /workspace

# =============================================================================
# Stage 2 – deps: install all workspace dependencies
# =============================================================================
FROM base AS deps

# Copy workspace manifests first (docker layer cache)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Copy every package.json so pnpm resolves the workspace graph
COPY lib/api-client-react/package.json lib/api-client-react/
COPY lib/api-spec/package.json         lib/api-spec/
COPY lib/api-zod/package.json          lib/api-zod/
COPY lib/db/package.json               lib/db/
COPY artifacts/api-server/package.json artifacts/api-server/
COPY artifacts/legal-crm/package.json  artifacts/legal-crm/

RUN pnpm install --frozen-lockfile --ignore-scripts

# =============================================================================
# Stage 3 – builder: compile everything
# =============================================================================
FROM deps AS builder
COPY . .

# Build the Express API server (esbuild bundles → dist/)
RUN pnpm --filter @workspace/api-server run build

# Build the React SPA
#   BASE_PATH=/ : router at root (no Replit prefix)
#   PORT        : required by vite.config.ts at build time (any valid value)
#   NODE_ENV=production : skips Replit-only dev plugins
RUN BASE_PATH=/ PORT=3000 NODE_ENV=production \
    pnpm --filter @workspace/legal-crm run build

# =============================================================================
# Stage 4 – production: lean runtime image
# =============================================================================
FROM node:22-slim AS production
WORKDIR /app

# setup-db.mjs uses pg directly → install it locally
RUN echo '{"type":"module"}' > package.json && npm install pg@8 --save-exact

# Bundled API server (self-contained esbuild output)
COPY --from=builder /workspace/artifacts/api-server/dist ./

# React SPA static files (served by the express static middleware)
COPY --from=builder /workspace/artifacts/legal-crm/dist/public ./public

# DB init script + startup entrypoint
COPY scripts/setup-db.mjs     ./setup-db.mjs
COPY docker-entrypoint.sh     /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

# The uploads directory is mounted as a Docker volume at runtime.
# Create it now so the container starts correctly even without a volume.
RUN mkdir -p /app/uploads

EXPOSE 3000
ENV PORT=3000
ENV NODE_ENV=production
ENV UPLOADS_DIR=/app/uploads

HEALTHCHECK --interval=10s --timeout=5s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/healthz', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})" || exit 1

ENTRYPOINT ["/docker-entrypoint.sh"]

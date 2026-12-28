#syntax=docker/dockerfile:1

FROM node:20-alpine AS base
WORKDIR /workspace/apps/ovenibu/app

FROM base AS builder
ARG NEXT_PUBLIC_API_BASE_URL
ARG NEXT_PUBLIC_STOREFRONT_BASE_DOMAIN=craftelist.id
ARG NEXT_PUBLIC_DEFAULT_STOREFRONT_SLUG=""
ARG NEXT_PUBLIC_IMAGES_UNOPTIMIZED=false
ARG NEXT_PUBLIC_MEDIA_REMOTE_HOSTS=localhost,minio
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL
ENV NEXT_PUBLIC_STOREFRONT_BASE_DOMAIN=$NEXT_PUBLIC_STOREFRONT_BASE_DOMAIN
ENV NEXT_PUBLIC_DEFAULT_STOREFRONT_SLUG=$NEXT_PUBLIC_DEFAULT_STOREFRONT_SLUG
ENV NEXT_PUBLIC_IMAGES_UNOPTIMIZED=$NEXT_PUBLIC_IMAGES_UNOPTIMIZED
ENV NEXT_PUBLIC_MEDIA_REMOTE_HOSTS=$NEXT_PUBLIC_MEDIA_REMOTE_HOSTS
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=craftelist_ui . /workspace/apps/ovenibu/craftelist-ui
COPY --from=incodiy_pkgs . /workspace/packages
RUN --mount=type=cache,id=craftelist-npm-cache,target=/root/.npm \
    node -e "const fs=require('fs'),p=require('path'); for(const d of fs.readdirSync('/workspace/packages')){const f=p.join('/workspace/packages',d,'package.json'); if(fs.existsSync(f)){const j=JSON.parse(fs.readFileSync(f,'utf8')); if(j.scripts){delete j.scripts.prepare; delete j.scripts.prepublishOnly;} fs.writeFileSync(f,JSON.stringify(j,null,2));}}" && rm -rf /workspace/apps/ovenibu/craftelist-ui/node_modules && cd /workspace/apps/ovenibu/craftelist-ui && npm install --ignore-scripts --no-audit --no-fund
COPY package.json package-lock.json* ./
RUN --mount=type=cache,id=craftelist-npm-cache,target=/root/.npm \
    npm install --ignore-scripts --no-audit --no-fund
COPY . .
RUN --mount=type=cache,id=craftelist-frontpage-next-cache,target=/workspace/apps/ovenibu/app/.next/cache \
    npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3003
ENV HOSTNAME="0.0.0.0"
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder --chown=nextjs:nodejs /workspace/apps/ovenibu/app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /workspace/apps/ovenibu/app/.next/static ./.next/static
USER nextjs
EXPOSE 3003
HEALTHCHECK --interval=30s --timeout=3s --start-period=15s --retries=3 \
    CMD wget -qO- "http://127.0.0.1:${PORT:-3003}/" >/dev/null || exit 1
CMD ["node", "server.js"]

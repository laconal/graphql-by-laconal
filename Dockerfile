# Build stage: full dependencies, Prisma CLI and the compiled app.
# docker-compose.yml also runs migrations from this stage (target: build).
FROM node:24-alpine AS build
WORKDIR /app

# The schema is needed by the postinstall `prisma generate`.
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci

COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN npm run build


# Runtime stage: production dependencies and dist only.
FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
# Scripts are skipped: the generated Prisma client is already compiled
# into dist. The Prisma CLI and TypeScript are dev dependencies and also
# optional peers of @prisma/client ("devOptional" in the lockfile), so
# npm keeps them unless optional packages are omitted as well; the only
# other optional ones are pg-cloudflare and @colors/colors.
RUN npm ci --omit=dev --omit=optional --ignore-scripts \
    && npm cache clean --force

COPY --from=build /app/dist ./dist

USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]

# Production image for Dokploy. Debian (glibc) rather than Alpine, because the
# prebuilt argon2 binaries are made for glibc and then need no compiler.
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# The build does not talk to the database, and no secrets are needed here. A
# placeholder is enough, so real values never end up in an image layer.
RUN DATABASE_URL=postgres://placeholder:placeholder@localhost:5432/placeholder \
    APP_URL=http://localhost:3000 \
    npm run build

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
# The whole app is copied, dev dependencies included, because drizzle-kit
# (a dev dependency) runs the migrations when the container starts.
COPY --from=build --chown=node:node /app ./
USER node
EXPOSE 3000
# One instance only (see decision 1), so migrations cannot run twice at once.
CMD ["sh", "-c", "npm run db:migrate && npm start"]

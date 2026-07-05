# Stage 1: Install dependencies and build NextJS app
FROM node:20-alpine AS builder
WORKDIR /app

# Install dependencies needed for compiling prisma native binaries
RUN apk add --no-cache libc6-compat openssl

COPY package*.json ./
RUN npm ci

# Copy configurations and code files
COPY tsconfig.json tailwind.config.ts postcss.config.mjs next.config.ts ./
COPY prisma ./prisma/
COPY src ./src/
COPY public ./public/

# Generate Prisma Client and compile the NextJS build
RUN npx prisma generate
RUN npm run build

# Stage 2: Serve the compiled assets
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Install dependencies needed at runtime (openssl for database connections)
RUN apk add --no-cache openssl

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma

EXPOSE 3000

# Run migrations, seed the database, and start the NextJS server
CMD ["sh", "-c", "npx prisma db push && npx prisma db seed && npm run start"]


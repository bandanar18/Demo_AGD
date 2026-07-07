# Builder stage
FROM node:20-alpine AS builder

WORKDIR /usr/src/app

COPY package*.json ./

RUN npm ci

COPY . .

RUN npm run build

# Production stage
FROM node:20-alpine AS production

WORKDIR /usr/src/app

COPY package*.json ./

# Only install production dependencies
RUN npm ci --only=production

# Copy compiled files from builder
COPY --from=builder /usr/src/app/dist ./dist

# Optional: Copy scripts if they are needed in production (e.g., migrations)
COPY --from=builder /usr/src/app/scripts ./scripts

USER node

EXPOSE 3000

CMD ["node", "dist/main"]

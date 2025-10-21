# syntax=docker/dockerfile:1

# Stage 1: Build
FROM node:20-alpine AS builder

# Cài pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

# Copy package manifests trước để cache dependencies
COPY package.json pnpm-lock.yaml ./

# Cài tất cả dependencies (dev + prod) để build
RUN pnpm install --frozen-lockfile

# Copy source code
COPY . .

# Build TypeScript với tsc-alias để resolve path mapping
RUN pnpm run build

# Stage 2: Production runtime
FROM node:20-alpine AS runtime

# Cài đặt dependencies cần thiết cho Playwright và browser automation
# Sử dụng cài đặt từng package để tránh lỗi network
RUN apk update && \
    apk add --no-cache chromium nss freetype ca-certificates && \
    apk add --no-cache harfbuzz ttf-freefont && \
    rm -rf /var/cache/apk/* /tmp/*

WORKDIR /app

# Cài pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

# Copy package files và cài production dependencies
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --prod --frozen-lockfile --ignore-scripts && \
    pnpm cache clean

# Copy built application từ builder stage
COPY --from=builder /app/dist ./dist

# Copy các file cần thiết khác  
COPY eng.traineddata ./
#COPY .env ./

# Set environment variables cho Playwright
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
ENV BROWSER_USE_CUSTOM_EXECUTABLE=true
ENV PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium
ENV BROWSER_HEADLESS=true

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD node -e "const http = require('http'); \
                const options = { host: 'localhost', port: 3000, path: '/api/automation/health', timeout: 2000 }; \
                const req = http.request(options, (res) => { \
                    if (res.statusCode === 200) process.exit(0); else process.exit(1); \
                }); \
                req.on('error', () => process.exit(1)); \
                req.end();"

# Start application
CMD ["node", "dist/entrypoints/api/index.js"] 
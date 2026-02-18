FROM node:20-alpine

WORKDIR /app

# 1. Set production environment immediately 
# (This signals libraries to run in fast mode and skips devDependency installation)
ENV NODE_ENV=production

# 2. Copy only package files first to allow Docker layer caching
COPY package*.json ./

# 3. Install production dependencies
# --omit=dev: Skips devDependencies
# --no-audit: Skips security audit (saves time)
# --no-fund: Skips funding messages
RUN npm ci --omit=dev --no-audit --no-fund

# 4. Copy the rest of the application
COPY . .

# 5. Set the port environment variable
ENV PORT=8080
EXPOSE 8080

# 6. DIRECT STARTUP (Most Important for Cold Starts)
# Avoids the overhead of `npm start` which spawns a separate process
CMD ["node", "server.js"]

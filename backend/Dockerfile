FROM node:20-alpine

WORKDIR /app

# Install production dependencies first (better layer caching)
COPY package*.json ./
RUN npm ci

# Copy application source
COPY . .

# Ensure runtime writeable directories exist
RUN mkdir -p storage/app/public/users uploads

EXPOSE 5000

# Optional: run sequelize migrations before starting (RUN_MIGRATIONS=true)
ENTRYPOINT ["/bin/sh", "/app/docker-entrypoint.sh"]
CMD ["node", "server.js"]

# ---- Build stage ----
FROM node:20-alpine AS build

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .

# Vite bakes VITE_* values at build time, so receive them as build args.
ARG VITE_DROPBOX_SIGN_CLIENT_ID
ENV VITE_DROPBOX_SIGN_CLIENT_ID=${VITE_DROPBOX_SIGN_CLIENT_ID}

RUN npm run build

# ---- Runtime stage ----
FROM nginx:1.27-alpine AS runtime

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]

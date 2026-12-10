# Production image: build static assets, serve with nginx.
# Build from the repo root so shared/ is available:
#   docker build -f client/Dockerfile -t tech-impl-client:prod .
FROM node:24-alpine AS build
WORKDIR /app
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
COPY shared/ ./shared/
ARG VITE_API_BASE_URL=/api
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN npm run build

# Unprivileged nginx: runs as user "nginx" (UID 101), never root, on port 8080.
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime
COPY client/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080

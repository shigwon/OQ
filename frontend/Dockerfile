# Build stage only
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Output stage - just copy built files to a volume
FROM alpine:latest
RUN mkdir -p /usr/share/nginx/html
WORKDIR /usr/share/nginx/html
COPY --from=build /app/dist/ .
# Keep container running so volume persists
CMD ["tail", "-f", "/dev/null"]
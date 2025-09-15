# Build stage - 빌드 단계 (node:20-alpine)
FROM node:20-alpine AS build
WORKDIR /app
COPY frontend/package*.json ./
# node_modules 설치
RUN npm ci
COPY frontend/ .
# infra의 .env 파일을 복사
COPY infra/.env ./.env
# dist/ 폴더에 빌드 결과물 생성
RUN npm run build

# Output stage - 출력 단계 (alpine:latest)
FROM alpine:latest
RUN mkdir -p /usr/share/nginx/html
WORKDIR /usr/share/nginx/html
# 빌드 결과물을 /usr/share/nginx/html에 복사
COPY --from=build /app/dist/ .
# 컨테이너 유지 (볼륨 지속용)
CMD ["tail", "-f", "/dev/null"]
# Build stage - 빌드 단계 (node:20-alpine)
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
# node_modules 설치
RUN npm ci
COPY . .
# 환경변수를 빌드 시점에 설정
ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ARG VITE_AI_SERVER_URL
ENV VITE_AI_SERVER_URL=${VITE_AI_SERVER_URL}
ARG VITE_AILAB_API_URL
ENV VITE_AILAB_API_URL=${VITE_AILAB_API_URL}
ARG VITE_AILAB_RESULT_URL
ENV VITE_AILAB_RESULT_URL=${VITE_AILAB_RESULT_URL}
ARG VITE_AILAB_API_KEY
ENV VITE_AILAB_API_KEY=${VITE_AILAB_API_KEY}
# dist/ 폴더에 빌드 결과물 생성
RUN npm run build

# Output stage - 출력 단계 (alpine:latest)
FROM alpine:latest
RUN apk add --no-cache rsync
RUN mkdir -p /usr/share/nginx/html /app/dist
WORKDIR /app
# 빌드 결과물을 임시 위치에 복사
COPY --from=build /app/dist/ ./dist/
# 시작시 볼륨 초기화 후 빌드 결과물 복사, 컨테이너 종료
CMD ["sh", "-c", "rm -rf /usr/share/nginx/html/* && rsync -av /app/dist/ /usr/share/nginx/html/ && echo 'Frontend files copied successfully'"]
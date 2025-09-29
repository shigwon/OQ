FROM nginx:alpine
ARG ENV=prod
COPY nginx.conf /etc/nginx/nginx.conf
COPY conf.d/default.${ENV}.conf /etc/nginx/conf.d/default.conf
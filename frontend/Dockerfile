FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
RUN addgroup -g 1001 app && adduser -D -u 1001 -G app app
COPY --from=builder /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
RUN chown -R app:app /var/cache/nginx /var/run /etc/nginx/conf.d /usr/share/nginx/html
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=10s --retries=3 CMD wget -q --spider http://localhost:3000 || exit 1
CMD ["nginx", "-g", "daemon off;"]

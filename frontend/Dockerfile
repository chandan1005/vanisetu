FROM node:20-alpine AS build
WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
# Startup message with the address to open (line endings fixed in case the file was checked out on Windows).
COPY docker/99-vanisetu-url.sh /docker-entrypoint.d/99-vanisetu-url.sh
RUN sed -i 's/\r$//' /docker-entrypoint.d/99-vanisetu-url.sh && chmod +x /docker-entrypoint.d/99-vanisetu-url.sh
EXPOSE 80

# Build from the project root:  docker build -f server/Dockerfile -t zoo-skidoo .
FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-alpine
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/src ./src
COPY --from=build /app/server ./server
COPY --from=build /app/dist ./dist
ENV DATA_DIR=/data
VOLUME /data
RUN mkdir -p /data && chown node /data
USER node
EXPOSE 8787
CMD ["node", "server/server.mjs"]

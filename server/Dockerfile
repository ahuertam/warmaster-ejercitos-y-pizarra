# Construir con el repositorio como contexto.
FROM node:22-alpine
WORKDIR /app
COPY server/package*.json ./server/
RUN npm ci --prefix server --omit=dev --ignore-scripts && mkdir /data && chown node:node /data
COPY server/rooms.cjs server/game.cjs ./server/
COPY index.html sw.js manifest.webmanifest ./
COPY data/armies.json ./data/
COPY css ./css
COPY js ./js
COPY assets ./assets
ENV HOST=0.0.0.0 PORT=8787 ROOM_DIR=/data
USER node
EXPOSE 8787
CMD ["node", "server/rooms.cjs"]

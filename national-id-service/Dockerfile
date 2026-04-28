FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY src/ ./src/
EXPOSE 6010
ENV PORT=6010
CMD ["node", "src/server.js"]

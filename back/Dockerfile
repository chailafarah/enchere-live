FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY prisma.config.ts ./
COPY prisma ./prisma
COPY assets ./assets
COPY --from=build /app/dist ./dist
EXPOSE 3000
CMD ["sh", "-c", "npm run migrate && exec node dist/server.js"]

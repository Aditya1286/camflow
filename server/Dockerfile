FROM node:22-alpine
WORKDIR /app
COPY server/package*.json ./
RUN npm ci
COPY server/tsconfig.json ./
COPY server/src ./src
RUN npm run build
EXPOSE 5000
CMD ["npm", "start"]

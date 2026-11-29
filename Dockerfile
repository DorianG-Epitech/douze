FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV BASE_PATH=
RUN npm run build
ENV NODE_ENV=production
ENV PORT=4317
EXPOSE 4317
CMD ["npm", "start"]

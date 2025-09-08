FROM node:20-alpine

ENV NODE_ENV=production
WORKDIR /app

# استفد من الكاش
COPY package*.json ./
RUN npm install --only=production

# باقي السورس
COPY . .

EXPOSE 5000
CMD ["node", "index.js"]

# Stage 1: Build the React Application
FROM node:20-slim AS build-stage

WORKDIR /app

# Install dependencies
COPY package.json ./
RUN npm install

# Build production assets
COPY . .
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# Stage 2: Serve using Nginx
FROM nginx:1.25-alpine AS production-stage

# Copy build output to Nginx HTML folder
COPY --from=build-stage /app/dist /usr/share/nginx/html

# Expose Nginx port
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

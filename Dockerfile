# Use Node.js 22 (matching your BAS environment)
FROM node:22-slim

# Create app directory
WORKDIR /usr/src/app

# Copy package files first for better caching
COPY package*.json ./

# Install dependencies
RUN npm install --production

# Copy the rest of your app code (including server.js and ca.pem)
COPY . .

# Expose the port your app runs on (Render uses 10000 by default, but we'll use 5000)
EXPOSE 5000

# Start the application
CMD [ "npm", "start" ]
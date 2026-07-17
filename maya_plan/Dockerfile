FROM node:20-alpine

# Configuration du répertoire de travail
WORKDIR /app

# Copie des fichiers package.json et package-lock.json
COPY package*.json ./

# Installation des dépendances
RUN npm install

# Copie du reste des fichiers de l'application
COPY . .

# Build de l'interface React
RUN npm run build

# Exposition du port
EXPOSE 3001

# Commande de démarrage
CMD ["node", "server.js"]

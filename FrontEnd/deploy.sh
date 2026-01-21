#!/bin/bash

# Renklendirme için
GREEN='\033[0;32m'
NC='\033[0m' # No Color

# Version
VERSION="1.0.3-alpha.1"
POCKETBASE_URL="https://pocketbase.reformyangin.com"

echo "${GREEN}1. Cleaning old build...${NC}"
rm -rf build

echo "${GREEN}2. Creating new production build...${NC}"
yarn build

echo "${GREEN}3. Removing old Docker images...${NC}"
docker rmi 463500/reform-frontend:latest || true
docker rmi 463500/reform-frontend:$VERSION || true

echo "${GREEN}4. Building new Docker images...${NC}"
docker build -f Dockerfile.simple --platform=linux/amd64 \
  --build-arg REACT_APP_POCKETBASE_URL=$POCKETBASE_URL \
  -t 463500/reform-frontend:latest \
  -t 463500/reform-frontend:$VERSION .

echo "${GREEN}5. Pushing to Docker Hub...${NC}"
docker push 463500/reform-frontend:latest
docker push 463500/reform-frontend:$VERSION

echo "${GREEN}Deploy completed successfully!${NC}"
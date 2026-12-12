#!/bin/bash
# Lightsail launch script (Ubuntu 22.04): swap, Docker, clone, build, run.
set -eux
exec > /var/log/ustaadai-setup.log 2>&1

# 1 GB RAM is tight for the image build: add 2 GB swap.
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab

apt-get update
apt-get install -y ca-certificates curl git openssl
curl -fsSL https://get.docker.com | sh

git clone --branch build/ustaadai --depth 1 https://github.com/ehti-90/UstaadAI.git /opt/ustaadai
cd /opt/ustaadai/infra/lightsail
cat > .env <<ENV
SESSION_SECRET=$(openssl rand -hex 32)
DB_PASSWORD=$(openssl rand -hex 16)
AI_PROVIDER=mock
ENV
chmod 600 .env
docker compose -f docker-compose.prod.yml up -d --build
echo USTAADAI_SETUP_DONE

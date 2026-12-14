#!/bin/sh
# Construit et publie l'appli sur Cloudflare Pages (jeton et compte lus dans .env)
set -e
cd "$(dirname "$0")"
python3 build.py
node tests/dist_ok.js   # la version fabriquée doit démarrer, sinon rien n'est publié
[ -f .env ] && { set -a; . ./.env; set +a; }
# Sans .env (nouveau canal) : jeton Cloudflare ajouté par l'environnement cloud (secret réseau api.cloudflare.com)
CLOUDFLARE_ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-ad8f78937df88f2398700f8584351cfc}" CLOUDFLARE_API_TOKEN="${CLOUDFLARE_TOKEN:-par-le-proxy}" npx --yes wrangler@3.114.0 pages deploy dist --project-name=gestion-locative-sci --branch=main --commit-dirty=true

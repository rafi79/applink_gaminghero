#!/usr/bin/env bash
# GamingHero one-time setup for an Oracle Cloud "Always Free" Ubuntu VM.
# Usage (on the VM):  bash setup.sh gaminghero.duckdns.org https://github.com/YOU/cyberhero-academy-vercel.git
set -euo pipefail
DOMAIN="${1:?give your domain, e.g. gaminghero.duckdns.org}"
REPO="${2:?give your git repo URL}"
APP="$HOME/gaminghero"

echo "== 1/6 System updates"
sudo apt-get update -y && sudo apt-get upgrade -y
sudo apt-get install -y git curl debian-keyring debian-archive-keyring apt-transport-https iptables-persistent

echo "== 2/6 Open ports 80 and 443 in the VM firewall (Oracle Ubuntu blocks them by default)"
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save

echo "== 3/6 Node.js 20 + pm2"
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo npm install -g pm2

echo "== 4/6 Caddy (automatic HTTPS)"
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt-get update -y && sudo apt-get install -y caddy

echo "== 5/6 Get the code"
if [ -d "$APP/.git" ]; then git -C "$APP" pull; else git clone "$REPO" "$APP"; fi
mkdir -p "$APP/server/data"
sed "s/gaminghero.duckdns.org/$DOMAIN/" "$APP/server/deploy/Caddyfile" | sudo tee /etc/caddy/Caddyfile >/dev/null
sudo systemctl reload caddy

echo "== 6/6 Start the server"
if [ ! -f "$APP/server/.env" ] || [ ! -f "$APP/server/ai.env" ]; then
  echo
  echo "!! Put your secret files on the VM first, then run this script again:"
  echo "   $APP/server/.env     (Applink settings, copy from your laptop)"
  echo "   $APP/server/ai.env   (Groq + OpenRouter keys, see ai.env.example)"
  exit 1
fi
chmod 600 "$APP/server/.env" "$APP/server/ai.env"
cd "$APP"
pm2 startOrReload server/deploy/ecosystem.config.js
pm2 save
sudo env PATH="$PATH" pm2 startup systemd -u "$USER" --hp "$HOME" | tail -1 || true
echo
echo "Done! Open https://$DOMAIN  (the first HTTPS load can take ~30 seconds)"
echo "Logs:   pm2 logs gaminghero"

#!/bin/sh
# Démarre Applic (Linux et macOS) puis ouvre le navigateur
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null 2>&1 || { echo "Node.js est introuvable : https://nodejs.org"; exit 1; }

nohup node server.js > lanceur.log 2>&1 &
sleep 2

if [ "$(uname)" = "Darwin" ]; then
  open http://localhost:4545
else
  xdg-open http://localhost:4545
fi

#!/usr/bin/env sh
# Mill Prime Tiny - run locally (demo). Use ./run-local.sh real for an empty business.
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null 2>&1 || { echo "Install Node.js 22.14+ from https://nodejs.org"; exit 1; }
[ -d node_modules ] || npm ci || exit 1
npm run web || exit 1
( sleep 6; (xdg-open http://localhost:3000 || open http://localhost:3000) >/dev/null 2>&1 ) &
if [ "$1" = "real" ]; then
  if [ -z "$DEVELOPER_PASSWORD" ]; then printf "Developer password (12+ chars, first run only): "; stty -echo; read DEVELOPER_PASSWORD; stty echo; echo; export DEVELOPER_PASSWORD; fi
  npm run serve
else
  npm run demo
fi

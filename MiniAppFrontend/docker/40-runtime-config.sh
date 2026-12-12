#!/bin/sh
set -e

cat > /usr/share/nginx/html/config.js <<EOF
window.__WTD_CONFIG__ = {
  apiUrl: "${FRONTEND_API_URL:-/api}",
  isTelegramMiniApp: ${FRONTEND_IS_TELEGRAM_MINI_APP:-true}
};
EOF

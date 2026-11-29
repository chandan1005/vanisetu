#!/bin/sh
# Prints where to open VANISETU when the container starts (shown in `docker compose up` output).
URL="${APP_URL:-http://localhost:3000}"
echo ""
echo "=============================================================="
echo "  VANISETU is running."
echo "  Open in Chrome or Edge:  ${URL}"
echo "  (Stop with Ctrl+C. No API keys or .env needed.)"
echo "=============================================================="
echo ""
exit 0

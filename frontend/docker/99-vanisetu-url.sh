#!/bin/sh
# Prints where to open VANISETU when the container starts (shown in `docker compose up` output).
URL="${APP_URL:-http://localhost:3000}"
echo ""
echo "=================================================================="
echo "  VANISETU is running.  Open:  ${URL}"
echo ""
echo "  Browser tips for judges:"
echo "   - Use Google Chrome or Microsoft Edge (voice input needs Chromium)."
echo "   - For the most natural Kannada / Telugu / Tamil / Malayalam voices,"
echo "     open it in Microsoft Edge (free built-in Indian 'Natural' voices)."
echo "   - Tap once when asked: browsers need one touch before sound."
echo "   - No API keys or .env needed. Stop with Ctrl+C."
echo "=================================================================="
echo ""
exit 0

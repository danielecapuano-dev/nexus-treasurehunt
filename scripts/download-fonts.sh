#!/bin/bash
# Scarica JetBrains Mono (Regular, Bold, Italic) da Google Fonts CDN — subset latin
set -e

FONTS_DIR="public/fonts"
mkdir -p "$FONTS_DIR"

UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"

download_last_woff2() {
  local api_url="$1"
  local out_file="$2"
  local url
  # Get last woff2 URL in the CSS (latin subset is always last)
  url=$(curl -s -A "$UA" "$api_url" | grep -oE 'https://[^)]+\.woff2' | tail -1)
  if [ -z "$url" ]; then
    echo "  WARN: nessun URL trovato per $out_file" >&2
    return 1
  fi
  curl -s -A "$UA" -o "$FONTS_DIR/$out_file" "$url"
  echo "  OK: $out_file ($(wc -c < "$FONTS_DIR/$out_file") bytes)"
}

echo "Scaricando JetBrains Mono..."
download_last_woff2 \
  "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400&display=swap" \
  "JetBrainsMono-Regular.woff2"

download_last_woff2 \
  "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@700&display=swap" \
  "JetBrainsMono-Bold.woff2"

download_last_woff2 \
  "https://fonts.googleapis.com/css2?family=JetBrains+Mono:ital,wght@1,400&display=swap" \
  "JetBrainsMono-Italic.woff2"

echo ""
echo "Font salvati in $FONTS_DIR/:"
ls -lh "$FONTS_DIR/"

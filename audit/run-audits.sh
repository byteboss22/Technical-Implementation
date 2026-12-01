#!/bin/sh
# Runs Lighthouse (mobile + desktop) and axe-core against TARGET_URL, writes
# reports to OUT_DIR, then fails if any threshold in check-results.mjs is missed.
set -eu

TARGET_URL="${TARGET_URL:-http://web/}"
OUT_DIR="${OUT_DIR:-/reports}"
CHROME_FLAGS="--headless=new --no-sandbox --disable-dev-shm-usage --disable-gpu"
mkdir -p "$OUT_DIR"

echo "Waiting for $TARGET_URL ..."
node -e '
  const url = process.argv[1];
  (async () => {
    for (let i = 0; i < 60; i++) {
      try { if ((await fetch(url)).ok) process.exit(0); } catch {}
      await new Promise((r) => setTimeout(r, 1000));
    }
    console.error("Target never became ready"); process.exit(1);
  })();
' "$TARGET_URL"

for preset in mobile desktop; do
  echo "Lighthouse ($preset) ..."
  if [ "$preset" = desktop ]; then preset_flag="--preset=desktop"; else preset_flag=""; fi
  # shellcheck disable=SC2086
  lighthouse "$TARGET_URL" $preset_flag \
    --chrome-flags="$CHROME_FLAGS" \
    --only-categories=performance,accessibility,best-practices,seo \
    --output=json --output=html \
    --output-path="$OUT_DIR/lighthouse-$preset" \
    --quiet
done

# Key UI states: default list (with Featured listings and the header sponsor),
# filtered list, empty state (no listing costs $100M), a sponsor preview link,
# a listing detail page (detail sponsor + agent contact), and a 404 route.
# One axe run per URL; the CLI's comma-separated list mangles query strings.
i=0
for query in "" "?minPrice=800000" "?minPrice=100000000" "?sponsorPreview=apex-la-demo-7f3k" \
  "properties/prop-101" "properties/prop-103" "no-such-page"; do
  i=$((i + 1))
  echo "axe-core: ${TARGET_URL}${query}"
  axe "${TARGET_URL}${query}" \
    --chrome-path /usr/bin/chromium \
    --chromedriver-path /usr/bin/chromedriver \
    --chrome-options="headless=new,no-sandbox,disable-dev-shm-usage,disable-gpu" \
    --tags wcag2a,wcag2aa,wcag21a,wcag21aa,best-practice \
    --load-delay 1500 \
    --dir "$OUT_DIR" --save "axe-$i.json" \
    --show-errors
done

node ./check-results.mjs "$OUT_DIR"

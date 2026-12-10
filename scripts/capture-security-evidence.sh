#!/bin/bash
# Run interactively in Terminal. Captures live text logs; the user takes screenshots.
set -euo pipefail
cd "$(dirname "$0")/.."
BASE_URL=http://localhost:8080
OUT=reports/security-submission
mkdir -p "$OUT"

if [ ! -t 0 ]; then
  echo 'Run this script in an interactive Terminal window.' >&2
  exit 1
fi

# Check validation before consuming the browsing allowance with the flood test.
status=$(curl -sS -o /dev/null -w '%{http_code}' "$BASE_URL/api/properties?minPrice=-500")
if [ "$status" = 429 ]; then
  echo 'The earlier rate-limit test is still active.'
  echo 'Wait up to 15 minutes after the previous test, then run this script again.'
  echo 'No containers or rate-limit settings have been changed.'
  exit 1
fi
if [ "$status" != 400 ]; then
  echo "Validation precheck returned HTTP $status; expected 400. Check the production stack."
  exit 1
fi

page() {
  clear
  printf '%s\n' "$1"
  printf 'Captured: %s\n\n' "$(date '+%Y-%m-%d %H:%M:%S %Z')"
}
pause_for_screenshot() {
  printf '\nSave screenshot as: %s/%s.png\n' "$OUT" "$1"
  printf 'Press Command+Shift+4, then Space, and click this Terminal window.\n'
  printf 'After saving the screenshot, press Return for the next check. '
  read -r reply
}

page '1 / 4 — Non-root production container users'
{
  echo '$ docker exec real_estate_api_prod whoami'
  docker exec real_estate_api_prod whoami
  echo
  echo '$ docker exec real_estate_client_prod whoami'
  docker exec real_estate_client_prod whoami
} | tee "$OUT/01-container-users.txt"
pause_for_screenshot 01-container-users

page '2 / 4 — Security headers and blocked foreign origin'
{
  echo '$ curl -sSI -H "Origin: https://evil-hacker-site.com" http://localhost:8080/api/properties'
  echo '(Showing the status and relevant headers.)'
  headers=$(curl -sSI -H 'Origin: https://evil-hacker-site.com' "$BASE_URL/api/properties")
  printf '%s\n' "$headers" | awk 'BEGIN { IGNORECASE=1 } /^HTTP\// || tolower($0) ~ /^(x-content-type-options|x-frame-options|x-powered-by|access-control-allow-origin):/'
  if ! printf '%s\n' "$headers" | grep -qi '^X-Powered-By:'; then
    echo 'X-Powered-By: absent'
  fi
  if ! printf '%s\n' "$headers" | grep -qi '^Access-Control-Allow-Origin:'; then
    echo 'Access-Control-Allow-Origin: absent (foreign origin gets no CORS access)'
  fi
  echo
  echo 'Production uses NGINX on port 8080; API port 5000 is private.'
  echo 'NGINX uses DENY, which blocks all framing; the direct API uses SAMEORIGIN.'
} | tee "$OUT/02-security-headers.txt"
pause_for_screenshot 02-security-headers

page '3 / 4 — Negative-price input validation'
{
  echo '$ curl -i "http://localhost:8080/api/properties?minPrice=-500"'
  echo '(Showing the HTTP status and response body.)'
  curl -sSi "$BASE_URL/api/properties?minPrice=-500" | awk 'BEGIN { body=0 } /^HTTP\// { print } /^\r?$/ { body=1; next } body { print }'
  printf '\n\nThe project returns a more specific error message than the sample.\n'
} | tee "$OUT/03-input-validation.txt"
pause_for_screenshot 03-input-validation

page '4 / 4 — Rate limiting (105 requests)'
echo 'Sending 105 listing requests. This uses the local 15-minute allowance.'
for ((i=1; i<=105; i++)); do
  curl -sS -o /dev/null -w '%{http_code}\n' "$BASE_URL/api/properties"
done > "$OUT/rate-limit-all-statuses.txt"
{
  echo '$ for i in {1..105}; do curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8080/api/properties; done | tail -n 5'
  tail -n 5 "$OUT/rate-limit-all-statuses.txt"
  echo
  echo 'Counts across all 105 requests:'
  sort "$OUT/rate-limit-all-statuses.txt" | uniq -c
  echo
  echo 'Earlier checks also consume requests from the same allowance.'
} | tee "$OUT/04-rate-limiting.txt"
pause_for_screenshot 04-rate-limiting

printf '\nAll four live checks are complete. Text logs: %s\n' "$OUT"
echo 'macOS normally saves screenshots to Desktop unless you chose another location.'
echo 'Move and rename the four PNGs into that folder using the names shown.'
echo 'Submit the screenshots with EVIDENCE.md, including its rubric-difference notes.'
echo 'Do not include .env or .env.production in your submission.'

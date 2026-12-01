# Headless Chromium + Lighthouse CLI + @axe-core/cli, so audits run the same
# way locally and in CI. Debian's chromium and chromium-driver share a version.
FROM node:24-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends chromium chromium-driver fonts-liberation ca-certificates \
  && rm -rf /var/lib/apt/lists/*

RUN npm install -g lighthouse@13.6.0 @axe-core/cli@4.14.1 && npm cache clean --force

ENV CHROME_PATH=/usr/bin/chromium
WORKDIR /audit
COPY run-audits.sh check-results.mjs ./
RUN chmod +x run-audits.sh

ENTRYPOINT ["./run-audits.sh"]

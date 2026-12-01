# Technical Implementation — Real Estate Platform

Accessible real-estate listing platform: PostgreSQL 16, Express/TypeScript API,
React/Vite/Tailwind client, all on Node 24 in Docker.

[![CI](https://github.com/byteboss22/Technical-Implementation/actions/workflows/ci.yml/badge.svg)](https://github.com/byteboss22/Technical-Implementation/actions/workflows/ci.yml)

## Development stack (hot reload)

```bash
cp .env.example .env
docker compose up --build -d
```

| Check | Command | Expected |
|---|---|---|
| DB healthy | `docker compose ps` | `real_estate_postgres` is `healthy` |
| API + DB | `curl -i http://localhost:5001/health` | `{"status":"healthy","database":"connected"}` |
| Seed data | `curl -s http://localhost:5001/api/properties` | includes `Mid-Century Modern Villa` |
| Client | open http://localhost:3000 | listings page |

Stop with `docker compose down` (keeps data); reset everything with `docker compose down -v`.

> **macOS note:** the API uses port 5001 because macOS AirPlay Receiver occupies port 5000.

After changing a `package.json`, rebuild with fresh container modules:
`docker compose up --build -d --renew-anon-volumes`

## Production stack

nginx serves the built client and proxies `/api` to the compiled API on the same origin.

```bash
docker compose -f docker-compose.prod.yml up -d --build --wait   # http://localhost:8080
docker compose -f docker-compose.prod.yml down                    # add -v to wipe data
```

## Checks

Each package (`client/`, `server/`) has the same scripts. CI runs all of them on every pull request.

```bash
npm run lint        # ESLint (client adds jsx-a11y strict + react-hooks)
npm run typecheck   # tsc
npm test            # Vitest (client: Testing Library + axe-core)
npm run build
```

Lighthouse and axe-core audits of the production build run in Docker. Reports go to `reports/`:

```bash
docker compose -f docker-compose.prod.yml run --rm --build audit
```

Gates: accessibility 100, best practices ≥ 95, SEO ≥ 90, 0 axe violations. Results and sign-off are in [EVIDENCE.md](EVIDENCE.md).

## Layout

```
shared/types.ts        Shared Property/Sponsor contracts
server/                Express API (GET /health, /api/properties, /api/sponsors)
server/db/init.sql     Schema + seed data
client/                React + Vite + Tailwind front end
audit/                 Lighthouse + axe-core runner image
.github/workflows/     CI: lint, typecheck, test, build, audits
EVIDENCE.md            Week 4 audit, review and sign-off record
```

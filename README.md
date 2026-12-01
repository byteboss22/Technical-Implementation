# Technical Implementation — Real Estate Platform

Multi-container dev environment: PostgreSQL 16, Express/TypeScript API, React/Vite client.

## Quick start

```bash
cp .env.example .env
docker compose up --build -d
```

| Check | Command | Expected |
|---|---|---|
| DB healthy | `docker compose ps` | `real_estate_postgres` is `healthy` |
| API + DB | `curl -i http://localhost:5001/health` | `{"status":"healthy","database":"connected"}` |
| Seed data | `curl -s http://localhost:5001/api/properties` | includes `Mid-Century Modern Villa` |
| Client | open http://localhost:3000 | scaffold page |

Stop with `docker compose down` (keeps data); reset everything with `docker compose down -v`.

## Layout

```
shared/types.ts      Shared Property/Sponsor contracts
server/              Express API (GET /health, /api/properties, /api/sponsors)
server/db/init.sql   Schema + seed data
client/              React + Vite front end
```

> **macOS note:** the API uses port 5001 because macOS AirPlay Receiver occupies port 5000.

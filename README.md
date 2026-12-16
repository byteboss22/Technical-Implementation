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

Unprivileged nginx (user `nginx`, port 8080) serves the built client and proxies `/api` to the compiled API (user `node`) on the same origin. Only port 8080 is published; the database and API stay on the private Docker network.

```bash
scripts/generate-prod-env.sh https://your-domain.example    # once: random secrets → .env.production (never committed)
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build --wait   # http://localhost:8080
docker compose --env-file .env.production -f docker-compose.prod.yml down                    # add -v to wipe data
```

Without `--env-file`, compose uses `.env`, the public development defaults (fine for CI and local checks, never for a real deployment). In production the API refuses placeholder admin tokens and warns about the example database password. Security headers, CORS, rate limits and verification results are in [EVIDENCE.md §6](EVIDENCE.md#6-security--production-hardening-audit).

## Checks

Each package (`client/`, `server/`) has the same scripts. CI runs all of them on every pull request.

```bash
npm run lint        # ESLint (client adds jsx-a11y strict + react-hooks)
npm run typecheck   # tsc
npm test            # Vitest (client: Testing Library + axe-core)
npm run build
```

Server integration tests need a disposable database (CI provides one). Locally, with the dev stack running:

```bash
docker compose exec db psql -U postgres -c "CREATE DATABASE real_estate_test"   # once
cd server && TEST_DATABASE_URL=postgres://postgres:postgres_secure_pass@localhost:5432/real_estate_test npm test
```

## Database migrations

`server/db/migrations/NNN_name.sql` files are applied in order when the API starts, each once, recorded in `schema_migrations`. Add a new numbered file to change the schema; never edit one that has shipped. `003_seed_demo.sql` holds the demo market data (all agents and companies are fictional).

## Admin API (partner onboarding and reports)

Set `ADMIN_TOKEN` in `.env`. Admin routes return 404 when it's unset. All requests need `Authorization: Bearer $ADMIN_TOKEN`.

| Method and path | Purpose |
|---|---|
| `POST /api/admin/sponsors` | Add a sponsor (`status: "preview"` returns a `previewToken` for outreach; `"active"` goes live). Headline ≤ 65 characters. One active sponsor per placement per territory. |
| `PATCH /api/admin/sponsors/:id` | Change `status` (`preview`, `active`, `paused`, `ended`) and/or `nmlsId`. Mortgage sponsors need an `nmlsId` to go live. |
| `POST /api/admin/agents` | Add a listing agent (name, brokerage, private inquiry email, phone, DRE #, `partnerPlan`) |
| `PATCH /api/admin/agents/:id` | `{ "partnerPlan": "profile" }` turns on Schedule a tour / Message for their listings; `"none"` turns it off |
| `POST /api/admin/properties` | Add a listing. Requires `"agentConsent": true`. Photo must be on `images.unsplash.com` or under `/listing-photos/` (site CSP). |
| `PUT /api/admin/properties/:id/featured` | Feature a listing: `{ "days": 30, "priceCents": 9500 }`. Maximum of 3 at once. |
| `DELETE /api/admin/properties/:id/featured` | Stop featuring a listing |
| `GET /api/admin/reports?month=2026-12` | Impressions, unique clicks, CTR and eCPC per partner |

Sponsor previews are viewable at `/?sponsorPreview=<token>`. First-of-month partner reports as Markdown:

```bash
docker compose exec api npm run report -- --month 2026-12
```

Lighthouse and axe-core audits of the production build run in Docker. Reports go to `reports/`:

```bash
docker compose -f docker-compose.prod.yml run --rm --build audit
```

Gates: accessibility 100, best practices ≥ 95, SEO ≥ 90, 0 axe violations. Results and sign-off are in [EVIDENCE.md](EVIDENCE.md).

## Layout

```
shared/types.ts        Shared Property/Sponsor contracts
server/                Express API: listings, sponsors, leads, tracking, admin, reports
server/db/migrations/  Schema migrations + demo seed data
client/                React + Vite + Tailwind front end
audit/                 Lighthouse + axe-core runner image
.github/workflows/     CI: lint, typecheck, test, build, audits
EVIDENCE.md            Week 4 audit, review and sign-off record
marketing/             Marketing Implementation: offers, CRM, outreach, pitch, retention
```

## Chaos and resilience assignment

The production stack now includes private Redis for BullMQ. The optional local
RESO fixture has healthy `/Property` and intentional HTTP `/500` endpoints.
The worker validates the response without modifying listings; it is a course
failure-drill harness, not a real MLS importer.

```bash
# Use the existing local production project to preserve its database volume.
docker compose --env-file .env.production -p real-estate-prod-secure -f docker-compose.prod.yml -f docker-compose.chaos.yml up -d --build --wait
python3 scripts/run-chaos-drills.py --interactive
```

The helper detects the running API's Compose project, pauses for browser
screenshots, and restores PostgreSQL, the original photo, and the healthy fixture
after each drill. It saves text evidence under `reports/`. Keep the Terminal
session open until cleanup finishes. Run the manual VoiceOver checklist in
[EVIDENCE.md](EVIDENCE.md#chaos--resilience-drill-log) afterward. Automated tests
cannot certify what VoiceOver announces.

## Browser accessibility gate and operations

With the production stack running at `http://localhost:8080`:

```bash
cd client
npm ci
npx playwright install chromium
npm run test:a11y
```

The two Chromium tests scan WCAG 2.1 AA at one-, two- and three-column widths and
exercise actual keyboard filtering, sponsor navigation and the favorite toggle.
Set `PLAYWRIGHT_BASE_URL` to test a staging origin. The HTML report and screenshots
are in `reports/playwright/` (ignored by Git). `npm test` remains the separate
Vitest unit suite; `npm run typecheck:e2e` checks browser-test TypeScript.

The required CI check is `build-and-audit`, alongside the server and client
checks. See [RUNBOOK.md](RUNBOOK.md) for cloud VM setup, private health checks,
backup/restore and rollback. Public staging has not yet been provisioned; the
capstone sign-off in [EVIDENCE.md](EVIDENCE.md) records that outstanding item.

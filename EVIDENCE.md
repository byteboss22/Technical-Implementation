# Release Evidence — Week 4

Evidence for the Week 4 gate: automated audits, test coverage, dual-AI code
review, manual assistive-technology checks, and production sign-off.

**Status:** Signed off 2026-12-01 by Eric Juarez. One exception: no peer PR
review (see section 5).

---

## 1. Automated accessibility and quality audits (Days 16–17)

**Run on:** 2026-12-01, against the production build (`docker-compose.prod.yml`: nginx + compiled API)
**Tooling:** Lighthouse 13.6.0, axe-core 4.14.1 (`@axe-core/cli`), headless Chromium 156, all running inside the `audit` container
**Reproduce:** `docker compose -f docker-compose.prod.yml up -d --build --wait && docker compose -f docker-compose.prod.yml run --rm --build audit`
**Reports:** `reports/` locally. In CI they're uploaded as the `audit-reports` artifact.

| Run | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| Lighthouse mobile | 100 | 100 | 100 | 100 |
| Lighthouse desktop | 100 | 100 | 100 | 100 |

Mobile metrics: LCP 1.7 s · CLS 0 · TBT 0 ms

| axe-core page (WCAG 2.0/2.1 A + AA + best-practice) | Violations | Incomplete |
|---|---|---|
| `/` (all listings) | 0 | 0 |
| `/?minPrice=800000` (filtered) | 0 | 0 |
| `/?propertyType=townhouse` (empty state) | 0 | 0 |

### Findings fixed during the audit

| Finding | Cause | Fix |
|---|---|---|
| Best practices 74: `is-on-https`, `redirects-http`, `errors-in-console` (COOP header ignored) | The audit loaded the site at `http://web/`. Browsers only treat HTTPS or `localhost` as secure, so Chrome ignored the COOP header and logged an error. | The audit container now shares the web container's network and loads `http://localhost/`. That matches how the app behaves over HTTPS in production. |
| SEO: `robots-txt` invalid | The SPA fallback returned `index.html` for `/robots.txt` | Added `client/public/robots.txt` |
| No favicon | — | Added `client/public/favicon.svg` |
| axe only ran 1 of 3 URLs | `@axe-core/cli` breaks query strings when given a comma-separated URL list | Run axe once per URL |
| No meta description | — | Added description and `theme-color` to `index.html` |

### Gates enforced in CI (`audit/check-results.mjs`)

- Accessibility = 100 (mobile and desktop)
- Best practices ≥ 95
- SEO ≥ 90
- 0 axe violations on every audited page
- Performance is only reported, with a warning below 80. It isn't a hard gate because performance scores swing too much on shared CI runners.

Automated tools catch roughly 20–50% of accessibility problems. Section 4 covers the manual checks.

---

## 2. Automated tests

| Package | Suites | Tests | Includes |
|---|---|---|---|
| client | 6 | 59 | roles and accessible names, label binding, Tab order, Enter/Space activation, focus after content changes, live-region text, debounce, URL sync, offline/error/empty states, favorites persistence and fallback, axe-core scans per component and on the full page |
| server | 1 | 11 | query validation (negative, decimal, exponent, array, unknown type, max bound) |

Lint: ESLint 9 with `typescript-eslint`, `jsx-a11y` (strict, 33 rules) and `react-hooks`. Zero warnings allowed.

---

## 3. Dual-AI code review (Day 18)

Run each prompt in a **new** chat and paste the files listed. Record every
finding, including the ones you reject, along with what you did about it.

### 3a. ChatGPT: semantic HTML validation

**Files to paste:** `client/src/App.tsx`, `client/src/components/PropertyCard.tsx`, `client/src/components/SponsorBanner.tsx`, `client/src/components/SearchFilters.tsx`, `client/src/components/LoadStates.tsx`, `client/index.html`

> You are reviewing a React + TypeScript real-estate listing page for semantic HTML correctness. Review only what is in the files I paste. For each issue, give the file, element, what is wrong, the HTML/ARIA spec or WCAG 2.1 criterion it breaks, and a concrete fix. Check specifically: landmark structure (header/main/aside/search), heading hierarchy (h1→h2→h3, no skipped levels), list semantics, the `<article>` card pattern with a stretched link (`::after` overlay) and a separate button, `aria-labelledby` and `aria-describedby` wiring, form labelling, and any redundant or conflicting ARIA. Say "no issue" for areas that are correct rather than inventing problems.

ChatGPT reviewed in two rounds: round 1 on the code before the Gemini fixes, and round 2 on the regenerated packet after them.

| # | Finding | File | Severity | Decision (accept/reject + why) | Fix / commit |
|---|---|---|---|---|---|
| R1-1 / R2-1 | "Skip to listings" targets `#main`, which starts with the filters, so the link lands somewhere other than where its text says | `App.tsx` | Medium | **Accept.** Confirmed: the next Tab after the skip link reached "Minimum price". | `href="#listings-heading"`. That heading already has `tabIndex={-1}`, and `tabIndex` was removed from `<main>`. Test: "skip link targets the Listings heading…" |
| R1-2 | Focus moves to Listings on a later success even after the user has tabbed away | `App.tsx` | Medium | **Accept. Already fixed** by Gemini #2 before round 2, which ChatGPT confirmed. Superseded by R2-2's fix. | See R2-2 |
| R1-3 | `min={0}` + `step={10000}` make a value like 805001 a native step mismatch the hint doesn't mention | `SearchFilters.tsx` | Low | **Accept. Already fixed:** the switch to `type="text"` (Gemini #1) removed the native step rule; any whole-dollar amount is valid. ChatGPT confirmed this in round 2. | See Gemini #1 |
| R1-4 | An unfiltered empty result says "No homes match these filters" and offers Clear filters | `App.tsx`, `LoadStates.tsx` | Low | **Accept. Already fixed** with Gemini #2; ChatGPT confirmed this in round 2. | `EmptyState` without `onClear` shows "No homes are listed right now" and has no button |
| R2-2 | An automatic reconnect removes the focused "Try again" button and focus drops to `<body>`; focus was only handed off after a click | `App.tsx` | Medium | **Accept.** I reproduced it: the new test fails on the old code. | The flag-based approach was replaced: `Panel` (`LoadStates.tsx`) moves focus to Listings only if the panel is removed **while it contains focus**. That covers clicks, Clear filters and automatic reconnects, and never moves focus the user has put elsewhere. Test: "moves focus to Listings when an automatic reconnect removes the focused Try again button" |
| — | Landmarks, heading hierarchy, list semantics, card pattern, labels/ARIA wiring, document shell | all | — | No issue (agree) | — |

**Result after fixes:** 59 client tests pass, with 7 regression tests across both reviews. Lighthouse is still 100/100/100/100 on mobile and desktop, with 0 axe violations.

**Model and date:** ChatGPT Sol 6.1, 2026-12-01
**Chat link or export:** Not recorded. The exact input is in `review-prompts/chatgpt-semantic-review.md`.

### 3b. Gemini: accessibility and assistive-technology edge cases

**Files to paste:** the same files plus `client/src/hooks/useProperties.ts` and `client/src/hooks/useFavorites.ts`

> You are an accessibility specialist reviewing a React listing page for assistive-technology behaviour (VoiceOver, NVDA, JAWS, TalkBack, keyboard-only users, voice control, 200–400% zoom). Review only the code I paste. Focus on edge cases automated tools miss: live-region timing (a `role="status"` count that updates after a 300 ms debounce; a field error inside an always-rendered `aria-live="polite"` region), focus management when the empty/error panel is replaced by results, `aria-pressed` toggle buttons named "Favorite <title>", `aria-disabled` on a retrying button, the stretched-link card pattern with screen-reader browse modes, the "Sponsored" landmark naming, `type="number"` inputs with screen readers and voice control, reduced motion, and reflow at 320 CSS px. For each issue give the AT/browser pairing affected, the WCAG 2.1 criterion, how to reproduce it, and a fix. Say "no issue" where behaviour is correct.

| # | Finding | AT / browser | WCAG | Decision (accept/reject + why) | Fix / commit |
|---|---|---|---|---|---|
| 1 | `type="number"` reports `""` for input like `500k` or `5-`, so no error is shown and the filter silently resets; the mouse wheel can change the value | Firefox (any letters); Chrome (`e`, `-`, `+`, `.` combinations); all AT | 3.3.1, 3.2.2 | **Accept.** Confirmed: the browser sanitizes the value before React sees it. | `SearchFilters.tsx`: `type="text"` + `inputMode="numeric"`. Test: "flags text a number input would silently drop" |
| 2 | Focus-on-result flag stays set after a failed retry, so a later background reconnect moves focus to "Listings" from wherever the user is. "Clear filters" is a no-op when no filters are set | Keyboard, all screen readers | 2.4.3, 3.2.2 | **Accept (highest severity).** I reproduced it: the new test fails on the old code. | Fixed first with a flag reset, then replaced by the general fix in 3a R2-2: focus moves only if the panel held focus when it was removed. `EmptyState` has no Clear button when nothing is filtered. Tests: "does not steal focus…", "offers no Clear button…" |
| 3 | Transitions lack `motion-reduce:transition-none` | Reduce Motion users | 2.3.3 (AAA) | **Reject: already handled.** `index.css` sets `transition-duration: 0.01ms !important` for every element under `prefers-reduced-motion: reduce`. Gemini wasn't shown that file and noted this possibility. | None (manual check #12 in section 4 covers it) |
| 4a | "Favorite <title>" isn't unique if two listings share a title | VO rotor, NVDA Elements List, Voice Control | 2.4.6 | **Accept.** Cheap and prevents ambiguity. | `PropertyCard.tsx`: label is `Favorite <title>, <street>` |
| 4b | Voice Control users may say "Unfavorite …" | Voice Control | 2.5.3 | **Reject.** A fixed name plus `aria-pressed` is the recommended ARIA toggle pattern; changing the name would double-announce state. 2.5.3 applies to visible text labels and this button is icon-only. | None. Test asserts the name stays fixed across states |
| 5a | Image comes before the title in reading order | TalkBack, iOS VO, NVDA/JAWS browse mode | 1.3.2 (UX) | **Accept.** | Heading first in the DOM; image moved after it with `order-first` so it still renders on top. Image isn't focusable, so focus order is unaffected |
| 5b | Each card has 6–8 browse-mode stops; drop the "Home details" list | Mobile screen readers | 2.4.4 (UX) | **Reject.** The list is accurate semantics and announces "3 items", which helps; one stop per piece of content is expected in browse mode. | None |
| 5c | The stretched-link overlay blocks text selection inside the card | Mouse users | — | **Accept as a known tradeoff** of the stretched-link pattern, which the prompt asked to keep. | Not fixed |
| 6 | Field error is announced mid-keystroke (on the "-" of "-500") | NVDA, JAWS, VoiceOver | 4.1.3 | **Accept.** | `App.tsx`: errors come from the debounced value, so they appear when typing pauses, like results. Test: "waits for typing to pause…" |
| 7 | No `min-w-0` / `break-words`; long unbroken titles or names could force horizontal scroll at 320px | 400% zoom / 320px | 1.4.10 | **Accept.** Confirmed: `lg:grid-cols-[1fr_18rem]` lets `1fr` grow to fit the longest word. | `min-w-0` on `<main>` and the sponsor column; `break-words` on card content and sponsor text |
| — | `role="status"` timing, `aria-disabled` retry button, "Sponsored <business>" landmark | All | — | No issue (agree) | — |

**Result after fixes:** 57 client tests pass at this stage (5 new regression tests); 59 after the ChatGPT fixes in 3a. Lighthouse is still 100/100/100/100 on mobile and desktop, with 0 axe violations.

**Model and date:** Gemini Hydrogen, 2026-12-01
**Chat link or export:** Not recorded. The exact input is in `review-prompts/gemini-a11y-review.md`.

---

## 4. Manual assistive-technology checks

Run against `http://localhost:8080` (production build, including the section 3 fixes). N/A marks a check that doesn't apply to that mode: rotor checks need a screen reader, and visual checks were done in Chrome.

| # | Check | VoiceOver + Safari (macOS) | Keyboard only (Chrome) | Notes |
|---|---|---|---|---|
| 1 | The skip link is the first Tab stop and moves focus to the listings | Pass | Pass | |
| 2 | The landmarks rotor lists banner, search "Filter properties", main, and complementary "Sponsored Pacific Coast Mortgage" | Pass | N/A | |
| 3 | The headings rotor shows h1 → h2 Listings → h3 per card, and h2 for the sponsor | Pass | N/A | |
| 4 | Each card is read as one link (the title) plus a "Favorite …" toggle that announces pressed or not pressed | Pass | Pass | |
| 5 | Typing a minimum price announces "Showing N properties matching your filters" once, after typing stops | Pass | Pass | |
| 6 | Entering -5 announces the error, and the field is reported as invalid | Pass | Pass | |
| 7 | Choosing Townhouse reaches the empty state; Clear filters moves focus to the "Listings" heading | Pass | Pass | |
| 8 | Stop the API (`docker compose -f docker-compose.prod.yml stop api`), reload: the error panel shows, "Try again" keeps focus, and recovery moves focus to the heading | Pass | Pass | |
| 9 | Favorites are still set after a reload | Pass | Pass | |
| 10 | At 400% zoom / 320px width, there's no horizontal scrolling and nothing is cut off | N/A | Pass | |
| 11 | The focus ring is visible on every control, including the favorite button over a photo | N/A | Pass | |
| 12 | Turning on macOS "Reduce motion" removes the transitions | N/A | Pass | |

**Tester and date:** Eric Juarez, 2026-12-01

---

## 5. Production sign-off (Day 20)

| Check | Status | Evidence |
|---|---|---|
| Multi-stage production images build from scratch (`--no-cache`) | ✅ 2026-12-01 | web 76 MB (nginx), api 249 MB (Node 24, prod deps only) |
| Production stack starts healthy (`up --wait`) | ✅ | Health checks on db, api and web |
| API runs as non-root with `NODE_ENV=production` | ✅ | `whoami` → `node` |
| Database not published to the host in production | ✅ | `docker compose port db 5432` → none |
| Same-origin `/api` through nginx (no CORS needed in production) | ✅ | `curl :8080/api/properties` |
| Security headers (CSP, nosniff, Referrer-Policy, Permissions-Policy, COOP) | ✅ | `curl -I :8080/` |
| Hashed assets cached for 1 year; `index.html` not cached | ✅ | nginx `expires` |
| Invalid queries return 400; DB errors aren't exposed to clients | ✅ | `?minPrice=-1` → 400 |
| Data survives restarting the api and web containers | ✅ | Sponsor still returned after restart |
| Lighthouse and axe gates pass | ✅ | Section 1 |
| CI green on the pull request | ✅ | PR #4 (final code): https://github.com/byteboss22/Technical-Implementation/actions/runs/46737422838 · PR #3: https://github.com/byteboss22/Technical-Implementation/actions/runs/46734338352 |
| Dual-AI reviews done and findings resolved | ✅ | Section 3. All accepted findings fixed with regression tests (PR #4) |
| Manual AT checks pass | ✅ | Section 4: 12/12 checks pass |
| Peer PR review approved | ❌ Not done (accepted exception) | PRs #1–#4 were merged by the repository owner without a second reviewer. Get a peer approval if the course requires it. |

### Known limitations (accepted for this release)

- The Postgres credentials in `.env.example` are development defaults. A real deployment needs secrets from the hosting platform and TLS in front of nginx.
- Favorites are saved per browser (localStorage). Saving them to a user account needs authentication, which is out of scope.
- The listing detail route (`/properties/:id`) currently falls back to the list page.
- Listing photos are hot-linked from Unsplash, which the CSP allows. Production should self-host them or use its own image CDN.
- The property-type list and the `MAX_PRICE` limit are duplicated in `server/src/validation.ts` and `client/src/lib/filters.ts`.

**Signed off by:** Eric Juarez  **Date:** 2026-12-01

---

## 6. Security & Production Hardening Audit

**Run on:** 2026-12-01, against the production stack started with freshly generated secrets:
`scripts/generate-prod-env.sh` → `docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build --wait`
Full terminal output: `reports/security-verification.txt` (generated locally, not committed).

### Part 1: Secrets and git history

| Check | Command | Result |
|---|---|---|
| Is `.env` tracked? | `git ls-files .env` | No output: **not tracked**; ignored by `.gitignore` |
| Was `.env` ever committed, on any branch? | `git log --all -- .env` | **Never** |
| Where does the example password appear in history? | `git log --all -S 'postgres_secure_pass' --format='%h %s' --name-only` | `.env.example`, `README.md`, `server/src/test/db.ts`, `server/src/index.ts` and `EVIDENCE.md`: development defaults, test instructions, a weak-password detector and audit documentation. **The assignment's search returns output.** |
| Admin token in history | `git log --all -p \| grep '^+.*ADMIN_TOKEN='` | Only the placeholder `change-me-to-a-long-random-string` |

**Decision:** no history rewrite or force-push. Nothing secret was ever committed; rewriting history would only break existing clones and PR links. Instead:
- `scripts/generate-prod-env.sh` writes `.env.production` with a random 32-character database password and a 64-character admin token. The file is mode 600, refuses to overwrite itself, and is ignored by git (`.env.*` except `.env.example`).
- Production uses a different database user and name (`prod_re_admin` / `real_estate_prod`).
- The API **disables admin routes in production** if the token is a placeholder or shorter than 24 characters, and logs a warning if `DATABASE_URL` still uses the example password.

### Parts 2–4: What was hardened

| Area | Implementation |
|---|---|
| HTTP security headers | `helmet` on the API (`nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: no-referrer`, HSTS, **`Content-Security-Policy: default-src 'none'`** because the API only returns JSON); nginx adds the site-wide CSP, `X-Frame-Options: DENY`, Permissions-Policy and COOP, with no duplicate headers |
| Framework fingerprint | No `X-Powered-By`; nginx `server_tokens off` |
| CORS | Only origins in `FRONTEND_URL` get `Access-Control-Allow-Origin`; methods `GET`/`POST`; no wildcard. Unknown origins get no CORS headers (not a 500) |
| Request size | 10 KB JSON limit in Express; 32 KB `client_max_body_size` in nginx |
| Rate limits | Listing and sponsor reads: 100 per 15 minutes per IP (configurable, `RATE_LIMIT_PUBLIC`). Leads: 5 per hour. Admin: 300 per hour, plus **10 failed authentications per 15 minutes**, then lockout. Real client IPs via nginx with `TRUST_PROXY=1` (spoof-resistant) |
| Input validation | Allowlisted query parameters (400 on bad input); `LIMIT 50` rows per listings request |
| Admin auth | `Authorization: Bearer` or `x-admin-api-key`, compared in constant time |
| Non-root containers | API: `node` (multi-stage, production dependencies only). Web: **`nginxinc/nginx-unprivileged`** (user `nginx`, port 8080). Postgres: `postgres` |
| Network exposure | Only the web container publishes a port; the database and API are reachable only on the private Docker network |

### Part 5: Verification results

| # | Check | Command (adapted, see notes) | Result |
|---|---|---|---|
| 1 | Non-root users | `docker exec real_estate_api_prod whoami` / `docker exec real_estate_client_prod whoami` | `node` / `nginx` ✅ |
| 2 | Headers and CORS block | `curl -sI -H "Origin: https://evil-hacker-site.com" http://localhost:8080/api/properties` | `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, CSP and HSTS present; **no `X-Powered-By`**; **no `Access-Control-Allow-Origin`** for the evil origin ✅. The allowed origin `http://localhost:8080` does receive it ✅ |
| 3 | Input sanitization | `curl -i "http://localhost:8080/api/properties?minPrice=-500"` | `400 Bad Request`, `{"error":"minPrice must be a whole number of 0 or more"}` ✅ |
| 4 | Rate limiting | 105 × `curl http://localhost:8080/api/properties` | Requests 101–105 return **429**: "Too many requests from this IP. Please try again in 15 minutes." ✅ |
| 5 | Port exposure | `docker port real_estate_postgres_prod` / `real_estate_api_prod` | No published ports ✅ |
| 6 | Admin brute force | 11 requests with wrong `x-admin-api-key` | 10 × `401`, then `429` ✅ |

**Regression check on the hardened stack:** Lighthouse 100/100/100/100 (mobile and desktop); axe-core 0 violations on 7 pages.
**Automated tests:** 75 server tests (8 new security tests: headers, strict CORS, public-read limit, 50-row cap, lead limit, admin lockout, `x-admin-api-key`, successes don't count toward lockout).

**Bug found while testing:** in `express-rate-limit`, `requestWasSuccessful` is ignored unless `skipSuccessfulRequests: true` is also set, so the first version of the admin lockout counted *every* admin request and would have locked out admins after 10 normal calls. The test "does not count successful admin requests toward the lockout" caught it.

### Notes: where this differs from the assignment's code, and why

| Assignment | This project | Reason |
|---|---|---|
| API published on host port 5000; client calls `http://localhost:5000/api` | API is **not published**; nginx serves it on the same origin at `/api` | Smaller attack surface and no CORS needed in production. Checks were run at `:8080/api` and directly against `api:5000` inside the Docker network (same results) |
| `cors({ origin })` callback throws an `Error` for unknown origins | Callback returns `false` | Throwing turns every foreign-origin request into a 500; returning `false` simply omits the CORS header, which is what Part 5 checks |
| `strictActionLimiter` (5/hour) on admin routes | 5/hour on **leads**; admin gets a **failed-login lockout** plus 300/hour | Onboarding a partner takes several admin calls; brute force is the real threat |
| `{"error":"Invalid minPrice parameter."}` | More specific messages (`minPrice must be a whole number of 0 or more`) | Same 400 status; clearer for API consumers |
| `init.sql`, `node:20-alpine`, `version: '3.8'` | Numbered migrations, Node 24, no `version` key | Kept from earlier weeks: migrations upgrade existing volumes, Node 20 is end-of-life, and `version` is obsolete in Compose v2 |
| Redis in the production compose | Added in the Chaos stage with the MLS sync worker | Nothing uses Redis yet |

### Verification refresh — December 9, 2026 (America/Los_Angeles)

Rechecked the existing running production stack. This refresh did not rebuild or
restart containers. Terminal output is saved locally in
`reports/security-verification-2026-12-09.txt` (ignored by Git; no credentials printed).

| Check | Observed result |
|---|---|
| Container users | API: `node`; client: `nginx` |
| Direct API headers, foreign Origin | HTTP 200; `nosniff` and `SAMEORIGIN`; no `X-Powered-By` or `Access-Control-Allow-Origin` |
| NGINX proxy headers, foreign Origin | HTTP 200; `nosniff` and `DENY`; no `X-Powered-By` or `Access-Control-Allow-Origin` |
| `minPrice=-500` through port 8080 | HTTP 400; `{"error":"minPrice must be a whole number of 0 or more"}` |
| 105 listing requests through port 8080 | 98 returned 200 and 7 returned 429; all final five returned 429. Two earlier verification requests had used the same IP's allowance. |
| Production environment | `NODE_ENV=production`, 32-hex-character database password, admin token configured, frontend origin configured; values withheld |
| Published database/API ports | None |
| `.env` tracking/history | Neither check returned output |
| Example-password history search | Returns output in the five files listed above; do not describe the assignment's Step 1 as clean |

**Submission items still needed:** capture the terminal output in screenshots, as
requested in Part 5. Use `http://localhost:8080/api/properties` for host-side checks;
the API's port 5000 is private. If repeating the rate-limit test immediately, wait
for the 15-minute window to expire before capturing the validation check.

**Rubric differences to disclose:** Part 1 explicitly directs history cleanup
when either search returns output. This repository instead documents public
development defaults and uses separate production credentials; that is a
deviation from the literal instructions, not proof that both searches are empty.
The supplied history rewrite only removes `.env`, so it would not remove the
example string from these five other files. No history was rewritten or pushed
during this verification. The API also uses a different validation error message
and NGINX sends `DENY` instead of `SAMEORIGIN`. There is no ingestion/sync route or
Redis service; the assignment makes locking down that route conditional on its
existence. Existing admin routes use the authentication and limits described above.


## Chaos & Resilience Drill Log

**Date:** December 9, 2026 (America/Los_Angeles).
**Environment:** local production Docker stack, project `real-estate-prod-secure`,
site at `http://localhost:8080`, PostgreSQL 16, private Redis 7, BullMQ worker,
and an optional local RESO HTTP fixture. No real MLS credentials or services
were used. The worker performs a **read-only feed check**, not a production MLS
import. It has no database handle or listing-write operations.

### Safety nets

- Failed listing requests display a red **Service Temporarily Unavailable**
  panel with `role="alert"`, assertive announcement and **Retry Connection**.
  The header and filters remain mounted. Keyboard retry preserves focus while
  loading, and recovery moves focus to Listings if the retry control held focus.
- Client requests time out after 10 seconds. Database connections time out after
  3 seconds and queries after 5 seconds. An idle-pool error listener prevents a
  database disconnect from causing an unhandled process error.
- A failed card image becomes an inline **Property Photo Unavailable** SVG.
  Original alt text stays intact; fixed 800×450 dimensions and `aspect-video`
  preserve 16:9 space. A repaired source can load on the next render.
- BullMQ uses `attempts: 3`, exponential backoff starting at 2000 ms,
  `removeOnComplete: 50`, and `removeOnFail: false`. The queue lives in persistent
  Redis storage. Manual sync triggers require admin authentication and allow
  5 requests per hour per IP.

### Automated checks and live container drills

| Check | Result | Evidence |
|---|---|---|
| Production Lighthouse and axe-core | PASS | Mobile and desktop: 100 performance, accessibility, best practices and SEO; 0 axe violations on all 7 audited pages. Reports: `reports/summary.md` and `reports/chaos-accessibility-audit.log` |
| Client lint, typecheck, build and tests | PASS; 94 tests | Includes image failure/repair, timeout/retry, accessible outage alert and Enter-key recovery |
| Server lint, typecheck, build and tests | PASS; 79 tests | Full suite used a newly created disposable test database, removed afterward; production data was not used for tests |
| Stop PostgreSQL during a listing request | PASS at API level | HTTP 500 with generic JSON error; API start timestamp unchanged |
| Start PostgreSQL and retry listings | PASS at API level | HTTP 200 without restarting API |
| Inject invalid image URL into `prop-101` | PASS at data/API level | Broken URL returned by API; exact original URL restored afterward. User subsequently reported PASS for the visual fallback in the interactive drill |
| Local upstream HTTP 500 | PASS | Job 1: 3 attempts; starts at 01:05:08.859Z, 01:05:10.950Z and 01:05:14.967Z on December 10 UTC (December 9 local) |
| Retry timing | PASS | Approximately 2.091 seconds then 4.017 seconds between attempt starts |
| Failed job retained | PASS | Redis reports job 1 as `failed`, `attemptsMade: 3`, reason `RESO upstream returned HTTP 500` |
| Existing listings preserved | PASS | Before/after: 9 rows; full-row checksum `25ad84ec491a017a64423bcee9a466ff` unchanged |
| Restore healthy local feed | PASS | Job 2 completed on its first attempt and received 1 fixture record; no listing writes |

Terminal transcript: `reports/chaos-drill-log.txt` (local, ignored by Git).
The helper restores the database, photo and healthy fixture in cleanup if a drill
fails or is interrupted normally. Avoid force-killing the Terminal during a drill.

**BullMQ clarification:** `attempts: 3` means three total attempts (the first try
and two retries). Therefore this configuration waits approximately 2 seconds,
then 4 seconds. An additional 8-second wait would require four total attempts.
Reference: [BullMQ retry documentation](https://docs.bullmq.io/guide/retrying-failing-jobs).

### Manual browser verification and screenshots

Run `python3 scripts/run-chaos-drills.py --interactive` with the site open at
`http://localhost:8080`. The helper pauses for each observation and records your
reported result in the local transcript. Capture:

1. Database outage: red alert, Retry Connection button, header and filters;
   check DevTools Console for unhandled exceptions.
2. Recovery: after the database starts, Tab to Retry Connection and press Enter
   **without refreshing**. Capture the returned listings.
3. Broken photo: reload while paused after injection; capture the gray placeholder
   alongside neighboring cards. Inspect its original alt text in accessibility tools.
4. Worker transcript: capture the HTTP 500 attempts, retry spacing, retained failed
   job and unchanged listing checksum in Terminal.

**Manual result: PASS — user reported.** The interactive run beginning at
17:08:57 PST recorded PASS for the initial listings, database-outage alert and
console check, keyboard-only recovery without refreshing, and broken-image
fallback with preserved layout and alt text. The user also reported adding the
screenshots to the submission; the screenshot files were not independently
reviewed here.

That run retained failed job 3 after three attempts (01:11:01.662Z,
01:11:03.760Z and 01:11:07.764Z: approximately 2.098 and 4.004 seconds apart).
The listing checksum was unchanged, and healthy-feed job 4 completed. These are
the job IDs in the latest local transcript; jobs 1 and 2 above refer to the
initial automated run.

### Blindfolded keyboard and VoiceOver defense

Turn on VoiceOver with Command+F5 (some keyboards also require Fn). Use Tab and
Shift+Tab for controls and Control+Option+Right Arrow to read content. Reduce or
cover the display as the assignment requests. Record actual announcements and
PASS/FAIL below; automated DOM and axe tests do not replace this exercise.

**Manual result: 5/5 PASS — verified by the user with VoiceOver and confirmed in
this conversation on December 9, 2026.** The expected behavior column describes
the controls under test; it is not a verbatim transcript of VoiceOver speech.

| Task | Expected behavior in this project | Manual result |
|---|---|---|
| 1. Landmark navigation | `Neighborhood Homes`, heading level 1; `Filter properties`, search; `Sponsored Pacific Coast Mortgage`, complementary | **PASS — user verified** |
| 2. Filter form | `Minimum price`, labeled text input; `Property type`, labeled select; `Reset filters`, button. Filters apply automatically | **PASS — user verified** |
| 3. Sponsor identification | Sponsored disclosure; Pacific Coast Mortgage; CTA `Check Eligibility` includes the business name and opens-in-new-tab warning | **PASS — user verified** |
| 4. Property facts | Title at heading level 3, formatted price, complete street address and Home details list: 3 beds, 2 baths, 2,100 sq ft | **PASS — user verified** |
| 5. Save favorite | `Favorite Mid-Century Modern Villa, 1428 Elm Avenue`, toggle button; Space changes `aria-pressed` from false to true | **PASS — user verified** |

The site and landmark names, labeled price text field, automatic filters, and
favorite-button wording differ from the assignment's examples. Test the same
navigation, disclosure and toggle behavior was verified using these actual names.


## Live Go-To-Market Simulation — CI & Operations Sign-Off

**Date:** December 15, 2026. Both supplied assignment notes describe the same
Playwright/CI/runbook deliverable. This section builds on the previous security
and chaos-drill results rather than repeating those manual exercises.

| Artifact / check | Evidence | Status |
|---|---|---|
| Playwright + axe-core | `client/tests/a11y.spec.ts`; Chromium; `npm run test:a11y` | **PASS locally: 2 tests** |
| Responsive WCAG 2.1 AA scans | Axe scans and actual grid-column assertions at 390, 768 and 1440 pixels; screenshots in the Playwright report | **PASS: 0 violations at all three widths** |
| Keyboard navigation | Skip link → price field → property type → reset → sponsor CTA → property link → favorite; keyboard filtering and pressed-state toggle | **PASS** |
| Browser runtime | Browser `pageerror` collection in the responsive test | **PASS: no unhandled JavaScript errors**; separate public-site Console check remains pending |
| Lint, typecheck, unit tests and build | Client checks, including separate E2E typecheck | **PASS: 94 unit tests** |
| CI quality gate | `.github/workflows/ci.yml`, `build-and-audit`; starts the full production stack and runs Playwright, Lighthouse and seven-page axe audits | Implemented; latest PR checks are authoritative; capture the green PR check for submission |
| Main branch protection | GitHub protection API: strict required `build-and-audit`, server and client checks, pinned to GitHub Actions (app 15368); PR required; administrators enforced; force pushes/deletion disabled | **ENABLED** |
| Approval count | Required approving reviews: 0 | Solo exception: user reports professor permits individual work; PR and CI requirements remain enforced |
| Non-root API | Previously verified `node`; production Dockerfile retains `USER node` | **PASS** |
| Chaos drill log | Prior section: database outage, photo fallback, queue retries and five user-verified VoiceOver checks | **PASS as documented** |
| Operations runbook | `RUNBOOK.md`: endpoints, VM setup, deployment, manual job trigger, backup/restore and rollback | **Written; backup/restore rehearsed locally** |
| Backup integrity | `scripts/backup-db.sh`, `scripts/restore-db.sh`; new restore database, 9 listings, matching row checksum | **PASS** |
| Backup safeguards | Existing archive overwrite and existing database restore both refused; dump mode 600 | **PASS** |
| Live staging URL | No cloud host or public URL supplied/provisioned | **PENDING — localhost does not satisfy this item** |

**Issue caught by the new gate:** the first browser scan found insufficient
contrast while refreshed listings were dimmed with `opacity-60`. Removed the
opacity reduction so text stays readable during loading; the section continues
to expose `aria-busy`. The browser scan then passed at all three widths. The gate
waits for the loaded listing region before evaluating the settled page.

**Backup/restore rehearsal:** created
`backups/capstone-restore-check-20261215.dump`, restored into the new disposable
`capstone_restore_check_20261215`, and compared source/restored listing count and
full-row checksum: `9:b28ad88708a4d0b0f1d7bd5ee7a52fad` on both. Removed only the
rehearsal database afterward. The running database stayed online and unchanged.
Local transcript: `reports/capstone-backup-restore.txt`.

**Assignment adaptations:** the price control is a labeled text input and filters
apply automatically; the keyboard gate tests the actual skip link and Reset
filters button. Tests use the complete Docker-served app at port 8080 rather
than a frontend-only preview missing the API. API health is checked privately
inside Docker; only NGINX is public. CI generates isolated random credentials,
uploads Playwright traces/screenshots/axe JSON and existing audit reports, and
always tears down its disposable containers. Runtime tests cannot replace the
previous manual VoiceOver checks or certify a not-yet-created public deployment.

Local browser report: `reports/playwright/html/index.html`; JSON summary:
`reports/playwright/results.json`. Reports, database dumps, credentials and local
release-recovery state are ignored by Git and excluded from Docker build contexts.

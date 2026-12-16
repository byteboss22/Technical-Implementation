# Live Go-To-Market Simulation — CI & Production Operations

**Repository:** [Technical-Implementation](https://github.com/byteboss22/Technical-Implementation)

**Local verification date:** December 15, 2026

- **Automated accessibility:** Added `@playwright/test` and `@axe-core/playwright`. The two Chromium tests check WCAG 2.1 AA at 390, 768 and 1440 pixels and verify the corresponding one-, two- and three-column layouts. The keyboard test covers the skip link, minimum-price input, property-type dropdown, reset button, sponsor CTA, property link and favorite toggle. Local result: **2 passed**, with zero axe violations at all three widths and no unhandled browser JavaScript errors.
- **CI quality gate:** The `build-and-audit` job depends on server and client lint, typecheck, unit-test and build checks. It starts the full PostgreSQL/Redis/API/NGINX production stack, runs Playwright and retains the existing Lighthouse and axe audits. Reports include browser screenshots, axe JSON and failure traces. CI uses isolated generated credentials and cleans up its disposable containers. Capture the PR's green `build-and-audit` check as submission evidence.
- **Branch protection:** `main` requires a pull request and successful `build-and-audit`, server and client checks from GitHub Actions. Branches must be up to date; administrators must follow the rule; force pushes and branch deletion are disabled. Required teammate approvals are set to **0** because the professor permits solo work, as reported by the student. This is the explicit exception to the handout's team-review requirement.
- **Operations runbook:** `RUNBOOK.md` documents the actual public/private endpoints, Ubuntu VM setup, credential generation, deployment updates, manual queue trigger, database backup/restore and emergency rollback. The worker remains the previous assignment's read-only test-feed checker, not a licensed MLS ingestion service.
- **Tested recovery:** A custom-format database backup restored into a new disposable database with all nine listing rows and a matching source/restored checksum. The helpers refused backup overwrite and restore into an existing database. The live local database stayed online and unchanged.
- **Issue fixed:** The browser gate caught insufficient text contrast while the listing grid was dimmed during a refresh. Removed the opacity reduction; the page keeps its accessible loading state and passes the scans. The existing 94 client unit tests, lint, TypeScript checks and frontend build pass.
- **Previous work:** Security hardening, non-root containers, chaos-drill results and the five user-verified VoiceOver passes remain documented in `EVIDENCE.md`.

**Differences from the examples:** Tests use accessible labels rather than hardcoded generated IDs, include the existing skip link, and test automatic filtering with a Reset filters button. The complete app runs through NGINX at port 8080 locally; API health is checked privately inside Docker. PostgreSQL, Redis and API ports remain unpublished.

**Public staging — still pending:** No cloud server or public staging URL has been provisioned or verified. Localhost is not a live staging URL. Complete cloud deployment, external responsive-layout and Console checks, and add the actual URL and screenshot before presenting this as the complete capstone sign-off.

**Evidence to submit:** PR checks showing `build-and-audit` passing; non-root API user output; the earlier chaos screenshots and log; `RUNBOOK.md` and backup/restore results; and the real public staging URL/page once deployed.

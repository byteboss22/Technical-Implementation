# Chaos & Resilience Testing — Break the System

**Repository:** [Technical-Implementation](https://github.com/byteboss22/Technical-Implementation)

**Test date:** December 9, 2026

- **Safety nets:** Added an accessible red error alert and Retry Connection button, a 10-second client request timeout, and a gray Property Photo Unavailable SVG for failed card images. The fallback preserves the original alt text and 16:9 image space. PostgreSQL connection and query timeouts keep requests bounded; an idle-connection error handler keeps the API alive during database disconnects.
- **Database disconnect drill:** Stopped the local production PostgreSQL container. Listing requests returned HTTP 500 while the API process remained running. After restarting PostgreSQL, listing requests recovered to HTTP 200 without an API restart. Automated React tests verify that the header and filters remain available and that pressing Enter on Retry Connection restores listings and removes the alert. The interactive drill recorded a user-reported PASS for the outage display and keyboard-only recovery without refreshing.
- **Malformed-media drill:** Replaced the image URL for `prop-101` with an invalid domain and confirmed that the API returned it. Restored the exact original URL afterward. Component tests verify the SVG fallback, preserved alt text, 16:9 layout classes, and recovery when the source changes. The interactive drill recorded a user-reported PASS for the rendered fallback, layout and alt text.
- **Upstream HTTP 500 drill:** Added private Redis, a BullMQ queue/worker, and an authenticated manual trigger with a 5-per-hour limit. Using a local test feed, the job failed three times, with approximately 2.1-second and 4.0-second waits, then remained in Redis's failed queue. All nine listing rows had identical before/after checksums, and the API kept responding. Restored the healthy test feed and confirmed a subsequent job completed.
- **Automated validation:** Client lint, typecheck, tests and build passed, with 94 tests. Server lint, typecheck, tests and build passed, with 79 tests; the integration suite used a disposable test database.
- **Production audit:** Lighthouse scored 100 for performance, accessibility, best practices and SEO on both mobile and desktop. axe-core reported 0 violations across seven pages.
- **Manual VoiceOver defense:** All five tasks passed in user-performed testing: landmark navigation, labeled filters, sponsor identification, property facts, and the favorite toggle announcing its pressed state. Results are recorded as user-verified in `EVIDENCE.md`.
- **Evidence:** The `Chaos & Resilience Drill Log` section of `EVIDENCE.md` contains the results and manual checklist. Local terminal output is saved in `reports/chaos-drill-log.txt`.

**Changes from the assignment examples:**

- Production runs at `http://localhost:8080`; NGINX proxies the API privately.
- The failure drill uses a deterministic local HTTP fixture instead of a real RESO service or `httpstat.us`. The worker validates feed responses read-only; it does not import licensed MLS data.
- BullMQ `attempts: 3` means three total attempts, so there are two waits: 2 seconds and 4 seconds. An 8-second third wait would require four total attempts.
- The existing site is named Neighborhood Homes. Its minimum-price control is a labeled text field, and filters apply automatically. The VoiceOver checklist records these actual controls rather than claiming the sample's dropdown/submit-button announcements.
- Sponsor links now open in a new tab and include an accessible warning and sponsor name.

**Screenshot evidence:** The user reported adding the new drill screenshots to the submission. They cover the outage alert, keyboard-only recovery, image fallback and worker retry output. The screenshot files were not independently reviewed here. The five-task VoiceOver defense is complete, with all tasks marked PASS based on the user’s confirmation.

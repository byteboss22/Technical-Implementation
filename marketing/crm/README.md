# Phase 2: Lead Sourcing and Pipeline

[`prospects.csv`](prospects.csv) holds the launch pipeline: **100 prospects, 50 realtors and 50 sponsors**, in Pasadena / Los Angeles / Long Beach. Open it in Excel, Numbers or Google Sheets (File ▸ Import).

> **All prospects are fictional.** Names and companies are invented. Emails use the reserved `.example` domain, so nothing can be delivered, and phone numbers use 555-0100 to 555-0199, the range reserved for fiction. The lead sources are labeled "(simulated)": this shows *where* real leads would come from, not data taken from them. Regenerate the file with `node marketing/tools/generate-prospects.mjs`.

## Composition

| Segment | Count | Targeting rule from the plan |
|---|---|---|
| Realtors, boutique brokerages | 34 | 5+ active listings in the territory; skip mega-teams at first (they decide slowly) |
| Realtors, solo agents | 16 | Same; solo producers decide fastest |
| Mortgage originators | 30 | "Branch Manager" or "Senior Loan Officer" at regional lenders, found through NMLS Consumer Access or LinkedIn |
| Title and escrow | 8 | REIA and chamber of commerce directories |
| Home inspection | 6 | REIA and chamber directories |
| Home insurance | 6 | Chamber directory and LinkedIn |

Six rows (P001–P006) are the partners already in the app's demo data, and their status matches the database:

| ID | Partner | In the app |
|---|---|---|
| P001 | Dana Whitfield, Arroyo & Oak Realty | `agent-01`: Profile seat; featured `prop-104` |
| P002 | Priya Raman, Eastside Modern Homes | `agent-03`: Profile seat; featured `prop-108` |
| P003 | Marcus Reyes, Harbor Light Properties | `agent-02`: listing agent, no paid seat |
| P004 | Pacific Coast Mortgage | `spon-01`: Header Showcase, live |
| P005 | Foothill Shield Home Insurance | `spon-02`: Property Detail Exclusive, live |
| P006 | Apex Lending Group | `spon-03`: preview link `apex-la-demo-7f3k` |

## Columns

The first seven columns are the schema from the assignment. The rest support running the sequences.

| Column | Meaning |
|---|---|
| ID | Stable row ID (P001–P100) |
| Company / Name | Brokerage or business. Solo agents show "(solo agent)" |
| Contact Name | The decision-maker we email |
| Role | Their title |
| Category | `Realtor (Boutique)`, `Realtor (Solo)`, `Mortgage Originator`, `Title & Escrow`, `Home Inspection`, `Home Insurance` |
| Direct Email | Fictional (`.example`) |
| Phone | Fictional (555-01xx) |
| Target Neighborhood | Where they work. Sponsors: region or "County-wide" |
| Active Listings | Realtors only (the qualification threshold is 5+) |
| Lead Source | The channel the lead would come from |
| Best-Fit Tier | The offer to lead with (see [01-offers.md](../01-offers.md)) |
| Status | Pipeline status (below) |
| Outreach Stage | Where they are in the sequence (below) |
| Last Touch | Date of the last contact (YYYY-MM-DD) |
| Next Action | The next concrete step |
| Notes | Replies, objections, app IDs |

### Status values

| Status | Meaning |
|---|---|
| Prospect | Qualified, not contacted |
| Contacted | At least one touch sent, no reply yet |
| Engaged | Replied with interest or questions |
| In Review | Demo done or pricing sent; deciding |
| Won | Paying, or on a trial with a start date |
| Nurture | Not now; check back next quarter |
| Lost | Declined or opted out. **An opt-out is permanent: never email again** (CAN-SPAM) |

### Outreach stage values

`Not contacted` → `Cold Email 1 (Day 1)` → `Value Demo (Day 4)` or, for realtors, `(Day 5)` → `Break-up (Day 8)` → `Demo Scheduled` → `Onboarding` → `Live`; or `Closed-Lost` / `Opted out`.

## Working rules
1. **One sequence at a time per contact.** Stop the sequence as soon as they reply.
2. **Update Status, Outreach Stage, Last Touch and Next Action** after every touch or reply.
3. **Supply limits:** there is one Header Showcase slot and one Property Detail slot per territory, and both are filled. New lender and insurer leads get the **waitlist**, a **zip-code slot**, or the **newsletter waitlist**, never a promise of a slot that's taken.
4. **Featured spots are capped at 3.** After the role-play, all 3 are committed (prop-104, prop-108, and P007's 1187 North Mentor trial), so new realtors get the waitlist version of Sequence B.
5. **Outreach results go in [`outreach-updates.json`](outreach-updates.json)**, not straight into the CSV. The generator applies them on top, so regenerating never loses them. Opt-outs stay there permanently.

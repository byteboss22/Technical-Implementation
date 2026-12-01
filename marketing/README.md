# Marketing Implementation

Go-to-market plan for **Neighborhood Homes**, launching in **Pasadena / Los Angeles / Long Beach**. Each phase of the assignment has a document here, and every offer is backed by a working feature in the app.

> **Simulation:** all prospects, partners, companies and contact details are **fictional** (`.example` emails, 555-01xx phones). No outreach is sent to real people; replies are role-played by ChatGPT and Gemini. Payment uses Stripe **test mode**. Sample reports use **synthetic** traffic and are labeled as such.

## Phases

| Phase | Document | What's in it |
|---|---|---|
| 1. Value proposition and packaging | [01-offers.md](01-offers.md) | Two audiences, 3 sponsor tiers and 2 realtor tiers with founding prices, provable claims, a traffic sanity check, compliance summary |
| 2. Lead sourcing and pipeline | [crm/](crm/) | 100-prospect CRM ([prospects.csv](crm/prospects.csv): 50 realtors, 50 sponsors), schema, status and stage definitions, working rules |
| 3. Outbound sequences | [outreach/](outreach/) | [Sequence A](outreach/sequence-a-sponsors.md) (sponsors, 3 touches), [Sequence B](outreach/sequence-b-realtors.md) (realtors), [compliance](outreach/compliance.md), [ChatGPT/Gemini role-play prompts](outreach/roleplay/), [outreach log](outreach/outreach-log.md) |
| 4. Pitch, demo and close | [pitch/](pitch/) | [10-minute demo script](pitch/demo-script.md) with objection handling, [onboarding checklist](pitch/onboarding-checklist.md) (Stripe test mode, assets, admin API) |
| 5. Retention and referrals | [retention/](retention/) | Report definitions, [sample reports](retention/sample-reports/), report email, quarterly review, realtor-to-lender flywheel with RESPA guardrails |

## Offers and the features behind them

| Offer | Price (founding) | Feature in the app | Where |
|---|---|---|---|
| Header Showcase Sponsor | $500/mo per territory | Banner directly beneath the search filters; one per territory (database-enforced) | `/`, `placement: header` |
| Property Detail Exclusive | $300/mo | The only sponsor banner on listing pages | `/properties/:id`, `placement: detail` |
| Newsletter Inclusion | $150/send | *Waitlist: no subscriber list yet* | — |
| Featured Property Spot | $95/listing/mo (30 days free) | Top-three placement for matching searches, "Featured" badge with paid-placement disclosure, max 3 | `PUT /api/admin/properties/:id/featured` |
| Agent Profile & Direct Contact | $150/mo | "Schedule a tour" / "Message" dialog; inquiries go only to the listing agent | `POST /api/leads` |
| Outreach previews | — | Private `/?sponsorPreview=<token>` links, labeled and never tracked | `POST /api/admin/sponsors` |
| Monthly reports | included | Viewable impressions, unique clicks, CTR, eCPC vs. benchmark; bots excluded | `npm run report` |

## Tools
| Script | Purpose |
|---|---|
| [tools/generate-prospects.mjs](tools/generate-prospects.mjs) | Regenerates the fictional CRM (deterministic) |
| [tools/simulate-traffic.sql](tools/simulate-traffic.sql) | Seeds one month of synthetic traffic into the **dev** database for report demos |

## Status

| Item | State |
|---|---|
| Offers, CRM, sequences, demo script, onboarding, retention playbook | Done |
| Role-play outreach | **Done.** ChatGPT (sponsors): 2 of 4 engaged. Gemini (realtors): 1 trial + Profile call, 1 engaged, 1 opt-out. Both sequences revised to v2; see [outreach/outreach-log.md](outreach/outreach-log.md) |
| Product gaps found by the role-plays | Listing intake, NMLS ID and agent intake: **fixed**. Lead emails and file upload: open. See [pitch/onboarding-checklist.md](pitch/onboarding-checklist.md#product-gaps-found-during-onboarding-backlog) |

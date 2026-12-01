# Phase 1: Value Proposition and Packaging

**Platform:** Neighborhood Homes, a single-market property search site
**Launch territory:** Los Angeles County, starting with Pasadena, Altadena, Eagle Rock, Silver Lake and Long Beach
**Status:** pre-launch simulation. Prices are founding rates, and all prospects and partners in this folder are fictional.

## Who we sell to and why they buy

| Audience | Who | What they want | What we offer that portals don't |
|---|---|---|---|
| **Sponsors** | Mortgage brokers and loan officers, title and escrow, home insurers, inspectors | Qualified financing leads: buyers who are actively shopping and comparing payments | **One sponsor per placement per territory**, enforced by the database, so no competitor ad sits next to theirs. Placement directly beneath the search filters, where every search starts. |
| **Realtors** | Solo listing agents, buyer's agents, boutique brokerages (5+ active listings) | Visibility for their listings and their own name in the neighborhood | Inquiries go **only to the listing agent**, never resold or routed to competing agents. No portal clutter around their listing. |

### Proof points we can back up today

Only make claims that appear in this table. Each one has evidence a prospect can check.

| Claim | Evidence |
|---|---|
| Fast, stable pages | Lighthouse performance 99–100 (mobile and desktop) and layout shift 0, measured in CI on every change ([EVIDENCE.md](../EVIDENCE.md)) |
| Accessible to every buyer | Lighthouse accessibility 100, 0 axe-core violations on 7 page states, manual VoiceOver and keyboard checks |
| One sponsor per slot | Unique database index; a second active sponsor for the same slot is rejected (API test: "enforces one active sponsor per placement and territory") |
| Inquiries go only to the listing agent | `POST /api/leads` delivers to the listing agent's email and nowhere else; the agent's email is never sent to browsers |
| Honest reporting | Impressions count only when at least 50% of a placement is on screen for 1 second; clicks are de-duplicated per page view; bots and our own test traffic are excluded |

Don't claim traffic numbers, buyer counts or "sub-second" anything until real data supports it.

---

## Sponsor tiers

| Tier | Placement in the app | What's included | Founding price | Inventory |
|---|---|---|---|---|
| **Header Showcase Sponsor** | Banner directly beneath the search filters on the listings page (`placement: header`) | Logo, headline up to 65 characters (60 recommended), one call-to-action button to a UTM-tagged URL, monthly report | **$500/month** per territory (range $350–$650); a single zip code is $350 | **1 per territory** |
| **Property Detail Exclusive** | Beside every listing's details (`placement: detail`) | The only financing or insurance banner on property pages, same assets, monthly report | **$300/month** (range $200–$400) | **1 per territory** |
| **Newsletter / Update Inclusion** | Featured block in the bi-weekly email roundup to registered users | One placement per send | **$150/send** | **Waitlist only.** There are no registered users or newsletter yet, so don't sell this until there's a list to send to. |

**Founding partner offer (both paid sponsor tiers):** 50% off month 1, month-to-month, cancel any time.

## Realtor partner tiers

| Tier | Placement in the app | What's included | Founding price | Inventory |
|---|---|---|---|---|
| **Featured Property Spot** | Guaranteed top-three placement in the results grid (only for searches the listing matches), visible "Featured" badge | 30-day placement per listing, monthly report (impressions, clicks, inquiries) | **$95/listing/month** (range $75–$120). **First 30 days free** for founding agents. | **Max 3 featured listings at once** in the territory, enforced by the API |
| **Agent Profile & Direct Contact** | "Schedule a tour" and "Message" buttons on all the agent's listings | Inquiries delivered straight to the agent's email; never resold or shared | **$150/month** flat seat | Unlimited |

### Disclosure rules (non-negotiable)
- Featured listings always show the visible "Featured" badge, and screen readers hear "paid placement". A note under the results says Featured listings are paid placements (FTC endorsement and advertising guidance).
- Sponsor banners are always labeled "Sponsored", and their links are marked `rel="sponsored"`.

---

## Pricing sanity check: what traffic makes each tier worth it?

Sponsors will compare our **effective cost per click (eCPC)** with the **$2.50–$4.50 CPC** they pay on Google or Facebook for real estate ads. To land inside that range:

| Tier and price | Unique clicks needed per month for eCPC ≤ $4.50 | Viewable impressions needed at 1% CTR | …at 0.5% CTR |
|---|---|---|---|
| Header Showcase, $500 | 112 | 11,200 | 22,400 |
| Header Showcase, founding month ($250) | 56 | 5,600 | 11,200 |
| Property Detail Exclusive, $300 | 67 | 6,700 | 13,400 |
| Featured Property Spot, $95 | 22 | 2,200 | 4,400 |

**What this means for the pitch:**
- Before there's real traffic, lead with **exclusivity, audience quality and reporting transparency**, not CPC. The founding discount is how early partners share the traffic risk.
- Monthly reports compare eCPC with the benchmark honestly, including when we're **above** it. Lowering the price or extending the free period is better than losing trust.
- Revisit prices after the first full month of real data.

---

## Compliance checklist for offers (summary, not legal advice)

| Area | Applies to | Rule we follow |
|---|---|---|
| **RESPA Section 8** | Lender, title and insurance sponsors (settlement service providers) | Sponsors pay a flat monthly **advertising fee at fair market value** for a placement. We **never** charge per referral or per closed loan, and never pay or reward realtors for steering buyers to a sponsor. |
| **NMLS ID** | Mortgage sponsors | Mortgage ads must show the company's (and, where applicable, the loan officer's) NMLS ID. Collect it at onboarding. **Product gap:** the banner has no NMLS field yet, so until one is added, include the ID in the headline or on the landing page. |
| **California DRE** | Realtors | Listing pages show the agent's DRE license number (implemented on the detail page). |
| **Fair Housing Act** | Everyone | Targeting is by **geography and listing only**. We never offer targeting by race, religion, national origin, sex, disability, familial status or other protected characteristics. |
| **FTC advertising disclosures** | Featured and sponsored placements | Always labeled, as above. |
| **CAN-SPAM** | All outreach emails | See [outreach/compliance.md](outreach/compliance.md). |

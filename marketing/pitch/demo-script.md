# Phase 4: 10-minute screen-share demo

**Goal:** a booked start date at the end of the call.
**Setup (5 minutes before):**
- Production build running: `docker compose -f docker-compose.prod.yml up -d --wait` → http://localhost:8080. Use the production build: it's the one that scores 99–100.
- For a **sponsor** prospect, create their preview first ([onboarding-checklist.md](onboarding-checklist.md), step 3) and open `/?sponsorPreview=<token>` in a tab.
- For a **realtor** prospect, have one of their listings (or a seed listing) open in a second tab.
- A third tab with any big portal's listing page, for contrast. Don't name or disparage competitors on the call; just let the prospect compare.

---

## Minute 1–2: acknowledge the problem
> "Before I show you anything: what's frustrating you about where your [leads / listing exposure] come from today?"

Listen, then mirror back in one sentence. Common answers:
- **Lenders:** "Portal leads are shared with three other lenders." / "Cost per lead keeps rising."
- **Realtors:** "Portals sell my listing's inquiries to other agents." / "Pages are slow and full of ads."

## Minute 3–5: show the live platform
Switch to http://localhost:8080 (or their preview link).

| Show | Say | Proof on screen |
|---|---|---|
| The listings page loading | "Fast, stable pages, which is what Google rewards and buyers expect on a phone." | Lighthouse 99–100 and layout shift 0 (see [EVIDENCE.md](../../EVIDENCE.md)) |
| **Sponsor:** their preview banner directly beneath the filters | "This is where every buyer starts a search. One sponsor here, no competing lender beside you." | "Sponsored" label, "Preview: not live yet" |
| **Realtor:** a Featured card at the top of the grid | "Featured listings lead the grid for matching searches, clearly labeled." | Featured badge, disclosure line |
| Type a minimum price, such as 800000 | "Results update as buyers type: no reloads." | Live result count |
| Open a listing → "Schedule a tour" | "**Realtors:** the inquiry goes to you, only you. **Sponsors:** this page carries one exclusive financing or insurance banner." | Dialog: "Goes directly to …" |
| Zoom to 200% / phone width | "It works for every buyer, including people using screen readers or large text." | Accessibility 100, 0 axe violations |

**Don't** quote traffic numbers we don't have. If asked: "We're in launch month. Your monthly report shows exactly what you got, compared with Google and Facebook cost per click, and the founding discount is there so you're not taking the early risk."

## Minute 6–8: the exclusivity offer
> "Each territory has **one** Header Showcase sponsor and **one** Property Detail sponsor. The system won't let us sell a second. That protects your visibility and click-through."

- **Slot open:** offer it.
- **Slot taken (LA County today):** "LA County is held through [date]. I can put you first on the waitlist, or open a zip-code slot for [area] at $350."
- **Realtors:** "Three Featured spots at a time. One is open this week."

## Minute 9–10: lock in the start date
> "Founding partners get **50% off month one**, month-to-month, cancel any time. If I send the payment link today, you'd be live on [date]. Does that work?"

Then stop talking and wait for the answer.

---

## Objection handling

| Objection | Response |
|---|---|
| "How much traffic do you get?" | "We're new, so I won't make up a number. You'll get a report on the 1st with viewable impressions, unique clicks and your effective cost per click next to the $2.50–$4.50 paid-social benchmark. If it's not worth it, cancel; there's no contract." |
| "Is this a referral arrangement?" (RESPA) | "No. It's a flat monthly advertising fee at a fixed price, the same whether you get 1 click or 100. We never charge per lead or per loan, and we don't pay anyone for referrals." |
| "Will my NMLS ID show?" | "Yes. I'll collect it at onboarding and it'll appear on the placement and the landing page." |
| "What happens to buyer data?" | "Inquiries go only to the listing agent. Our analytics use no cookies or personal data, and we don't track people who have Do Not Track or Global Privacy Control turned on." |
| "My broker has to approve listing ads." (realtor) | "Of course. I'll send a one-paragraph summary for your broker, and nothing goes live until you both say yes." |
| "Free trial, what's the catch?" (realtor) | "There isn't one. After 30 days it simply stops unless you choose the $95/month spot. No card needed for the trial." |

## After the call
- Update the CRM: Status `In Review` → `Won`, Outreach Stage `Demo Scheduled` → `Onboarding`.
- Same day: send the payment link and the asset checklist ([onboarding-checklist.md](onboarding-checklist.md)).

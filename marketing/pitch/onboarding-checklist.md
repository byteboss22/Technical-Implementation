# Phase 4: Onboarding checklist

Run this the same day a partner says yes. Commands assume the dev API on `localhost:5001` with `ADMIN_TOKEN` from `.env`:

```bash
cd ~/Documents/Github/Technical-Implementation
export ADMIN_TOKEN=$(grep ^ADMIN_TOKEN .env | cut -d= -f2)
API=localhost:5001/api/admin
```

---

## Sponsors (Header Showcase, Property Detail Exclusive)

### 1. Payment (Stripe, test mode for this simulation)
1. In the Stripe Dashboard, turn on **Test mode**.
2. Create a Product, e.g. "Header Showcase: Los Angeles County", with a **recurring monthly price** ($500, or $350 for a zip-code slot).
3. Create a **coupon**: 50% off, duration **once** (the founding offer).
4. **Payment Links ▸ New**, select the product, allow the coupon (promotion code), then copy the link.
5. Send it to the partner. In test mode, pay with card `4242 4242 4242 4242`, any future date and any CVC.
6. Record the Stripe subscription ID in the CRM Notes.

> This is a simulation, so use **test mode only**. Never put real card numbers or customer details into this project.

### 2. Collect assets

| Asset | Requirement | Why |
|---|---|---|
| Logo | Square SVG or PNG, at least 200×200px | Displayed at 64×64; 2× for sharp screens |
| Logo description | One sentence describing the logo | Alt text for screen readers (required by the API) |
| Headline | **65 characters max** (60 recommended) | The API rejects longer headlines |
| Button text | 30 characters max, an action ("Check Eligibility") | |
| Target URL | `https://…` with UTM tags: `utm_source=neighborhood-homes&utm_medium=sponsor&utm_campaign=<placement>-<territory>` | So the partner sees our traffic in their own analytics |
| **NMLS ID** (lenders) | Company NMLS #, and loan officer NMLS # if named | Required on mortgage advertising. **Product gap:** no banner field yet, so put it in the headline or on the landing page. |

### 3. Create the sponsor as a preview

```bash
curl -s -X POST $API/sponsors -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' -d '{
  "businessName": "Sunline Home Lending",
  "headline": "Pre-approved in 24 hours. NMLS #000000 (demo)",
  "ctaText": "Get Pre-Approved",
  "targetUrl": "https://example.com/?utm_source=neighborhood-homes&utm_medium=sponsor&utm_campaign=header-la-county",
  "logoUrl": "/sponsor-logos/apex-lending.svg",
  "logoAlt": "Sunline Home Lending sun logo",
  "placement": "header",
  "category": "mortgage",
  "monthlyPriceCents": 50000,
  "status": "preview"
}'
```

The response includes `id` and `previewToken`. Send the partner **http://localhost:8080/?sponsorPreview=&lt;previewToken&gt;** to approve.

### 4. Go live (after payment and approval)

```bash
# If the slot is held by another sponsor, the API answers 409. End or pause that sponsor first.
curl -s -X PATCH $API/sponsors/<id> -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' -d '{"status":"active"}'
```

### 5. Confirmation email (same day)
> Subject: You're live on Neighborhood Homes
>
> Hi [first name], your [Header Showcase] placement is live: [link]. A screenshot is attached.
> Your first report arrives on [1st of next month] with viewable impressions, unique clicks and effective cost per click. Reply any time to update your headline or offer.

Take the screenshot at desktop width. Check the banner shows the logo, headline, button and "Sponsored" label, and that the button goes to the UTM-tagged URL.

### 6. CRM
Status `Won`, Outreach Stage `Live`, Last Touch today, Next Action "Report on the 1st".

---

## Realtors

### Featured Property Spot (free 30-day trial, then $95/month)
1. Get a written **"yes"** for the specific listing. Never feature a listing without it.
2. Feature it:
   ```bash
   curl -s -X PUT $API/properties/<property-id>/featured -H "Authorization: Bearer $ADMIN_TOKEN" \
     -H 'Content-Type: application/json' -d '{"days":30,"priceCents":0}'
   ```
   The API answers `409` if all 3 spots are taken. Offer the waitlist.
3. At day 25, offer to continue at $95/month: Stripe Payment Link, then repeat the call with `"priceCents":9500`.
4. To remove a listing on request: `curl -X DELETE $API/properties/<id>/featured -H "Authorization: Bearer $ADMIN_TOKEN"`

### Agent Profile & Direct Contact ($150/month)
1. Stripe Payment Link (recurring $150/month).
2. Collect: full name, brokerage, the **email for inquiries**, phone, and **DRE license number** (shown on listing pages).
3. **Product gap:** there's no admin endpoint for agents yet. Add or update the agent with a new numbered migration (`server/db/migrations/00N_agent_<name>.sql`) setting `partner_plan = 'profile'`, or add an endpoint later.
4. Test: open one of their listings, then "Schedule a tour" → submit → confirm the inquiry reached the agent's address (dev log: `[lead] #… delivered to agent …`).

---

## Product gaps found during onboarding (backlog)
Prioritized by the role-play results ([../outreach/outreach-log.md](../outreach/outreach-log.md#product-gaps-confirmed-by-the-role-plays)):

| Priority | Gap | Raised by | Workaround today | Fix |
|---|---|---|---|---|
| **1** | **No way to add a new agent's listing** | Luis Fairbanks said yes; we couldn't deliver | Migration file | `POST /api/admin/properties` (later, a permissioned IDX feed) |
| **2** | No NMLS ID field on sponsor banners | Elena Marchetti (compliance) | Put it in the headline or landing page | Add an `nmls_id` column and show it on the banner |
| 3 | Leads are logged, not emailed | Alicia Ekwueme ("where exactly do leads go?") | Dev log | Transactional email (e.g. Postmark or SES) |
| 4 | No admin endpoint for agents | Luis's Agent Profile call | Migration file | `POST /api/admin/agents` |
| 5 | No logo upload | — | Host the file in `client/public/sponsor-logos/` | Asset upload to object storage |

# Sequence B: Listing realtors (2 touches + demo)

**Who:** CRM rows with Category `Realtor (Solo)` or `Realtor (Boutique)` that have 5+ active listings.
**Channel:** email; LinkedIn as a backup.
**Timing:** Day 1 → Day 5 (Touch 2 only **after** they said yes and the listing is live).
**Before sending:** [compliance.md](compliance.md).

**Merge fields:** `{{first_name}}`, `{{street_address}}`, `{{city}}`, `{{listing_url}}`, `{{impressions}}`, `{{clicks}}`, `{{inquiries}}`, `{{sender}}`

**Capacity check first:** featured spots are capped at **3**, and 2 are in use. Only offer the free trial while a spot is free; otherwise offer the waitlist.

---

## Touch 1: Direct recognition (Day 1)

**Subject:** Featuring your listing at {{street_address}}

> Hi {{first_name}},
>
> Saw your active listing at {{street_address}}. Clean presentation on that property.
>
> We run Neighborhood Homes, a property search site focused on {{city}} and the surrounding neighborhoods. We're offering local listing agents a **Featured spot in our results grid for 30 days at no cost**.
>
> The key difference from the big portals: **every inquiry on your listing goes straight to you**. There are no competing-agent forms, and leads are never resold.
>
> Can I feature {{street_address}} this week? Just reply "yes" and I'll have it live the same day. ✏️ *nothing goes live without their written yes*
>
> {{sender}}
> Neighborhood Homes · {{demo_url}}
>
> *[CAN-SPAM footer]*

**On "yes":** feature the listing for 30 days, free:

```bash
curl -s -X PUT localhost:5001/api/admin/properties/<property-id>/featured \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"days":30,"priceCents":0}'
```

> The grid shows it with a visible **Featured** badge (screen readers hear "paid placement"). It only appears for searches it matches.

## Touch 2: Analytics and proof (Day 5)

**Subject:** {{street_address}}: first 5 days on Neighborhood Homes

> Hi {{first_name}},
>
> Quick update. Since Monday, your featured listing at {{street_address}} has been seen **{{impressions}} times** and opened **{{clicks}} times**, and **{{inquiries}} buyer inquiries** went straight to your inbox: {{listing_url}}
> ✏️ *numbers come from the report (below). If they're small, say so plainly; don't round up*
>
> I'd love to walk you through our **Agent Profile** ($150/month): "Schedule a tour" and "Message" buttons on all your listings, with every inquiry routed straight to you. Free for a 10-minute call tomorrow at 10 AM?
>
> {{sender}}
>
> *[CAN-SPAM footer]*

**Where the numbers come from:**

```bash
curl -s "localhost:5001/api/admin/reports?month=$(date +%Y-%m)" -H "Authorization: Bearer $ADMIN_TOKEN"
# featured-listing row for the property: impressions, uniqueClicks, leads
```

---

## After the sequence
| Reply | CRM update | Next |
|---|---|---|
| Wants the Agent Profile | In Review → Onboarding | [../pitch/onboarding-checklist.md](../pitch/onboarding-checklist.md) (realtor section) |
| Happy with the free trial only | Engaged | At day 25, offer $95/month to keep the spot |
| No reply to Touch 1 | Contacted → Nurture after 14 days | Try again when they list a new property |
| "Unsubscribe" or "stop" | Lost / Opted out | **Never contact again** |
| Asks to remove the listing | Remove it right away: `DELETE /api/admin/properties/<id>/featured` | Confirm by email |

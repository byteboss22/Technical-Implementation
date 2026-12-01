# Sequence B: Listing realtors (2 touches + demo)

**Version 2** (2026-12-01): revised after the Gemini role-play; see [outreach-log.md](outreach-log.md#lessons-applied-to-the-sequences). Version 1, as sent in the simulation, is preserved in [roleplay/gemini-realtors.md](roleplay/gemini-realtors.md).

**Who:** CRM rows with Category `Realtor (Solo)` or `Realtor (Boutique)` that have 5+ active listings.
**Channel:** email; LinkedIn as a backup.
**Timing:** Day 1 → Day 5 (Touch 2 only **after** they said yes and the listing is live).
**Before sending:** [compliance.md](compliance.md). Check the CRM for opt-outs.

**Merge fields:** `{{first_name}}`, `{{street_address}}`, `{{city}}`, `{{listing_url}}`, `{{sample_listing_url}}`, `{{end_date}}`, `{{impressions}}`, `{{clicks}}`, `{{inquiries}}`, `{{sender}}`

## Before you send
1. **Capacity:** featured spots are capped at **3**. As of the role-play, all 3 are committed (prop-104, prop-108, and Luis Fairbanks's 1187 North Mentor). While they're full, send the **waitlist** version of Touch 1.
2. **New agent?** Add them and their listing through the admin API first (`POST /api/admin/agents`, then `POST /api/admin/properties` with `agentConsent: true`); see [../pitch/onboarding-checklist.md](../pitch/onboarding-checklist.md#add-the-agent-and-their-listing-new-agents). Same-day go-live is realistic now.
3. **`{{sample_listing_url}}`:** a live listing page with the inquiry form, e.g. `{{demo_url}}/properties/prop-101`, so broker-owners can check what they're agreeing to.

Edits from the assignment's template are marked ✏️, with the reason.

---

## Touch 1: Direct recognition (Day 1)

**Subject:** Featuring your listing at {{street_address}}

> Hi {{first_name}},
>
> Saw your active listing at {{street_address}}. Clean presentation on that property.
>
> We run Neighborhood Homes, a property search site focused on {{city}} and the surrounding neighborhoods. We're offering local listing agents a **Featured spot in our results grid for 30 days at no cost: no card, no contract, and it ends on its own** unless you choose to keep it at $95/month. ✏️ *day-31 terms up front (role-play lesson)*
>
> How it works for you and your seller:
> - **Every inquiry goes straight to your email.** No competing-agent forms, no lead resale, and we don't scrape or syndicate listings. ✏️ *routing and data answered before they ask (role-play)*
> - **You get a live link to share with your seller** as soon as it's up. ✏️ *seller value (role-play lesson)*
> - **See exactly what it looks like first:** {{sample_listing_url}} ✏️ *something to verify (role-play lesson)*
>
> If your brokerage needs to approve third-party placements, I'm happy to send your managing broker a one-paragraph summary. Nothing goes live without your written OK. ✏️ *brokerage sign-off (role-play lesson)*
>
> Can I feature {{street_address}}? Just reply "yes".
>
> {{sender}}
> Neighborhood Homes · {{demo_url}}
>
> *[CAN-SPAM footer]*

**Waitlist version** (all 3 spots taken): replace the offer paragraph with:
> Our three Featured spots are full right now. I'm keeping a short list for the next one (same terms: 30 days free, no card, no contract), and in the meantime I can show you the Agent Profile, which puts "Schedule a tour" and "Message" buttons on all your listings.

**On "yes":**
1. If the listing isn't on the site yet, add the agent and listing ([onboarding checklist](../pitch/onboarding-checklist.md#add-the-agent-and-their-listing-new-agents)).
2. Feature it for 30 days, free:
   ```bash
   curl -s -X PUT localhost:5001/api/admin/properties/<property-id>/featured \
     -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
     -d '{"days":30,"priceCents":0}'
   ```
3. Reply with the live link and `{{end_date}}`; see the Luis Fairbanks draft in [outreach-log.md](outreach-log.md).

The grid shows it with a visible **Featured** badge (screen readers hear "paid placement"). It only appears for searches it matches.

## Touch 2: Early results (Day 5)

**Pull the numbers first** and use them **exactly**, however small:

```bash
curl -s "localhost:5001/api/admin/reports?month=$(date +%Y-%m)" -H "Authorization: Bearer $ADMIN_TOKEN"
# featured-listing row for the property: impressions, uniqueClicks, leads
```

✏️ *Never round up, and never mention an inquiry that isn't in the `leads` table (role-play lesson: "Don't fabricate or inflate early metrics").*

**Subject:** {{street_address}}: first 5 days on Neighborhood Homes

**If there's meaningful activity:**
> Hi {{first_name}},
>
> Quick update on {{street_address}} ({{listing_url}}): since it went live, buyers have seen it **{{impressions}} times** and opened it **{{clicks}} times**{{#if inquiries}}, and **{{inquiries}} inquiries** went straight to your inbox{{/if}}.

**If the numbers are small** (we're new, so expect this):
> Hi {{first_name}},
>
> Quick, honest update on {{street_address}}: we're still a new site, so the first 5 days were modest: **{{impressions}} views and {{clicks}} opens**. Here's the live page if your seller wants to see it: {{listing_url}}. Your spot runs until {{end_date}}, and I'll send the full numbers then.

**Both versions continue:**
> If it'd help, I can walk you through our **Agent Profile** ($150/month, cancel any time): "Schedule a tour" and "Message" buttons on all your listings, with every inquiry routed straight to you. Free for 10 minutes this week?
>
> {{sender}}
>
> *[CAN-SPAM footer]*

---

## After the sequence
| Reply | CRM update (`crm/outreach-updates.json`) | Next |
|---|---|---|
| "Yes" to the trial | Engaged → In Review once the listing is live | Live link + end date (see above) |
| Questions first (routing, contract, data) | Engaged | Answer each one, plus the sample link (see the Alicia Ekwueme draft in [outreach-log.md](outreach-log.md)) |
| Needs broker approval | Engaged | Send the one-paragraph summary to the managing broker |
| Wants the Agent Profile | In Review → Onboarding | [../pitch/onboarding-checklist.md](../pitch/onboarding-checklist.md) (realtor section) |
| No reply to Touch 1 | Contacted → Nurture after 14 days | Try again when they list a new property |
| "Remove me" / "unsubscribe" | **Lost / Opted out** | **Never contact again**: no confirmation email, no future sequences |
| Asks to remove a listing | Remove it right away: `DELETE /api/admin/properties/<id>/featured` | Confirm by email |

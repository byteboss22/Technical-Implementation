# Sequence A: Mortgage brokers and home-service sponsors (3 touches)

**Version 2** (2026-12-01): revised after the ChatGPT role-play; see [outreach-log.md](outreach-log.md#lessons-applied-to-the-sequences). Version 1, as sent in the simulation, is preserved in [roleplay/chatgpt-sponsors.md](roleplay/chatgpt-sponsors.md).

**Who:** CRM rows with Category `Mortgage Originator`, `Title & Escrow`, `Home Inspection` or `Home Insurance`.
**Channel:** email; LinkedIn as a backup (connect, then send the same message).
**Timing:** Day 1 → Day 4 → Day 8. Stop the sequence as soon as they reply.
**Before sending:** [compliance.md](compliance.md). Every email ends with the CAN-SPAM footer.

**Merge fields:** `{{first_name}}`, `{{company}}`, `{{neighborhood}}`, `{{zip}}`, `{{preview_url}}`, `{{deadline}}`, `{{update_date}}`, `{{sender}}`

## Pick the version first

| Prospect | Version | What they can book today |
|---|---|---|
| Mortgage lender | **Lender** | Zip-code Header slot, **$350/month ($175 first month)**. LA County Header slot: waitlist. |
| Title / escrow | **Title** | Waitlist: Property Detail slot in the next territory; newsletter waitlist |
| Home inspection | **Inspection** | Waitlist (as Title) |
| Home insurance | **Insurance** | Waitlist (as Title) |

Rules from the role-play:
- **Say what's bookable.** Never imply a slot is available when it's a waitlist.
- **Say the site is new.** There's no meaningful traffic data yet; describe what is measured from day one instead.
- **Lenders:** address the flat fee (RESPA), the NMLS ID and pre-launch compliance approval up front.
- **The newsletter** is a waitlist for a publication that hasn't launched; say so.

Edits from the assignment's template are marked ✏️, with the reason.

---

## Touch 1: Cold email (Day 1)

**Subject (Lender):** A {{zip}} sponsor slot on Neighborhood Homes
**Subject (Title / Inspection / Insurance):** Neighborhood Homes: {{category_word}} placement waitlist

> Hi {{first_name}},
>
> We recently launched Neighborhood Homes, a fast, uncluttered property search site for buyers in Los Angeles County, starting with Pasadena, Eagle Rock and Long Beach.
>
> Unlike national portals that fill pages with banner networks, we show **one sponsor per placement per territory**. ✏️ *matches what the app enforces*

**Lender version continues:**
> Our sponsor banner sits directly beneath the search filters, where every search starts, with no competing lender beside it. The LA County slot is taken through January, but I can offer **{{zip}} today: $350/month, $175 for the first month**, month-to-month. ✏️ *price and bookability stated (role-play lesson)*
>
> It's a **flat advertising fee**, the same however many leads you get: no per-lead or per-loan charges. Your **NMLS ID appears on the ad**, and **nothing goes live until your compliance team approves it**. ✏️ *RESPA / NMLS / approval up front (role-play lesson)*

**Title / Inspection / Insurance version continues:**
> Our listing-page and search placements are booked in LA County right now. I'm keeping a short waitlist for {{category_word}} partners for our next territory, and for a newsletter placement we'll launch once we have a subscriber list. ✏️ *waitlist stated plainly; newsletter not yet launched*

> Worth 5 minutes on Thursday to see it live?
>
> {{sender}}
> Neighborhood Homes · {{demo_url}}
>
> *[CAN-SPAM footer]*

Where `{{category_word}}` is "title and escrow", "home inspection" or "home insurance".

## Touch 2: Value demonstration (Day 4)

**Subject:** Re: *(same thread)*

> Hi {{first_name}},
>
> I put together a **private preview** of a {{company}} placement for {{neighborhood}} buyers: {{preview_url}}. It's visible only through that link, labeled as a preview, and never shown to the public.
> *(Lender: a pre-approval offer **with your NMLS ID**. Title: "Open escrow with {{company}}". Inspection: "Book a pre-offer inspection". Insurance: "Get a home insurance quote".)* ✏️ *service-specific preview (role-play lesson)*
>
> To be upfront: we're **new, so there's no meaningful local traffic data yet**. What you'd get from day one is a report on the 1st with viewable impressions (at least half the ad on screen for 1 second), unique clicks and your effective cost per click. Every click carries `utm_source=neighborhood-homes`, so your own CRM or LOS can follow those leads through to [funded loans / closed orders / booked inspections / bound policies]. ✏️ *honesty and attribution (role-play lesson)*
>
> *(Lender:)* Want me to hold {{zip}} for you while your compliance team reviews it?
> *(Waitlisted:)* Want me to add you to the waitlist? I'll send an availability update by {{update_date}}.
>
> {{sender}}
>
> *[CAN-SPAM footer]*

**How to make `{{preview_url}}`** (see [../pitch/onboarding-checklist.md](../pitch/onboarding-checklist.md), step 3). Pick the headline and button for their category:

```bash
curl -s -X POST localhost:5001/api/admin/sponsors \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"businessName":"{{company}}","headline":"Pre-approved in 24 hours.","nmlsId":"{{nmls}}","ctaText":"Start Pre-Approval","category":"mortgage","targetUrl":"https://example.com/?utm_source=neighborhood-homes&utm_medium=sponsor&utm_campaign=preview","logoUrl":"/sponsor-logos/apex-lending.svg","logoAlt":"{{company}} logo","status":"preview"}'
# → share {{demo_url}}/?sponsorPreview=<previewToken>
```

## Touch 3: Final note (Day 8)

**Bookable (lender, zip slot):**
**Subject:** Founding pricing for {{zip}} ends {{deadline}}

> Hi {{first_name}},
>
> Founding pricing for the {{zip}} slot ($175 first month, then $350/month, cancel any time) ends on {{deadline}}. If it's on your list, reply and I'll send the terms for your compliance review. If not, no worries; I'll check back next quarter. ✏️ *deadline only where something is bookable (role-play lesson)*
>
> {{sender}}

**Waitlisted (title, inspection, insurance, or the county slot):**
**Subject:** Neighborhood Homes: I'll follow up by {{update_date}}

> Hi {{first_name}},
>
> No action needed. I'll email by {{update_date}} with availability for {{category_word}} placements. If you'd rather not hear from us, reply "unsubscribe". ✏️ *no fake urgency for waitlisted prospects (role-play lesson)*
>
> {{sender}}

*(Both end with the CAN-SPAM footer.)*

---

## After the sequence
| Reply | CRM update (`crm/outreach-updates.json`) | Next |
|---|---|---|
| Interested, wants a demo | Engaged → Demo Scheduled | [../pitch/demo-script.md](../pitch/demo-script.md) |
| Asks about compliance | Engaged | Send the written terms summary and NMLS mockup, as in the Elena Marchetti reply in [outreach-log.md](outreach-log.md) |
| "Not now" | Nurture | Check back in 90 days |
| No reply after Touch 3 | Nurture | One more touch next quarter, with real traffic numbers |
| "Unsubscribe" or "stop" | Lost / Opted out | **Never contact again** |

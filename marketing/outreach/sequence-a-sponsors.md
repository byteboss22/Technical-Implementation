# Sequence A: Mortgage brokers and home-service sponsors (3 touches)

**Who:** CRM rows with Category `Mortgage Originator`, `Title & Escrow`, `Home Inspection` or `Home Insurance`.
**Channel:** email; LinkedIn as a backup (connect, then send the same message).
**Timing:** Day 1 → Day 4 → Day 8. Stop the sequence as soon as they reply.
**Before sending:** [compliance.md](compliance.md). Every email ends with the CAN-SPAM footer.

**Merge fields:** `{{first_name}}`, `{{company}}`, `{{neighborhood}}`, `{{preview_url}}`, `{{offer_line}}`, `{{deadline}}`, `{{sender}}`

### Choosing `{{offer_line}}` honestly
Both territory slots are currently sold (see [../crm/README.md](../crm/README.md)), so the offer depends on the prospect:

| Situation | `{{offer_line}}` |
|---|---|
| Slot open (new territory or zip) | "We have one Header Showcase slot open for {{neighborhood}} starting in January." |
| Slot taken (LA County today) | "Our LA County slots are filled through January. I'm building a short waitlist and opening zip-code-level slots in {{neighborhood}}." |
| Title, inspection or insurance | "We're opening a Property Detail slot in a second territory and a newsletter placement once our subscriber list launches." |

Edits from the assignment's template are marked ✏️, with the reason.

---

## Touch 1: Cold email (Day 1)

**Subject:** Sponsorship opening on {{neighborhood}} home listings

> Hi {{first_name}},
>
> We recently launched Neighborhood Homes, a clean, fast property search site focused on buyers in Los Angeles County, starting in Pasadena, Eagle Rock and Long Beach.
>
> Unlike national portals that fill pages with banner networks, we show **one sponsor per placement per territory**. When buyers run a search, our sponsor banner puts your rate or pre-approval offer directly beneath the search filters, with no competing lender next to it. ✏️ *"one per category" changed to match what the app actually enforces*
>
> {{offer_line}} ✏️ *"2 founding partner spots" is only used when two slots are actually open*
>
> Do you have 5 minutes Thursday afternoon to see the placement live?
>
> Best,
> {{sender}}
> Neighborhood Homes · {{demo_url}}
>
> *[CAN-SPAM footer]*

## Touch 2: Value demonstration (Day 4)

**Subject:** Re: Sponsorship opening on {{neighborhood}} home listings *(same thread)*

> Hi {{first_name}},
>
> Following up with a quick look: I put together a **private preview** of how a {{company}} pre-approval callout would look beneath the search filters for {{neighborhood}} buyers:
> {{preview_url}}
>
> It's only visible through that link and isn't shown to the public. ✏️ *true: preview sponsors are never served publicly or tracked*
>
> If it's useful, I can hold the {{neighborhood}} spot for you before we open it to other lenders. ✏️ *only send if a slot exists; otherwise "add you to the waitlist"*
>
> {{sender}}
>
> *[CAN-SPAM footer]*

**How to make `{{preview_url}}`** (see [../pitch/onboarding-checklist.md](../pitch/onboarding-checklist.md), step 3):

```bash
curl -s -X POST localhost:5001/api/admin/sponsors \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"businessName":"{{company}}","headline":"Pre-approved in 24 hours. Local loan officers.","ctaText":"Start Pre-Approval","targetUrl":"https://example.com/?utm_source=neighborhood-homes&utm_medium=sponsor&utm_campaign=preview","logoUrl":"/sponsor-logos/apex-lending.svg","logoAlt":"{{company}} logo","status":"preview"}'
# → use the returned previewToken:  {{demo_url}}/?sponsorPreview=<previewToken>
```

## Touch 3: Final break-up (Day 8)

**Subject:** Closing founding sponsor pricing for {{neighborhood}}

> Hi {{first_name}},
>
> Our founding-partner pricing (50% off the first month, month-to-month, cancel any time) ends on {{deadline}}. ✏️ *"by end of day Friday" replaced with the real deadline of a real offer*
>
> If exclusive placement for your loan officers is on your list, just reply and I'll set it up. If not, no worries at all; I'll check back next quarter.
>
> {{sender}}
>
> *[CAN-SPAM footer]*

---

## After the sequence
| Reply | CRM update | Next |
|---|---|---|
| Interested, wants a demo | Engaged → Demo Scheduled | [../pitch/demo-script.md](../pitch/demo-script.md) |
| "Not now" | Nurture | Check back in 90 days |
| No reply after Touch 3 | Nurture | One more touch next quarter, with real traffic numbers |
| "Unsubscribe" or "stop" | Lost / Opted out | **Never contact again** |

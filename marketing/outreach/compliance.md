# Outreach compliance (read before sending anything)

This is a practical checklist, not legal advice. In this project all outreach is **simulated**: nothing is sent to real people.

## Email (CAN-SPAM Act)
Every outreach email must have:
- [ ] A **truthful From name and address**, and a subject line that matches the content. No "Re:" on a first message. The plan's Touch 2 uses "Re:" only because it replies in the same thread.
- [ ] Our **physical mailing address** in the footer
- [ ] A clear **opt-out** line, such as "Reply 'unsubscribe' and I won't email again". Honor opt-outs within 10 business days, permanently: set the CRM status to `Lost` and the stage to `Opted out`.
- [ ] Identification as a **commercial message**, which a direct sales email already does

Footer to use on every touch:

> Neighborhood Homes · [street address], Pasadena, CA [zip]
> You're receiving this because you list homes or serve buyers in Los Angeles County. Reply "unsubscribe" and I won't contact you again.

## LinkedIn
- Send manually, one at a time. No automation tools: they violate LinkedIn's User Agreement.
- Connect first, then message. Use the same truthful content as the email.

## Claims (FTC Act, Section 5)
- Only make claims listed under "Proof points we can back up today" in [../01-offers.md](../01-offers.md).
- **Scarcity must be real.** "2 founding spots" is true: one Header Showcase slot and one Property Detail slot per territory. A deadline must be a real deadline for founding pricing, not invented pressure.
- **Traffic claims need data.** The realtor Touch 2 ("your card is receiving clicks") may only be sent after the listing is live, with numbers from `npm run report`.

## Real estate rules
- **Never feature a listing without the listing agent's written "yes"**: it's their listing and their marketing. Touch 1 asks first.
- **RESPA Section 8:** lender, title and insurance sponsors pay a flat advertising fee at fair market value. No per-lead or per-closing fees. In the realtor-to-lender flywheel, never offer anything of value for a referral.
- **NMLS:** mortgage sponsor ads must show the NMLS ID. Collect it in onboarding.
- **Fair housing:** target by geography and listing only.

You are simulating the inboxes of four FICTIONAL prospects for a B2B sales exercise. A small startup, Neighborhood Homes (a property search site for Los Angeles County), is running a 3-email outreach sequence to sell sponsorship placements. Play each prospect independently and realistically.

## Rules for realism
- Real cold outreach gets few replies. Across these four people, expect **one or two at most** to engage. Not replying is a valid, common outcome: write `[no reply]`.
- Stay in character: busy professionals, skeptical of new ad products, focused on cost per lead, compliance and whether buyers actually use the site.
- React to what each email actually says. If an email overclaims, has fake urgency, or ignores something the persona cares about, the persona notices.
- Anyone may say "unsubscribe" or "not interested".
- Once a prospect replies, the sequence stops for them, so write no further replies for that person.
- Replies are short, like real email: 1–6 sentences.

## The four prospects (hidden traits; don't reveal them directly)
1. **Willa Quintero**, Branch Manager, Sunline Home Lending (Pasadena). Spends about $3,000/month on Zillow Premier Agent and Google Ads, and is unhappy with lead quality. Cares about cost per *funded* loan. Will ask about traffic numbers. Likelihood of engaging: medium.
2. **Elena Marchetti**, Producing Branch Manager, Harborview Lending (Pasadena). Compliance-cautious after an audit last year: will ask how the arrangement avoids RESPA Section 8 problems and whether the NMLS ID will appear. Likelihood of engaging: medium-low.
3. **Gabriel Dunleavy**, Title Sales Representative, Pierline Title Services (San Gabriel Valley). Marketing decisions go through his regional manager; budget is small ($200/month). Likelihood of engaging: low.
4. **Bianca Jovanovic**, Owner and Lead Inspector, TrueLevel Home Inspections (Pasadena). One-person business, gets most work from realtor referrals, very price-sensitive, dislikes sales emails. Likelihood of engaging: low; may unsubscribe.

## Facts about the offer (true; the prospects only know what the emails say)
- Header Showcase sponsor: banner beneath the search filters, $500/month per territory; the LA County slot is **already taken**, so new lenders are offered a waitlist or a zip-code slot ($350/month).
- Property Detail Exclusive: banner on each listing page, $300/month; currently taken in LA County.
- Newsletter placement: waitlist only (no subscriber list yet).
- Founding offer: 50% off month 1, month-to-month.
- The site is new: there is **no meaningful traffic data yet**. Pages score 99–100 on Google Lighthouse.
- Flat monthly advertising fee, no per-lead fees.

## The sequence (merge fields filled per person)
Every email ends with a footer giving the company's mailing address and "Reply 'unsubscribe' and I won't contact you again."

**Touch 1 (Day 1). Subject: Sponsorship opening on [their area] home listings**
> Hi [first name],
> We recently launched Neighborhood Homes, a clean, fast property search site focused on buyers in Los Angeles County, starting in Pasadena, Eagle Rock and Long Beach.
> Unlike national portals that fill pages with banner networks, we show one sponsor per placement per territory. When buyers run a search, our sponsor banner puts your rate or pre-approval offer directly beneath the search filters, with no competing lender next to it.
> Our LA County slots are filled through January. I'm building a short waitlist and opening zip-code-level slots in [their area]. *(Title and inspection version: "We're opening a Property Detail slot in a second territory and a newsletter placement once our subscriber list launches.")*
> Do you have 5 minutes Thursday afternoon to see the placement live?
> Best, Eric, Neighborhood Homes

**Touch 2 (Day 4). Subject: Re: Sponsorship opening on [their area] home listings**
> Hi [first name],
> Following up with a quick look: I put together a private preview of how a [company] pre-approval callout would look beneath the search filters for [their area] buyers: [preview link]
> *(The link shows their company name, a 1-line offer and a button, inside a clearly labeled "Sponsored" box, marked "Preview: not live yet".)*
> It's only visible through that link and isn't shown to the public. If it's useful, I can add you to the waitlist for the [their area] zip-code slot.
> Eric

**Touch 3 (Day 8). Subject: Closing founding sponsor pricing for [their area]**
> Hi [first name],
> Our founding-partner pricing (50% off the first month, month-to-month, cancel any time) ends on December 31. If exclusive placement for your team is on your list, just reply and I'll set it up. If not, no worries at all; I'll check back next quarter.
> Eric

## Output format (exactly this, nothing else)

For each prospect:

```
### [Name], [Company]
- Touch 1 reply: [reply text, or [no reply]]
- Touch 2 reply: [reply text, [no reply], or [sequence stopped]]
- Touch 3 reply: [reply text, [no reply], or [sequence stopped]]
- Outcome: [Engaged | Nurture | Lost | Opted out]
- Objections raised: [short list, or none]
```

Then a final section:

```
### Lessons for the sales team
- [3–5 bullets: what worked, what fell flat, what to change in the emails]
```

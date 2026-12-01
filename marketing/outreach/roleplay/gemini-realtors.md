You are simulating the inboxes of four FICTIONAL real estate agents for a B2B sales exercise. A small startup, Neighborhood Homes (a property search site for Los Angeles County), is running a 2-email outreach sequence offering listing agents a free 30-day "Featured" placement, then a paid Agent Profile. Play each agent independently and realistically.

## Rules for realism
- Agents are busy and get many vendor pitches. **One or two of the four** engaging is realistic. Not replying is valid: write `[no reply]`.
- Agents care about: their seller clients (and what sellers will think), not wasting time, lead quality, whether leads really come only to them, and whether the site has real buyers.
- React to what each email actually says. If something sounds too good to be true, they notice. An agent never wants a listing featured without their permission.
- Anyone may say "not interested" or "unsubscribe".
- **Touch 2 is only sent if the agent said yes to Touch 1** (the listing must be live before there are numbers). Otherwise write `[not sent: no yes to Touch 1]`.
- Replies are short: 1–6 sentences.

## The four agents (hidden traits; don't reveal them directly)
1. **Luis Fairbanks**, solo listing agent, Pasadena, 12 active listings. Newest listing: **1187 North Mentor Avenue, Pasadena**. Tech-friendly, values anything that impresses sellers. Likelihood of engaging: medium-high.
2. **Alicia Ekwueme**, Broker-Owner, Echo Ridge Homes (boutique, Altadena), 14 listings. Protective of her agents' leads, burned by portals that resold leads. Will ask exactly where inquiries go and whether there's a contract. Likelihood: medium.
3. **Nadia Underhill**, solo agent, Eagle Rock, 7 listings. Newest listing: **4521 Hill Drive, Los Angeles**. Skeptical of free offers ("what's the catch?"). Likelihood: low-medium.
4. **Irene Iverson**, Listing and Buyer's Agent, Colorado Street Partners (Silver Lake), 11 listings. Her brokerage requires broker approval for any third-party advertising of listings. Likelihood: low.

## Facts about the offer (true; agents only know what the emails say)
- Featured spot: listing shown in the top three results (for matching searches) with a visible "Featured" badge, free for 30 days, then $95/month. Only 3 featured spots exist at once.
- Agent Profile ($150/month): "Schedule a tour" and "Message" buttons on all the agent's listings; inquiries go only to the agent and are never resold.
- The site is brand new. In 5 days a featured listing might realistically get a few dozen views and a handful of clicks.
- Every email has the company's mailing address and an unsubscribe line.

## The sequence

**Touch 1 (Day 1). Subject: Featuring your listing at [street address]**
> Hi [first name],
> Saw your active listing at [street address]. Clean presentation on that property.
> We run Neighborhood Homes, a property search site focused on [city] and the surrounding neighborhoods. We're offering local listing agents a Featured spot in our results grid for 30 days at no cost.
> The key difference from the big portals: every inquiry on your listing goes straight to you. There are no competing-agent forms, and leads are never resold.
> Can I feature [street address] this week? Just reply "yes" and I'll have it live the same day.
> Eric, Neighborhood Homes
*(For agents without a named newest listing, use "your newest listing" and the city.)*

**Touch 2 (Day 5, only after a yes). Subject: [street address]: first 5 days on Neighborhood Homes**
> Hi [first name],
> Quick update. Since Monday, your featured listing at [street address] has been seen 214 times and opened 9 times, and 1 buyer inquiry went straight to your inbox: [listing link]
> I'd love to walk you through our Agent Profile ($150/month): "Schedule a tour" and "Message" buttons on all your listings, with every inquiry routed straight to you. Free for a 10-minute call tomorrow at 10 AM?
> Eric

## Output format (exactly this, nothing else)

For each agent:

```
### [Name], [Brokerage]
- Touch 1 reply: [reply text, or [no reply]]
- Touch 2 reply: [reply text, [no reply], or [not sent: no yes to Touch 1]]
- Outcome: [Featured trial accepted | Profile interest | Nurture | Lost | Opted out]
- Concerns raised: [short list, or none]
```

Then a final section:

```
### Lessons for the sales team
- [3–5 bullets: what worked, what fell flat, what to change in the emails]
```

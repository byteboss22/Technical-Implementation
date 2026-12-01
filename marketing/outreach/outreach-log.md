# Outreach log (simulated)

Each row records one touch and its simulated reply. Touches are sent to fictional prospects, and replies are role-played by ChatGPT (sponsors) and Gemini (realtors); see [roleplay/README.md](roleplay/README.md). CRM rows are updated to match.

## Sequence A: sponsors (ChatGPT role-play)

Simulated calendar: Touch 1 = 2026-12-01, Touch 2 = 2026-12-04, Touch 3 = 2026-12-08.

| Date | ID | Prospect | Touch | Reply (summary) | Outcome / CRM update |
|---|---|---|---|---|---|
| 12-01 / 12-04 | P056 | Willa Quintero, Sunline Home Lending | 1, 2 | No reply | — |
| 12-08 | P056 | Willa Quintero | 3 | "What's the regular monthly price, how many people actually search in the Pasadena zip each month, and can I track inquiries from the banner through to funded loans?" | **Engaged.** Reply drafted below |
| 12-01 | P058 | Elena Marchetti, Harborview Lending | 1 | No reply | — |
| 12-04 | P058 | Elena Marchetti | 2 | Liked that the preview is private. Needs a **written RESPA Section 8 explanation**, **where the NMLS ID appears**, and **compliance approval of the final ad** before it goes live | **Engaged.** Sequence stopped; reply drafted below |
| 12-01 → 12-08 | P070 | Gabriel Dunleavy, Pierline Title Services | 1, 2, 3 | No reply | **Nurture**, recontact 2027-03 |
| 12-01 → 12-08 | P074 | Bianca Jovanovic, TrueLevel Home Inspections | 1, 2, 3 | No reply | **Nurture**, one more email 2027-03 |

**Result:** 2 of 4 engaged (both lenders); 0 of 2 title/inspection. **Model and date:** ChatGPT Sol 6.1, 2026-12-01.

### Draft replies to engaged prospects

**To Willa Quintero (P056)**

> Subject: Re: Closing founding sponsor pricing for Pasadena
>
> Hi Willa,
>
> Straight answers:
>
> - **Price:** a Pasadena zip-code slot is **$350/month**, or $175 for the first month at founding pricing. It's month-to-month and a flat fee, the same no matter how many leads you get. The LA County header slot is taken through January, so the zip slot is what's bookable today.
> - **Traffic:** we launched this month, so I don't have a meaningful monthly search number for 91104 yet, and I won't guess. From day one you'd get viewable impressions (at least half the banner on screen for 1 second) and unique clicks, in a report on the 1st with your effective cost per click.
> - **Funded loans:** every click lands on your URL tagged `utm_source=neighborhood-homes`. If your LOS or CRM records lead source from UTM tags, you can follow those leads through to funding. We can't see your pipeline, so that last step happens on your side.
>
> Want 10 minutes on Thursday to see the placement and agree how you'd track it?
>
> Eric · Neighborhood Homes · *[CAN-SPAM footer]*

**To Elena Marchetti (P058)**

> Subject: Re: Sponsorship opening on Pasadena home listings
>
> Hi Elena,
>
> Happy to put it in writing:
>
> 1. **RESPA Section 8:** this is a flat monthly advertising fee for a fixed placement ($350/month for a zip-code slot), priced the same for every sponsor. There are no per-lead, per-application or per-closing fees, no referral payments, and we don't pay or reward agents to steer buyers to any sponsor. I'll send a one-page summary of the terms for your compliance team; they should of course make their own determination.
> 2. **NMLS ID:** it will appear on the ad itself, and on your landing page. I'll send the preview with it in place.
> 3. **Approval before launch:** nothing goes live until your team approves it. You review the private preview link, request changes, and we only switch it on after your written OK.
>
> Would a short call with you and your compliance contact be helpful?
>
> Eric · Neighborhood Homes · *[CAN-SPAM footer]*

> **Note:** "NMLS ID on the ad" depends on the **NMLS field product gap** ([../pitch/onboarding-checklist.md](../pitch/onboarding-checklist.md#product-gaps-found-during-onboarding-backlog)). Until it ships, the ID goes in the headline. Elena's reply makes this the top backlog item.

## Sequence B: realtors (Gemini role-play)

Simulated calendar: Touch 1 = 2026-12-01, Touch 2 = 2026-12-05 (sent only after a "yes").

| Date | ID | Prospect | Touch | Reply (summary) | Outcome / CRM update |
|---|---|---|---|---|---|
| 12-01 | P007 | Luis Fairbanks (solo, Pasadena) | 1 | **Yes** to featuring 1187 North Mentor Ave. Wants a live link to show his seller; asked whether the trial ends on its own | Trial accepted (takes the **3rd and last** featured spot) |
| 12-05 | P007 | Luis Fairbanks | 2 | Saw the inquiry; seller liked the exposure. Booked a 10 AM call about the Agent Profile for his other listings | **In Review / Demo Scheduled** |
| 12-01 | P008 | Alicia Ekwueme, Echo Ridge Homes (broker-owner) | 1 | Before any yes: where exactly do inquiries go (email, SMS, dashboard)? Any contract or card for the trial? Won't work with platforms that scrape or redistribute listing data | **Engaged**: reply drafted below (Gemini labeled Nurture; CRM rule: questions = Engaged) |
| 12-01 | P014 | Nadia Underhill (solo, Eagle Rock) | 1 | No reply; Touch 2 not sent | **Contacted**, Nurture on 12-15 (Gemini labeled Lost; one unanswered email isn't a loss) |
| 12-01 | P016 | Irene Iverson, Colorado Street Partners | 1 | Brokerage requires managing-broker sign-off; doesn't know the brand. **Asked to be removed** | **Lost / Opted out**: suppressed, never contact again |

**Result:** 1 of 4 accepted the trial and booked a Profile call, 1 engaged with questions, 1 no reply, 1 opt-out. **Model and date:** Gemini Hydrogen, 2026-12-01.

> **About the Touch 2 numbers:** the role-play prompt gave Gemini hypothetical figures (214 views, 9 opens, 1 inquiry) so we could see how agents react to modest early results. Gemini rightly warned that stating numbers like these on a brand-new site destroys trust if they aren't real. In live outreach, Touch 2 figures must come from `npm run report`, exactly as reported. See the Sequence B v2 changes below.

### Draft replies to engaged prospects

**To Luis Fairbanks (P007), after his Touch 1 "yes"**

> Subject: Re: Featuring your listing at 1187 North Mentor Avenue
>
> Hi Luis, thanks! 1187 North Mentor is live as a Featured listing: [listing link]. That's the page to share with your seller.
>
> To confirm: **no card and no contract**. The Featured spot simply ends after 30 days (on [date]) unless you choose to keep it at $95/month. Every inquiry from that page comes straight to your email.
>
> Eric · Neighborhood Homes · *[CAN-SPAM footer]*

> ⚠️ **Can't actually be sent yet:** the site has no way to add a new agent's listing (see the product gaps below). Today, adding 1187 North Mentor would take a database migration.

**To Alicia Ekwueme (P008)**

> Subject: Re: Featuring your Altadena listings
>
> Hi Alicia, good questions. Straight answers:
>
> 1. **Where inquiries go:** straight to the listing agent's **email**. There's no shared dashboard and no SMS yet, and no other agent or lender ever sees them. You can try the form on a sample listing: [live sample listing link]
> 2. **Contract or card:** neither. The 30-day Featured spot ends on its own unless you choose to continue at $95/month.
> 3. **Listing data:** we don't scrape or syndicate listings. A listing appears only with the listing agent's permission, and we never sell or pass on listing or lead data.
>
> One more thing to be upfront about: our three Featured spots are all in use right now, so I can put Echo Ridge first in line for the next one, or set up the Agent Profile for your agents in the meantime.
>
> Eric · Neighborhood Homes · *[CAN-SPAM footer]*

**Irene Iverson (P016):** no reply. She asked to be removed, so she gets no further email of any kind.

## Lessons applied to the sequences

### From the ChatGPT sponsor role-play → [sequence-a-sponsors.md](sequence-a-sponsors.md)

| Lesson | Change made |
|---|---|
| Lenders want compliance answers up front | Touch 1 (lender version) now states the flat fee, NMLS ID on the ad, and pre-launch approval by their compliance team |
| Put the actual price in the email and say whether it's bookable | Touch 1 states the zip-code price ($350/mo, $175 first month) and says plainly what's bookable now vs. waitlist |
| Admit the site is new; explain what's measurable from day one | Touch 2 says there's no meaningful traffic data yet, what the report measures, and how UTM tags let them track leads to funding on their side |
| Title and inspection emails used the lender pitch | Separate title/escrow, inspection and insurance versions for all three touches; previews show their own service call-to-action |
| Deadline only for bookable placements | Touch 3 has two versions: a real deadline for bookable slots, an availability-update date for waitlisted prospects |

### From the Gemini realtor role-play → [sequence-b-realtors.md](sequence-b-realtors.md)

| Lesson | Change made |
|---|---|
| Say what happens on day 31 up front ("no card, ends automatically") | Touch 1 now says: no card, no contract, ends on its own after 30 days unless they choose $95/month |
| Agents think about their seller and their brokerage | Touch 1 offers the live listing link to share with the seller, and offers a one-paragraph summary for their managing broker, with nothing going live until approved |
| Don't fabricate or inflate early metrics | Touch 2 must use report numbers exactly. There's a "small numbers" version, and an inquiry is only mentioned if it's in the `leads` table |
| Give broker-owners something to verify | Touch 1 links a live sample listing page so they can see the listing and inquiry form first |
| *(our addition)* Agents ask where leads go and whether data is redistributed | Touch 1 states: inquiries go by email to the listing agent only; we don't scrape or syndicate listings |

### Product gaps confirmed by the role-plays

| Gap | Raised by | Why it matters |
|---|---|---|
| **No way to add a new agent's listing to the site** | Luis (P007) said yes and we couldn't fulfill it | The Featured offer can't be delivered to new agents. Needs a listing-intake admin endpoint (later, an IDX feed with permission) |
| **No NMLS ID field on sponsor banners** | Elena (P058) | Mortgage ads must show it |
| Inquiries are logged, not emailed | Alicia (P008) asked exactly where leads go | "Straight to your email" needs transactional email to be true in production |
| No admin endpoint for agents | Luis's Agent Profile call | A $150 Profile seat can't be sold self-serve |

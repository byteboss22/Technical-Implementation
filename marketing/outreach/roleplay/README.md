# Simulated outreach (Phase 3)

Instead of emailing real people, two AI models play the prospects' inboxes. Each prompt contains the personas, the true facts of the offer, and our actual sequence emails from [../sequence-a-sponsors.md](../sequence-a-sponsors.md) and [../sequence-b-realtors.md](../sequence-b-realtors.md).

| Prompt | Model | Plays | CRM rows |
|---|---|---|---|
| [chatgpt-sponsors.md](chatgpt-sponsors.md) | ChatGPT | 2 lenders, 1 title rep, 1 inspector (Sequence A) | P056, P058, P070, P074 |
| [gemini-realtors.md](gemini-realtors.md) | Gemini | 4 listing agents (Sequence B) | P007, P008, P014, P016 |

## How to run
1. Open a **new** chat in each model.
2. Copy the whole prompt file and send it:
   ```bash
   pbcopy < marketing/outreach/roleplay/chatgpt-sponsors.md
   pbcopy < marketing/outreach/roleplay/gemini-realtors.md
   ```
3. Paste each full response back into this project. Each finding gets recorded in [../outreach-log.md](../outreach-log.md), the CRM is updated (Status, Outreach Stage, Last Touch, Next Action, Notes), and any email changes the "Lessons" suggest are applied to the sequences.

## Why it's set up this way
- The personas have **hidden traits**, such as budget, compliance worries and how likely they are to reply, so the simulation pushes back the way real prospects do.
- The prompts tell the models that **few replies is normal**, so the results aren't unrealistically positive.
- The Gemini realtor prompt gives **realistic, small** Touch 2 numbers (214 views, 9 clicks, 1 inquiry), so we see how agents react to modest early results.

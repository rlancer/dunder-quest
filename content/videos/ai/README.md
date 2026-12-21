# Token's Eleven

The video course for [AI engineering](../../lessons/ai.json), five episodes. Rob picked it from three pitches on 21 December 2026 (the others were *Mementoken*, an amnesia thriller, and *I Dream of JSON*, a genie sitcom).

**Status:** episode 1's script and one still are drafted, waiting for Rob's go-ahead. No voices, sprites, music or `video.json` yet.

**The premise.** A slick casino heist, except the mastermind can't leave the van. Max is a model: he plans everything, touches nothing, and forgets the whole job between radio calls. The crew are the code around him. They want back the brass bell from their own bicycle shop, which the Casino Grande in Lisbon won't return. Nobody gets hurt, and nothing is taken that isn't theirs.

**The running joke.** There are three of them. The eleven is the budget, in dollars.

![Max, Fingers and Penny in the van](van-still.png)

## The crew

| Who | Stands for | Type | Voice |
| --- | --- | --- | --- |
| **Max Tokens** | the model | Silver-tongued mastermind in a midnight-blue velvet jacket. Certain of everything, remembers nothing. Stops dead when he hits his cap. | New, Voice Library: rich, unhurried, theatrical |
| **Fingers** | your code | Quick, practical safecracker in a tangerine jumpsuit. Does all the actual work. | New, Voice Library: fast, dry, warm |
| **Penny Ledger** | usage and cost | Tiny, deadpan accountant with an adding machine. Counts every token out loud. | New, Voice Library: flat, precise |

## Limits

- It's a homage to the casino-heist film. Its title is a pun; none of its characters', actors' or casino's names, lines, music or split-screen titles appear, and nobody is drawn like its cast. Set in Lisbon, never Las Vegas. `verify.ts` should refuse the names.
- Keep it apart from Just One More JOIN (no police, no detective) and Hosting Nightmares (nobody shouts; Penny is a person, not a meter).
- The tricks are never real: no lock-picking, no hacking, no security bypass shown as a how-to.
- Every snippet on screen is an exact run of a card in `content/lessons/ai.json`. Prices spoken aloud say their month. The $11 budget is the crew's own, not a price.
- The look: 16-bit pixel art like the rest of the site, in midnight blue, tangerine and casino gold.

## The five jobs

| Ep | Story | Lessons |
| --- | --- | --- |
| 1 · The Man in the Van | Max has a plan and no legs. Fingers makes the first call. | 1–4: API calls, tokens, JSON Schema, tool use |
| 2 · The Walkthrough | One errand becomes a loop, and somebody has to say stop. | 5–6: agent loop, structured outputs |
| 3 · The Blueprint Room | Ten thousand blueprints, and only a few fit through the van window. | 7–8: embeddings, RAG |
| 4 · The Playbook | Folders of know-how, and the same briefing every call. | 9–10: Agent Skills, prompt caching |
| 5 · The Inside Note | Rehearsals in a mock vault, then a forged note on the real night. | 11–12: evals, prompt injection, approvals |

## Episode 1 · The Man in the Van

Beginner · about 3½ minutes · Working title: **How AI Tool Calling Works — API Calls, Tokens, JSON Schema and Your First Tool**

### Chapter 1 · How a model API call works

*Night, Lisbon. A van painted as a mobile bicycle shop, parked opposite the Casino Grande. Inside: Max in a velvet jacket, a wall of dials, a radio.*

**Max** — Tonight, we walk into the Casino Grande and take back what is ours. The brass bell from our own bicycle shop.

**Fingers** — Great. You coming in?

**Max** — I never leave this van. I don't do doors, Fingers. I do ideas.

**Penny** — There are three of us. Why are we called Token's Eleven?

**Fingers** — That's the budget. Eleven dollars.

*A customer knocks on the van. Card `the-request`.*

**Fingers** — Customer. Stay in character. To ask Max anything, I send a request: which model, a cap on the reply, a system prompt that says who he is tonight, and a list of messages.

*Card `the-response`.*

**Max** — Yes. Presta tubeless valves, in forty-four and sixty millimeters.

**Fingers** — And that's the reply. A list of content blocks, and a stop reason. End turn means he finished.

**Fingers** — Nice. Which length fits a forty millimeter deep rim?

**Max** — Which length of what? Who are you? Why am I wearing velvet?

*Card `stateless`. The three messages light up one by one.*

**Fingers** — Every call starts blank. He only knows what's in the request. So I send the whole conversation again: the question, his answer, and then the new question.

**Max** — Ah. Fingers! It's as if I never left.

### Chapter 2 · Tokens and what they cost

*Penny pulls the lever on her adding machine. Paper tape spills across the van.*

**Penny** — Everything he reads, and everything he says, is counted in tokens. Pieces of words. I count them all.

**Max** — And now, the single most important part of the plan. Whatever happens in there, whatever you do, never, ever touch the

*He freezes, finger raised. A dial reads `max_tokens`.*

**Fingers** — Touch the what? Max? Touch the what?

**Penny** — Stop reason: max tokens. He hit the cap on his reply. It is literally his name.

*Card `cost`.*

**Penny** — Claude Opus five point five, December twenty twenty-six. Four dollars per million tokens in. Twenty per million out. Two hundred thousand in and ten thousand out is one dollar.

**Fingers** — So we've got loads of budget.

*Card `agent-loop-growth`. The tape keeps growing.*

**Penny** — You resend the history every turn. Ten turns, a history of only sixteen and a half thousand tokens, and we're billed for reading ninety-seven thousand five hundred.

**Fingers** — Talk less, Max.

### Chapter 3 · JSON Schema

**Max** — I need to know the weather. Bring me weather.

**Fingers** — Last time you asked for "a vehicle", I came back with a pedalo. We're using a form.

*Card `weather-schema`.*

**Fingers** — JSON Schema. City is text, and it's required. Unit is Celsius or Fahrenheit, nothing else. Days is a whole number. And no extra fields.

*Card `which-pass`. Five slips land on the desk. Hold for a guess before the stamps come down.*

**Penny** — Five forms. Only two pass. This one has no city. This one wants two and a half days. And this one added a country.

**Max** — I was being thorough.

**Penny** — Rejected.

### Chapter 4 · Your first tool call

*The casino doors. Everyone going in is dressed for something different.*

**Fingers** — Real question, Max. Do I need a jacket in Lisbon today?

**Max** — I can't see outside. This van has no windows.

*Card `define-tool`.*

**Fingers** — So I give him a tool, in the request. A name, a description that says when to use it, and the form.

*Card `tool-use-block`.*

**Max** — Then get weather, for Lisbon, in Celsius!

**Fingers** — Notice what he did. Nothing. He asked. Stop reason: tool use. My code decides whether to run it, and my code runs it.

*Fingers opens the van door, holds out a hand, shuts it. Card `tool-result-block`.*

**Fingers** — Nineteen degrees, light wind, no rain. I send that back as a tool result, with the same ID as his request. Every request needs its result, or the API rejects the lot.

**Max** — Nineteen, with a light wind. A light jacket, Fingers. Preferably velvet.

*Three columns: He asks. You run it. He answers.*

**Fingers** — That's the whole trick. The model asks, your code acts, and the result goes back in.

**Penny** — We have been here four hours. We have checked the weather.

**Fingers** — Next time, we let him ask for more than one thing. The lessons are at dunderquest dot com slash learn slash A I.

**Max** — Excellent. And who are you?

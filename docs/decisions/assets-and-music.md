# Generated art, music and sound

Decisions made with Rob, most with when they were made and what asked for them. Keep them true, and add new ones here (or a new file in this folder, linked from the root `AGENTS.md`) in a PR like any other change.

## Generating assets is pre-approved

Generate art, music and SFX with the `tools/generate_*.py` scripts, or new scripts like them, without asking first. New images come from Google's Gemini API ([below](#images-come-from-googles-gemini-api-not-openrouter)); voices, music and video keep the services they use now. Generated beats placeholder. Keep trailer and marketing assets out of a game's `assets/`, so the web build stays small.

## Game music keeps players awake

Rob, November 2026, after A Game About Nothing's diner cue came out as smooth jazz: we don't want to put players to sleep with soothing music. Write music briefs for energy and attitude: a clear groove, a melody or riff with some bite, a tempo of about 100 BPM or more, and the genre's comic hits and stops. Keep words like relaxed, easygoing, mellow, calm, gentle, smooth and lounge out of briefs, and say "not smooth jazz, not lounge, not ambient" where the instruments lean that way (electric piano, vibraphone, soft sax). A cue under narration can sit lower and leave room for the voice, but it still moves.

(31 December 2026.) The same goes for videos and Shorts, and for borrowing: Rob asked for more upbeat music on *The Golden Ruins*, which had borrowed Prince of Versions' title tune (82 BPM, mournful). A game's tune that suits its menu can be wrong under a comedy, so check its tempo and mood before reusing it, and write the video its own if it isn't upbeat.

## Images come from Google's Gemini API, not OpenRouter

(1 January 2027, Rob's request.) Every script that makes images calls Google directly. This is about images only: the voices, music and video that go through OpenRouter or ElevenLabs stay as they are.

- **The request** is `request_image` in `games/dunder-quest/tools/google_image.py`. The games' `scenery.py` scripts (through `generate_scenery.py`), `generate_assets.py` and the `pixel.py` scripts in `content/videos/` all use it, so a new Python script should too. Blood's `film.ts` makes the same request in TypeScript.
- **Model:** `gemini-nano-banana-3`, about 5 cents a picture at 2K and 3 at 1K (January 2027). It draws from a reference picture, and makes real transparency (`"background": "transparent"` in `imageConfig`, which sends back a PNG; anything else comes back as a JPEG). `GET /v1beta/models` lists what's current; the image models aren't all called "image".
- **Key:** in a cloud session on the `dunder-quest` environment the proxy adds it, so there's nothing to set. Anywhere else, put `GEMINI_API_KEY` in `.env`.
- **Sets:** most of the art generated before this came from another model (`gpt-image`; Blood's pictures didn't), with prompts written for it. Look at what comes back before installing it, and don't regenerate one character of an old set alone, since it may not match the rest.

## Grok is an optional image source

Set `IMAGE_PROVIDER=grok` (environment or `.env`) and the art tools built on `generate_scenery.request_image` generate through the Grok CLI's `grok login`, with no key (`games/dunder-quest/tools/grok_image.py`). Prince of Versions' `scenery.py` follows it too. `generate_assets.py` and the videos' `pixel.py` always use Google. Backdrops and parallax layers came out well in testing. Sprites are weaker: Grok added hair and shoes to a character the prompt said wasn't a person, and changed another's skin tone between generations, so review them, and don't regenerate one character of a set alone, since it won't match the rest. Each script's prompts were written for `gpt-image`, and Grok has no alpha, so transparency is a magenta background keyed out; a subject in magenta or hot pink would be cut out with it.

## Never reuse a voice across characters

(13 December 2026; Rob asked not to reuse voices across characters when casting new series and long-form lessons.) Every new character in a new game, Shorts series, or long-form video lesson gets a distinct ElevenLabs voice that no other character uses — picking unused premade voices first (`charlie`, `bella`, `river` for MCP's *The Switchboard*: Toby, Bea, and ORBIT-9) and pulling fresh voices from the ElevenLabs Voice Library once premades are spoken for. Earlier games that were already voiced before this rule remain grandfathered so existing audio doesn't churn, while `scripts/check_games.ts` enforces that every character in `content/videos/` has a unique voice that does not collide with another character in the repo.


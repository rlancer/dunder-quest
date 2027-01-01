# Generated art, music and sound

Decisions made with Rob, most with when they were made and what asked for them. Keep them true, and add new ones here (or a new file in this folder, linked from the root `AGENTS.md`) in a PR like any other change.

## Generating assets is pre-approved

Generate art, music and SFX with the `tools/generate_*.py` scripts, or new scripts like them, without asking first. New images come from Google's Gemini API ([below](#images-come-from-googles-gemini-api-not-openrouter)); voices, music and video keep the services they use now. Generated beats placeholder. Keep trailer and marketing assets out of a game's `assets/`, so the web build stays small.

## Game music keeps players awake

Rob, November 2026, after A Game About Nothing's diner cue came out as smooth jazz: we don't want to put players to sleep with soothing music. Write music briefs for energy and attitude: a clear groove, a melody or riff with some bite, a tempo of about 100 BPM or more, and the genre's comic hits and stops. Keep words like relaxed, easygoing, mellow, calm, gentle, smooth and lounge out of briefs, and say "not smooth jazz, not lounge, not ambient" where the instruments lean that way (electric piano, vibraphone, soft sax). A cue under narration can sit lower and leave room for the voice, but it still moves.

(31 December 2026.) The same goes for videos and Shorts, and for borrowing: Rob asked for more upbeat music on *The Golden Ruins*, which had borrowed Prince of Versions' title tune (82 BPM, mournful). A game's tune that suits its menu can be wrong under a comedy, so check its tempo and mood before reusing it, and write the video its own if it isn't upbeat.

## Images come from Google's Gemini API, not OpenRouter

(1 January 2027, Rob's request.) Generate new images by calling Google directly, and write new image scripts that way. This is about images only: the voices, music and video that go through OpenRouter or ElevenLabs stay as they are.

- **Request:** `POST https://generativelanguage.googleapis.com/v1beta/models/<model>:generateContent`, with the prompt in `contents` and `"generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": "16:9", "imageSize": "2K"}}`. The picture comes back as base64 in a part's `inlineData`. A reference picture goes in as an `inlineData` part beside the prompt.
- **Model:** `gemini-3.1-flash-image` to start with, `gemini-3-pro-image` when it isn't good enough. `GET /v1beta/models` lists what's current.
- **Key:** in a cloud session on the `dunder-quest` environment the proxy adds it, so send no key and don't look for one. Anywhere else, send your own in the `x-goog-api-key` header, from `.env`, never committed.
- **Transparency:** don't count on an alpha channel. Ask for a flat magenta background and key it out, as the Grok path below does.
- **Sets:** don't regenerate one character of a set that another model drew, since it won't match the rest.

**The scripts we already have don't do this yet.** `generate_scenery.request_image` (which the games' `scenery.py` scripts use), `generate_assets.py`, the `pixel.py` scripts in `content/videos/` and the `draw` function in Blood's `film.ts` still ask OpenRouter, with prompts written for the models there. Move one over when you next need new images from it, and look at what comes back before installing it.

## Grok is an optional image source

Set `IMAGE_PROVIDER=grok` (environment or `.env`) and the art tools built on `generate_scenery.request_image` generate through the Grok CLI's `grok login`, with no key (`games/dunder-quest/tools/grok_image.py`). Prince of Versions' `scenery.py` follows it too. `generate_assets.py` has its own request and still uses OpenRouter. Backdrops and parallax layers came out well in testing. Sprites are weaker: Grok added hair and shoes to a character the prompt said wasn't a person, and changed another's skin tone between generations, so review them, and don't regenerate one character of a set alone, since it won't match the rest. Each script's prompts were written for the OpenRouter model, and Grok has no alpha, so transparency is a magenta background keyed out; a subject in magenta or hot pink would be cut out with it.

## Never reuse a voice across characters

(13 December 2026; Rob asked not to reuse voices across characters when casting new series and long-form lessons.) Every new character in a new game, Shorts series, or long-form video lesson gets a distinct ElevenLabs voice that no other character uses — picking unused premade voices first (`charlie`, `bella`, `river` for MCP's *The Switchboard*: Toby, Bea, and ORBIT-9) and pulling fresh voices from the ElevenLabs Voice Library once premades are spoken for. Earlier games that were already voiced before this rule remain grandfathered so existing audio doesn't churn, while `scripts/check_games.ts` enforces that every character in `content/videos/` has a unique voice that does not collide with another character in the repo.


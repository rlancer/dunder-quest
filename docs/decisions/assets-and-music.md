# Generated art, music and sound

Decisions made with Rob, most with when they were made and what asked for them. Keep them true, and add new ones here (or a new file in this folder, linked from the root `AGENTS.md`) in a PR like any other change.

## Generating assets is pre-approved

Generate art, music and SFX with the `tools/generate_*.py` scripts (OpenRouter key in `.env`), or new scripts like them, without asking first. Generated beats placeholder. Keep trailer and marketing assets out of a game's `assets/`, so the web build stays small.

## Game music keeps players awake

Rob, November 2026, after A Game About Nothing's diner cue came out as smooth jazz: we don't want to put players to sleep with soothing music. Write music briefs for energy and attitude: a clear groove, a melody or riff with some bite, a tempo of about 100 BPM or more, and the genre's comic hits and stops. Keep words like relaxed, easygoing, mellow, calm, gentle, smooth and lounge out of briefs, and say "not smooth jazz, not lounge, not ambient" where the instruments lean that way (electric piano, vibraphone, soft sax). A cue under narration can sit lower and leave room for the voice, but it still moves.

## Grok is an optional image source, OpenRouter stays the default

Set `IMAGE_PROVIDER=grok` (environment or `.env`) and the art tools built on `generate_scenery.request_image` generate through the Grok CLI's `grok login`, with no key (`games/dunder-quest/tools/grok_image.py`). Prince of Versions' `scenery.py` follows it too. `generate_assets.py` has its own request and still uses OpenRouter. Backdrops and parallax layers came out well in testing. Sprites are weaker: Grok added hair and shoes to a character the prompt said wasn't a person, and changed another's skin tone between generations, so review them, and don't regenerate one character of a set alone, since it won't match the rest. Each script's prompts were written for the OpenRouter model, and Grok has no alpha, so transparency is a magenta background keyed out; a subject in magenta or hot pink would be cut out with it.

# Curb Your Oxidation: notes for agents

Read the root [AGENTS.md](../../AGENTS.md) first: how to finish a change (PR, auto-merge), and the rules every game keeps. This file is what's particular to Curb Your Oxidation, the Rust game. Change it in a PR like any other file.

| | |
| --- | --- |
| Folder | `games/curb/` (its own Godot project) |
| Settings | `games/curb/game.json` (name, topic, levels, trailer, home-page card, certificate) |
| Teaches | Rust |
| Page | `/curb/` |
| Game | `/curb/play/` |
| Checks | `bash games/curb/tests/check.sh` (CI's `check (curb)`) |
| Shorts | `content/shorts/rust/` (named `curb-*`) |

## What it is, and its rules

**Curb Your Oxidation is the third game** (`games/curb/`, its own Godot project, page at /curb/, game at /curb/play/). It teaches Rust and is a homage to an LA cringe-comedy series: Rust's borrow checker is the unwritten social contract.

Copy the show as closely as possible in everything that is format, tone or trope (the Westside setting, petty etiquette disputes, the improvised-feeling bickering, the hero's squinting stare-downs and suspicious interrogations, black title cards in heavy Franklin Gothic (the show's ITC Franklin Gothic Heavy is commercial, so use Libre Franklin, OFL, in `games/curb/assets/fonts/`, for the game, the site and the trailer), the show's yellow for the name and the accents on black (`Palette.YELLOW`, #fad41c), trailers with the music under every second and a fast cut of highlights (not the game played through; text cards held long enough to read), a freeze frame and a bouncy comic-tuba sting at the end of every scene), with exactly three limits: no real people's or characters' names (homage names only: Barry Danvers, Gil and Sharon Greene, Carol, Lamont, Ted Pruitt), no verbatim catchphrases or lines from the show, and no recreation of its theme tune (original music in the same style and instrumentation is fine). Don't name the show in anything public: the game, the site (brand kit included), the trailers and the video descriptions. The one exception is Rob's own social posts, which may say the game is "inspired by" the show by name, with nothing implying the network is involved. Their copy on the brand kit's launch page (`CURB_LAUNCH`) names it too, since it's what he pastes.

Keep it distinct from the other two games: no quiz duels and no flatmate running your script; a plan plays in Barry's head first and Sharon interrupts at the line the borrow checker rejects, with the real rustc error code.

Never teach anything that isn't real Rust.

Its checks are `tests/cases.gd`, `tests/bot.tscn` and `tests/verify_rust.ts` (which compiles every plan with rustc; CI runs it).

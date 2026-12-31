# Deny

The video course for [enterprise auth and SSO](../../lessons/auth.json) in five parts: a parody of *Dune*. It replaces *The Glass Sea*, whose two people calmly explained auth to each other over still paintings. The ask (31 December 2026): "we should really spoof dune hard", make everything "funny and very engaging" like the [Python remake](../python/README.md), and keep the music upbeat.

**Status:** all five are on YouTube (31 December 2026): `WJD8ZqgOoog`, `lt3gKLnzXf4`, `ndtyHp3gtRk`, `Z-Fe1xU8UBI`, `vcJDDBdc-VI`. They replaced *The Glass Sea*, whose five videos (`IrF0Qc9yV80`, `6eJx5CnDhaY`, `GgkNygs9V2E`, `ptlyEUPVGLo`, `_g935XvEakA`) are still up until Rob says whether to delete them or make them private.

**The premise.** Acme is a planet of sand with one glass of water left, behind a door. Otto Rized only came in for a glass of water. But there's a prophecy: one shall come who signs in ONCE, and every door will open. Everybody thinks it's him. It's single sign-on.

**How it ends** (Part Five). The chosen one is Alice, the worm. She signed in once, in Part One, and every door has opened for her since. By the time Otto reaches the glass, she's finished it. Then he finds out about the tap. It's been on the wall by the door since Part One, and it never needed a login: "You asked for the GLASS."

**The running jokes.**
- **Alice is the progress bar**, coming along under the sand. In Part One she arrives, and she's an auditor. (The lesson cards' example user has always been `alice`, with the role `auditor`.)
- **She takes a sample.** The glass goes down a fifth in every part: `glass(1)`, `.8`, `.6`, `.4`, `.2`, empty.
- **The tap.** It's painted on `art/gate.jpg` and drips. Nobody mentions it before the end of Part Five.
- **Un-Otto-Rized.** Say his name out loud. The status codes agree with it.
- **"That's WHY."** Noah has known Otto since he was a baby. Four oh three is knowing exactly who you are.
- **The visions.** A mysterious woman in the desert, who always cuts out. "Your..." (One), "Your pass..." (Two), "Your password..." (Three), "Your password expires..." (Four). She's Polly Cy, from IT.
- **Mother's box** is the login page. She has a voice nobody can disobey, and she has teenagers. The Baron's hers (Part Two), so she uses it for HOMEWORK, BED and PIANO PRACTICE.
- **The Baron** tries one real attack a part, and leaves by balloon.

## The cast

| Who | What they're for | Voice (Voice Library) |
| --- | --- | --- |
| **Otto Rized** | The chosen one. Huge cape, bowl cut, thirsty | `P0SJWrIqnGXE2qxjsVX5` |
| **Mother Superuser** | The identity provider: in the examples, Keycloak. Explains. Her hat's a keyhole | `fgDJOgmENIR82PueQrVs` (charges double) |
| **Noah Entry** | The guard, so the API. Lovely man. No | `7rQX8r6PVq3gfJ8rZzyE` |
| **The Baron Mallory** | The attacker (the cards' `mallory`). Tiny, held up by balloons | `tUVMjP56ZNYXlKLsRXbo` |
| **Polly Cy** | The voice of prophecy. Password policy | `NNlPuk2Pv2RnraA6G8yp` |
| **Lord Samuel** | SAML. A herald who can't speak without his namespaces | `UlQzP061AqptrSLuYnFf` |
| **Bob Okafor** | Exists only in the directory. Came in to change his password | `lL4hpA5hxNF3ovpnRQT5` |
| **Kerry B. Ross** | The key distribution centre. Three heads, one dog | `r3jX8PdCqoCV8ddsyMEg` |
| **The billing worker** | Client credentials. Does nights. Beeps | |
| **Alice** | A worm the size of a cathedral, with reading glasses and a lanyard. Doesn't speak | |

## The parts

| | Folder | Teaches | The Baron tries | Joke |
| --- | --- | --- | --- | --- |
| One | `auth-deny-part-one` | 401 and 403, the code flow, reading a JWT | `alg: none` | The worm gets in |
| Two | `auth-deny-part-two` | OpenID Connect, ID tokens, nonce, PKCE, state | A stolen code | "There's a WELL?" |
| Three | `auth-deny-part-three` | JWKS, signatures, claims, client credentials, introspection | A potato | "What's your secret?" |
| Four | `auth-deny-part-four` | Keycloak realms, clients and roles, SAML, LDAP | Hiding in the envelope; `*` | "An OASIS? WHERE?" |
| Five | `auth-deny-part-five` | Kerberos, keytabs, SPNEGO, clock skew | A recording | The tap |

## Limits

- It's a parody of *Dune*, and says so in the title, on the title card and in each description, with a line that it's not affiliated. None of its characters, places, invented words or lines, none of the films' music or designs, and nobody drawn or voiced like its cast: `deny/verify.ts` refuses a list of them ([Parodies](../../../docs/decisions/parodies.md)). Solemn whispering, giant rooms, capes, a box you put your hand in, a voice you can't disobey, prophecies planted in advance and a worm are the setup; every joke is ours. Don't spoil the plot of a film that's still in cinemas.
- Every snippet on a slab is an exact run of a lesson card, and the cards are checked against Keycloak, MIT Kerberos, OpenLDAP and `curl --negotiate`. A long line may wrap; it's never cut or changed.
- Keep it apart from Prince of Versions (palaces, carpets) and Sir Render (manuscript): flat colour in hard light, no ink lines, no arches.
- **The music is upbeat, always**: an epic that can't help dancing, never a slow drone. `hush: true` stops it dead for a punchline.
- No burned-in captions: the words go up as YouTube's caption track.

## How it's made

The pictures are SVG, worked out from the time alone and stepped at 12 a second. Nothing is painted or generated except the voices, the sound effects and the music. It's all in `deny/`:

| File | What it holds |
| --- | --- |
| `tools/part1.ts` to `part5.ts` | **The scripts.** Each line, who says it, how, and the shot it's over. They write `video.json`, so edit these, not that |
| `tools/show.ts` | The cast's voices, how loud each effect is, and the words a script is written in (`say`, `scene`, `slab`) |
| `puppets.js`, `props.js` | The cast and their things |
| `stage.js`, `stage.css` | Poses, cameras, the slab the code's carved in, the frame, the title, thumbnails |
| `backs.js`, `art/` | The sets: `bun content/videos/auth/deny/tools/backs.ts` paints them again |
| `music/`, `tools/music.ts` | The two tunes (Lyria), about 138 and 140 BPM, and their briefs |
| `sfx/`, `tools/sound.ts` | The sound effects (ElevenLabs); the rest are borrowed from The Golden Ruins and Sir Render |
| `verify.ts` | The truth check, run before every render |

To change a line, from the root:

```bash
bun content/videos/auth/deny/tools/part1.ts
python3 content/videos/voice.py auth-deny-part-one --prune
python3 content/videos/listen.py auth-deny-part-one
bun content/videos/render.ts auth-deny-part-one --at 1
bun content/videos/auth/deny/tools/part1.ts
bun content/videos/render.ts auth-deny-part-one
```

The third hears whether each line came out as written; the fourth measures the chapters and the fifth writes them down. To change only the music, end with `--audio-only`. If a chapter's time or name moves, its cue in `content/lessons/auth.json` has to follow. "Rized" comes out as "rise" or "Reist" unless it's spelled "Rised" for the voice, and "un-Otto-Rized" has to be spelled "un-authorised".

The fonts are Krona One, Jost and JetBrains Mono, under the Open Font License (`deny/fonts/`).

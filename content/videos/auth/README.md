# Deny

The video course for [enterprise auth and SSO](../../lessons/auth.json) in five parts: a parody of *Dune*. It replaces *The Glass Sea*, whose two people calmly explained auth to each other over still paintings. The ask (31 December 2026): "we should really spoof dune hard", make everything "funny and very engaging" like the [Python remake](../python/README.md), and keep the music upbeat.

**Status:** Part One is made and waiting for approval. **Not on YouTube, and nothing on the site points at it yet.** Parts Two to Five are outlined below. The five *Glass Sea* folders (`auth-sso-explained` and the rest, with `stage.js`, `stage.css` and `verify.ts` beside this file) are still what the live pages show: leave them until the new ones are up.

**The premise.** Acme is a planet of sand with one glass of water left, behind a door. Otto Rized only came in for a glass of water. But there's a prophecy: one shall come who signs in ONCE, and every door will open. Everybody thinks it's him. It's single sign-on.

**How it ends** (Part Five). The chosen one is Alice, the worm. She signed in once, in Part One, and every door has opened for her since. By the time Otto reaches the glass, she's finished it. Then he sees the tap. It's been on the wall by the door in every shot since Part One, and it never needed a login: "You only ever asked for the glass."

**The running jokes.**
- **Alice is the progress bar**, coming along under the sand. In Part One she arrives, and she's an auditor. (The lesson cards' example user has always been `alice`, with the role `auditor`.)
- **She takes a sample.** The glass goes down a fifth in every part: `glass(1)`, `.8`, `.6`, `.4`, `.2`, empty.
- **The tap.** It's painted on `art/gate.jpg` and drips. Nobody mentions it before the end of Part Five.
- **Un-Otto-Rized.** Say his name out loud. The status codes agree with it.
- **"That's WHY."** Noah has known Otto since he was a baby. Four oh three is knowing exactly who you are.
- **The visions.** A mysterious woman in the desert, who always cuts out. "Your..." (One), "Your pass..." (Two), "Your password..." (Three), "Your password expires..." (Four). She's Polly Cy, from IT.
- **Mother's box** is the login page. She has a voice nobody can disobey, and she has teenagers.
- **The Baron** tries one real attack a part, and leaves by balloon.

## The cast

| Who | What they're for | Voice (Voice Library) |
| --- | --- | --- |
| **Otto Rized** | The chosen one. Huge cape, bowl cut, thirsty | `P0SJWrIqnGXE2qxjsVX5` |
| **Mother Superuser** | The identity provider: in the examples, Keycloak. Explains. Her hat's a keyhole | `fgDJOgmENIR82PueQrVs` (charges double) |
| **Noah Entry** | The guard, so the API. Lovely man. No | `7rQX8r6PVq3gfJ8rZzyE` |
| **The Baron Mallory** | The attacker (the cards' `mallory`). Tiny, held up by balloons | `tUVMjP56ZNYXlKLsRXbo` |
| **Polly Cy** | The voice of prophecy. Password policy | `NNlPuk2Pv2RnraA6G8yp` |
| **Alice** | A worm the size of a cathedral, with reading glasses and a lanyard. Doesn't speak | |

Later parts need three more voices, none of them used by anyone else: the herald (SAML), Bob (LDAP) and the ticket office (Kerberos).

## The parts

| | Folder | Covers | Replaces |
| --- | --- | --- | --- |
| One | `auth-deny-part-one` | 401 and 403, the code flow, reading a JWT, `alg: none` | `auth-sso-explained` |
| Two | `auth-deny-part-two` | OpenID Connect, ID tokens, nonce, PKCE, state | `auth-openid-connect-pkce` |
| Three | `auth-deny-part-three` | signatures, JWKS, claims, client credentials, introspection | `auth-validating-tokens` |
| Four | `auth-deny-part-four` | Keycloak realms, SAML, LDAP | `auth-keycloak-saml-ldap` |
| Five | `auth-deny-part-five` | Kerberos, keytabs, SPNEGO, clock skew | `auth-kerberos-spnego` |

### Part Two: the word

1. **OpenID Connect.** Mother: "All the answers are at the well-known." "There's a WELL?" He runs. It's a JSON document (`discovery`). OAuth says what a token may do; OpenID Connect says who signed in.
2. **The ID token** (`id-token`, `userinfo`). Its audience is the app, not the API. Otto shows it to Noah anyway: "That's a lovely letter about you. It's not addressed to me." The nonce is a number she has to say back, so an old token can't be played again. Everyone's eyes are blue: it's the login pages.
3. **PKCE** (`make-pkce`, `rfc-vector`, `pkce-refused`). To make a secret nobody can guess, they cross the sand in the silliest, least predictable walk there is: thirty-two random steps. Send the hash first, say the word later. The Baron comes down on his balloons and steals the code. Mother: "And the word?" "...Please?" `400 invalid_grant`.
4. **State** (`check-callback`). Otto's finally signed in! Why has his account got so many balloons? He's been signed in as the Baron. State would have caught it. Check the error, then the state, then the issuer.
5. Noah says no. Alice takes a sample. Vision: "Your pass..."

### Part Three: the seal

1. **The realm's public keys** (`jwks`). Noah goes on a course. He comes back with a lanyard and one rule: check the seal.
2. **The signature** (`verify-signature`). The Baron's forgeries get worse: his own face in wax, a sticker, a potato print. The algorithm comes from Noah's list, never from the token: "You can't choose your own exam."
3. **The claims** (`check-claims`). Otto turns up with a perfect seal. "This is for the gift shop." `aud` is `account`. A real seal on the wrong letter is still the wrong letter.
4. **Client credentials** (`client-credentials`, `audience-mapper`). The billing worker does nights. No browser, no person, no refresh token; it just asks again. It gets in. Otto tries to pass as a billing worker.
5. **Introspection** (`introspection`). Noah rings Mother: "Is he still active?" The trap: ask about a token that isn't addressed to you, and she says `active: false`.
6. Alice takes a sample. Vision: "Your password..."

### Part Four: the great houses

1. **Realms, clients and roles** (`start-dev`, `create-realm`, `clients`, `roles`). Behind the wall at last. A thousand years of terrible politics, run in dev mode on a laptop under Mother's hat. A great house is `POST /admin/realms`, `201 Created`. "That's it?" "There was also a war."
2. **SAML** (`authn-request`, `redirect-binding`, `assertion`). The herald: very old, very grand, and can't say anything without announcing its namespaces first. Checking the answer: status, who it's for, whether you asked, when.
3. **Signature wrapping.** The Baron's hiding in the envelope. The seal's real, but it's on the wrong page. Read the part that was signed.
4. **LDAP** (`search`, `bind`, `escape-filter`). The archive, and Bob, who exists only in the directory. He's been down here for years. The Baron shouts for `*` and everyone in the company stands up.
5. **Federation** (`federation`). Bob signs in. He's so happy. He's in the auditors' group. Bob gets in. Otto doesn't.
6. Mother gives Otto a role at last: `auditor`. The realm's office is shut until Part Five. Vision: "Your password expires..."

### Part Five: the one who signs in once

1. **The ticket-granting ticket** (`kinit`). The oldest gate of all is guarded by a dog with three heads. One of them does tickets. Otto proves his password once and gets a ticket for getting tickets.
2. **Service tickets and SPNs** (`kvno`). Ask for the door by its name. He asks for it by number (its IP address), and there's no such door.
3. **Keytabs** (`keytab`). How a door signs in: it has a very small file, and it's a password. Running `ktadd` again changes the locks.
4. **SPNEGO** (`negotiate`, `curl`, `accept`). The montage: every door on Acme opens. "Evening, Otto!" Noah cries. The last page says `hello alice@ACME.TEST`.
5. **The clock** (`clock-skew`). One door's sundial is six minutes fast.
6. **The end.** Polly walks out of the desert with a clipboard: his password expired during Part Four. The prophecy is about Alice ("Our order planted it four hundred years ago." "Why?" "Enterprise pricing."). The glass is empty. The tap. Everybody has a drink. Otto rides Alice into the sunset, and knocks in rhythm.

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
| `tools/part1.ts` | **The script.** Each line, who says it, how, and the shot it's over. It writes `video.json`, so edit this, not that |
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

The third hears whether each line came out as written; the fourth measures the chapters and the fifth writes them down. To change only the music, end with `--audio-only`. "Rized" comes out as "rise" or "Reist" unless it's spelled "Rised" for the voice, and "un-Otto-Rized" has to be spelled "un-authorised".

The fonts are Krona One, Jost and JetBrains Mono, under the Open Font License (`deny/fonts/`).

## Putting it live

Only with Rob's approval, and all five together. YouTube can't swap a video, so these are new links that start at zero views.

1. Upload the five, which writes their IDs into each `video.json`.
2. Point the twelve lessons' `video` cues in `content/lessons/auth.json` at the new folders and chapters, change the series name in `site/pages/learn.test.ts`, delete the five *Glass Sea* folders, `stage.js`, `stage.css`, `verify.ts` and their thumbnails, and update the auth row in [the playbook](../../../docs/playbooks/topic-lessons.md).
3. Merge, check the live pages, and only then take the old five down.

# The YouTube API audit (submitted 9 December 2026)

YouTube locks every video uploaded through an unaudited API project to private (see "From a terminal, through the YouTube Data API" in [the upload playbook](playbooks/youtube-upload.md)). Passing the audit lifts that lock, so `scripts/youtube_upload.py` can publish trailers and Shorts without anyone opening YouTube Studio. This page has every answer the form asks for, drafted in December 2026 from what the form showed then. Only Rob can submit it: it asks for his legal name and address and his own agreement, and it's filed under his Google account. Nothing personal is written here, because this repo is public: the blanks marked **(Rob)** are filled in on the form itself.

**Status:** Rob submitted it on 9 December 2026, with the answers below. Google's automatic first reply said public uploads may not need an audit, and the same day the first Short, uploaded through the project, was made public through the API and stayed public, so the lock didn't hold for us (see [the upload playbook](playbooks/youtube-upload.md)). The rest of this page is kept as what was sent, for answering those questions or filing it again.

**Form:** https://support.google.com/youtube/contact/yt_api_form (sign in as the Google account that owns the "Dunder Quest" Cloud project first; it prefills some fields).

## Before submitting

1. **The privacy policy has a YouTube section**: https://dunderquest.com/privacy/#youtube (added with this page). It says what the uploader does, that it keeps nothing about anyone, how to withdraw its token, and links YouTube's Terms of Service and Google's Privacy Policy, which the form's reviewers look for.
2. **Terms of service**: https://dunderquest.com/terms/ (`buildTerms`), linked from the footer beside Privacy. Rob approved the draft below in December 2026, with a line on the licence added. The form gets a screenshot of that page.
3. **The project number**: Google Cloud console, project "Dunder Quest" (`dunder-quest`), the number on the Welcome card (digits only, not the id).
4. **Proof the upload works end to end.** The form says screenshots alone aren't enough for an upload tool: it wants either a complete working upload script or a screencast of an upload through to the video on YouTube. The script is public, so link it: https://github.com/rlancer/dunder-quest/blob/main/scripts/youtube_upload.py. A screencast is better still, if it's no trouble: record `scripts/youtube_upload.py` uploading a Short, through to the video on the channel (private is fine, which is the point of the audit), and upload it unlisted to share the link.
5. **OAuth screenshots**: the consent screen the first run of the script shows, with the scopes it asks for (`youtube.upload` and `youtube`), and the "Dunder Quest" entry in the Google account's third-party connections, where it can be removed.

## The answers

### 1. Request type
**Complete a compliance audit to request for additional quota.** (The only other choice is a re-audit. We ask for no more quota: in section 5 the total stays at the default.)

### 2. Organization and contact
| Field | Answer |
|---|---|
| Applying as | As an individual user (unless Rob runs the games through a company: then that company) |
| Your full legal name | **(Rob)** |
| Organization's legal name | self |
| Parent company | self |
| Primary website | https://dunderquest.com |
| Legal address | **(Rob)** |
| Category | Education and E-Learning |
| Organization size / type | Independent Developer/Sole Proprietor |
| Primary contact | **(Rob)**: his name and email |
| Technical and business contacts | Same as primary contact |

### 3. Business model
**Describe your organization's work as it relates to YouTube:**

> Dunder Quest (https://dunderquest.com) makes free pixel-art games that teach programming in the browser: Python, JavaScript, Rust, Git, SQL, regular expressions, the Unix shell, HTTP, Docker and CSS. There's no sign-up, no advertising and nothing for sale. YouTube is where people find the games: our channel, @dunderquest (https://www.youtube.com/@dunderquest), has a trailer for each game, and we are starting YouTube Shorts, each a quick programming lesson acted by a game's characters. The trailers are embedded on the game pages from youtube-nocookie.com.
>
> The API client this form covers is our own uploader, scripts/youtube_upload.py, in our public source repository. It is an internal tool: only the developer who makes the games runs it, on their own computer, signed in as the owner of the @dunderquest channel. It uploads our own videos with their titles, descriptions, tags and thumbnails, adds them to our channel's playlists, and checks the upload finished processing. It never asks anyone else to sign in and doesn't read, keep or share any data about viewers or other YouTube users. We are asking for an audit so that our own uploads can be published publicly, rather than locked to private, without re-uploading them by hand; we need no more than the default quota.

| Field | Answer |
|---|---|
| Target audience | Internal Users |
| How it makes money | Free service (we do not charge users) |
| Google or YouTube partner manager | No |
| How you learned about the API | Google Developer Documentation |
| Content Owner ID, Google Ads ID | leave empty |

### 4. API client
| Field | Answer |
|---|---|
| API client name | Dunder Quest Uploader |
| Name contains "YouTube" | No |
| Primary access URL | https://github.com/rlancer/dunder-quest/blob/main/scripts/youtube_upload.py |
| Privacy policy URL | https://dunderquest.com/privacy/#youtube |
| Terms of service URL | https://dunderquest.com/terms/ |
| Publicly accessible | No |
| Demo account | None: it's an internal command-line tool with no accounts of its own. Point to the script and the screencast in "Other supporting materials". |
| Acknowledgment | tick it |

### 5. Use case and quota (one project)
| Field | Answer |
|---|---|
| Project numbers | 1 |
| Google Cloud project number | **(Rob)**: from the console |
| Use case | Video Uploading & Account Management; Internal Company Tool |
| Users sign in with Google (OAuth 2.0) | Yes (only the channel's owner) |
| Derived metrics agreement | leave unticked: we store no YouTube data |
| Expected usage | Fewer than 1,000 requests/day |
| Privacy policy screenshots | the YouTube section of /privacy/ (see "Screenshots") |
| Homepage screenshot | the home page's footer, with its Privacy and YouTube links |
| Terms of service documentation | screenshot or PDF of /terms/ |
| OAuth flow screenshots | the consent screen and the scopes; the third-party connections page |
| Upload interface | the script link, and the screencast if there is one |

**Endpoints** (the script calls exactly these): `youtube.videos.insert`, `youtube.thumbnails.set`, `youtube.channels.list`, `youtube.playlists.list`, `youtube.playlists.insert`, `youtube.playlistItems.insert`, `youtube.videos.list`.

**Total quota:** No change / Default quota (10k quota points).

**Justification** (for the total, and the same in short for `videos.insert`):

> We upload our own videos to our own channel: a trailer when a game is released (about one a month) and a few YouTube Shorts a week, so at most a few uploads on any day. Each upload makes one videos.insert, one thumbnails.set, one channels.list, one or two playlists.list, at most two playlists.insert and two playlistItems.insert, and a handful of videos.list calls while waiting for processing. That fits easily in the default quota, which we aren't asking to raise.

### 6. Other supporting materials
The script's link, the screencast's link, and anything else the form asks for there. (Not seen yet: the copy of the form we could read stopped before this section.)

## Screenshots

`site/build.ts` makes the pages, so a screenshot of the live site after the privacy change deploys is the one to send: https://dunderquest.com/privacy/#youtube and the bottom of https://dunderquest.com/. Copies taken from the built site in December 2026 were sent to Rob with this page.

## Terms of service (approved, now /terms/)

> **Terms of use.** The games on dunderquest.com are free to play in your browser, with no sign-up. The games and this site are provided as they are, without any warranty. We do our best to keep everything working and every lesson correct, but we can't promise either.
>
> **Your player and what you post.** Player names, captions on screenshots and anything else you post must not be abusive, hateful, sexual or someone else's personal information. We may hide or delete anything that breaks this, and remove players who keep doing it. Your scores, certificates and the screenshots you choose to upload are public. What we keep, and how to delete it, is on the privacy page.
>
> **Don't break things.** Don't try to cheat the leaderboards with scripts, flood the forms, or get at other players' data.
>
> **YouTube.** Our videos are on YouTube, and watching them, including the ones embedded on this site, is covered by the YouTube Terms of Service (https://www.youtube.com/t/terms). How Google handles your information is in the Google Privacy Policy (https://policies.google.com/privacy).
>
> **The code.** The source for the site and the games is public on GitHub (https://github.com/rlancer/dunder-quest). The code is MIT-licensed; the games' art, music, voices, characters and stories are not.
>
> **Changes.** We may update these terms; the date at the top says when they last changed. Questions: open an issue on GitHub.

The licence line matches the repository's `LICENSE`: MIT for the code, all rights reserved for the games' content (see [the licence decision](decisions/licence.md)).

## After it passes

- `scripts/youtube_upload.py` stops seeing the private lock. Take its warning out, and the "private lock" note in `docs/playbooks/youtube-upload.md`.
- Publish the OAuth consent screen (out of "Testing"), so the script's sign-in token doesn't expire every seven days. Google may want the app verified for the upload scope first.
- Upload the Shorts with it: `scripts/youtube_upload.py <short>` reads the form from the `youtube` block of `content/shorts/<topic>/<short>/short.json` (added 9 December 2026, while the audit was waiting).

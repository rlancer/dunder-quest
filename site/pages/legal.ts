// /privacy/ and /terms/. Keep them true to what the Worker keeps and to LICENSE.

import { CHANNEL, REPO, SITE_PAGE, page } from "../lib.ts";

/** /privacy/: what the site and the social layer (deploy/src/) keep. Google's consent screen links here. */
export function buildPrivacy(prefix: string): string {
  const body = `
<section class="section page-head">
  <p class="kicker">Privacy</p>
  <h1>What Dunder Quest keeps</h1>
  <p class="lede">As little as it can. There's no sign-up and no advertising, and no email address unless you give one: with your feedback, so we can reply, or to join the Dunder Club.</p>
  <h2>Playing</h2>
  <p>The games run in your browser. The first time you clear a level, the site makes you an anonymous player with a silly name you can change. Your browser keeps that player's key in its local storage; the server keeps only a scrambled copy of the key (its SHA-256), so it can recognise you but can't hand the key out.</p>
  <p>For each game the server keeps your save (the levels you've cleared, your best time, tries and collectibles), your experience points and your place on the leaderboards, the certificates you've earned with the name on them, and any screenshots you choose to upload with their captions. Your player name, scores, certificates and uploaded screenshots are public: that's what the leaderboards, certificate links and screenshot links are for.</p>
  <h2 id="stats">Anonymous play stats</h2>
  <p>To see where the games get too hard, they report when a level is started, cleared or left, how long it took and, in some games, how many tries. Dunder Quest also reports where you fall, the scrolls you read and your answers in its duels, and whether you play in a browser or on Windows, macOS or Linux. Each report carries a random number made on your device, so we can tell one person playing twice from two people. It isn't linked to your player, your name or your Google account, and your address isn't kept with it. Only the person who makes these games sees the stats.</p>
  <p>You can switch them off: in Dunder Quest, with “Anonymous stats” on its title screen; in every other game, in the panel that opens from your name in the toolbar. One switch covers all of those. Switching it off there also forgets the random number.</p>
  <h2>Signing in with Google</h2>
  <p>Signing in with Google is optional; it lets your progress follow you to another device. When you do, Google tells the site who you are, and the site keeps only your Google account number. It doesn't keep your email address, name or picture, and it never sees your Google password.</p>
  <h2>Feedback</h2>
  <p>The feedback form (the speech bubble in every game, and the <a href="${prefix}feedback/">feedback page</a>) needs no sign-up. With your message the server keeps what it's about (which game, what kind, your rating if you gave one, and in a game, the level you're up to), the email address if you leave one, which is used only to reply to you, the path of the page you sent it from, your browser's name (its user-agent), and your player id if you have a player. Only the person who makes these games reads it; it's never shown to other players. To keep bots out, the form uses Cloudflare Turnstile, which checks your browser (usually without a puzzle), and the server counts messages from each address for a minute to stop floods, without keeping the address.</p>
  <h2 id="club">The Dunder Club</h2>
  <p>The <a href="${prefix}club/">Dunder Club</a> is optional and separate from playing. You join by signing in with Google, or by typing your email address and clicking the link we send to it, so every address on the list was given by its owner. With Google, Google shares your email address, and that's the only thing the club keeps from Google. An address typed in is kept for up to a week while it waits for its link to be clicked, gets that one email and nothing else, and is deleted if the link isn't clicked. The server also keeps where on the site you joined (the home page, a game's certificate, and so on) and when. It isn't tied to your player, even if you also sign in with Google to keep your progress. Members get the <a href="${prefix}blog/">blog</a> by email: a post when a new game or act is ready to play, and now and then one about how the games are made. Nothing else. The emails, and the link for an address typed in, are sent through Resend, an email service, which handles your address only to deliver them. Every one has a link to leave, and leaving deletes your address straight away.</p>
  <h2>Analytics and videos</h2>
  <p>The site counts visits with Cloudflare Web Analytics, which doesn't use cookies or follow you across sites. Trailers are YouTube videos embedded from youtube-nocookie.com, and the pages use Google Fonts.</p>
  <h2>Written lessons and daily code reviews</h2>
  <p>When you finish a lesson’s quick checks, this browser keeps your best score in local storage so you can pick up where you left off. These scores stay in this browser, even if you sign in. Clearing site storage removes them.</p>
  <p>Daily code reviews save your answers by date in this browser’s local storage so you can revisit them and see your streak. If you share a result, the link shows the date and which of the three questions you got right. The answers you chose stay on this device. The daily reminder is an event you add to your own calendar: we get the time you picked only to make the calendar file, and don’t keep it.</p>
  <h2 id="playgrounds">The playgrounds</h2>
  <p>The places to try code on the <a href="${prefix}learn/">Learn</a> pages run in your browser and keep nothing: what you type is gone when you leave the page. They send nothing anywhere, except Rust's: pressing Run there sends the code in its box to the Rust Playground (play.rust-lang.org), the Rust project's own service, which compiles and runs it and sends back what it printed. Nothing else goes with it from us.</p>
  <h2 id="youtube">YouTube</h2>
  <p>Our trailers and Shorts are on our YouTube channel, <a href="${CHANNEL}">@dunderquest</a>. We put them there with a small uploader of our own (<a href="${REPO}/blob/main/scripts/youtube_upload.py">its source is on GitHub</a>), which uses YouTube API Services. Only the person who makes these games runs it, on their own computer, signed in as the channel's owner. It never asks anyone else to sign in, and it reads and changes nothing but our channel: it checks it's signed in to @dunderquest, uploads our video with its title, description, tags, thumbnail and captions, and adds it to our playlists. It doesn't collect, keep or share any information about viewers or other YouTube users. The only thing it keeps is the sign-in token Google gives it, on that one computer, and it can be withdrawn at any time in the Google account's <a href="https://security.google.com/settings/security/permissions">security settings</a>.</p>
  <p>Using YouTube, including the videos embedded on this site, is subject to the <a href="https://www.youtube.com/t/terms">YouTube Terms of Service</a>, and Google's handling of your information is described in the <a href="https://policies.google.com/privacy">Google Privacy Policy</a>.</p>
  <h2>Deleting it all</h2>
  <p><a href="${prefix}me/">Your progress</a> has a button that deletes your player and everything that belongs to it: saves, certificates, screenshots and any feedback you sent while you had a player. Anonymous play stats aren't tied to your player, so they can't be found to delete them. Clearing your browser's storage forgets the key on that device. Feedback sent as a guest isn't tied to anyone, so it can't be found to delete it; leave out anything you'd rather we didn't keep. The Dunder Club isn't part of your player either: leave it with the link in any of its emails.</p>
  <h2>Questions</h2>
  <p>Dunder Quest is open source: <a href="${REPO}">open an issue on GitHub</a>.</p>
</section>`;
  return page("Privacy", body, prefix, {
    description: "What Dunder Quest keeps about players, and how to delete it.", path: "privacy/",
    ...SITE_PAGE,
  });
}

/** /terms/: the terms of use. Rob approved the wording in December 2026; the YouTube API audit links here. */
export function buildTerms(prefix: string): string {
  const body = `
<section class="section page-head">
  <p class="kicker">Terms</p>
  <h1>Terms of use</h1>
  <p class="lede">Last changed 8 December 2026.</p>
  <h2>Playing the games</h2>
  <p>The games on dunderquest.com are free to play in your browser, with no sign-up. The games and this site are provided as they are, without any warranty. We do our best to keep everything working and every lesson correct, but we can't promise either.</p>
  <h2>Your player and what you post</h2>
  <p>Player names, captions on screenshots and anything else you post must not be abusive, hateful, sexual or someone else's personal information. We may hide or delete anything that breaks this, and remove players who keep doing it. Your scores, certificates and the screenshots you choose to upload are public. What we keep, and how to delete it, is on the <a href="${prefix}privacy/">privacy page</a>.</p>
  <h2>Don't break things</h2>
  <p>Don't try to cheat the leaderboards with scripts, flood the forms, or get at other players' data.</p>
  <h2 id="youtube">YouTube</h2>
  <p>Our videos are on YouTube, and watching them, including the ones embedded on this site, is covered by the <a href="https://www.youtube.com/t/terms">YouTube Terms of Service</a>. How Google handles your information is in the <a href="https://policies.google.com/privacy">Google Privacy Policy</a>.</p>
  <h2>The code</h2>
  <p>The source for the site and the games is public <a href="${REPO}">on GitHub</a>. The code is MIT-licensed; the games' art, music, voices, characters and stories are not.</p>
  <h2>Changes</h2>
  <p>We may update these terms; the date at the top says when they last changed. Questions: <a href="${REPO}/issues">open an issue on GitHub</a>.</p>
</section>`;
  return page("Terms of use", body, prefix, {
    description: "The terms for playing Dunder Quest's games and using the site.", path: "terms/",
    ...SITE_PAGE,
  });
}

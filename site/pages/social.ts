// The social layer's pages: Leaderboards, Your progress (/me/) and Feedback.

import { REPO, SITE_PAGE, page, topicList } from "../lib.ts";

/** /leaderboards/: every game's board and the overall one (site/static/social/boards.ts fills them). */
export function buildLeaderboards(prefix: string): string {
  const body = `
<section class="section page-head">
  <p class="kicker">Leaderboards</p>
  <h1>Who's learning fastest</h1>
  <p class="lede">Clear a level in any game and you're on the board, under a silly name you can change. No sign-up: your progress saves to the cloud as you play. Finish a game for a certificate with your name on it.</p>
  <div id="dq-boards"><noscript>The leaderboards need JavaScript.</noscript></div>
</section>
<section class="section">
  <h2>Latest certificates</h2>
  <div class="dq-feed" id="dq-feed"></div>
</section>`;
  return page("Leaderboards", body, prefix, {
    description: `Leaderboards for every Dunder Quest game: free pixel-art games that teach ${topicList()}. Clear a level and you're on the board.`,
    path: "leaderboards/", ...SITE_PAGE, active: "leaderboards/", social: true,
  });
}

/** /me/: your player, progress, certificates, screenshots, sign-in and save key (site/static/social/me.ts). */
export function buildMe(prefix: string): string {
  const body = `
<section class="section page-head dq-page">
  <p class="kicker">Your progress</p>
  <div id="dq-me"><noscript>This page needs JavaScript.</noscript></div>
</section>`;
  return page("Your progress", body, prefix, {
    description: "Your progress, certificates and screenshots across every Dunder Quest game.", path: "me/",
    ...SITE_PAGE, social: true,
  });
}

/** /feedback/: the feedback form in the page (site/static/social/feedback.ts). `?game=<key>` preselects a game. */
export function buildFeedback(prefix: string): string {
  const body = `
<section class="section page-head dq-page">
  <p class="kicker">Feedback</p>
  <h1>Tell us what you think</h1>
  <p class="lede">Something that's wrong, something you're stuck on, a video you'd like us to make, or just what you liked. No sign-up needed.</p>
  <div class="dq-fb-page">
    <div class="dq-fb-card" id="dq-feedback"><noscript>The form needs JavaScript. You can also <a href="${REPO}/issues">open an issue on GitHub</a>.</noscript></div>
    <aside class="dq-fb-aside">
      <div class="dq-fb-note">
        <h2>What happens next</h2>
        <p>Every message gets read. Bugs get fixed, and good ideas end up in the next update.</p>
        <p>Leave an email and we can write back. Leave it out and it's anonymous.</p>
      </div>
      <div class="dq-fb-note">
        <h2>In a game?</h2>
        <p>Use the speech bubble at the top right of the game. It says which level you're on for you.</p>
      </div>
    </aside>
  </div>
</section>`;
  return page("Feedback", body, prefix, {
    description: "Send feedback about Dunder Quest: something that's wrong, something you're stuck on, or an idea for a video. No sign-up.",
    path: "feedback/", ...SITE_PAGE, social: true,
  });
}

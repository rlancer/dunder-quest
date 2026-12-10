// The social layer's pages: Leaderboards, Your progress (/me/), Feedback,
// and the Dunder Club's join, confirm and leave pages.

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
  <p class="lede">A bug, a level you're stuck on, an idea for the next game, or just what you liked. No sign-up needed.</p>
  <div class="dq-fb-page">
    <div class="dq-fb-card" id="dq-feedback"><noscript>The form needs JavaScript. You can also <a href="${REPO}/issues">open an issue on GitHub</a>.</noscript></div>
    <aside class="dq-fb-aside">
      <div class="dq-fb-note">
        <h2>What happens next</h2>
        <p>Rob, who makes these games, reads every message. Bugs get fixed, and good ideas end up in the next update.</p>
        <p>Leave an email and he can write back. Leave it out and it's anonymous.</p>
      </div>
      <div class="dq-fb-note">
        <h2>In a game?</h2>
        <p>Use the speech bubble at the top right of the game. It says which level you're on for you.</p>
      </div>
    </aside>
  </div>
</section>`;
  return page("Feedback", body, prefix, {
    description: "Send feedback about any Dunder Quest game, or the site: a bug, a level you're stuck on, or an idea. No sign-up.",
    path: "feedback/", ...SITE_PAGE, social: true,
  });
}

export const CLUB_DESC = "Join the Dunder Club: an email when the next Dunder Quest game is ready to play, and the blog's other posts in between. Nothing else. Free.";

/** /club/: the Dunder Club, its join form (site/static/social/club.ts). `?from=<place>` says where the link was. */
export function buildClub(prefix: string): string {
  const body = `
<section class="section page-head dq-page">
  <p class="kicker">Dunder Club</p>
  <h1>Know when the next game is ready</h1>
  <p class="lede">A new game, or a new act of one, comes out every few weeks. Join the Dunder Club and we'll write when each one is ready to play.</p>
  <div class="dq-fb-page">
    <div class="dq-fb-card" data-dq-club="club"><noscript>The form needs JavaScript.</noscript></div>
    <aside class="dq-fb-aside">
      <div class="dq-fb-note">
        <h2>What you get</h2>
        <p>The club's newsletter is the <a href="${prefix}blog/">blog</a>, by email: a post when a new game or act is ready, with a link to play it, and now and then the story of something we tried. That's all: no sales, and nothing that isn't on the blog.</p>
      </div>
      <div class="dq-fb-note">
        <h2>Google or email</h2>
        <p>Either way, every address on the list belongs to someone who asked to be on it. With Google you're in at once, because Google has already checked the address; with an email address, we send a link, and you're in once you click it. The club keeps your address and nothing else, and it isn't linked to your player: playing still needs no sign-up. Leaving deletes it.</p>
      </div>
    </aside>
  </div>
</section>`;
  return page("Dunder Club", body, prefix, {
    description: CLUB_DESC, path: "club/", ...SITE_PAGE, active: "club/", social: true,
  });
}

/** /club/confirm/: where the link mailed to an address typed into the join form goes, with its code in `?t=`. Not for search engines. */
export function buildClubConfirm(prefix: string): string {
  const body = `
<section class="section page-head dq-page">
  <p class="kicker">Dunder Club</p>
  <h1>Join the Dunder Club</h1>
  <div class="dq-card dq-club-step" id="dq-club-confirm"><noscript>This page needs JavaScript.</noscript></div>
</section>`;
  return page("Join the Dunder Club", body, prefix, {
    description: CLUB_DESC, path: "club/confirm/", ...SITE_PAGE, social: true, noindex: true,
  });
}

/** /club/leave/: where every newsletter's unsubscribe link goes, with the member's code in `?t=`. Not for search engines. */
export function buildClubLeave(prefix: string): string {
  const body = `
<section class="section page-head dq-page">
  <p class="kicker">Dunder Club</p>
  <h1>Leave the Dunder Club</h1>
  <div class="dq-card dq-club-step" id="dq-club-leave"><noscript>This page needs JavaScript.</noscript></div>
</section>`;
  return page("Leave the Dunder Club", body, prefix, {
    description: CLUB_DESC, path: "club/leave/", ...SITE_PAGE, social: true, noindex: true,
  });
}

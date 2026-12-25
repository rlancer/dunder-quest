// The 404 page.

import { page } from "../lib.ts";

export function build404(prefix: string): string {
  const body = `
<section class="section page-head lost">
  <p class="kicker">404</p>
  <h1>You’ve been stood up</h1>
  <figure class="code traceback"><pre><code>Traceback (most recent call last):
  File "quest.py", line 404, in &lt;module&gt;
    page = trail.pages[address]
<span class="err">KeyError</span>: 'this page'</code></pre></figure>
  <p class="lede">That page isn’t coming. It isn’t you. It might be the address: check it for a typo, or come and meet somebody who did turn up.</p>
  <div class="cta"><a class="btn" href="${prefix}">Home</a><a class="btn btn-ghost" href="${prefix}lessons/">Lessons</a><a class="btn btn-ghost" href="${prefix}play/">Play</a></div>
</section>`;
  return page("Page not found", body, prefix);
}

// The home page's channel guide (site/pages/home.ts): pointing at a channel, or
// tabbing to it, tunes the screen beside the list to it. Without this script the
// screen stays on channel 1 and every channel is still a link to its own page.

const guide = document.querySelector<HTMLElement>("[data-guide]");
if (guide) {
  const rows = [...guide.querySelectorAll<HTMLElement>("[data-channel]")];
  const panels = new Map([...guide.querySelectorAll<HTMLElement>("[data-panel]")].map((panel) => [panel.dataset.panel!, panel]));
  const set = guide.querySelector<HTMLElement>(".guide-set")!;
  let showing = rows[0].dataset.channel!;
  let waiting = 0;

  const tune = (channel: string) => {
    clearTimeout(waiting);
    if (channel === showing) return;
    showing = channel;
    for (const row of rows) row.classList.toggle("is-on", row.dataset.channel === channel);
    for (const [key, panel] of panels) panel.hidden = key !== channel;
    // A blink of static, as an old set did between channels. CSS leaves it out under reduced motion.
    set.classList.remove("is-tuning");
    void set.offsetWidth;
    set.classList.add("is-tuning");
  };

  for (const row of rows) {
    const channel = row.dataset.channel!;
    // A short wait, so crossing the list on the way to the screen's buttons doesn't change the channel.
    row.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "mouse") return;
      clearTimeout(waiting);
      waiting = setTimeout(tune, 110, channel);
    });
    row.addEventListener("pointerleave", () => clearTimeout(waiting));
    row.addEventListener("focusin", () => tune(channel));
  }
}

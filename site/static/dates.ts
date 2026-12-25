// The home page's speed dating (site/pages/home.ts): swipe a topic left and the
// next one, already waiting underneath, sits at the table; swipe right and it's a
// match, with its first video ready to play (swipe right again to play it). The two buttons do the same, and so
// do the arrow keys from a button. Everybody after the first comes in a new order
// each visit, so nobody's favoured. Without this script the first card shows and
// its "Go on, then" is a plain link.

const dates = document.querySelector<HTMLElement>("[data-dates]");
if (dates) {
  const says = dates.querySelector<HTMLElement>("[data-date-says]")!;
  const [first, ...rest] = [...dates.querySelectorAll<HTMLElement>("[data-date]")];
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  const queue = [first, ...rest];
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  /** What becomes of the last one, once you've turned them down. */
  const EXITS = [
    (x: string) => `${x} has gone to sit in the car.`,
    (x: string) => `${x} is fine. ${x} said so three times.`,
    (x: string) => `${x} would like it known that it was mutual.`,
    (x: string) => `${x} has asked for the bill.`,
    (x: string) => `${x} left through the kitchen.`,
    (x: string) => `${x} is telling the barman all about it.`,
    (x: string) => `${x} has rung their mum.`,
  ];
  let at = 0;
  let turnedDown = 0;

  const match = (card: HTMLElement, on: boolean) => {
    card.classList.toggle("is-match", on);
    card.querySelector<HTMLElement>(".date-before")!.hidden = on;
    card.querySelector<HTMLElement>(".date-after")!.hidden = !on;
  };

  /** Whoever's next waits under the card, out of reach until it's their turn. */
  const seatNext = () => {
    const card = queue[(at + 1) % queue.length];
    card.querySelector("img")!.loading = "eager";
    card.classList.add("is-under");
    card.inert = true;
    card.hidden = false;
  };

  /** Turn down whoever's at the table. They leave to the left, from wherever they've been dragged to. */
  const next = (byKeyboard: boolean) => {
    const last = queue[at];
    at = (at + 1) % queue.length;
    turnedDown += 1;
    const card = queue[at];

    const gone = () => {
      if (!last.classList.contains("is-leaving")) return;
      last.classList.remove("is-leaving");
      last.removeAttribute("style");
      match(last, false);
      // With two left it could be waiting underneath again already.
      if (!last.classList.contains("is-under")) { last.hidden = true; last.inert = false; }
    };
    last.classList.add("is-leaving");
    last.inert = true;
    if (still.matches) gone();
    else {
      void last.offsetWidth; // so it moves from where it is, not from where it would be
      last.style.transform = `translate(${-innerWidth}px, 40px) rotate(-24deg)`;
      last.style.setProperty("--no", "1");
      last.style.setProperty("--yes", "0");
      setTimeout(gone, 340);
    }

    card.classList.remove("is-under");
    card.inert = false;
    card.hidden = false;
    says.textContent = turnedDown % queue.length === 0
      ? `That’s everybody. Not one of them was good enough. ${card.dataset.word} is willing to try again if you are.`
      : `${EXITS[(turnedDown - 1) % EXITS.length](last.dataset.word!)} Say hello to ${card.dataset.word}.`;
    seatNext();
    if (byKeyboard) card.querySelector<HTMLElement>("[data-date-no]")!.focus({ preventScroll: true });
  };

  const accept = (card: HTMLElement, byKeyboard: boolean) => {
    match(card, true);
    says.textContent = `It’s a match! ${card.dataset.word} says: “${card.dataset.hello}”`;
    if (byKeyboard) card.querySelector<HTMLElement>("[data-date-go]")!.focus({ preventScroll: true });
  };

  for (const card of queue) {
    for (const no of card.querySelectorAll<HTMLElement>("[data-date-no]")) {
      no.hidden = false;
      no.addEventListener("click", (event) => next(event.detail === 0));
    }
    card.querySelector<HTMLElement>("[data-date-yes]")!.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return; // opening its page in a new tab
      event.preventDefault();
      accept(card, event.detail === 0);
    });
    card.addEventListener("keydown", (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key === "ArrowLeft") next(true);
      else if (event.key === "ArrowRight" && !card.classList.contains("is-match")) accept(card, true);
      else return;
      event.preventDefault();
    });

    // Dragging it. `touch-action: pan-y` (style.css) leaves scrolling the page to
    // the browser, so only a sideways drag gets here on a touchscreen.
    let from: { id: number; x: number; y: number; t: number } | null = null;
    let dragging = false;
    let dx = 0;
    const settle = () => {
      card.classList.remove("is-dragged");
      card.removeAttribute("style");
    };
    card.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || !event.isPrimary) return;
      from = { id: event.pointerId, x: event.clientX, y: event.clientY, t: event.timeStamp };
      dragging = false;
      dx = 0;
    });
    card.addEventListener("pointermove", (event) => {
      if (!from || event.pointerId !== from.id) return;
      dx = event.clientX - from.x;
      const dy = event.clientY - from.y;
      if (!dragging) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
        dragging = true;
        card.setPointerCapture(event.pointerId);
        card.classList.add("is-dragged");
      }
      card.style.transform = `translate(${dx}px, ${dy * 0.25}px) rotate(${dx / 18}deg)`;
      card.style.setProperty("--no", String(Math.min(1, Math.max(0, -dx / 90))));
      card.style.setProperty("--yes", String(Math.min(1, Math.max(0, dx / 90))));
    });
    const drop = (event: PointerEvent) => {
      if (!from || event.pointerId !== from.id) return;
      const speed = dx / Math.max(1, event.timeStamp - from.t); // px a millisecond: a flick counts, however short
      from = null;
      if (!dragging) return;
      // The click that ends a drag isn't a press on whatever's under the pointer.
      const swallow = (click: Event) => { click.preventDefault(); click.stopPropagation(); };
      card.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => card.removeEventListener("click", swallow, { capture: true }), 0);
      const far = Math.abs(dx) > 100 || (Math.abs(dx) > 30 && Math.abs(speed) > 0.5);
      if (event.type === "pointercancel" || !far) settle();
      else if (dx < 0) { card.classList.remove("is-dragged"); next(false); }
      else {
        settle();
        if (!card.classList.contains("is-match")) accept(card, false);
        // Already a match: on to the video (static/trailer.ts), once the drag's own click has been and gone.
        else setTimeout(() => card.querySelector<HTMLElement>("[data-date-go]")!.click(), 0);
      }
    };
    card.addEventListener("pointerup", drop);
    card.addEventListener("pointercancel", drop);
  }
  dates.classList.add("is-on");
  seatNext();
}

// The home page's speed dating (site/pages/home.ts): turn a topic down and the
// next one sits at the table; say yes and it's a match, with the way to its game
// or course. Everybody after the first comes in a new order each visit, so
// nobody's favoured. Without this script the first card shows and its "Go on,
// then" is a plain link.

const dates = document.querySelector<HTMLElement>("[data-dates]");
if (dates) {
  const says = dates.querySelector<HTMLElement>("[data-date-says]")!;
  const [first, ...rest] = [...dates.querySelectorAll<HTMLElement>("[data-date]")];
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  const queue = [first, ...rest];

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
  /** The next portrait is loaded while you're reading this one. */
  const loadNext = () => {
    const img = queue[(at + 1) % queue.length].querySelector("img")!;
    img.loading = "eager";
  };

  const next = (byKeyboard: boolean) => {
    const last = queue[at];
    at = (at + 1) % queue.length;
    turnedDown += 1;
    const card = queue[at];
    last.hidden = true;
    match(last, false);
    card.hidden = false;
    card.classList.remove("is-dealt");
    void card.offsetWidth;
    card.classList.add("is-dealt");
    says.textContent = turnedDown % queue.length === 0
      ? `That’s everybody. Not one of them was good enough. ${card.dataset.word} is willing to try again if you are.`
      : `${EXITS[(turnedDown - 1) % EXITS.length](last.dataset.word!)} Say hello to ${card.dataset.word}.`;
    loadNext();
    if (byKeyboard) card.querySelector<HTMLElement>("[data-date-no]")!.focus({ preventScroll: true });
  };

  for (const card of queue) {
    for (const no of card.querySelectorAll<HTMLElement>("[data-date-no]")) {
      no.hidden = false;
      no.addEventListener("click", (event) => next(event.detail === 0));
    }
    card.querySelector<HTMLElement>("[data-date-yes]")!.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return; // opening the game in a new tab
      event.preventDefault();
      match(card, true);
      says.textContent = `It’s a match! ${card.dataset.word} says: “${card.dataset.hello}”`;
      if (event.detail === 0) card.querySelector<HTMLElement>("[data-date-go]")!.focus({ preventScroll: true });
    });
  }
  loadNext();
}

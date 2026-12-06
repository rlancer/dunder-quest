// A few things from the arcade, on every page that wears the dusk colours
// (page() in site/build.ts loads this; style.css draws them):
//
// - Click an empty patch of page and a coin jumps out of it, with "+1"; every
//   tenth is a 1UP. The count lasts as long as the tab.
// - The old cheat code (up up down down left right left right B A) rains coins
//   and owns up that there is no cheat for this.
// - The footer's CONTINUE? counts down from 9 once it's on screen, then it's
//   GAME OVER, then INSERT COIN. It's a link back to the top all along.
//
// It's all decoration: the coins are hidden from readers, nothing moves for
// anybody who has asked for less motion, and the link works without any of it.

const calm = matchMedia("(prefers-reduced-motion: reduce)");

/** Where a click counts as empty: the page between things, never text, a control or a picture. */
const EMPTY = "html, body, main, .section, .home-hero, .home-pitch, .latest, .latest-in, .games, .posts, .wall, .foot, .page-head";

let coins = Number(sessionStorage.getItem("dq-coins")) || 0;

function popCoin(x: number, y: number): void {
  coins += 1;
  try { sessionStorage.setItem("dq-coins", String(coins)); } catch { /* private mode: count anyway */ }
  const coin = document.createElement("i");
  coin.className = "coin-pop";
  coin.setAttribute("aria-hidden", "true");
  const up = coins % 10 === 0;
  if (up) coin.classList.add("is-up");
  coin.dataset.say = up ? "1UP" : "+1";
  coin.style.left = `${x}px`;
  coin.style.top = `${y}px`;
  document.body.append(coin);
  coin.addEventListener("animationend", (event) => { if (event.animationName === "coin-up") coin.remove(); });
}

addEventListener("click", (event) => {
  if (calm.matches || event.button !== 0 || event.detail === 0) return; // keyboard "clicks" have no place to pop from
  const target = event.target as Element;
  if (!target.matches?.(EMPTY)) return;
  const selection = getSelection();
  if (selection && !selection.isCollapsed) return; // they were selecting text, not looking for coins
  popCoin(event.clientX, event.clientY);
});

const CODE = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
let heard = 0;

function cheat(): void {
  if (document.querySelector(".arcade-toast")) return;
  const toast = document.createElement("div");
  toast.className = "arcade-toast";
  toast.setAttribute("role", "status");
  toast.innerHTML = "<b>CHEAT ACCEPTED</b>+99 coins. There's no cheat code for learning to code, though.<br>Good thing the games are fun.";
  document.body.append(toast);
  setTimeout(() => toast.remove(), 6000);
  if (calm.matches) return;
  for (let i = 0; i < 40; i++) {
    const coin = document.createElement("i");
    coin.className = "coin-rain";
    coin.setAttribute("aria-hidden", "true");
    coin.style.left = `${Math.random() * 100}vw`;
    coin.style.setProperty("--fall", `${1.6 + Math.random() * 1.6}s`);
    coin.style.setProperty("--wait", `${Math.random() * 1.8}s`);
    coin.style.setProperty("--sway", `${(Math.random() - 0.5) * 80}px`);
    document.body.append(coin);
    coin.addEventListener("animationend", (event) => { if (event.animationName === "coin-fall") coin.remove(); });
  }
}

addEventListener("keydown", (event) => {
  const field = (event.target as Element).closest?.("input, textarea, select, [contenteditable]");
  if (field) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  heard = key === CODE[heard] ? heard + 1 : key === CODE[0] ? 1 : 0;
  if (heard === CODE.length) {
    heard = 0;
    cheat();
  }
});

const go = document.querySelector<HTMLAnchorElement>(".continue");
const face = go?.querySelector<HTMLElement>("[aria-hidden]");
if (go && face) {
  let left = 9, timer = 0;
  const show = () => {
    go.classList.toggle("is-over", left === 0);
    go.classList.toggle("is-coin", left < 0);
    face.innerHTML = left > 0 ? `CONTINUE? <b>${left}</b>` : left === 0 ? "GAME OVER" : "INSERT COIN";
  };
  const tick = () => {
    left -= 1;
    show();
    if (left < 0) { clearInterval(timer); timer = 0; }
  };
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !timer && left > 0) timer = setInterval(tick, 1000);
    else if (!entry.isIntersecting && timer) { clearInterval(timer); timer = 0; }
  }, { threshold: 1 }).observe(go);
  go.addEventListener("click", (event) => {
    event.preventDefault();
    scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" });
    left = 9;
    show();
  });
}

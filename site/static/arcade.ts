// A few things from the arcade, on every page that wears the dusk colours
// (page() in site/build.ts loads this; style.css draws them):
//
// - Click an empty patch of page and a coin jumps out of it, with "+1"; every
//   tenth is a 1UP. The count lasts as long as the tab.
// - Unless the patch is in front of a cloud in the sky: then it rains from that
//   cloud for a while, and a second click while it's raining brings lightning.
//   The pointer turns to a hand over a cloud, so people find out.
// - The old cheat code (up up down down left right left right B A) rains coins
//   and owns up that there is no cheat for this.
// - The footer's CONTINUE? counts down from 9 once it's on screen, then it's
//   GAME OVER, then INSERT COIN. It's a link back to the top all along.
//
// It's all decoration: the coins are hidden from readers, nothing moves for
// anybody who has asked for less motion, and the link works without any of it.

const calm = matchMedia("(prefers-reduced-motion: reduce)");

/** Where a click counts as empty: the page between things, never text, a control or a picture. */
const EMPTY = "html, body, main, .section, .home-open, .topic-grid, .home-hero, .home-pitch, .latest, .latest-in, .games, .posts, .wall, .foot, .page-head";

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

/** The sky's cloud at a point on screen, if any, with a little room round it, since they're small and moving. */
function cloudAt(x: number, y: number): HTMLElement | null {
  for (const cloud of document.querySelectorAll<HTMLElement>(".sky .cloud")) {
    const box = cloud.getBoundingClientRect();
    if (x > box.left - 8 && x < box.right + 8 && y > box.top - 8 && y < box.bottom + 8) return cloud;
  }
  return null;
}

/** Rain from a cloud for a few seconds. The drops are the cloud's own children, so the shower drifts along with it. */
function rain(cloud: HTMLElement): void {
  if (cloud.classList.contains("is-raining")) {
    strike(cloud);
    return;
  }
  cloud.classList.add("is-raining");
  const box = cloud.getBoundingClientRect();
  cloud.style.setProperty("--fall", `${Math.round(innerHeight - box.bottom + 20)}px`);
  const drops: HTMLElement[] = [];
  for (let i = 0; i < Math.max(12, Math.round(box.width / 6)); i++) {
    const drop = document.createElement("i");
    drop.className = "drop";
    drop.style.left = `${8 + Math.random() * 84}%`;
    drop.style.animationDelay = `${(Math.random() * 0.9).toFixed(2)}s`;
    drop.style.animationDuration = `${(0.75 + Math.random() * 0.35).toFixed(2)}s`;
    cloud.append(drop);
    drops.push(drop);
  }
  setTimeout(() => {
    cloud.classList.remove("is-raining");
    for (const drop of drops) drop.remove();
  }, 5500);
}

/** A bolt out of a raining cloud, and the sky lights up for a moment. */
function strike(cloud: HTMLElement): void {
  if (cloud.querySelector(".bolt")) return;
  const bolt = document.createElement("i");
  bolt.className = "bolt";
  cloud.append(bolt);
  const sky = cloud.closest(".sky");
  sky?.classList.add("is-flash");
  setTimeout(() => { bolt.remove(); sky?.classList.remove("is-flash"); }, 380);
}

/** Whether a click at this element and point is in empty page, not text, a control or a picture. */
const isEmpty = (target: EventTarget | null) => (target as Element | null)?.matches?.(EMPTY) ?? false;

addEventListener("click", (event) => {
  if (calm.matches || event.button !== 0 || event.detail === 0) return; // keyboard "clicks" have no place to pop from
  if (!isEmpty(event.target)) return;
  const selection = getSelection();
  if (selection && !selection.isCollapsed) return; // they were selecting text, not looking for coins
  const cloud = cloudAt(event.clientX, event.clientY);
  if (cloud) rain(cloud);
  else popCoin(event.clientX, event.clientY);
});

// Over a cloud, in empty page, the pointer is a hand: something here can be clicked.
let overCloud = false;
addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse" || calm.matches) return;
  const over = isEmpty(event.target) && cloudAt(event.clientX, event.clientY) !== null;
  if (over !== overCloud) document.documentElement.classList.toggle("over-cloud", (overCloud = over));
}, { passive: true });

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

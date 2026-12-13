// Midnight Arcade ambient motion & playful easter eggs (loaded on every site page):
//
// - Smooth GPU scroll + mouse parallax across the three ambient backdrop layers
//   (.sky-far, .sky-mid, .sky-near). Sleeps automatically when idle (zero CPU burn).
// - Click an empty patch of page and a spinning arcade coin pops out ("+1", every
//   tenth is a "1UP").
// - Click a drifting obsidian cloud in the background and it rains pixel cyan drops;
//   click it again while raining for a bolt of golden lightning.
// - The classic Konami code (↑ ↑ ↓ ↓ ← → ← → B A) rains coins with a toast.
// - The footer's CONTINUE? counts down from 9 once visible, then GAME OVER / INSERT COIN.
//
// Everything is decorative, aria-hidden, and paused under prefers-reduced-motion.

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const fineMouse = matchMedia("(hover: hover) and (pointer: fine)");

// ---- Smooth idle-sleeping scroll + mouse parallax for .sky ----

const sky = document.querySelector<HTMLElement>(".sky");
if (sky && !calm.matches) {
  let tx = 0, ty = 0, cx = 0, cy = 0;
  let ts = scrollY, cs = scrollY;
  let raf = 0;

  const tick = () => {
    raf = 0;
    cx += (tx - cx) * 0.08;
    cy += (ty - cy) * 0.08;
    cs += (ts - cs) * 0.14;
    sky.style.setProperty("--mx", cx.toFixed(4));
    sky.style.setProperty("--my", cy.toFixed(4));
    // Gentle capped scroll shift so parallax feels alive without emptying the viewport on long pages.
    const sy = Math.min(cs, 2400);
    sky.style.setProperty("--sy", `${sy.toFixed(1)}px`);
    if (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002 || Math.abs(ts - cs) > 0.4) {
      raf = requestAnimationFrame(tick);
    }
  };
  const wake = () => { if (!raf && !calm.matches) raf = requestAnimationFrame(tick); };

  if (fineMouse.matches) {
    addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse") return;
      tx = (event.clientX / Math.max(1, innerWidth) - 0.5) * 2;
      ty = (event.clientY / Math.max(1, innerHeight) - 0.5) * 2;
      wake();
    }, { passive: true });
    addEventListener("pointerleave", () => { tx = 0; ty = 0; wake(); }, { passive: true });
  }
  addEventListener("scroll", () => { ts = scrollY; wake(); }, { passive: true });
  wake();
}

// ---- Playful clicks: coins on empty space, rain & lightning on clouds ----

const EMPTY = "html, body, main, .section, .home-open, .home-arcade, .home-how, .topic-grid, .arcade-head, .diorama-section, .posts, .foot, .page-head";

let coins = Number(sessionStorage.getItem("dq-coins")) || 0;

function popCoin(x: number, y: number): void {
  coins += 1;
  try { sessionStorage.setItem("dq-coins", String(coins)); } catch { /* private mode */ }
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

function cloudAt(x: number, y: number): HTMLElement | null {
  for (const cloud of document.querySelectorAll<HTMLElement>(".sky .cloud")) {
    const box = cloud.getBoundingClientRect();
    if (x > box.left - 10 && x < box.right + 10 && y > box.top - 10 && y < box.bottom + 10) return cloud;
  }
  return null;
}

function rain(cloud: HTMLElement): void {
  if (cloud.classList.contains("is-raining")) {
    strike(cloud);
    return;
  }
  cloud.classList.add("is-raining");
  const box = cloud.getBoundingClientRect();
  cloud.style.setProperty("--fall", `${Math.round(innerHeight - box.bottom + 24)}px`);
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

function strike(cloud: HTMLElement): void {
  if (cloud.querySelector(".bolt")) return;
  const bolt = document.createElement("i");
  bolt.className = "bolt";
  cloud.append(bolt);
  const host = cloud.closest(".sky");
  host?.classList.add("is-flash");
  setTimeout(() => { bolt.remove(); host?.classList.remove("is-flash"); }, 380);
}

const isEmpty = (target: EventTarget | null) => (target as Element | null)?.matches?.(EMPTY) ?? false;

addEventListener("click", (event) => {
  if (calm.matches || event.button !== 0 || event.detail === 0) return;
  if (!isEmpty(event.target)) return;
  const selection = getSelection();
  if (selection && !selection.isCollapsed) return;
  const cloud = cloudAt(event.clientX, event.clientY);
  if (cloud) rain(cloud);
  else popCoin(event.clientX, event.clientY);
});

let overCloud = false;
addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse" || calm.matches) return;
  const over = isEmpty(event.target) && cloudAt(event.clientX, event.clientY) !== null;
  if (over !== overCloud) document.documentElement.classList.toggle("over-cloud", (overCloud = over));
}, { passive: true });

// ---- Konami code ----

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

// ---- Footer CONTINUE? countdown ----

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
    left = 9;
    show();
    scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" });
  });
}

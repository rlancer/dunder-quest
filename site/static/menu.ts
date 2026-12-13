// The bar's dropdown menus (site/static/social/bar.ts), the Studio Paper /
// Carbon Dark theme switch, and the home page's horizontal arcade rail.
// Menus are native <details> elements so they work with zero JS; this closes
// them on Escape, outside clicks, focus-out, or opening a sibling menu.

const menus = [...document.querySelectorAll<HTMLDetailsElement>("details.menu")];
for (const menu of menus) {
  menu.addEventListener("toggle", () => {
    if (!menu.open) return;
    for (const other of menus) if (other !== menu) other.open = false;
  });
  document.addEventListener("click", (event) => {
    if (menu.open && !menu.contains(event.target as Node)) menu.open = false;
  });
  menu.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !menu.open) return;
    menu.open = false;
    menu.querySelector("summary")?.focus();
  });
  menu.addEventListener("focusout", (event) => {
    const to = event.relatedTarget as Node | null;
    if (to && !menu.contains(to)) menu.open = false;
  });
}

// Studio Paper (light) / Carbon Studio (dark) theme toggle.
const toggle = document.querySelector<HTMLButtonElement>("[data-theme-toggle]");
if (toggle) {
  const root = document.documentElement;
  const sync = () => {
    const dark = root.dataset.theme === "dark";
    toggle.setAttribute("aria-pressed", String(dark));
    toggle.setAttribute("aria-label", dark ? "Switch to light Studio Paper theme" : "Switch to dark Carbon Studio theme");
    toggle.title = dark ? "Switch to light mode" : "Switch to dark mode";
  };
  sync();
  toggle.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("dq-theme", next); } catch { /* private mode */ }
    sync();
  });
}

// Smooth arrow controls for the home page's "Playable Worlds" gallery rail.
const rail = document.querySelector<HTMLElement>(".arcade-rail");
const prevBtn = document.querySelector<HTMLButtonElement>(".arcade-prev");
const nextBtn = document.querySelector<HTMLButtonElement>(".arcade-next");
if (rail && prevBtn && nextBtn) {
  const syncRail = () => {
    const max = rail.scrollWidth - rail.clientWidth - 4;
    prevBtn.disabled = rail.scrollLeft <= 4;
    nextBtn.disabled = rail.scrollLeft >= max;
  };
  const step = () => Math.max(300, Math.round(rail.clientWidth * 0.72));
  prevBtn.addEventListener("click", () => rail.scrollBy({ left: -step(), behavior: "smooth" }));
  nextBtn.addEventListener("click", () => rail.scrollBy({ left: step(), behavior: "smooth" }));
  rail.addEventListener("scroll", syncRail, { passive: true });
  addEventListener("resize", syncRail, { passive: true });
  syncRail();
}

// The bar's dropdown menus (site/static/social/bar.ts) and the home page's
// horizontal "Playable Worlds" gallery rail controls.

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

// The bar's dropdown menus (site/static/social/bar.ts), the 5-theme visual
// picker + inline vibe switcher, and the home page's horizontal arcade rail.

const menus = [...document.querySelectorAll<HTMLDetailsElement>("details.menu, details.theme-picker")];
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

// 5-theme visual picker (Pocket Arcade, Saturday Morning, Tinker Lab, Dunder Press, Midnight Arcade).
const VALID_THEMES = new Set(["cartridge", "sunburst", "blueprint", "paper", "cabinet"]);
const themeButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-set-theme]")];
const themePicker = document.querySelector<HTMLDetailsElement>("details.theme-picker");
const themeLabel = themePicker?.querySelector<HTMLElement>("[data-theme-label]");
const themeDots = themePicker ? [...themePicker.querySelectorAll<HTMLElement>("summary .theme-dots i")] : [];
const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

function currentTheme(): string {
  const raw = document.documentElement.dataset.theme || "cartridge";
  if (raw === "dark") return "cabinet";
  if (raw === "light") return "paper";
  return VALID_THEMES.has(raw) ? raw : "cartridge";
}

function applyTheme(id: string, save = true): void {
  const next = VALID_THEMES.has(id) ? id : "cartridge";
  document.documentElement.dataset.theme = next;
  if (save) {
    try { localStorage.setItem("dq-theme", next); } catch { /* private mode */ }
  }
  let activeBtn: HTMLButtonElement | undefined;
  for (const btn of themeButtons) {
    const match = btn.dataset.setTheme === next;
    btn.setAttribute("aria-pressed", String(match));
    if (match && !activeBtn) activeBtn = btn;
  }
  if (activeBtn) {
    if (themeLabel && activeBtn.dataset.themeName) themeLabel.textContent = activeBtn.dataset.themeName;
    const cols = (activeBtn.dataset.themeColors || "").split(",");
    themeDots.forEach((dot, i) => { if (cols[i]) dot.style.background = cols[i]; });
    if (themeColorMeta && cols[0]) themeColorMeta.content = cols[0];
  }
}

if (themeButtons.length) {
  applyTheme(currentTheme(), false);
  for (const btn of themeButtons) {
    btn.addEventListener("click", () => {
      applyTheme(btn.dataset.setTheme || "cartridge", true);
      if (themePicker?.open) themePicker.open = false;
    });
  }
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

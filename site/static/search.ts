// Client-side instant search for /search/ (reads /static/search-index.json).

type Entry = {
  kind: string;
  title: string;
  url: string;
  sub: string;
  meta: string;
  accent: string;
  terms: string;
};

type Indexed = Entry & { tLow: string; sLow: string; mLow: string; all: string };

const form = document.getElementById("dq-search-form") as HTMLFormElement | null;
const input = document.getElementById("dq-search-q") as HTMLInputElement | null;
const filterForm = document.getElementById("dq-search-filter") as HTMLFormElement | null;
const statusEl = document.getElementById("dq-search-status");
const listEl = document.getElementById("dq-search-results");

if (form && input && filterForm && statusEl && listEl) {
  let index: Indexed[] = [];
  let loaded = false;

  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  function activeKind(): string {
    const checked = filterForm!.querySelector<HTMLInputElement>("input[name=kind]:checked");
    return checked?.value || "all";
  }

  function score(item: Indexed, words: string[], phrase: string): number {
    if (!words.length) return 1;
    for (const w of words) {
      if (!item.all.includes(w)) return 0;
    }
    let pts = 10;
    if (item.tLow === phrase) pts += 120;
    else if (item.tLow.startsWith(phrase)) pts += 80;
    else if (item.tLow.includes(phrase)) pts += 50;
    for (const w of words) {
      if (item.tLow.includes(w)) pts += 25;
      else if (item.mLow.includes(w)) pts += 12;
      else if (item.sLow.includes(w)) pts += 8;
    }
    if (item.kind === "topic") pts += 10;
    else if (item.kind === "game") pts += 8;
    else if (item.kind === "short") pts += 5;
    return pts;
  }

  function render(): void {
    if (!loaded) return;
    const raw = input!.value.trim();
    const kind = activeKind();
    const phrase = raw.toLowerCase();
    const words = phrase.split(/\s+/).filter(Boolean);

    const hits: { item: Indexed; pts: number }[] = [];
    for (const item of index) {
      if (kind !== "all" && item.kind !== kind) continue;
      const pts = score(item, words, phrase);
      if (pts > 0) hits.push({ item, pts });
    }
    if (words.length) hits.sort((a, b) => b.pts - a.pts);

    const shown = words.length ? hits.slice(0, 60) : hits.slice(0, 24);
    if (!hits.length) {
      statusEl!.textContent = raw ? `No matches for “${raw}”. Try a broader word like python, sql, flex, git or docker.` : "Nothing in this category yet.";
      listEl!.innerHTML = "";
      return;
    }
    statusEl!.textContent = raw
      ? `${hits.length} ${hits.length === 1 ? "result" : "results"} for “${raw}”${hits.length > shown.length ? ` (showing top ${shown.length})` : ""}.`
      : `Showing ${shown.length} of ${hits.length} items. Type above to search everything.`;

    listEl!.innerHTML = shown.map(({ item }) => `
      <li class="search-item" style="--accent:${esc(item.accent)}">
        <a href="${esc(item.url)}">
          <span class="search-meta">${esc(item.meta)}</span>
          <b>${esc(item.title)}</b>
          <span class="search-sub">${esc(item.sub)}</span>
        </a>
      </li>`).join("");
  }

  function syncUrl(): void {
    const q = input!.value.trim();
    const url = q ? `${location.pathname}?q=${encodeURIComponent(q)}` : location.pathname;
    history.replaceState(null, "", url);
  }

  const initial = new URLSearchParams(location.search).get("q");
  if (initial) input.value = initial;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    syncUrl();
    render();
  });
  input.addEventListener("input", () => {
    syncUrl();
    render();
  });
  filterForm.addEventListener("change", render);

  for (const btn of document.querySelectorAll<HTMLButtonElement>(".search-pick")) {
    btn.addEventListener("click", () => {
      input.value = btn.dataset.q || "";
      syncUrl();
      render();
      input.focus();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (document.activeElement?.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    e.preventDefault();
    input.focus();
    input.select();
  });

  statusEl.textContent = "Loading index…";
  fetch("/static/search-index.json")
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json() as Promise<Entry[]>;
    })
    .then((data) => {
      index = data.map((e) => ({
        ...e,
        tLow: e.title.toLowerCase(),
        sLow: e.sub.toLowerCase(),
        mLow: e.meta.toLowerCase(),
        all: `${e.title} ${e.sub} ${e.meta} ${e.terms}`.toLowerCase(),
      }));
      loaded = true;
      render();
    })
    .catch(() => {
      statusEl.textContent = "Couldn't load the search index. Try refreshing the page.";
    });
}

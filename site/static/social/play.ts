// The social layer on a game's play page: the small toolbar in the corner
// (screenshot, leaderboard, feedback, you, and a button that folds it away), the toasts when a level is cleared or a
// certificate earned, and window.DQSocial, the bridge each game's Social
// autoload talks to.
//
// The bridge, called from GDScript through JavaScriptBridge:
//   DQSocial.boot(game, localSaveText) -> text to write over the local save, or ""
//   DQSocial.attach(game, saveText)     the same, when the page was too late for boot()
//   DQSocial.saved(game, saveText)      the save changed; back it up and score it
//   DQSocial.track(step, level, tries)  a level started, was cleared or was left (stats.ts)
//   DQSocial.screenshot()               open the composer (a key in the game)
//
// Progress is merged, never replaced: a save from another device adds its
// cleared levels and best times to this one's (see games.ts).

import { GAMES, ORDER, merge, normalize, summarize, type GameDef, type GameKey, type Summary } from "./games.ts";
import { avatarSvg } from "./avatar.ts";
import {
  api, cachedPlayer, ensurePlayer, googleButton, me, onPlayer, rename, setPlayer, token,
  type Board, type BoardRow, type CloudSave, type Player,
} from "./client.ts";
import { openComposer } from "./composer.ts";
import { openFeedback, progressLine } from "./feedback.ts";
import { icon } from "./share.ts";
import { startStats, type Step } from "./stats.ts";
import { dialog, h, plural, toast } from "./ui.ts";

/** What PUT /api/saves/<game> answers. */
interface SaveResult extends CloudSave {
  player: Player;
  certificate: { id: string; name: string; fresh?: boolean } | null;
  rank: number | null;
}

// The game is named in this script's own URL (play.js?game=curb); the page's
// path is the fallback. Either way it's a key of GAMES only if def is set.
const game = (new URL(import.meta.url).searchParams.get("game") || guessGame()) as GameKey;
const def: GameDef = GAMES[game];
const stats = def ? startStats(game) : null;

function guessGame(): string {
  const first = location.pathname.split("/").filter(Boolean)[0];
  return first === "play" ? "dunder-quest" : first;
}

const MARK = `dq.synced.${game}`;
/** What this browser last knew of its own progress, to tell an in-game reset from a stale save. */
function marker(): { count: number } | null {
  try {
    return JSON.parse(localStorage.getItem(MARK) || "null");
  } catch {
    return null;
  }
}
function setMarker(count: number): void {
  try {
    localStorage.setItem(MARK, JSON.stringify({ count }));
  } catch {}
}

// Ask for the cloud save straight away: the game takes seconds to download,
// so this is nearly always back before the game's Social autoload asks.
let cloud: CloudSave | null = null; // {data, summary} or null
let cloudReady = false;
let booted: string | null = null; // the text the game started on
const cloudFetch = (token() ? api<{ saves: Partial<Record<GameKey, CloudSave>> }>("GET", "/api/saves").then((r) => {
  cloud = r.saves[game] || null;
}).catch(() => {}) : Promise.resolve()).finally(() => {
  cloudReady = true;
  if (booted !== null) lateCloud();
});

let last: Summary | null = null; // the summary of the last save seen
let lastText = "";

/**
 * The game's Social autoload calls this before its progress loads. Returns
 * the save to use when the cloud has progress this browser lacks, else "".
 */
function boot(_game: string, local: string): string {
  booted = local || "";
  const localSave = local ? normalize(game, local) : null;
  last = summarize(game, localSave);
  lastText = local || "";
  if (!cloudReady || !cloud) return "";
  return mergedText(local) || "";
}

/** The merged save as text if it adds anything to `local`, else null. */
function mergedText(local: string): string | null {
  const localSave = local ? normalize(game, local) : null;
  const localCount = summarize(game, localSave).count;
  const mark = marker();
  // Fewer levels than this browser last had means the player reset the game on purpose.
  if (localSave && mark && localCount < mark.count) {
    setMarker(localCount);
    return null;
  }
  const merged = merge(game, localSave, cloud!.data);
  if (!merged || JSON.stringify(merged) === JSON.stringify(localSave)) return null;
  setMarker(summarize(game, merged).count);
  last = summarize(game, merged);
  return JSON.stringify(merged, null, "\t");
}

/** The cloud answered after the game started: offer to reload if it has more. */
function lateCloud(): void {
  if (!cloud || booted === null) return;
  const text = mergedText(lastText || booted);
  if (!text) return;
  pendingRestore = text;
  toast("Your progress from another device is ready.", {
    timeout: 0,
    actions: [["Load it", () => {
      try {
        sessionStorage.setItem(`dq.restore.${game}`, pendingRestore!);
      } catch {}
      location.reload();
    }]],
  });
}
let pendingRestore: string | null = null;

// A reload asked for by lateCloud(): hand the merged save straight to boot().
const restoring = (() => {
  try {
    const t = sessionStorage.getItem(`dq.restore.${game}`);
    sessionStorage.removeItem(`dq.restore.${game}`);
    return t;
  } catch {
    return null;
  }
})();

function bootWithRestore(g: string, local: string): string {
  if (restoring) {
    booted = local || "";
    const merged = merge(game, local ? normalize(game, local) : null, restoring);
    last = summarize(game, merged);
    lastText = JSON.stringify(merged, null, "\t");
    setMarker(last.count);
    return lastText;
  }
  return boot(g, local);
}

/** The page script loaded after the game had already read its save: watch from here. */
function attach(_game: string, local: string): void {
  booted = local || "";
  last = summarize(game, local ? normalize(game, local) : null);
  lastText = local || "";
  if (local) saved(game, local);
  if (cloudReady) lateCloud();
}

let uploadTimer: ReturnType<typeof setTimeout> | undefined;
let uploading: Promise<void> = Promise.resolve();
let uploadedText = "";

/**
 * The game saved (or started with a save): score it against the last one,
 * then back it up. A save with nothing cleared yet doesn't make a player.
 */
function saved(_game: string, text: string): void {
  if (!text) return;
  const save = normalize(game, text);
  if (!save) return;
  const now = summarize(game, save);
  let fresh: number[] = [];
  if (text !== lastText) {
    const before = last || summarize(game, null);
    fresh = now.cleared.filter((id) => !before.cleared.includes(id));
    if (fresh.length) celebrate(fresh[fresh.length - 1], now);
    lastText = text;
    last = now;
    setMarker(now.count);
  }
  if (text === uploadedText) return;
  if (!token() && now.count === 0) return;
  if (cloud && JSON.stringify(normalize(game, cloud.data)) === JSON.stringify(save)) {
    uploadedText = text;
    return;
  }
  clearTimeout(uploadTimer);
  uploadTimer = setTimeout(() => {
    uploading = uploading.then(() => upload(text)).catch(() => {
      // Offline: still say well done.
      if (heldClear) celebrate(...heldClear, true);
      heldClear = null;
    });
  }, fresh.length ? 200 : 2500);
}

let welcomed = false;
// A first clear's toast, held back so the welcome can say both in one toast.
let heldClear: [number, Summary] | null = null;

async function upload(text: string): Promise<void> {
  const firstTime = !token();
  await ensurePlayer();
  const res = await api<SaveResult>("PUT", `/api/saves/${game}`, { data: text });
  uploadedText = text;
  cloud = { data: res.data, summary: res.summary };
  setPlayer(res.player); // keeps the cached XP current, and redraws the chip
  if (res.certificate?.fresh) certificateEarned(res.certificate);
  else if (firstTime && !welcomed && res.summary.count) {
    welcomed = true;
    const held = heldClear;
    const level = held && def.levels.find((l) => l.id === held[0]);
    toast(`${level ? `Cleared “${level.name}”! ` : ""}You're on the leaderboard as ${res.player.name}${res.rank ? `, #${res.rank} in ${def.short}` : ""}. No sign-up needed.`, {
      kind: level ? "win" : "",
      timeout: 10000,
      actions: [["Change name", () => openAccount()], ["See the board", () => openBoard()]],
    });
  } else if (heldClear) celebrate(...heldClear, true);
  heldClear = null;
}

function celebrate(id: number, now: Summary, held = false): void {
  const level = def.levels.find((l) => l.id === id);
  if (!level || now.complete) return; // a finished game gets the certificate instead
  // No player yet: this clear makes one, and the welcome toast says both.
  if (!held && !token() && !welcomed) {
    heldClear = [id, now];
    return;
  }
  toast(`Cleared “${level.name}”: ${level.lesson}. ${now.count} of ${now.total} ${def.unit[1]}.`, {
    kind: "win",
    timeout: 8000,
    actions: [["Share a screenshot", () => screenshot()]],
  });
}

function certificateEarned(cert: { id: string; name: string }): void {
  const url = `/c/${cert.id}`;
  const { body, close } = dialog("You earned a certificate!", { className: "dq-cert-dialog", onClose: focusGame });
  const name = h("input", { value: cert.name, maxlength: 32, minlength: 2, "aria-label": "Name on the certificate" });
  const status = h("p.dq-status", { role: "status" });
  const img = h("img.dq-cert-img", { src: `${url}.png?t=${Date.now()}`, alt: `Your ${def.name} certificate`, width: 1200, height: 630 });
  body.append(
    h("p", {}, `You finished every ${def.unit[0]} of ${def.name}. That's real ${def.lang}.`),
    img,
    h("form.dq-inline", {
      onsubmit: async (e) => {
        e.preventDefault();
        try {
          await api("PATCH", `/api/certificates/${cert.id}`, { name: name.value });
          img.src = `${url}.png?t=${Date.now()}`;
          status.textContent = "Saved.";
        } catch (err) {
          status.textContent = (err as Error).message;
        }
      },
    }, h("label", {}, "Name on it ", name), h("button.dq-btn", { type: "submit" }, "Save")),
    status,
    h("div.dq-actions", {},
      h("a.dq-btn.dq-primary", { href: url, target: "_blank" }, "View and share it"),
      h("button.dq-btn", { type: "button", onclick: close }, "Keep playing")),
  );
  // Then the next game: the first after this one, in the site's order, not finished yet.
  const actions = body.querySelector(".dq-actions")!;
  me().then((data) => {
    const done = (k: GameKey) => k === game || data?.saves?.[k]?.complete;
    const from = ORDER.indexOf(game);
    const next = [...ORDER.slice(from + 1), ...ORDER.slice(0, from)].find((k) => !done(k));
    if (!next) return;
    const n = GAMES[next];
    actions.append(h("a.dq-btn", { href: n.play }, `Next: learn ${n.lang} in ${n.name}`));
  }).catch(() => {});
  // Finished one: the moment to ask whether they'd like to hear about the next.
  body.append(h("p.dq-fine.dq-cert-club", {},
    "Want to know when the next game is ready? ",
    h("a", { href: `/club/?from=cert-${game}`, target: "_blank" }, "Join the Dunder Club"), "."));
  // The moment it's most worth keeping: offer Google to anyone who isn't signed in.
  if (!cachedPlayer()?.google) {
    const google = h("div.dq-google");
    const keep = h("div.dq-cert-keep", {},
      h("p.dq-fine", {}, "Its link works for good. Sign in with Google to keep your progress, and the right to edit this certificate, if this browser's data is ever cleared. We keep no email, name or picture."),
      google);
    body.append(keep);
    googleButton(google, {
      onSignIn: () => keep.replaceChildren(h("p.dq-status", {}, "Signed in. Your progress and certificate are safe.")),
      onError: (err) => (status.textContent = err.message),
    }).then((ok) => {
      if (!ok) keep.remove();
    }).catch(() => keep.remove());
  }
}

/** The game went into a level, cleared it or left it. */
function track(step: string, level: number, tries: number): void {
  stats?.track(step as Step, level, tries);
}

// ---- The toolbar ----

let chip: HTMLButtonElement | undefined;

function updateChip(player: Player | null): void {
  if (!chip) return;
  chip.querySelector(".dq-chip-face")!.innerHTML = player ? avatarSvg(player.id, 20) : icon("user");
  chip.querySelector(".dq-chip-name")!.textContent = player ? player.name : "Guest";
  chip.title = player ? `${player.name} · ${player.xp} XP` : "Playing as a guest: nothing to sign up for";
  chip.setAttribute("aria-label", player ? `You: ${player.name}` : "You, playing as a guest");
}

function canvas(): HTMLCanvasElement | null {
  return (document.getElementById("canvas") as HTMLCanvasElement | null) || document.querySelector("canvas");
}

function focusGame(): void {
  canvas()?.focus();
}

function context(): { level: GameDef["levels"][number] | undefined; complete: boolean } {
  const s = last || summarize(game, null);
  const id = s.cleared[s.cleared.length - 1];
  return { level: def.levels.find((l) => l.id === id), complete: s.complete };
}

function screenshot(): void {
  const c = canvas();
  if (!c) return;
  openComposer(c, game, context(), { onClose: focusGame });
}

/** The feedback form over the game, with the game and where the player is filled in. */
function feedback(): void {
  openFeedback({ game, context: progressLine(game, last || summarize(game, null)), onClose: focusGame });
}

async function openBoard(): Promise<void> {
  const { body } = dialog(`${def.name} leaderboard`, { onClose: focusGame });
  body.append(h("p.dq-status", {}, "Loading…"));
  try {
    const board = await api<Board>("GET", `/api/leaderboard?game=${game}&limit=10`);
    body.textContent = "";
    if (!board.rows.length) {
      body.append(h("p", {}, `Nobody's on the board yet. Clear a ${def.unit[0]} and it's yours.`));
    } else {
      const me = cachedPlayer();
      const row = (r: BoardRow, mine?: boolean) => h(`li${mine || (me && r.id === me.id) ? ".dq-me" : ""}`, {},
        h("span.dq-rank", {}, `#${r.rank}`),
        h("a.dq-name", { href: `/u/${r.id}`, target: "_blank" }, h("span", { html: avatarSvg(r.id, 18) }), r.name),
        h("span.dq-progress", {}, `${r.count}/${r.total}`),
        h("span.dq-line", {}, r.complete ? `★ ${r.line}` : r.line));
      // You, under a gap, when you're further down than the top ten.
      const below = board.me && !board.rows.some((r) => r.id === board.me!.id);
      body.append(h("ol.dq-board", {}, board.rows.map((r) => row(r)),
        below ? h("li.dq-gap", { "aria-hidden": "true" }, "⋯") : null,
        below ? row(board.me!, true) : null));
    }
    if (board.rows.length && !board.me) body.append(h("p.dq-fine", {}, `Clear a ${def.unit[0]} and you're on it, under a silly name you can change.`));
    body.append(h("p", {}, h("a", { href: `/leaderboards/#${game}`, target: "_blank" }, "Every leaderboard")));
  } catch (err) {
    body.textContent = (err as Error).message;
  }
}

async function openAccount(): Promise<void> {
  const player = cachedPlayer();
  const { body, close } = dialog(player ? player.name : "Playing as a guest", { onClose: focusGame });
  const status = h("p.dq-status", { role: "status" });
  const name = h("input", { value: player?.name || "", maxlength: 32, minlength: 2, placeholder: "Your name on the boards", "aria-label": "Your name" });
  body.append(
    player
      ? h("div.dq-who", {}, h("span", { html: avatarSvg(player.id, 44) }),
        h("p", {}, `${player.xp.toLocaleString()} XP so far. `, player.google
          ? "You're signed in with Google, so your progress follows you to any device."
          : "Your progress is backed up as you play, under this name."))
      : h("p", {}, `Nothing to sign up for. Your progress saves to this browser as you play, and from your first clear you're on the leaderboard under a silly name you can change here.`),
    h("form.dq-inline", {
      onsubmit: async (e) => {
        e.preventDefault();
        try {
          const p = await rename(name.value);
          updateChip(p);
          status.textContent = "Saved.";
        } catch (err) {
          status.textContent = (err as Error).message;
        }
      },
    }, h("label", {}, "Name ", name), h("button.dq-btn", { type: "submit" }, "Save")),
    status,
  );
  const google = h("div.dq-google");
  if (!player?.google) {
    body.append(h("p.dq-fine", {}, player
      ? "This browser is the only place that knows it's you. Sign in with Google to keep your progress if it's cleared, and to play on other devices. We keep no email, name or picture from Google."
      : "Played before on another device? Sign in with Google to pick up where you left off. We keep no email, name or picture from Google."), google);
    googleButton(google, {
      onSignIn: (p) => {
        updateChip(p);
        status.textContent = `Signed in. Welcome, ${p.name}!`;
      },
      onError: (err) => (status.textContent = err.message),
    }).then((ok) => {
      if (!ok) google.remove();
    }).catch(() => google.remove());
  }
  if (stats) {
    const box = h("input", { type: "checkbox" });
    box.addEventListener("change", () => stats.setEnabled(box.checked));
    box.checked = stats.enabled;
    body.append(h("label.dq-check", {}, box, h("span", {}, "Send anonymous play stats (levels started, cleared and left), so we can see where the games get too hard. ",
      h("a", { href: "/privacy/#stats", target: "_blank" }, "What's sent"))));
  }
  body.append(h("div.dq-actions", {},
    h("a.dq-btn", { href: "/me/", target: "_blank" }, player ? "Your progress" : "Use a save key"),
    player ? h("a.dq-btn", { href: `/u/${player.id}`, target: "_blank" }, "Public profile") : null,
    h("button.dq-btn", { type: "button", onclick: close }, "Back to the game")));
}

const FOLDED = "dq.toolbar.folded";

function toolbar(): void {
  chip = h("button.dq-tool.dq-chip", { type: "button", onclick: openAccount }, h("span.dq-chip-face", { html: icon("user") }), h("span.dq-chip-name", {}, "Guest"));
  const bar = h("div.dq-toolbar", { role: "toolbar", "aria-label": "Screenshot, leaderboard, feedback and you" },
    h("button.dq-tool", { type: "button", title: "Screenshot (F9)", "aria-label": "Take a screenshot to share", onclick: screenshot }, h("span", { html: icon("camera") })),
    h("button.dq-tool", { type: "button", title: "Leaderboard", "aria-label": "Leaderboard", onclick: openBoard }, h("span", { html: icon("trophy") })),
    h("button.dq-tool", { type: "button", title: "Send feedback", "aria-label": "Send feedback", onclick: feedback }, h("span", { html: icon("chat") })),
    chip);
  // The last button folds the bar away to a small tab, and the tab brings it
  // back. The choice is remembered for every game in this browser; F9 still
  // takes a screenshot while it's folded.
  const fold = h("button.dq-tool.dq-fold", { type: "button" });
  const setFolded = (folded: boolean) => {
    bar.classList.toggle("dq-folded", folded);
    fold.innerHTML = icon(folded ? "show" : "hide");
    fold.title = folded ? "Show the toolbar" : "Hide the toolbar";
    fold.setAttribute("aria-label", fold.title);
    fold.setAttribute("aria-expanded", String(!folded));
    try {
      localStorage.setItem(FOLDED, folded ? "1" : "");
    } catch {}
  };
  fold.addEventListener("click", () => {
    setFolded(!bar.classList.contains("dq-folded"));
    focusGame();
  });
  bar.append(fold);
  let folded = false;
  try {
    folded = localStorage.getItem(FOLDED) === "1";
  } catch {}
  setFolded(folded);
  document.body.append(bar);
  updateChip(cachedPlayer());
  onPlayer(updateChip);
  // Fade the bar while playing; any mouse movement brings it back.
  let idle: ReturnType<typeof setTimeout> | undefined;
  const wake = () => {
    bar.classList.remove("dq-idle");
    clearTimeout(idle);
    idle = setTimeout(() => bar.classList.add("dq-idle"), 3500);
  };
  addEventListener("pointermove", wake, { passive: true });
  addEventListener("pointerdown", wake, { passive: true });
  wake();
  // F9 anywhere takes a screenshot; the games don't use it.
  addEventListener("keydown", (e) => {
    if (e.key === "F9") {
      e.preventDefault();
      screenshot();
    }
  }, true);
}

if (def) {
  window.DQSocial = { boot: bootWithRestore, attach, saved, screenshot, track, version: 1 };
  toolbar();
}

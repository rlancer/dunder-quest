// Anonymous play stats: which levels players start, clear and leave, so we
// can see where a game loses them. Every game but Dunder Quest reports
// through here (its Social autoload calls DQSocial.track); Dunder Quest,
// which has desktop builds too, sends its own (common/telemetry.gd). They go
// to the stats app (stats/src/server/events.ts), read at /admin.
//
// Someone playing is a random id made in this browser and nothing more: it
// isn't their player's id or key, and it's never sent to the social API. It's
// off for good once they untick it in the toolbar's "you" panel. Keep
// /privacy/ (site/pages/legal.ts) true to what's sent.

import type { GameKey } from "./games.ts";

export const ENDPOINT = "https://stats.dunderquest.com/api/events";
const ID = "dq.stats.id";
const OFF = "dq.stats.off";
const FLUSH_MS = 10_000;
/** The most events the server takes in one batch. */
const BATCH_MAX = 50;
const QUEUE_MAX = 200;
/** A level left and started again within this long was restarted, not quit. */
const RESTART_MS = 2000;

/** What a game reports: it went into a level, cleared it, or left its scene. */
export type Step = "start" | "clear" | "leave";

interface Event {
  type: "session_start" | "stage_start" | "stage_clear" | "stage_quit";
  at: number;
  stage?: number;
  data?: { time?: number; tries?: number };
}

/** What the stats need of the page, so the tests can stand in for it. */
export interface Deps {
  store: Pick<Storage, "getItem" | "setItem" | "removeItem">;
  send(body: string): Promise<number>;
  now(): number;
}

const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");

export class PlayStats {
  private queue: Event[] = [];
  private sending = false;
  private readonly session = randomId();
  private level = 0;
  /** Time in the level so far, and when it last started counting (null while the tab is hidden). */
  private played = 0;
  private since: number | null = null;

  constructor(private readonly game: GameKey, private readonly deps: Deps) {
    this.add("session_start");
  }

  get enabled(): boolean {
    try {
      return this.deps.store.getItem(OFF) !== "1";
    } catch {
      return false; // no storage to remember a "no" in, so don't ask for a yes
    }
  }

  setEnabled(on: boolean): void {
    try {
      if (on) this.deps.store.removeItem(OFF);
      else {
        this.deps.store.setItem(OFF, "1");
        this.deps.store.removeItem(ID);
        this.queue = [];
      }
    } catch {}
  }

  track(step: Step, stage: number, tries = 0): void {
    if (step === "start") {
      const last = this.queue.at(-1);
      if (last?.type === "stage_quit" && last.stage === stage && this.deps.now() - last.at < RESTART_MS) this.queue.pop();
      this.level = stage;
      this.played = 0;
      this.since = this.deps.now();
      this.add("stage_start", stage);
    } else if (step === "clear") {
      this.add("stage_clear", stage, { ...this.time(stage), ...(tries > 0 ? { tries } : {}) });
      this.level = 0;
    } else if (this.level === stage) {
      // Leaving a level that's been cleared is only going back to the menu.
      this.add("stage_quit", stage, this.time(stage));
      this.level = 0;
    }
  }

  /** The tab was hidden or shown: only time spent looking at the game counts. */
  visible(on: boolean): void {
    if (on) this.since ??= this.deps.now();
    else {
      if (this.since !== null) this.played += this.deps.now() - this.since;
      this.since = null;
      void this.flush();
    }
  }

  /** The page is going away: a level still being played was left. */
  close(): void {
    if (this.level) this.track("leave", this.level);
    void this.flush();
  }

  async flush(): Promise<void> {
    if (this.sending || !this.queue.length || !this.enabled) return;
    this.sending = true;
    const events = this.queue.splice(0, BATCH_MAX);
    let status = 0;
    try {
      status = await this.deps.send(JSON.stringify({ game: this.game, install_id: this.id(), session_id: this.session, platform: "web", events }));
    } catch {}
    this.sending = false;
    // A batch the server refused would be refused again, so only trouble on the way earns another go.
    if ((status === 0 || status === 429 || status >= 500) && this.enabled) this.queue = [...events, ...this.queue].slice(-QUEUE_MAX);
  }

  private time(stage: number): { time?: number } {
    if (this.level !== stage) return {};
    const ms = this.played + (this.since === null ? 0 : this.deps.now() - this.since);
    return { time: Math.round(ms / 100) / 10 };
  }

  private add(type: Event["type"], stage?: number, data?: Event["data"]): void {
    if (!this.enabled) return;
    this.queue.push({ type, at: this.deps.now(), ...(stage ? { stage } : {}), ...(data ? { data } : {}) });
    this.queue = this.queue.slice(-QUEUE_MAX);
  }

  private id(): string {
    let id = this.deps.store.getItem(ID) ?? "";
    if (!/^[0-9a-f]{32}$/.test(id)) {
      id = randomId();
      this.deps.store.setItem(ID, id);
    }
    return id;
  }
}

/** Starts the stats for a game's play page, or null where they'd muddy the real numbers: anywhere but the live site, and in a robot's browser. */
export function startStats(game: GameKey): PlayStats | null {
  if (game === "dunder-quest" || navigator.webdriver || !/^(www\.)?dunderquest\.com$/.test(location.hostname)) return null;
  let store: Storage;
  try {
    store = localStorage;
  } catch {
    return null;
  }
  const stats = new PlayStats(game, {
    store,
    now: () => Date.now(),
    // Sent as text, which needs no preflight; keepalive lets the last one outlive the page.
    send: async (body) => (await fetch(ENDPOINT, { method: "POST", body, keepalive: true, credentials: "omit" })).status,
  });
  setInterval(() => void stats.flush(), FLUSH_MS);
  document.addEventListener("visibilitychange", () => stats.visible(document.visibilityState === "visible"));
  addEventListener("pagehide", () => stats.close());
  return stats;
}

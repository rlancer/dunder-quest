import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import * as v from "valibot";
import { SITES, STATUSES } from "./feedback";
import { DUNDER_QUEST, GAME_KEYS, type GameKey } from "./games";
import { club, deleteMailing, removeMember, saveMailing, sendNext, sendTest } from "./server/club.server";
import { inbox, newCount, setStatus } from "./server/feedback.server";
import { overview, questions, stageDetail } from "./server/stats.server";

/** The time windows the dashboard offers, in days; 0 is all time. */
export const RANGES = [7, 30, 90, 0] as const;
export type Days = (typeof RANGES)[number];
export const Range = v.fallback(v.picklist(RANGES), 30);
/** The game the overview is about, in the URL as ?game=. */
export const Game = v.fallback(v.picklist(GAME_KEYS), DUNDER_QUEST);
export const RangeSearch = v.object({ days: v.optional(Range, 30) });

const getOverview = createServerFn({ method: "GET" })
  .validator(v.object({ game: Game, days: Range }))
  .handler(({ data }) => overview(data.game, data.days));

const getStage = createServerFn({ method: "GET" })
  .validator(v.object({ stage: v.pipe(v.number(), v.integer(), v.minValue(1)), days: Range }))
  .handler(({ data }) => stageDetail(data.stage, data.days));

const getQuestions = createServerFn({ method: "GET" })
  .validator(v.object({ days: Range }))
  .handler(({ data }) => questions(data.days));

// Players report every few seconds; a minute keeps the page fresh without churning D1.
const staleTime = 60_000;

export const overviewQuery = (game: GameKey, days: Days) =>
  queryOptions({ queryKey: ["overview", game, days], queryFn: () => getOverview({ data: { game, days } }), staleTime });

export const stageQuery = (stage: number, days: Days) =>
  queryOptions({ queryKey: ["stage", stage, days], queryFn: () => getStage({ data: { stage, days } }), staleTime });

export const questionsQuery = (days: Days) =>
  queryOptions({ queryKey: ["questions", days], queryFn: () => getQuestions({ data: { days } }), staleTime });

// ---- Feedback (src/server/feedback.server.ts) ----

export const Site = v.fallback(v.picklist(SITES), "live");
export const Tab = v.fallback(v.picklist(STATUSES), "new");
const Key = v.fallback(v.pipe(v.string(), v.maxLength(40)), "");
export const FeedbackSearch = v.object({
  site: v.optional(Site, "live"),
  tab: v.optional(Tab, "new"),
  game: v.optional(Key, ""),
  kind: v.optional(Key, ""),
});
export type FeedbackFilters = v.InferOutput<typeof FeedbackSearch>;

const getInbox = createServerFn({ method: "GET" })
  .validator(FeedbackSearch)
  .handler(({ data }) => inbox(data.site, data.tab, data.game, data.kind));

const getNewCount = createServerFn({ method: "GET" }).handler(() => newCount());

export const markFeedback = createServerFn({ method: "POST" })
  .validator(v.object({ site: Site, id: v.pipe(v.string(), v.maxLength(40)), status: v.picklist(["new", "done", "spam"]) }))
  .handler(({ data }) => setStatus(data.site, data.id, data.status));

export const inboxQuery = (f: FeedbackFilters) =>
  queryOptions({ queryKey: ["feedback", f.site, f.tab, f.game, f.kind], queryFn: () => getInbox({ data: f }), staleTime: 10_000 });

export const newCountQuery = () => queryOptions({ queryKey: ["feedback-new"], queryFn: () => getNewCount(), staleTime });

// ---- The Dunder Club (src/server/club.server.ts) ----

export const ClubSearch = v.object({ site: v.optional(Site, "live") });
const Id = v.pipe(v.string(), v.regex(/^[a-z0-9]{1,40}$/));

const getClub = createServerFn({ method: "GET" })
  .validator(v.object({ site: Site }))
  .handler(({ data }) => club(data.site));

export const clubQuery = (site: v.InferOutput<typeof Site>) =>
  queryOptions({ queryKey: ["club", site], queryFn: () => getClub({ data: { site } }), staleTime: 10_000 });

export const saveClubMailing = createServerFn({ method: "POST" })
  .validator(v.object({
    site: Site,
    id: v.union([v.literal(""), Id]),
    subject: v.pipe(v.string(), v.trim(), v.minLength(1, "Give it a subject."), v.maxLength(200)),
    body: v.pipe(v.string(), v.minLength(1, "Write something first."), v.maxLength(50_000)),
  }))
  .handler(({ data }) => saveMailing(data.site, data.id, data.subject, data.body));

export const deleteClubMailing = createServerFn({ method: "POST" })
  .validator(v.object({ site: Site, id: Id }))
  .handler(({ data }) => deleteMailing(data.site, data.id));

export const testClubMailing = createServerFn({ method: "POST" })
  .validator(v.object({ site: Site, id: Id }))
  .handler(({ data }) => sendTest(data.site, data.id));

export const sendClubBatch = createServerFn({ method: "POST" })
  .validator(v.object({ site: Site, id: Id }))
  .handler(({ data }) => sendNext(data.site, data.id));

export const removeClubMember = createServerFn({ method: "POST" })
  .validator(v.object({ site: Site, id: Id }))
  .handler(({ data }) => removeMember(data.site, data.id));

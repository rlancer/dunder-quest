// Skill tiers for one-minute lessons (Shorts), ordered from foundational to deep cuts.

export const SHORT_LEVELS = ["beginner", "intermediate", "advanced"] as const;
export type ShortLevel = (typeof SHORT_LEVELS)[number];

export const LEVEL_LABELS: Record<ShortLevel, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export const LEVEL_DESCRIPTIONS: Record<ShortLevel, string> = {
  beginner: "Start here: fundamentals and day-one traps",
  intermediate: "Next step: everyday gotchas and subtle interactions",
  advanced: "Deep cuts: internals and edge cases",
};

export const LEVEL_ORDER: Record<ShortLevel, number> = {
  beginner: 0,
  intermediate: 1,
  advanced: 2,
};

export const isShortLevel = (value: unknown): value is ShortLevel =>
  typeof value === "string" && (SHORT_LEVELS as readonly string[]).includes(value);

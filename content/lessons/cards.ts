// Runs a topic's TypeScript lesson cards, so a test can hold them to what
// they say (content/lessons/auth.test.ts, content/lessons/verify.ts).

import type { LessonCard, TopicLessonBank } from "./lessons.ts";

/** A card by its id, or an error naming the topic's file. */
export function cardIn(bank: TopicLessonBank, id: string): LessonCard {
  for (const lesson of bank.lessons) for (const card of lesson.cards) if (card.id === id) return card;
  throw new Error(`no card "${id}" in content/lessons/${bank.topic}.json`);
}

const transpiler = new Bun.Transpiler({ loader: "ts" });
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;

/**
 * Runs TypeScript cards in order and returns the bindings named. A card's
 * example calls (an unindented statement that isn't a declaration, like
 * `decodeJwt(forged).payload.realm_access.roles; // ["admin"]`) and its
 * imports are left out: the caller makes the same calls and checks the
 * results, and passes in what the imports bring as globals.
 */
export async function runCards<T = any>(bank: TopicLessonBank, ids: string[], names: string[], globals: Record<string, unknown> = {}): Promise<T> {
  const source = ids
    .flatMap((id) => cardIn(bank, id).code)
    .filter((line) => !/^import /.test(line) && !/^(?!(const|let|function|async|type) |\s|$|\}|\))/.test(line))
    .join("\n");
  const js = transpiler.transformSync(source);
  const fn = new AsyncFunction(...Object.keys(globals), `${js}\nreturn { ${names.join(", ")} };`);
  return fn(...Object.values(globals));
}

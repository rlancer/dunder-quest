// Saved results predate the course map. Keep the same keys and score format.
type Score = { best: number; total: number };
type Checks = [slug: string, total: number];
const key = (topic: string, slug: string) => `dq-lesson:${topic}:${slug}`;

export function loadSaved(topic: string, slug: string, total: number): Score | null {
  try {
    const raw = localStorage.getItem(key(topic, slug));
    if (!raw) return null;
    const score = JSON.parse(raw);
    // Don't apply old scores to a different number of questions.
    if (score?.total === total && Number.isInteger(score.best) && score.best >= 0 && score.best <= total) {
      return score;
    }
  } catch { /* Storage can be blocked, or an entry malformed. */ }
  return null;
}

export function saveResult(topic: string, slug: string, right: number, total: number): boolean {
  const best = Math.max(right, loadSaved(topic, slug, total)?.best ?? 0);
  try {
    localStorage.setItem(key(topic, slug), JSON.stringify({ best, total }));
    return true;
  } catch {
    return false;
  }
}

export function courseProgress(topic: string, checks: Checks[]) {
  const scores = checks.map(([slug, total]) => loadSaved(topic, slug, total));
  const done = scores.filter(Boolean).length;
  const next = scores.indexOf(null);
  const review = scores.findIndex(score => score && score.best < score.total);
  const target = next >= 0 ? next : review;
  const label = next >= 0 ? `Continue lesson ${next + 1}`
    : review >= 0 ? `Review lesson ${review + 1}` : "Course complete";
  return { scores, done, next, review, target, label };
}

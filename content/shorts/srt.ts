// SubRip (.srt) caption formatter for Shorts, using the sentence and word
// timeline computed by content/shorts/render.ts.

export type SrtWord = { text: string; start: number };
export type SrtSentence = { words: SrtWord[]; start: number; end: number };
export type SrtBeat = { end?: number; sentences: SrtSentence[] };

/** Format seconds as an SRT timestamp `HH:MM:SS,mmm` using integer milliseconds. */
export function formatSrtTime(seconds: number): string {
  const totalMs = Math.max(0, Math.round(seconds * 1000));
  const ms = totalMs % 1000;
  const totalSec = Math.floor(totalMs / 1000);
  const s = totalSec % 60;
  const m = Math.floor(totalSec / 60) % 60;
  const h = Math.floor(totalSec / 3600);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

/** Build a non-overlapping SubRip (.srt) caption track from render.ts's beat timeline. */
export function buildSrt(beats: SrtBeat[]): string {
  const cues: string[] = [];
  let prevEndMs = 0;
  let index = 1;
  for (const beat of beats) {
    const sentences = beat.sentences ?? [];
    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i];
      const text = sentence.words.map((w) => w.text).join(" ").trim();
      if (!text) continue;
      const startSec = sentence.start || sentence.words[0]?.start || 0;
      const fallbackEnd = i + 1 < sentences.length ? sentences[i + 1].start : (beat.end ?? startSec);
      const endSec = sentence.end > startSec ? sentence.end : fallbackEnd;
      const startMs = Math.max(prevEndMs, Math.round(startSec * 1000));
      const endMs = Math.max(startMs + 1, Math.round(endSec * 1000));
      prevEndMs = endMs;
      cues.push(`${index}\n${formatSrtTime(startMs / 1000)} --> ${formatSrtTime(endMs / 1000)}\n${text}`);
      index += 1;
    }
  }
  return cues.length ? `${cues.join("\n\n")}\n` : "";
}

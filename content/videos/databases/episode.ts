import { existsSync } from "node:fs";
import bank from "../../lessons/databases.json";
import "./verify.ts";

type Episode = {
  cast: Record<string, {voice: string}>;
  art: Record<string, string>;
  snippets: Record<string, {lesson: string; card: string; code: string[]}>;
  beats: {who: string; do?: {art: string; snippet?: string}[]}[];
};

export function verifyEpisode(video: Episode) {
  if (video.cast.nell.voice !== "aEO01A4wXwd1O8GPgGlF" || video.cast.dev.voice !== "UgBBYS2sOqTuMpoF3BR0") {
    throw Error("Unexpected Box Office cast");
  }
  for (const beat of video.beats) {
    if (!video.cast[beat.who]) throw Error(beat.who);
    for (const shot of beat.do ?? []) {
      if (!existsSync(video.art[shot.art])) throw Error(shot.art);
      if (!shot.snippet) continue;
      const {lesson, card, code} = video.snippets[shot.snippet];
      const source = bank.lessons.find(l => l.slug === lesson)?.cards.find(c => c.id === card);
      if (!source || source.code.join("\n") !== code.join("\n")) throw Error(lesson);
    }
  }
}

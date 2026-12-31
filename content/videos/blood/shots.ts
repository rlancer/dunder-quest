// Cuts an animated Short's clips/<shot>.mp4 into out/frames/<shot>/0001.jpg…, 24 a second, for stage.js to draw. The
// Short's verify.ts calls it, so render.ts always has them; a clip that hasn't changed isn't cut again.
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export async function frames(short: string): Promise<void> {
  const from = join(short, "clips"), to = join(short, "out/frames"), count: Record<string, number> = {};
  mkdirSync(to, { recursive: true });
  await Promise.all(readdirSync(from).filter((f) => f.endsWith(".mp4")).map(async (f) => {
    const clip = f.slice(0, -4), dir = join(to, clip), first = join(dir, "0001.jpg");
    if (!existsSync(first) || statSync(first).mtimeMs < statSync(join(from, f)).mtimeMs) {
      rmSync(dir, { recursive: true, force: true });
      mkdirSync(dir);
      const cut = Bun.spawn(["ffmpeg", "-loglevel", "error", "-i", join(from, f), "-vf", "fps=24,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920", "-q:v", "2", join(dir, "%04d.jpg")], { stderr: "pipe" });
      if (await cut.exited) throw new Error(await new Response(cut.stderr).text());
    }
    count[clip] = readdirSync(dir).length;
  }));
  writeFileSync(join(to, "index.js"), `window.FRAMES = ${JSON.stringify(count)};\n`);
}

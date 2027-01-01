// The Day Shift: what the bats leave on your desk, one job per Blood lesson (content/lessons/blood.json). Each is a whole
// main.blood with a few places to change it: a [[slot]] holds one of a few pieces of code, and some lines can change
// places. That makes a fixed number of programs, so every one is built and run ahead of time by the Blood pinned in
// content/videos/blood/toolchain.json (../verify-blood.ts) and what it said is kept in results.json, which is all the page
// shows. Nothing here claims what the compiler says: `won` and `says` are worked out from what it did.
//
// After changing a program:  bun content/lessons/verify-blood.ts --write
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type Changes, type Version, versions } from "./versions.ts";

/** One command somebody typed, and every line it said (`…` where verify-blood.ts left some out: a stack trace). */
export type Run = { cmd: string; out: string[]; ok: boolean };
/** What one version did. If `blood check` refused it: the refusal's name, and the line of main.blood it points at. */
export type Did = { runs: Run[]; refused?: { code: string; line: number } };
export type Who = "kor" | "malloca" | "freeman" | "warren" | "doug" | "helga";

export type Seen = {
  /** Which piece is in each slot, counting from 0, the bats' own. */
  at: Record<string, number>;
  order: string;
  refused?: string;
  /** The line it was refused at. */
  line: string;
  /** What the last command printed. */
  out: string;
  /** Nothing was refused, no test failed, and lint had nothing to say. */
  fine: boolean;
};
export type Job = Changes & {
  title: string;
  /** What the bats wrote on it. They're always completely sure. */
  note: string;
  /** What to do about it, once it's been stamped. */
  goal: string;
  /** What's typed after `blood check`, if that lets it in. */
  then: ("run" | "test" | "lint")[];
  won(v: Seen): boolean;
  /** Who says what about it. What's said of the bats' own version has to work as the answer to "will Blood let it in?". */
  says(v: Seen): [Who, string];
};

const PRINT = ["fn print(text: str) needs { std.sys.Stdio } fails { std.sys.IoError } {", "    std.sys.Stdio.write_out(text)?", "}"];
const MAIN = "pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {";

export const JOBS: Record<string, Job> = {
  "first-program": {
    title: "A note for Helga",
    note: "Prints “Dear Helga.” Simple one! Tested it in my head.",
    goal: "Make it print Dear Helga.",
    then: ["run"],
    code: ["namespace castle", "", MAIN, '    let name = "Helga"', "    std.sys.Stdio.write_out([[text]])[[mark]]", "}"],
    slots: { text: ['"Dear $name."', '"Dear name."', '"Dear " + name'], mark: ["", "?"] },
    won: (v) => v.out === "Dear Helga.",
    says(v) {
      if (v.refused === "invalid_operator") return ["doug", "There’s no + for text in Blood. Put the name inside the quotes, with a dollar."];
      if (v.refused) return ["doug", "Printing can go wrong, and this line doesn’t say what happens then. A question mark passes the problem up."];
      if (v.at.text === 1) return ["helga", "“Dear name”? Four hundred years, and that’s what I get?"];
      return ["kor", "It has PRINTED. Warren, tell nobody how long that took."];
    },
  },
  "use-after-free": {
    title: "The letter that’s already gone",
    note: "Sends the letter, signs it, and prints a copy for the file. All three steps done!",
    goal: "Get it signed, printed and sent, by changing the order of the lines.",
    then: ["run"],
    code: ["namespace castle", "", ...PRINT, "fn send(move letter: str) {}", "", MAIN, '    let letter = "I want my axe."', "    send(move letter)", '    letter.push(" Love, Kor.")', "    print(letter)?", "}"],
    moves: [9, 11],
    won: (v) => v.out === "I want my axe. Love, Kor.",
    says(v) {
      if (v.refused) return v.line.includes("push") ? ["kor", "How do I sign a letter that’s with the RAVEN?"] : ["doug", "It’s the raven’s now. You can’t read a letter that’s gone."];
      if (!v.out.includes("Kor")) return ["warren", "It compiles. It also prints the letter before it’s signed. Nobody asked me, but I did notice."];
      return ["doug", "Sign it, print it, and THEN give it away. Moving something is the last thing you do with it."];
    },
  },
  "one-owner": {
    title: "One letter, two addresses",
    note: "Raven gets the letter, museum gets the letter. Everybody’s happy!",
    goal: "Give them one each, without making more copies than you need.",
    then: ["run"],
    code: ["namespace castle", "", ...PRINT, MAIN.replace("pub fn main()", "fn raven(move letter: str)"), '    print("raven: $letter\\n")?', "}", MAIN.replace("pub fn main()", "fn museum(move letter: str)"), '    print("museum: $letter\\n")?', "}", "", MAIN, '    let letter = "Sorry, Helga."', "    raven([[raven]])?", "    museum([[museum]])?", "}"],
    slots: { raven: ["move letter", "letter.clone()", "letter"], museum: ["move letter", "letter.clone()", "letter"] },
    won: (v) => !v.refused && v.at.museum !== 1,
    says(v) {
      if (v.refused && v.at.raven === 2) return ["warren", "Leaving the word off doesn’t help. The raven’s own line says move, so it’s still a move. It’s just one you can’t see."];
      if (v.refused && v.at.museum === 1) return ["doug", "Too late to copy it. The raven’s already got the only one."];
      if (v.refused) return ["malloca", "Two people cannot own ONE letter. Believe me, I have tried."];
      if (v.at.museum === 1) return ["warren", "That’s two copies and the original, for two people. Who’s the third one for?"];
      if (v.at.museum === 2) return ["doug", "That works, and it’s still a move, because the museum’s line says so. Write the word anyway. It’s for whoever reads it next."];
      return ["doug", "A copy for the raven, and the museum keeps the original. Two letters, two owners."];
    },
  },
  "read-the-warnings": {
    title: "It compiles. Is it right?",
    note: "Adds “Love, Kor” and prints it. blood check says ok, so I’ve gone to bed.",
    goal: "Make it print the signed letter, with nothing left for Warren to say.",
    then: ["run", "lint"],
    code: ["namespace castle", "", ...PRINT, "", MAIN, '    let letter = "Thank you for the soup."', '    let [[name]] = "$letter Love, Kor."', "    print([[sent]])?", "}"],
    slots: { name: ["signed", "_signed"], sent: ["letter", "signed", "_signed"] },
    won: (v) => v.fine && v.at.name === 0,
    says(v) {
      if (v.refused) return ["doug", "The names have to match. It even tells you which one it thinks you meant."];
      if (!v.fine) return ["warren", "It’s let in. But signed is never read. So he’s written “Love, Kor” and posted the other one. I did say."];
      if (v.at.sent === 0) return ["warren", "An underscore means “I know, be quiet”. So I’ve been quiet. It still isn’t signed."];
      if (v.at.name === 1) return ["doug", "That prints it. But an underscore says “nobody uses this”, and you’ve just used it."];
      return ["helga", "“Love, Kor.” Well. That only took a linter."];
    },
  },
  "needs": {
    title: "The sign on the door",
    note: "Makes the door sign: who’s in, and how many hours they’ve been up. Just some text!",
    goal: "Write down exactly what door_sign touches: everything it uses, and nothing it doesn’t.",
    then: ["lint"],
    code: ["namespace castle", "", "pub fn door_sign() -> str [[row]]{", "    let hours = std.sys.Clock.now() / 3_600_000_000_000", '    let name = std.sys.Fs.read_text("name.txt") ?? "nobody"', '    "$name, up for $hours hours"', "}", "", "pub fn main() {}"],
    slots: { row: ["", "needs { std.sys.Clock } ", "needs { std.sys.Fs } ", "needs { std.sys.Fs, std.sys.Clock, std.sys.Net } ", "needs { std.sys.Fs, std.sys.Clock } "] },
    won: (v) => v.fine,
    says(v) {
      if (v.at.row === 0) return ["doug", "“Just some text.” It reads the clock AND your files. If it touches something, the first line has to say so."];
      if (v.refused && v.line.includes("Fs")) return ["doug", "That’s the clock dealt with. Now it’s stopped at the file."];
      if (v.refused) return ["kor", "I have invited the files. Why does it still want the CLOCK?"];
      if (!v.fine) return ["warren", "It’s let in. But there’s a network on that list, and nothing uses it. An invitation with a spare name on it is how you get the Countess."];
      return ["doug", "The files and the clock. Now you can read one line and know what it touches."];
    },
  },
  "provide": {
    title: "The test that used to fail",
    note: "The spoon test was red, so I fixed the test. It’s green now!",
    goal: "The Baron owes twelve. Make the test prove it.",
    then: ["test"],
    code: ["namespace castle", "", "fn spoons_owed() -> u64 needs { std.sys.Fs } {", '    let text = std.sys.Fs.read_text("spoons.txt") ?? ""', "    std.num.parse_u64(text.trim()) ?? 0", "}", "", 'test "the Baron owes twelve" {', "    provide { [[layer]] } {", "        [[write]]", "        assert spoons_owed() == [[want]]", "    }", "}", "", "pub fn main() {}"],
    slots: { layer: ["std.sys.MemFs", "std.sys.Fs.Empty"], write: ["// no files needed!", 'std.sys.write_text("spoon.txt", "12")?', 'std.sys.write_text("spoons.txt", "12")?'], want: ["0", "12"] },
    won: (v) => v.fine && v.at.want === 1,
    says(v) {
      if (v.out.includes("IoError")) return ["doug", "That’s a file system with nothing in it, and it won’t let you put anything in, either. Good for testing “what if there’s no file”. Not for this."];
      if (v.fine && v.at.want === 1) return ["helga", "Twelve. On a pretend disk, with a real answer. I’ll have that framed."];
      if (v.fine && v.at.write === 1) return ["warren", "It passes. You’ve written spoon.txt. It reads spoons.txt. So it found nothing, and called that zero."];
      if (v.fine) return ["freeman", "Zero spoons! It PASSED! I have been saying this for CENTURIES."];
      if (v.at.want === 0) return ["freeman", "Change it back. I preferred zero."];
      if (v.at.write === 1) return ["warren", "0 isn’t 12. Have a look at the file’s name. Then the other file’s name."];
      return ["doug", "Right, now it’s asking the right question. But there’s no file, so it’s counting nothing. Give it one."];
    },
  },
  "who-else": {
    title: "Who’s this for?",
    note: "Birthday card for Warren. It wouldn’t compile, so I added what it asked for. Works great!",
    goal: "A birthday card shouldn’t be on the network. Get it down to what it needs.",
    then: ["lint"],
    code: ["namespace castle", "", "fn countess() -> u64 needs { std.sys.Net } {", "    (std.sys.Net.local_addrs() ?? []).len()", "}", "fn wish(name: str) -> str {", '    "Many happy returns, ${name}."', "}", "", "pub fn card() -> str [[row]]{", "    [[guest]]", '    let name = std.sys.Fs.read_text("name.txt") ?? "nobody"', "    wish(name)", "}", "", "pub fn main() {}"],
    slots: { row: ["needs { std.sys.Fs, std.sys.Net } ", "needs { std.sys.Fs } ", ""], guest: ["let _ = countess()", "// just the card"] },
    won: (v) => !v.refused && v.at.row === 1,
    says(v) {
      if (v.refused && v.at.guest === 0) return ["malloca", "You crossed out my net. But you have left ME in."];
      if (v.refused) return ["doug", "It still reads a name off the disk, so it still has to ask for the files."];
      if (v.at.guest === 0) return ["doug", "It’s let in. But look at the list. Why does a birthday card want the network? It’s brought the Countess."];
      if (v.at.row === 0) return ["warren", "She’s gone, and her net’s still on the list. Lint will tell you. So will I."];
      return ["helga", "Just the one file. She can wait outside."];
    },
  },
  "look-change-keep": {
    title: "Mind the pot",
    note: "Paints the pot, shows it to Kor, gives it to Helga. I left the little words out. Cleaner!",
    goal: "Say what each of them may do with the pot.",
    then: ["run"],
    code: ["namespace castle", "", ...PRINT, MAIN.replace("pub fn main()", "fn admire(pot: str)"), "    print(pot)?", "}", 'fn paint(mut pot: str) { pot.push(", painted green") }', "fn keep(move pot: str) {}", "", MAIN, '    let pot = "a pot"', "    paint([[paint]]pot)", "    admire([[admire]]pot)?", "    keep([[keep]]pot)", "}"],
    slots: { paint: ["", "mut ", "move "], admire: ["", "mut ", "move "], keep: ["", "mut ", "move "] },
    won: (v) => !v.refused && v.at.keep === 2,
    says(v) {
      if (v.refused && v.line.includes("paint(")) return v.at.paint === 0 ? ["helga", "I’m not just looking at it, love. I’ve got a brush in my hand. Say so."] : ["helga", "I’m only painting it. I’ll give it back after."];
      if (v.refused && v.line.includes("admire(")) return v.at.admire === 1 ? ["kor", "I only wish to LOOK. Why has somebody handed me a brush?"] : ["kor", "You would GIVE it to me? No. I only asked to look."];
      if (v.refused) return ["helga", "I’m not changing it now. I’m taking it home."];
      if (v.at.keep === 0) return ["warren", "That’s let in. Her line says move, so she keeps it whether you say so or not. I’d say so."];
      return ["doug", "Change, look, keep. You can see what happens to the pot without reading any of the functions."];
    },
  },
  "views": {
    title: "The pot that wouldn’t go green",
    note: "It wouldn’t compile, so I cloned it until it did. Fixed!",
    goal: "Let Kor have his look, then paint Helga’s own pot. Change the paint line, and the order.",
    then: ["run"],
    code: ["namespace castle", "", ...PRINT, "fn front(pot: str) -> view str { pot }", 'fn paint(mut pot: str) { pot.push(", now green") }', "", MAIN, '    let pot = "a pot"', "    let look = front(pot)", "    [[paint]]", '    print("Kor saw $look.\\n")?', '    print("Helga has $pot.\\n")?', "}"],
    slots: { paint: ["let copy = pot.clone()\n    paint(mut copy)", "paint(mut pot)"] },
    moves: [11, 13],
    won: (v) => v.out === "Kor saw a pot.\nHelga has a pot, now green.",
    says(v) {
      if (v.refused) return ["kor", "I have not FINISHED. I look at it again, further down. Nobody paints while I am looking."];
      if (v.at.paint === 0) return ["helga", "It’s let in. And my pot’s still brown. They’ve painted a copy, and then thrown it away."];
      if (!v.out.includes("green")) return ["helga", "You have painted it. After you printed it. Lovely."];
      return ["doug", "That print was his last look. After that, she can paint it. Nobody had to write down when he’d stop."];
    },
  },
  "linear": {
    title: "Twelve spoons came to dinner",
    note: "Borrow a spoon, eat the soup, wash up. Done!",
    goal: "Get the spoon back, once, with Blood still counting.",
    then: ["run"],
    code: ["namespace castle", "", "[[kind]]struct Spoon { id: u64 }", "fn take() -> Spoon { Spoon { id: 12 } }", MAIN.replace("pub fn main()", "fn give_back(move spoon: Spoon)"), "    let Spoon { id } = move spoon", '    std.sys.Stdio.write_out("spoon $id is back")?', "}", "", MAIN, "    let spoon = take()", "    [[first]]", "    [[second]]", "}"],
    slots: { kind: ["linear ", ""], first: ["// eat the soup", "give_back(move spoon)?"], second: ["// wash up", "give_back(move spoon)?"] },
    won: (v) => !v.refused && v.at.kind === 0,
    says(v) {
      const back = v.at.first + v.at.second;
      if (back === 2) return ["freeman", "I gave it back TWICE! How is that WORSE?"];
      if (v.refused) return ["freeman", "I’m GOING to! …It won’t even build until I do?"];
      if (back === 0) return ["warren", "That’s let in, now you’ve taken linear off. The spoon’s gone, and nothing noticed. That wasn’t the fix. That was the alarm."];
      if (v.at.kind === 1) return ["warren", "It’s back this time. But without linear, nobody’s counting. Somebody will forget."];
      return ["helga", "Twelve. Thank you."];
    },
  },
  "defer": {
    title: "He left by the window",
    note: "Gives the spoon back at the very end, every time. Can’t go wrong!",
    goal: "Get the spoon back however dinner ends.",
    then: ["run"],
    code: ["namespace castle", "", "linear struct Spoon { id: u64 }", "fn take() -> Spoon { Spoon { id: 12 } }", "fn give_back(move spoon: Spoon) needs { std.sys.Stdio } {", "    let Spoon { id } = move spoon", '    std.sys.Stdio.eprintln("spoon $id is back")', "}", "", "fn dinner(hot: bool) needs { std.sys.Stdio } {", "    let spoon = take()", "    [[early]]", "    if !hot { [[window]]return }", '    std.sys.Stdio.eprintln("soup!")', "    [[end]]", "}", "", "pub fn main() needs { std.sys.Stdio } {", "    dinner(true)", "    dinner(false)", "}"],
    slots: { early: ["// sit down", "defer give_back(move spoon)"], window: ["", "give_back(move spoon); "], end: ["give_back(move spoon)", "// go home"] },
    won: (v) => !v.refused,
    says(v) {
      if (!v.refused && v.at.early === 1) return ["freeman", "So defer is how you say “I’m GOING to”, and then it HAPPENS? Remarkable."];
      if (!v.refused) return ["doug", "That works. You’ve written it twice, though, and the day somebody adds a third way out, they’ll forget. Try defer."];
      if (v.at.early === 1) return ["helga", "It’s already promised to come back when he leaves. Now he’s giving it back by hand as well. I only lent him the one."];
      if (v.at.window === 1) return ["warren", "He remembers if he goes by the window. If he stays for the soup, it’s never given back."];
      if (v.at.end === 1) return ["warren", "Now nobody gives it back at all. That’s tidier, I suppose. It isn’t better."];
      return ["warren", "If the soup’s cold, he goes out of the window on line 13. He never gets to line 15."];
    },
  },
  "property-tests": {
    title: "How many hearses?",
    note: "Four to a hearse. Tested with eight guests. Passes! Ship it.",
    goal: "Write a test that catches the bats, then sums that pass it. Everybody gets a seat, and no hearse drives empty.",
    then: ["test"],
    code: ["namespace castle", "", "fn hearses(guests: u64) -> u64 {", "    [[sum]]", "}", "", 'test "the craft fair" (seed: u64, mut random: std.Tape) {', "    let guests = [[pick]]", "    let seats = hearses(guests) * 4", "    [[rule]]", "}", "", "pub fn main() {}"],
    slots: { sum: ["guests / 4", "guests / 4 + 1", "(guests + 3) / 4"], pick: ["8", "random.pick(1000)"], rule: ["assert seats >= guests", "assert seats >= guests && seats < guests + 4"] },
    won: (v) => v.fine && v.at.sum === 2 && v.at.pick === 1 && v.at.rule === 1,
    says(v) {
      const { sum, pick, rule } = v.at;
      if (!v.fine && sum === 0) return ["warren", "It tried 535 guests, and somebody was left behind. Then it looked for the smallest party that goes wrong. One guest. It’s me, isn’t it?"];
      if (!v.fine) return pick ? ["malloca", "No guests at all, and one hearse. For ME, I assume?"] : ["malloca", "Eight guests, and THREE hearses? One of them is empty. I’ll take it."];
      if (sum === 0) return ["warren", "It passes. With eight. If you pick the number yourself, you’ll pick one that works. There were five of us."];
      if (sum === 1 && !pick) return ["doug", "Passes. So did the last one. You’re still only asking about eight."];
      if (sum === 1) return ["malloca", "Everybody has a seat. And there is a spare hearse, following us. Did your test ask about THAT?"];
      if (!pick) return ["doug", "The sums are right now. But the test would have said yes to the wrong ones, too. Let Blood pick the number."];
      if (!rule) return ["doug", "Right sums, and Blood’s picking the guests. But would it notice an empty hearse?"];
      return ["warren", "Everybody sat down, and nothing empty following us. I got a window seat."];
    },
  },
};

export type Results = { /** The Blood that said all this. */ blood: string; jobs: Record<string, { /** What was run, so the results can't outlive it. */ programs: string; did: Did[]; /** For each version, which of `did` it did. */ which: number[] }> };
export const RESULTS = join(import.meta.dir, "results.json");
export const results = (): Results => JSON.parse(readFileSync(RESULTS, "utf8"));
export const fingerprint = (job: Job): string => new Bun.CryptoHasher("sha256").update(job.then.join() + "\n" + versions(job).map((v) => v.source).join("\0")).digest("hex").slice(0, 16);

export function seen(v: Version, did: Did): Seen {
  return {
    at: v.at, order: v.order.join(""), refused: did.refused?.code, line: did.refused ? v.lines[did.refused.line - 1] ?? "" : "",
    out: did.runs.at(-1)!.out.join("\n"), fine: did.runs.every((r) => r.ok && !r.out.some((l) => l.includes(" lint["))), // advice doesn't fail the command
  };
}

export type Play = Job & { all: { version: Version; did: Did; won: boolean; says: [Who, string] }[]; which: number[]; did: Did[] };
/** A lesson's job with what really happened to every version of it, or null if it hasn't one. */
export function play(slug: string): Play | null {
  const job = JOBS[slug];
  if (!job) return null;
  const { did, which } = results().jobs[slug];
  const all = versions(job).map((version, i) => {
    const s = seen(version, did[which[i]]);
    return { version, did: did[which[i]], won: job.won(s), says: job.says(s) };
  });
  return { ...job, all, which, did };
}

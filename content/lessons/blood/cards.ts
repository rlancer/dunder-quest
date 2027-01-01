// How each card and quick check in ../blood.json with code in it is run, and what it has to do (../verify-blood.ts). What's on
// the page is often only the lines that matter, so this has the rest. Every card in Blood, C or Shell needs an entry here.
export type How = {
  /** The lines around what's shown. `main` puts what's shown inside a main of its own, after `before`. */
  before?: string[];
  after?: string[];
  main?: true;
  /** It's refused, and that's the name for it, at the line that says this. Else `blood check` must let it in. */
  refused?: [code: string, at: string];
  /** Exactly what `blood run` prints. */
  prints?: string;
  /** `blood test` passes, or fails saying this. */
  test?: "passes" | { fails: string };
  /** A screen: what's typed is typed at the program of this card (or these lines), and has to say every line that's shown. */
  at?: string | string[];
  /** C, compiled by gcc, which has to take it without a word. */
  c?: true;
};

const PRINT = ["fn print(text: str) needs { std.sys.Stdio } fails { std.sys.IoError } {", "    std.sys.Stdio.write_out(text)?", "}"];
const GIVE = [...PRINT, "fn give(move thing: str) {}"];
const POTS = [...GIVE, "fn admire(pot: str) -> view str { pot }", 'fn paint(mut pot: str) { pot.push(" (green)") }', "struct Shelf { left: str, right: str }"];
const SPOONS = ["linear struct Spoon { id: u64 }", "fn take() -> Spoon { Spoon { id: 12 } }", "fn give_back(move spoon: Spoon) { let Spoon { id } = move spoon }"];
const VISIT = ["fn visit() -> str needs { std.sys.Fs } {", '    std.sys.Fs.read_text("sorry.txt") ?? ""', "}"];
const WHOLE = ["namespace castle", "", "pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {"];
// Episode 1's program, whole, so the line numbers on these screens are the ones in the episode.
const LETTER = ["namespace castle", "", ...GIVE, "fn send(move thing: str) {}", "fn admire(thing: str) -> view str { thing }", 'fn paint(mut thing: str) { thing.push(" (green)") }', "", WHOLE[2], '    let letter = "Dear Helga. I want my axe."', "    give(move letter)", "    print(letter)?", "}"];

export const HOW: Record<string, How> = {
  "first-program/whole-program": { prints: "Good evening." },
  "first-program/question-mark": {},
  "first-program/text": { main: true, before: PRINT, prints: "Kor conquered 9 kingdoms.\nThat’s 10, counting this one." },
  "first-program/commands": { at: "first-program/whole-program" },
  "first-program/check-1": { main: true, before: PRINT, prints: "name: Kor" },
  "use-after-free/in-c": { c: true },
  "use-after-free/c-warning": { at: "use-after-free/in-c" },
  "use-after-free/in-blood": { main: true, before: GIVE, refused: ["use_after_move", "print(letter)?"] },
  "use-after-free/blood-says": { at: LETTER },
  "use-after-free/check-2": { main: true, before: GIVE, prints: "I want my axe. Love, Kor." },
  "one-owner/move": {},
  "one-owner/clone": { main: true, before: GIVE, prints: "Dear Helga." },
  "one-owner/refill": { main: true, before: GIVE, prints: "Second try." },
  "one-owner/numbers": { main: true, before: [...PRINT, "fn count(move n: u64) {}"], prints: "12" },
  "one-owner/check-1": { main: true, before: GIVE, refused: ["use_after_move", "give(move letter)"] },
  "one-owner/check-3": { main: true, before: GIVE, refused: ["use_after_move", "    give(move letter)"] },
  "read-the-warnings/refusal": { at: LETTER },
  "read-the-warnings/lint": { at: [...WHOLE, '    let axe = "on the wall"', '    std.sys.Stdio.write_out("Dear Helga.")?', "}"] },
  "needs/uninvited": { refused: ["service_wiring", "read_text"] },
  "needs/invited": {},
  "needs/fails": {},
  "needs/show-sig": { at: "needs/invited" },
  "needs/check-1": { refused: ["service_wiring", "Clock.now()"] },
  "provide/memfs": { after: VISIT, test: "passes" },
  "provide/clock": { test: "passes" },
  "provide/capture": { after: PRINT, test: "passes" },
  "who-else/plus-one": {},
  "who-else/pure": { after: ['test "the step" { assert warn("step") == "Mind the step." }'], test: "passes" },
  "who-else/push-out": { after: ['test "no file" { provide { std.sys.Fs.Empty } { assert card() == "Good evening, nobody." } }'], test: "passes" },
  "who-else/spare-name": { at: ["namespace castle", "", "pub fn card() -> str needs { std.sys.Fs, std.sys.Net } {", '    std.sys.Fs.read_text("name.txt") ?? "nobody"', "}", "", "pub fn main() {}"] },
  "look-change-keep/three-ways": {},
  "look-change-keep/say-it": { main: true, before: [...PRINT, "fn admire(pot: str) -> u64 { pot.len() }", 'fn paint(mut pot: str) { pot.push(", green") }', "fn keep(move pot: str) {}"], prints: "12" },
  "look-change-keep/only-looking": { refused: ["cannot_mutate_immutable_borrow", "pot.push"] },
  "look-change-keep/who-decides": { main: true, before: ["fn keep(move pot: str) {}"] },
  "look-change-keep/check-2": { main: true, before: POTS, refused: ["convention_mismatch", "paint(pot)"] },
  "views/view": { prints: "Dear" },
  "views/live-view": { main: true, before: POTS, refused: ["live_view", "paint(mut axe)"] },
  "views/last-use": { main: true, before: POTS, prints: "a brown axea brown axe (green)" },
  "views/neighbours": { main: true, before: POTS, prints: "a jug" },
  "views/check-2": { main: true, before: POTS, prints: "a brown axe" },
  "views/check-3": { refused: ["view_escapes", "letter[0..4]"] },
  "linear/once": {},
  "linear/never": { before: SPOONS, refused: ["linear_not_consumed", "let spoon = take()"] },
  "linear/twice": { before: SPOONS, refused: ["use_after_move", "give_back(move spoon)"] },
  "linear/real-file": { refused: ["linear_not_consumed", "write_all"] },
  "linear/check-2": { before: SPOONS },
  "defer/window": { before: SPOONS, refused: ["linear_not_consumed", "if !hot { return }"] },
  "defer/defer": { before: SPOONS },
  "defer/question-mark-window": {},
  "defer/backwards": { main: true, before: PRINT, prints: "1. Home.\n2. Cape off.\n3. Shut the lid." },
  "defer/check-2": { main: true, before: PRINT, prints: "cape coffin" },
  "property-tests/eight": { test: "passes" },
  "property-tests/property": { before: ["fn hearses(guests: u64) -> u64 { guests / 4 }"], test: { fails: "assertion_failed: 0 < 1" } },
  "property-tests/shrink": { at: "property-tests/property" },
  "property-tests/not-a-promise": { test: { fails: "integer_overflow" } },
};

/** What the words of a lesson say about programs it doesn't show. Each is a whole program, run with the rest. */
export const ALSO: Record<string, { code: string[] } & How> = {
  "a ? left off is an unhandled_failure": { code: ['std.sys.Stdio.write_out("x")'], main: true, refused: ["unhandled_failure", "write_out"] },
  "keep(pot) with no word is a move: pot is gone after it": { code: ['let pot = "a pot"', "keep(pot)", "print(pot)?"], main: true, before: [...PRINT, "fn keep(move pot: str) {}"], refused: ["use_after_move", "print(pot)?"] },
  "painting the field he's looking at is refused": { code: ['let shelf = Shelf { left: "a jug", right: "a bowl" }', "let look = admire(shelf.left)", "paint(mut shelf.left)", "print(look)?"], main: true, before: POTS, refused: ["live_view", "paint(mut shelf.left)"] },
  "two views read at the end are fine": { code: ['let pot = "a pot"', "let a = admire(pot)", "let b = admire(pot)", "print(a)?", "print(b)?"], main: true, before: POTS, prints: "a pota pot" },
  "an owned copy of a slice can be returned": { code: ["fn opening() -> str {", '    let letter = "Dear ".clone()', "    letter[0..4].clone()", "}"] },
  "a spoon can't be cloned": { code: ["fn two(spoon: Spoon) -> Spoon { spoon.clone() }"], before: SPOONS, refused: ["not_copyable", "clone()"] },
  "close_quiet on the last line is refused": { code: ["fn note(text: str) needs { std.sys.Fs } fails { std.sys.IoError } {", '    let file = std.sys.Fs.open("note.txt", std.sys.OpenHow.Truncate)?', "    std.sys.Fs.write_all(file, text)?", "    std.sys.Fs.close_quiet(move file)", "}"], refused: ["linear_not_consumed", "write_all"] },
  "defer runs on a failure too": { code: ["fn go() needs { std.sys.Stdio } fails { std.NotFound } {", '    defer std.sys.Stdio.eprintln("back")', "    fail std.NotFound {}", "}", "pub fn main() needs { std.sys.Stdio } {", "    go() catch { _ => std.sys.Stdio.eprintln(\"failed\") }", "}"], prints: "back\nfailed" },
  "a trap skips a defer": { code: ["fn boom(n: u64) -> u64 needs { std.sys.Stdio } {", '    defer std.sys.Stdio.eprintln("tidied up")', "    n + 3", "}", "pub fn main() needs { std.sys.Stdio } {", '    std.sys.Stdio.eprintln("${boom(std.u64.MAX)}")', "}"], prints: "blood trap: integer_overflow in castle:castle.boom at main.blood:5\n…" },
  "what 5 and 100 do to the bats' sums": { code: ["fn hearses(guests: u64) -> u64 { guests / 4 }", 'test "both" { assert hearses(5) != 2 && hearses(100) == 25 }'], test: "passes" },
  "Kor's sums pass the seat each test, in eight goes": { code: ["fn hearses(guests: u64) -> u64 { (guests + 3) / 4 }", 'test "a seat each" (seed: u64, mut random: std.Tape) {', "    let guests = random.pick(1000)", "    assert hearses(guests) * 4 >= guests", "}"], test: "passes" },
  "provide starts with an empty MemFs": { code: ['test "twice" {', '    provide { std.sys.MemFs } { std.sys.write_text("a.txt", "x")? }', '    provide { std.sys.MemFs } { assert (std.sys.Fs.read_text("a.txt") ?? "gone") == "gone" }', "}"], test: "passes" },
  "MemFs is a file system, so it has to be needed": { code: ['fn w() { std.sys.write_text("a.txt", "x") ?? () }'], refused: ["service_wiring", "write_text"] },
};

---
title: Curb Your Oxidation: Rust, where the borrow checker is the unwritten social contract
date: 2026-10-26
kind: news
summary: The third game teaches Rust. Barry Danvers plays every plan through in his head first, and Sharon bursts in at the line the borrow checker rejects, with the real rustc error.
game: curb
---

The third game teaches Rust, and it's set on the Westside of Los Angeles, among people who have opinions about the etiquette of a second latte.

Barry Danvers is a semi-retired TV writer who lives by rules nobody else has heard of. Every petty dispute he gets into is settled by a plan: a short Rust program on his yellow legal pad, with blanks to fill. He plays it through in his head before anything happens, the way `rustc` reads your whole program before any of it runs. Break the rules and Sharon bursts in at the exact line, with the real rustc error code and an opinion about it.

At the Greenes' dinner party Barry has brought a bottle of Barolo, and he has a theory about whose it is:

```
fn main() {
    let wine = String::from("Barolo");
    let host_gift = wine;
    println!("Sharon: Thanks for the {}.", host_gift);
    println!("Barry: So are we opening the {}?", wine);
}
```

That's E0382, use of a moved value. `let host_gift = wine;` moves the `String`: it's Sharon's now, and Barry can't go on talking about it as if it were still his. Hand over `wine.clone()` and the scene plays out. Hand over `&wine` and it compiles too, but Sharon would like to know who lends wine.

Where Dunder Quest had duels and Flatmates.js had a flatmate running your script, here the plan plays in Barry's head, and the only judge is the borrow checker. Every plan is compiled with the real rustc, in every combination of its blanks, so nothing in it teaches Rust that isn't Rust.

Ten episodes, from `let` and `mut` through ownership, borrowing, `Option`, `Result` and `?`, to lifetimes, each ending on a freeze frame. Play it free at [/curb/play/](/curb/play/), and the trailer is [on YouTube](https://www.youtube.com/watch?v=QZsFLN5z7R4).

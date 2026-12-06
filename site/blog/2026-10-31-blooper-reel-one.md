---
title: Blooper reel: the squire, the flatmates and Barry
date: 2026-10-31
kind: bloopers
summary: Outtakes from the set of Dunder Quest, Flatmates.js and Curb Your Oxidation. A slice one plank short, a bunny that won't calm down, and a line Barry already gave away.
---

Outtakes from our first three games, as if the cast were actors and somebody left the camera running. Every fluff is a real mistake in the language the game teaches.

### Dunder Quest, Shrubbery Wood, take 4

*The squire stands at the edge of a pit. The ruler reads 0 on the near edge and 11 on the far one, so the pit is cells 1 to 10. He bumps a block.*

```python
bridge = planks[1:10]
```

*Planks appear on cells 1 to 9. Cell 10 stays a hole.*

**SQUIRE:** That's nearly all of it.

*He walks out. He does not reach the far side.*

**DIRECTOR (off):** A slice stops before its stop. Again.

### Dunder Quest, Shrubbery Wood, take 5

*The squire bumps a different block.*

```python
bridge = planks[:10]
```

*Planks appear on cells 0 to 9. Cell 10 stays a hole.*

**SQUIRE:** Different slice.

**DIRECTOR (off):** Same hole.

*A long pause. Somewhere off set, a coconut clops once, on its own.*

He got there on take six, with `planks[1:11]`.

### Dunder Quest, Cave of the Bunny, take 2

*The bunny sits in front of the Grail. It is meant to stay harmless until the squire comes closer. Props has set that up.*

```python
fierce = "False"
if fierce:
    attack()
```

*The bunny attacks. It attacks the squire, the boom microphone and a spare torch.*

**PROPS (off):** I set it to False.

**DIRECTOR (off):** You set it to a word. Any string with something in it is true. Even that one.

*The bunny is fetched down from the lighting rig at a quarter past four.*

### Dunder Quest, the last stage, take 7

*The giant foot is meant to come down on the tile just behind the squire. The rigger reads the mark off the sheet.*

```python
foot.land(trail[-1])
```

*The foot comes down on the last tile of the trail, at the far end of the map, flat on the Bridgekeeper's folding chair. He was not in it. He would like a word with whoever counts backwards on this production.*

**DIRECTOR (off):** Minus one is the end of the list. Not one behind him.

### Flatmates.js, the landing, take 3

*Clive has written Jazz's moves for the scene. Jazz runs them, line by line.*

```js
jazz.walk(7);
jazz.jump();
```

*Jazz walks seven, jumps and lands on his mark by the lift. Clive begins his big speech. Halfway through it, Jazz drifts back inside to the sofa.*

**CLIVE:** Where are you going?

**JAZZ:** Script's finished, man. That's sofa time.

**CLIVE:** You can't leave in the middle of my...

*From inside the flat, faintly, a guitar.*

### Flatmates.js, Flat 5B, take 11

*Makeup approaches Clive with a comb.*

**CLIVE:** No.

*The comb goes in anyway.*

```js
const haircut = "side parting";
haircut = "tousled";
// TypeError: Assignment to constant variable.
```

**JAZZ:** Told you. He's been `const` since school.

### Curb Your Oxidation, the Greenes' dinner party, take 9

*Barry has decided Gil should have his line. Then he has decided he should have it too.*

```rust
fn hand_over(line: String) {
    println!("Gil: {}", line);
}

fn main() {
    let line = String::from("Nobody brings their own pepper to a dinner party.");
    hand_over(line);
    println!("Barry: {}", line);
}
```

*Nobody has said a word yet. Gil is still breathing in.*

**SHARON:** Line eight! E0382! You gave it to Gil and now you want it back? It MOVED, Barry!

**GIL:** I didn't even get to say it.

**SHARON:** Nobody gets to say anything, Gil. It doesn't compile.

*On take ten Barry hands over `line.clone()`. Gil gets his own copy, and they both say it, at the same time.*

### Curb Your Oxidation, the deli, take 14

*Barry's mark is a strip of tape on the floor by the counter. He has moved it.*

```rust
let mark = 3;
mark = 4; // error[E0384]: cannot assign twice to immutable variable `mark`
```

**SHARON:** You put it down as three. If it's going to move, you say `mut` when you put it down. Not after.

**BARRY:** Who decides where the tape goes? Is there a tape person?

### Curb Your Oxidation, Barry's kitchen, take 22

*Barry squints at the boom operator, who may have taken the last muffin. He holds it. He holds it some more. The tuba sting comes in on cue. The freeze frame, a different department, does not.*

*Everyone stays perfectly still anyway, for eleven seconds, until Gil laughs.*

---

*These outtakes were staged. The cast are sprites and do as they're told, eventually.*

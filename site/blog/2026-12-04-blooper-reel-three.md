---
title: Blooper reel: the box and the build
date: 2026-12-04
kind: bloopers
summary: Outtakes from Docker Who and Grid Designs: a dog who is process one, a catering table pruned, a lamp that takes half the room and a presenter who arrives last.
---

Two new games, two new sets, and the same crew. These are the takes that didn't make it, and every one of them went wrong the way containers and CSS really do.

### Docker Who, Tilbury Docks, take 3

*The Docker is halfway through an explanation inside the box called lamp. Pid, the robot dog, who is process one in that box, sees a seagull and trots off set.*

*The lamp goes dark. So does the Docker's half of the scene.*

**KIT:** Did I break it?

**THE DOCKER:** A box lives exactly as long as its first process. Pid is its first process. Pid has gone after a seagull.

*`docker ps` lists nothing. `docker ps -a` finds the lamp, Exited. Somebody whistles, Pid comes back, and the lamp is started again where it left off, files and all.*

```
$ docker start lamp
```

### Docker Who, the quay, between takes

*Lunch has been over for an hour. The catering table is a box that was stopped after lunch and nobody has started since. A Pruner trundles past it.*

**PRUNER:** STOPPED. SPARE.

```
$ docker container prune
```

*It asks whether they're sure. The Pruner is sure. The table goes, and the sandwiches with it, because they were inside the box. The tea urn was on a volume, and pruning boxes never takes a volume, so there is still tea.*

**PRUNER:** CARRY ON.

### Docker Who, the Root's flagship, take 6

*The Root's big entrance. Her box asks for the dock's port 8080. The lamp already has it.*

```
$ docker run -d --name root -p 8080:80 beacon
```

*The box is made, but it can't start. It stands in the wings, Created, holding its name, for the rest of the afternoon.*

**THE ROOT:** I always come back.

**KIT:** Not on 8080 you don't.

### Docker Who, the change, take 2

*The Docker's big scene: the old one removed, a new one run in his place, with the same volume on the same path.*

```
$ docker rm -f docker
$ docker run -d --name docker -v diary:/notes crate
```

**KIT:** Will he remember his lines?

**THE DOCKER:** Every one I wrote in the diary. Anything I kept in the box went with the box. Lovely to meet you. Who are you?

*Kit holds the look. The new Docker holds his. Pid sits down between them and yawns.*

### Grid Designs, the Venns' lounge, take 4

*Marcus wants a sofa that fills the wall from lamp to lamp. Big Al has the chips. He puts one on the sofa, then one on the lamp, to be fair to the lamp.*

```css
.sofa { flex-grow: 1; }
.lamp { flex-grow: 1; }
```

*The spare space is shared out equally. The sofa gets half. The lamp gets the other half, and is now as wide as a car, with one bulb.*

**HUGH:** It's a brave lamp.

### Grid Designs, the Venns' lounge, take 5

*Hugh is meant to arrive first, in the rain. Al wants him at the front of the row.*

```css
.hugh { order: 1; }
```

*Everybody else in the row has `order: 0`, so 1 sends Hugh to the back. He arrives after the sofa, after the lamp and after the reveal, damp, holding an umbrella.*

**HUGH:** Have I missed it?

### Grid Designs, the Fairweathers' caravan, take 9

*Hugh stands in the room on his mark, centred. Al tidies the card, and adds a chip at the bottom.*

```css
.room { align-items: center; }
.room { align-items: stretch; }
```

*The later one wins. A box keeps its height only if it has one written down, and nobody has ever written down Hugh's. He is stretched from the floor to the dripping ceiling.*

**TOM:** He's taller than the caravan.

**HATTIE:** That's not hard.

### Grid Designs, the Cranes' house, take 12

*The drawing has two columns and one row. Kitchen and lounge are in. The glass arrives from abroad on its third Tuesday and is carried in last.*

```css
.house {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 300px;
}
```

*There's no cell left on the drawing, so the grid makes a new row nobody drew, under the house, and puts the glass in it.*

**JULIAN:** It's here.

**ANOUK:** It's in the garden.

*Hugh looks at the drawing, then at the garden, and says nothing for quite a long time.*

---

*These outtakes were staged. The cast are sprites and do as they're told, eventually.*

---
title: Docker Who: learn Docker in a box that's bigger inside
date: 2026-12-02
kind: news
summary: Our tenth game teaches Docker and containers. Every command you run changes the dock, and the dock stays changed.
game: who
---

Three in the morning at Tilbury Docks, and there's one container on the quay that isn't on the manifest. It's blue, it's humming, and it's bigger on the inside. *Docker Who* is our tenth game, and it teaches Docker and containers.

The Docker, last of the Uptime Lords, needs a hand with his boxes, and Kit Marlow, the night clerk, has been handed the controls. Every scene has a dock of containers, volumes, networks and ports, and somebody who needs it a certain way. You put a command together from cards, never typing, and run it. Docker answers on the console, as the real one would.

What's new is that the dock remembers. A box you started is still running at the next command, and a name you've used is still taken. Rewind puts it back, free.

In the first episode something with shears is coming along the quay, and Kit wants the lamp out and its box gone. A running box won't be removed:

```
$ docker rm lamp
Error response from daemon: cannot remove container "lamp": container is running: stop the container before removing or force remove
$ docker stop lamp
lamp
$ docker rm lamp
lamp
```

Five episodes and twenty scenes cover `run`, `ps`, `stop` and `rm`, logs and `exec`, volumes, a Dockerfile and the build cache, and networks, and every line is voiced. About 800 commands and 150 builds, every one the cards can make, are also played through a real Docker daemon, which has to agree on the output, the errors and the exit codes.

Docker is a trademark of Docker, Inc. This game is a fan's way of teaching the tool, and isn't affiliated with or endorsed by them.

[Play it in your browser](/who/play/), see [the five episodes](/who/), or watch [the trailer](https://www.youtube.com/watch?v=nv5hdjsDqvU).

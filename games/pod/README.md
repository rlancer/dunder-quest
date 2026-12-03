# The Love Pod

A Dunder Quest game that teaches Kubernetes. Sailing day on the MV Desired State: two thousand guests, one wedding party, one band, one bar, one doctor, and a captain who has never once raised his voice. You're the new assistant cruise director, and this is your clipboard. On this ship nothing happens unless somebody writes it down.

**You never fix the ship by hand. You fix the clipboard.** Each scene has somebody who needs the ship a certain way (a crooner for the welcome party; five of the band and not three; a sign at the bar that finds whoever's playing). The player puts chips on the clipboard (`kind: Deployment`, `replicas: 5`, `image: band:disco`), each chip one line of a manifest, and the YAML they make is on the clipboard as it's built. Apply hands it in. The console shows what `kubectl apply -f clipboard.yaml` says, word for word, and then what the scene is watching with (`kubectl get pods`, a `wget` at a Service); and the ship on the left changes: portholes light up as pods are scheduled, start and come ready, on the deck they're on. The player never types; the chips are the manifest, and the YAML on the clipboard is all that's applied.

Nothing is put back between applies, as on a real cluster: apply the same thing twice and Kubernetes says `unchanged`. **Rewind** puts the ship and the clipboard back as the scene found them, and it's free. A scene is scored by applies (fewer is better; that's the leaderboard), and a scene finished in the fewest applies possible since the last rewind earns a star.

It's a spoof of the late-1970s television romance anthology set on a cruise ship: the white ship and the pier at sunset, the cruise director with the clipboard, the captain who is everybody's father, the bartender who hears everything, the ship's doctor, the guest stars who come aboard each week with a love story, the three stories at once, the happy ending before port. The names, the places, the lines, the art and the music are invented (see AGENTS.md for the rules). "Kubernetes" is Greek for the one at the helm, which is the joke the whole game hangs on.

The game plays at **dunderquest.com/pod/play/**, and its page is at /pod/. It's its own Godot 4.7 project, beside the other games in `games/`.

## The cast

The crew: Coral Bayes (cruise director; brisk, bright, unflappable, and never without the clipboard), Captain Hal Stedman (the control plane in a white uniform: he reads what's written, looks at the ship, and closes the gap), Theo Tabbs (the bartender, who's seen it all twice), Dr. Liv Ness (the ship's doctor, who knocks on every door before anyone goes on stage) and Penny Quota (the purser, with the keys and the safe).

The guests: Rosalind Pike and Norman Wedge (a wedding on the pier), Rex Harper (a harpist), Dolly Selby (a widow in sequins), Duke Lamarr (a disco bandleader), Chef Bastien (gloomy and proud) and Morty Ringwald (about to propose).

## The prologue

A first run opens with a prologue, `ui/intro.gd`, before episode 1; the title's Story button replays it. Nine pages take the ship out of harbour and answer "what is Kubernetes?" for someone who has never heard of it: you write down how the ship should be and hand it in, the one at the helm closes the gap, over and over, and a pod is somebody aboard to do a job. Coral applies a crooner's pod on screen, through the game's own Kubernetes, so what it prints is real. Then a squall closes the lido deck, and the point is made: when the ship isn't as written, Kubernetes puts it right. Any key or a tap turns the page, left goes back one, Skip or Esc goes straight on, and left alone it plays itself.

## The episodes

Act I, built. Every scene is won with one apply, so par is one, and a star needs the right clipboard first time after a rewind.

| Day | Episode | Place | Kubernetes | Scenes |
|---|---|---|---|---|
| 1 | All Aboard | The pier | Pods and Deployments | a Pod: a name and an image · a Deployment of three · scale to five · scale to nothing (the Deployment stays) |
| 2 | Table for Two | The bar | Labels, selectors and Services | `matchLabels` and the template's labels must agree · a Service by selector, on `targetPort: 8080` · relabel a pod and the Service follows the label · a second Service, found by its name |
| 3 | Disco Night | The lido deck | Rolling updates and rollbacks | a new image rolls out · a typo'd image sticks the rollout where a real one sticks · roll back · scale and update in one apply |
| 4 | The Captain's Table | The galley | ConfigMaps and Secrets | a ConfigMap, which the chef's pod won't start without · change it, and an annotation on the template to remake the pods · a Secret's `stringData` · a Secret into a container with `secretRef` |
| 5 | Doctor's Orders | The sickbay | Probes, requests and nodes | a readiness probe (`tcpSocket` on 8080) · a CPU request no deck can meet leaves the choir Pending: book less · `nodeSelector` for a deck · five of the band, on the promenade deck, checked at the door, with the lido deck closed by the storm |

Each new idea arrives as a page of the Cruise Director's Handbook (`data/episodes.json`, "cards"): what it means, the manifest, and what Kubernetes says to it, run there and then. The catches are taught as catches: a Deployment's selector can't be changed once it's made, a Service sends to whoever wears its label at that moment, a ConfigMap changed under running pods doesn't reach them until they're remade, a bad image stops a rollout halfway with the old pods still serving, and a pod nobody can fit stays Pending.

Act II, designed and not built: namespaces (first class and steerage), Jobs and CronJobs (the midnight buffet, every night at twelve), StatefulSets (the wedding party, who must come down the aisle in order), DaemonSets (a steward on every deck), Ingress (the gangway), horizontal autoscaling (the band grows when the dance floor fills), and resource limits (the bar closes at two).

## It's real Kubernetes

Never teach anything that isn't real Kubernetes. The checks hold the game to that:

- `kube/kube.gd` is the game's Kubernetes: Pods, Deployments with their ReplicaSets, Services, ConfigMaps and Secrets on two decks (nodes labelled `deck: lido` and `deck: promenade`), with a scheduler, kubelets, readiness probes and a Deployment controller that follows the real one's arithmetic (max surge, max unavailable, proportional scaling, unhealthy pods scaled down first). It answers `kubectl apply` with client-side apply's semantics: the same `created`, `configured` and `unchanged`, the same errors in the same words. Names Kubernetes makes up (a ReplicaSet's hash, a pod's last five letters, a Service's address) are made up here too, so the tests compare them by shape. `kube/judge.gd` turns the chips into YAML and holds the ship up against what a scene wants.
- Three things are trimmed to fit the console, and the handbook says so: `kubectl get pods` shows three of its five columns (no RESTARTS, no AGE), and `get deployments` and `get replicasets` four of their five (no AGE).
- `tests/replay.gd` applies every clipboard every scene's chips can make, from where the scene starts (and the solution after each one that doesn't win), and every page of the handbook, and writes them as sessions to `tests/out/plan.json`. It fails if any comes to something the model marks as unmodelled. It also writes `data/page.json`, the consoles the site's page shows, and fails if that file is out of date: after changing `data/episodes.json`, run it with `-- --write-page`.
- `tests/verify_k8s.ts` plays every session on a real cluster: kind (`v0.33.0`, node image `kindest/node:v1.37.0`, pinned by digest) with two workers labelled as the decks, and the game's images built for real from `busybox:1.37.0` and loaded into it. It demands every line `kubectl apply` prints and its exit code, the pods, Deployments and ReplicaSets cell by cell, what a `wget` at a Service and a `kubectl exec` print, and the deck every pinned pod lands on. It needs Linux and Docker, and makes privileged containers, so it runs in CI. Two lighter modes run anywhere a cluster is: `--apply-only` checks only what apply says, on any API server (a control plane with no kubelet will do), and `--kwok` plays to the end the sessions that never need a real kubelet's answer, on a cluster whose nodes are kwok's.
- `tests/bot.tscn` plays the title, every page of the prologue and every episode: on each scene it applies a clipboard that doesn't win (Coral must say something about it, with no blanks left in it), turns the clipboard over to the console and back, rewinds, then applies the solution. Every episode must end with a star for every scene.
- `tests/layout.tscn` puts up every screen the game has (the title, every page of the prologue, every line of talk, every page of the handbook, every clipboard every scene's chips can make with the console after it, a ship with more pods aboard than fit, everything Coral can say, every banner and end card, by keys and by touch) and fails if any text reaches past the panel it's in. All text is drawn through `ui/fit.gd` (`Fit.text`, inside `Fit.begin(rect, name)` ... `Fit.end()`), never with a bare `draw_string`.

```
bash tests/check.sh        # all four; CI runs it
```

## Making things

Run from this folder; Python comes from mise (`mise exec -- python ...`).

| Tool | Makes |
|---|---|
| `tools/scenery.py` | The backdrops and the cast's portraits, generated through OpenRouter (the portraits are one set: look at them together) |
| `tools/music.py` | The music cues, a late-1970s show band with ElevenLabs Music (`music_v2_5`, through ElevenLabs' own API: it needs `ELEVENLABS_API_KEY` and a paid ElevenLabs plan); smooth the seams with `../dunder-quest/tools/make_loops.py` |
| `tools/voice.py` | Every spoken line, with ElevenLabs' v4 through OpenRouter. A clip is named for who says it and what they say, so after editing a line, run it again and only that clip is made (`--prune` drops the ones nothing reads). A line's `say` spells YAML the way it's said ("app, band", "eighty-eighty") and may carry directions in square brackets, which are acted, not read |
| `tools/sfx.py` | The sound effects, synthesized with numpy: the ship's horn, a splash overboard, chips on the clipboard |
| `tools/site_art.py` | The site's screenshots and social card, from `tests/shots/` (`godot --path . res://tests/shots.tscn`, which needs a window; in a cloud session, under `xvfb-run`) |

Every line is voiced: the cast, the narrator, Coral reading each page of the handbook, and the brief for each scene. The voices are stock ones cast as types (a brisk, bright cruise director; a calm, kindly captain; a gravelly bartender; a dry doctor; a thrilled bride and a nervous groom), never picked or directed to sound like any actor, and the cast are drawn as types too.

All the words are in `data/episodes.json` (and the prologue's in `ui/intro.gd`): the cast, the images, the decks, the episodes, each scene's brief, chips, solution, goal and hint, the handbook's pages, the glossary, and everything Coral says about a miss.

The title font is Pacifico (OFL, in `assets/fonts/`), the script on a cruise brochure. It has no trailer, brand-kit page or launch posts yet.

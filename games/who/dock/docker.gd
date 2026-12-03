class_name Docker
extends RefCounted

## The Crate's Docker: images, containers, volumes, networks and published
## ports, answering a command line the way the real `docker` does. A world is
## a plain Dictionary (so a scene can be copied and rewound), and `run` takes
## the words of one command and changes it.
##
## What comes back is real Docker's: the same output, the same errors in the
## same words, the same exit codes, the same state left behind (a container
## whose start failed is still there, Created). tests/replay.gd writes down
## what this makes of every command the game can spell, and
## tests/verify_docker.ts runs them all through a real Docker daemon and
## demands the same.
##
## Three things are the game's own, and say so on screen (a result with
## "refused" changes nothing and costs nothing):
##  - "attached": this console can't stay attached to a process that never
##    ends, so a box that keeps running has to be run with -d.
##  - "later": a real flag (or a second FROM) the game doesn't teach yet.
##  - "registry": there's no registry out here, so an image that isn't in the
##    hold can't be pulled. Docker's own first line is printed, then ours.
## And two tables are trimmed to fit the console: `docker ps` shows four of
## its seven columns, without the clock, and `docker images` shows one.

const PATH_ENV := "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
## Names Docker might have picked itself (an adjective and a scientist), in
## the order this one hands them out.
const AUTO_NAMES := ["zen_bell", "keen_pike", "bold_wing", "busy_cori", "cool_ride", "epic_wu", "nice_tu", "sad_moore", "kind_black", "jolly_booth", "happy_mayer", "eager_kalam"]
## Programs every image has (they all start from busybox).
const BUILTINS := ["cat", "echo", "printenv", "wget"]
const OCI_CREATE := "failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: \"%s\": executable file not found in $PATH"
const OCI_EXEC := "OCI runtime exec failed: exec failed: unable to start container process: exec: \"%s\": executable file not found in $PATH"

## Every subcommand: its usage line, how many arguments it takes (max -1 for
## any number), whether flags may come after an argument, the flags modelled
## ("bool" and "value"), and real flags that aren't ("later").
const VERBS := {
	"run": {"usage": "docker run [OPTIONS] IMAGE [COMMAND] [ARG...]", "min": 1, "max": -1, "mixed": false, "bool": ["-d"], "value": ["--name", "-p", "-e", "-v", "--network"], "later": ["-a", "-t", "-i", "-h", "-l", "-m", "-u", "-w", "-c", "-P", "-q", "--rm"]},
	"exec": {"usage": "docker exec [OPTIONS] CONTAINER COMMAND [ARG...]", "min": 2, "max": -1, "mixed": false, "bool": [], "value": [], "later": ["-d", "-e", "-i", "-t", "-u", "-w"]},
	"ps": {"usage": "docker ps [OPTIONS]", "min": 0, "max": 0, "mixed": true, "bool": ["-a"], "value": [], "later": ["-f", "-n", "-l", "-q", "-s"]},
	"stop": {"usage": "docker stop [OPTIONS] CONTAINER [CONTAINER...]", "min": 1, "max": -1, "mixed": true, "bool": [], "value": [], "later": ["-s", "-t"]},
	"start": {"usage": "docker start [OPTIONS] CONTAINER [CONTAINER...]", "min": 1, "max": -1, "mixed": true, "bool": [], "value": [], "later": ["-a", "-i"]},
	"rm": {"usage": "docker rm [OPTIONS] CONTAINER [CONTAINER...]", "min": 1, "max": -1, "mixed": true, "bool": ["-f"], "value": [], "later": ["-l", "-v"]},
	"logs": {"usage": "docker logs [OPTIONS] CONTAINER", "min": 1, "max": 1, "mixed": true, "bool": [], "value": [], "later": ["-f", "-n", "-t"]},
	"images": {"usage": "docker images [OPTIONS] [REPOSITORY[:TAG]]", "min": 0, "max": 1, "mixed": true, "bool": [], "value": [], "later": ["-a", "-f", "-q"]},
	"volume ls": {"usage": "docker volume ls [OPTIONS]", "min": 0, "max": 0, "mixed": true, "bool": [], "value": [], "later": ["-f", "-q"]},
	"volume rm": {"usage": "docker volume rm [OPTIONS] VOLUME [VOLUME...]", "min": 1, "max": -1, "mixed": true, "bool": [], "value": [], "later": ["-f"]},
	"network create": {"usage": "docker network create [OPTIONS] NETWORK", "min": 1, "max": 1, "mixed": true, "bool": [], "value": [], "later": ["-d", "-o"]},
}


# --- The world ----------------------------------------------------------------

## A fresh world with `images` in the hold (data/episodes.json's "images").
static func world(images: Dictionary) -> Dictionary:
	return {"images": images.duplicate(true), "containers": [], "volumes": {}, "networks": [], "seq": 0, "cache": {}}


## The words of a command as typed: "docker run -d --name lamp beacon".
static func words(line: String) -> Array:
	var out: Array = []
	for word: String in line.split(" ", false):
		out.append(word)
	return out


static func find(w: Dictionary, name: String) -> Dictionary:
	for c: Dictionary in w.containers:
		if str(c.name) == name:
			return c
	return {}


static func image(w: Dictionary, name: String) -> Dictionary:
	var bare := name.trim_suffix(":latest")
	if bare.contains(":"):
		return {}
	return (w.images as Dictionary).get(bare, {})


static func _id(w: Dictionary) -> String:
	w.seq = int(w.seq) + 1
	return ("docker who %d" % int(w.seq)).sha256_text()


# --- A command ------------------------------------------------------------------

## Runs one command, `argv` being its words. Returns {"lines": [[stream,
## text], ...] ("out" or "err", in the order they print), "code": the exit
## code, "why": a word for what went wrong, if anything did}; or, for a line
## that is the game's to refuse, {"refused": why, "token": the word at fault}.
static func run(w: Dictionary, argv: Array) -> Dictionary:
	if argv.is_empty():
		return {"refused": "empty"}
	if str(argv[0]) == "curl":
		return _curl(w, argv.slice(1))
	if str(argv[0]) != "docker":
		return {"refused": "program", "token": str(argv[0])}
	var verb := ""
	var rest: Array = []
	if argv.size() >= 3 and VERBS.has("%s %s" % [argv[1], argv[2]]):
		verb = "%s %s" % [argv[1], argv[2]]
		rest = argv.slice(3)
	elif argv.size() >= 2 and VERBS.has(str(argv[1])):
		verb = str(argv[1])
		rest = argv.slice(2)
	else:
		return {"refused": "verb", "token": str(argv[1]) if argv.size() > 1 else ""}
	var spec: Dictionary = VERBS[verb]
	# Flags first: the client reads them before it talks to the daemon.
	var flags := {}
	var args: Array = []
	var i := 0
	while i < rest.size():
		var word := str(rest[i])
		if not word.begins_with("-") or word == "-" or (not bool(spec.mixed) and not args.is_empty()):
			args.append(word)
			i += 1
			continue
		if word in (spec.bool as Array):
			flags[word] = true
		elif word in (spec.value as Array):
			if i + 1 >= rest.size():
				return {"refused": "value", "token": word}
			if not flags.has(word):
				flags[word] = []
			(flags[word] as Array).append(str(rest[i + 1]))
			i += 1
		elif word in (spec.later as Array):
			return {"refused": "later", "token": word}
		else:
			var said := "unknown flag: %s" % word if word.begins_with("--") else "unknown shorthand flag: '%s' in %s" % [word[1], word]
			return _fail([said, "", "Usage:  %s" % spec.usage, "", "Run 'docker %s --help' for more information" % verb], 125, "flag", word)
		i += 1
	var count := args.size()
	if count < int(spec.min) or (int(spec.max) >= 0 and count > int(spec.max)):
		var need := ""
		var tail := "Run"
		if int(spec.max) == 0:
			need = "accepts no arguments"
		elif int(spec.max) < 0:
			need = "requires at least %d argument%s" % [int(spec.min), "" if int(spec.min) == 1 else "s"]
			tail = "See"
		elif int(spec.min) == int(spec.max):
			need = "requires %d argument%s" % [int(spec.min), "" if int(spec.min) == 1 else "s"]
		else:
			need = "accepts at most %d argument%s" % [int(spec.max), "" if int(spec.max) == 1 else "s"]
		return _fail(["docker: 'docker %s' %s" % [verb, need], "", "Usage:  %s" % spec.usage, "", "%s 'docker %s --help' for more information" % [tail, verb]], 1, "usage", verb)
	match verb:
		"run":
			return _run(w, flags, args)
		"exec":
			return _exec(w, args)
		"ps":
			return _ps(w, flags.has("-a"))
		"stop":
			return _each(w, args, _stop)
		"start":
			var started := _each(w, args, _start_named)
			if not (started.failed as Array).is_empty():
				(started.lines as Array).append(["err", "failed to start containers: %s" % ", ".join(PackedStringArray(started.failed))])
			return started
		"rm":
			return _each(w, args, _rm.bind(flags.has("-f")))
		"logs":
			return _logs(w, str(args[0]))
		"images":
			return _images(w, str(args[0]) if not args.is_empty() else "")
		"volume ls":
			return _volume_ls(w)
		"volume rm":
			return _each(w, args, _volume_rm)
		"network create":
			return _network_create(w, str(args[0]))
	return {"refused": "verb", "token": verb}


static func _ok(out: Array = []) -> Dictionary:
	var lines: Array = []
	for text: String in out:
		lines.append(["out", text])
	return {"lines": lines, "code": 0}


static func _fail(err: Array, code: int, why: String, token: String = "") -> Dictionary:
	var lines: Array = []
	for text: String in err:
		lines.append(["err", text])
	return {"lines": lines, "code": code, "why": why, "token": token}


## A command that takes several names does each in turn, and fails if any did.
static func _each(w: Dictionary, names: Array, what: Callable) -> Dictionary:
	var lines: Array = []
	var code := 0
	var why := ""
	var token := ""
	var failed: Array = []
	for name: String in names:
		var r: Dictionary = what.call(w, name)
		lines.append_array(r.lines)
		if int(r.code) != 0:
			code = 1
			failed.append(name)
			if why == "":
				why = str(r.get("why", ""))
				token = str(r.get("token", name))
	var out := {"lines": lines, "code": code, "failed": failed}
	if why != "":
		out["why"] = why
		out["token"] = token
	return out


# --- docker run -------------------------------------------------------------------

static func _run(w: Dictionary, flags: Dictionary, args: Array) -> Dictionary:
	var image_name := str(args[0])
	var img := image(w, image_name)
	if img.is_empty():
		var r := _fail(["Unable to find image '%s' locally" % (image_name if image_name.contains(":") else image_name + ":latest")], 125, "registry", image_name)
		r["registry"] = true
		return r
	var name := str((flags["--name"] as Array)[-1]) if flags.has("--name") else ""
	var main: Array = args.slice(1) if args.size() > 1 else (img.get("cmd", []) as Array).duplicate()
	var detached := flags.has("-d")
	var kind := _kind(img, main)
	if kind == "unsupported":
		return {"refused": "unsupported", "token": str(main[0])}
	if kind == "endless" and not detached:
		return {"refused": "attached", "token": image_name}
	if name != "":
		var other := find(w, name)
		if not other.is_empty():
			return _fail(["docker: Error response from daemon: Conflict. The container name \"/%s\" is already in use by container \"%s\". You have to remove (or rename) that container to be able to reuse that name." % [name, other.id], "", "Run 'docker run --help' for more information"], 125, "conflict", name)
	var c := {
		"id": _id(w), "name": name, "auto": name == "", "image": image_name.trim_suffix(":latest"), "cmd": main,
		"env": {}, "ports": [], "mounts": [], "network": "bridge", "layer": {}, "logs": [],
		"state": "created", "code": 0, "serving": {},
	}
	if name == "":
		c.name = AUTO_NAMES[(w.containers as Array).size() % AUTO_NAMES.size()]
		var n := 2
		while not find(w, str(c.name)).is_empty():
			c.name = "%s%d" % [AUTO_NAMES[(w.containers as Array).size() % AUTO_NAMES.size()], n]
			n += 1
	for pair: String in flags.get("-e", []):
		var at := pair.find("=")
		if at > 0:
			c.env[pair.left(at)] = pair.substr(at + 1)
	for pair: String in flags.get("-p", []):
		var halves := pair.split(":")
		if halves.size() != 2 or not halves[0].is_valid_int() or not halves[1].is_valid_int():
			return {"refused": "unsupported", "token": pair}
		(c.ports as Array).append([int(halves[0]), int(halves[1])])
	for pair: String in flags.get("-v", []):
		var halves := pair.split(":")
		if halves.size() != 2 or halves[0].begins_with("/") or halves[0].begins_with(".") or not halves[1].begins_with("/"):
			return {"refused": "unsupported", "token": pair}
		(c.mounts as Array).append([halves[0], halves[1]])
	if flags.has("--network"):
		c.network = str((flags["--network"] as Array)[-1])
	# Created: its volumes exist from here on, whatever happens next. A new
	# (empty) volume starts with what the image has at that path.
	for mount: Array in c.mounts:
		if not (w.volumes as Dictionary).has(mount[0]):
			w.volumes[mount[0]] = {}
		var vol: Dictionary = w.volumes[mount[0]]
		if vol.is_empty():
			var files: Dictionary = img.get("files", {})
			for path: String in files:
				if path.begins_with(str(mount[1]) + "/"):
					vol[path.substr(str(mount[1]).length())] = (files[path] as Array).duplicate()
	(w.containers as Array).append(c)
	var lines: Array = []
	if detached:
		lines.append(["out", str(c.id)])
	var started := _start(w, c)
	if not bool(started.ok):
		lines.append(["err", "docker: Error response from daemon: %s" % started.err])
		lines.append(["err", ""])
		lines.append(["err", "Run 'docker run --help' for more information"])
		return {"lines": lines, "code": int(started.code), "why": str(started.why), "token": str(started.token)}
	if detached:
		return {"lines": lines, "code": 0}
	lines.append_array(started.lines)
	var out := {"lines": lines, "code": int(c.code)}
	if int(c.code) != 0:
		out["why"] = "exit"
		out["token"] = str(c.name)
	return out


## What running `main` in an image would be: "ok" (it ends), "endless" (it
## serves or stays), "missing" (no such program) or "unsupported" (a real
## program used in a way this model doesn't know).
static func _kind(img: Dictionary, main: Array) -> String:
	if main.is_empty():
		return "missing"
	var prog := str(main[0])
	var programs: Dictionary = img.get("programs", {})
	if programs.has(prog):
		for op: Array in programs[prog]:
			if str(op[0]) in ["serve", "stay"]:
				return "endless"
		return "ok"
	if prog in BUILTINS:
		if prog == "printenv" and main.size() != 2:
			return "unsupported"
		if prog == "wget" and (main.size() != 3 or str(main[1]) != "-qO-"):
			return "unsupported"
		if prog == "cat" and main.size() < 2:
			return "unsupported"
		return "ok"
	return "missing"


## Starts a container: its network, its ports, then its program. Returns
## {"ok", "lines"} or {"ok": false, "err", "code", "why", "token"}; a start
## that fails leaves a new container Created and an old one Exited (128).
static func _start(w: Dictionary, c: Dictionary) -> Dictionary:
	var img := image(w, str(c.image))
	var err := ""
	var code := 125
	var why := ""
	var token := ""
	if str(c.network) != "bridge" and not (w.networks as Array).has(c.network):
		err = "failed to set up container networking: network %s not found" % c.network
		why = "network"
		token = str(c.network)
	if err == "":
		for port: Array in c.ports:
			for other: Dictionary in w.containers:
				if other == c or str(other.state) != "running":
					continue
				for taken: Array in other.ports:
					if int(taken[0]) == int(port[0]) and err == "":
						err = "failed to set up container networking: driver failed programming external connectivity on endpoint %s (%s): Bind for 0.0.0.0:%d failed: port is already allocated" % [c.name, _id(w), int(port[0])]
						why = "port"
						token = str(int(port[0]))
	if err == "" and _kind(img, c.cmd) == "missing":
		err = OCI_CREATE % (str(c.cmd[0]) if not (c.cmd as Array).is_empty() else "")
		code = 127
		why = "missing"
		token = str(c.cmd[0]) if not (c.cmd as Array).is_empty() else ""
	if err != "":
		if str(c.state) == "exited":
			c.code = 128
		return {"ok": false, "err": err, "code": code, "why": why, "token": token}
	var ran := _program(w, c, c.cmd)
	(c.logs as Array).append_array(ran.lines)
	if bool(ran.endless):
		c.state = "running"
		c.serving = ran.serving
		c.code = 0
	else:
		c.state = "exited"
		c.serving = {}
		c.code = int(ran.code)
	return {"ok": true, "lines": ran.lines}


# --- Inside a box -----------------------------------------------------------------

## The environment a program in `c` sees.
static func env_of(w: Dictionary, c: Dictionary) -> Dictionary:
	var env := {"PATH": PATH_ENV, "HOME": "/root"}
	env.merge(image(w, str(c.image)).get("env", {}), true)
	env.merge(c.env, true)
	return env


## Reads a file as a program in `c` would: a volume mounted there, else what
## the container has written, else the image's own. Null if there's none.
static func read(w: Dictionary, c: Dictionary, path: String) -> Variant:
	for mount: Array in c.get("mounts", []):
		if path.begins_with(str(mount[1]) + "/"):
			return (w.volumes[mount[0]] as Dictionary).get(path.substr(str(mount[1]).length()))
	if (c.layer as Dictionary).has(path):
		return c.layer[path]
	return (image(w, str(c.image)).get("files", {}) as Dictionary).get(path)


static func _write(w: Dictionary, c: Dictionary, path: String, lines: Array) -> void:
	for mount: Array in c.get("mounts", []):
		if path.begins_with(str(mount[1]) + "/"):
			w.volumes[mount[0]][path.substr(str(mount[1]).length())] = lines
			return
	c.layer[path] = lines


static func _expand(text: String, env: Dictionary, args: Array) -> String:
	var out := ""
	var i := 0
	while i < text.length():
		var ch := text[i]
		if ch != "$" or i + 1 >= text.length():
			out += ch
			i += 1
			continue
		if text[i + 1] == "*":
			out += " ".join(PackedStringArray(args.slice(1)))
			i += 2
			continue
		var j := i + 1
		while j < text.length() and (text[j] == "_" or (text[j] >= "0" and text[j] <= "9") or (text[j] >= "A" and text[j] <= "Z") or (text[j] >= "a" and text[j] <= "z")):
			j += 1
		var name := text.substr(i + 1, j - i - 1)
		if name == "":
			out += ch
			i += 1
			continue
		if name.is_valid_int():
			var n := int(name)
			out += str(args[n]) if n < args.size() else ""
		else:
			out += str(env.get(name, ""))
		i = j
	return out


## Runs `main` (a program and its arguments) in `c`: {"lines", "code",
## "endless", "serving"}. Only call it for a program _kind doesn't call
## missing or unsupported.
static func _program(w: Dictionary, c: Dictionary, main: Array) -> Dictionary:
	var img := image(w, str(c.image))
	var env := env_of(w, c)
	var prog := str(main[0])
	var lines: Array = []
	var result := {"lines": lines, "code": 0, "endless": false, "serving": {}}
	var programs: Dictionary = img.get("programs", {})
	if not programs.has(prog):
		match prog:
			"cat":
				for path: String in main.slice(1):
					result.code = maxi(int(result.code), _cat(w, c, path, lines))
			"echo":
				lines.append(["out", " ".join(PackedStringArray(main.slice(1)))])
			"printenv":
				if env.has(str(main[1])):
					lines.append(["out", str(env[str(main[1])])])
				else:
					result.code = 1
			"wget":
				result.code = _wget(w, c, str(main[2]), lines)
		return result
	for op: Array in programs[prog]:
		match str(op[0]):
			"echo":
				result.code = 0
				lines.append(["out", _expand(str(op[1]), env, main)])
			"write":
				result.code = 0
				_write(w, c, str(op[1]), [_expand(str(op[2]), env, main)])
			"append":
				result.code = 0
				var had: Variant = read(w, c, str(op[1]))
				var now: Array = (had as Array).duplicate() if had != null else []
				now.append(_expand(str(op[2]), env, main))
				_write(w, c, str(op[1]), now)
			"cat":
				result.code = _cat(w, c, str(op[1]), lines)
			"serve":
				result.serving[int(op[1])] = str(op[2])
				result.endless = true
				return result
			"stay":
				result.endless = true
				return result
	return result


static func _cat(w: Dictionary, c: Dictionary, path: String, lines: Array) -> int:
	var had: Variant = read(w, c, path)
	if had == null:
		lines.append(["err", "cat: can't open '%s': No such file or directory" % path])
		return 1
	for text: String in had:
		lines.append(["out", text])
	return 0


## What a running container is serving on `port`: the page's lines, or null.
static func page(w: Dictionary, c: Dictionary, port: int) -> Variant:
	if str(c.state) != "running" or not (c.serving as Dictionary).has(port):
		return null
	var body: Variant = read(w, c, str(c.serving[port]) + "/index.html")
	return body if body != null else []


## busybox's `wget -qO- URL`, from inside `c`.
static func _wget(w: Dictionary, c: Dictionary, url: String, lines: Array) -> int:
	var rest := url.trim_prefix("http://")
	var slash := rest.find("/")
	if slash >= 0:
		rest = rest.left(slash)
	var host := rest
	var port := 80
	if rest.contains(":"):
		host = rest.get_slice(":", 0)
		port = int(rest.get_slice(":", 1))
	var target := {}
	if host == "localhost":
		target = c
	elif str(c.network) != "bridge":
		for other: Dictionary in w.containers:
			if str(other.name) == host and str(other.state) == "running" and str(other.network) == str(c.network):
				target = other
	if target.is_empty():
		lines.append(["err", "wget: bad address '%s'" % rest])
		return 1
	var body: Variant = page(w, target, port)
	if body == null:
		lines.append(["err", "wget: can't connect to remote host (%s): Connection refused" % ("127.0.0.1" if host == "localhost" else "172.18.0.2")])
		return 1
	for text: String in body:
		lines.append(["out", text])
	return 0


# --- The other verbs --------------------------------------------------------------

## Docker knows a container by its name with or without a slash in front, so
## the slash is gone by the time it says it can't find one.
static func _no_such(name: String) -> Dictionary:
	return _fail(["Error response from daemon: No such container: %s" % name.trim_prefix("/")], 1, "nosuch", name)


static func _exec(w: Dictionary, args: Array) -> Dictionary:
	var c := find(w, str(args[0]))
	if c.is_empty():
		return _no_such(str(args[0]))
	var main := args.slice(1)
	var kind := _kind(image(w, str(c.image)), main)
	if kind == "unsupported":
		return {"refused": "unsupported", "token": str(main[0])}
	if kind == "endless":
		return {"refused": "attached", "token": str(main[0])}
	if str(c.state) != "running":
		return _fail(["Error response from daemon: container %s is not running" % c.id], 1, "stopped", str(c.name))
	if kind == "missing":
		return _fail([OCI_EXEC % main[0]], 127, "missing", str(main[0]))
	var ran := _program(w, c, main)
	var out := {"lines": ran.lines, "code": int(ran.code)}
	if int(ran.code) != 0:
		out["why"] = "exit"
		out["token"] = str(main[0])
	return out


static func _stop(w: Dictionary, name: String) -> Dictionary:
	var c := find(w, name)
	if c.is_empty():
		return _no_such(name)
	if str(c.state) == "running":
		c.state = "exited"
		c.code = 0
		c.serving = {}
	return _ok([name])


static func _start_named(w: Dictionary, name: String) -> Dictionary:
	var c := find(w, name)
	if c.is_empty():
		return _no_such(name)
	if str(c.state) == "running":
		return _ok([name])
	var started := _start(w, c)
	if not bool(started.ok):
		return _fail(["Error response from daemon: %s" % started.err], 1, str(started.why), str(started.token))
	return _ok([name])


static func _rm(w: Dictionary, name: String, force: bool) -> Dictionary:
	var c := find(w, name)
	if c.is_empty():
		# With -f, Docker says nothing about a container that isn't there.
		return _ok() if force else _no_such(name)
	if str(c.state) == "running" and not force:
		return _fail(["Error response from daemon: cannot remove container \"%s\": container is running: stop the container before removing or force remove" % name], 1, "running", name)
	(w.containers as Array).erase(c)
	return _ok([name])


static func _logs(w: Dictionary, name: String) -> Dictionary:
	var c := find(w, name)
	if c.is_empty():
		return _no_such(name)
	return {"lines": (c.logs as Array).duplicate(true), "code": 0}


## STATUS as `docker ps` has it, without the clock.
static func status(c: Dictionary) -> String:
	match str(c.state):
		"running":
			return "Up"
		"exited":
			return "Exited (%d)" % int(c.code)
	return "Created"


## PORTS as `docker ps` has it, without the address it listens on.
static func ports(c: Dictionary) -> String:
	if str(c.state) != "running":
		return ""
	var out := PackedStringArray()
	for port: Array in c.ports:
		out.append("%d->%d/tcp" % [int(port[0]), int(port[1])])
	return ", ".join(out)


## Lines of a table as Docker's own writer sets it: every column but the last
## as wide as its widest cell and three spaces, and never under ten.
static func table(rows: Array) -> Array:
	var widths: Array = []
	for row: Array in rows:
		for i in row.size():
			if i >= widths.size():
				widths.append(0)
			widths[i] = maxi(int(widths[i]), str(row[i]).length())
	var out: Array = []
	for row: Array in rows:
		var text := ""
		for i in row.size():
			var cell := str(row[i])
			text += cell if i == row.size() - 1 else cell.rpad(maxi(10, int(widths[i]) + 3))
		out.append(text)
	return out


static func _ps(w: Dictionary, all: bool) -> Dictionary:
	var rows: Array = [["IMAGE", "STATUS", "PORTS", "NAMES"]]
	var list: Array = (w.containers as Array).duplicate()
	list.reverse()
	for c: Dictionary in list:
		if all or str(c.state) == "running":
			rows.append([str(c.image), status(c), ports(c), str(c.name)])
	return _ok(table(rows))


static func _images(w: Dictionary, only: String) -> Dictionary:
	var names: Array = (w.images as Dictionary).keys()
	names.sort()
	var out: Array = ["IMAGE"]
	for name: String in names:
		if only == "" or only.trim_suffix(":latest") == name:
			out.append("%s:latest" % name)
	return _ok(out)


static func _volume_ls(w: Dictionary) -> Dictionary:
	var names: Array = (w.volumes as Dictionary).keys()
	names.sort()
	var rows: Array = [["DRIVER", "VOLUME NAME"]]
	for name: String in names:
		rows.append(["local", name])
	return _ok(table(rows))


static func _volume_rm(w: Dictionary, name: String) -> Dictionary:
	if not (w.volumes as Dictionary).has(name):
		return _fail(["Error response from daemon: get %s: no such volume" % name], 1, "novolume", name)
	for c: Dictionary in w.containers:
		for mount: Array in c.mounts:
			if str(mount[0]) == name:
				return _fail(["Error response from daemon: remove %s: volume is in use - [%s]" % [name, c.id]], 1, "inuse", name)
	(w.volumes as Dictionary).erase(name)
	return _ok([name])


static func _network_create(w: Dictionary, name: String) -> Dictionary:
	if (w.networks as Array).has(name) or name in ["bridge", "host", "none"]:
		return _fail(["Error response from daemon: network with name %s already exists" % name], 1, "exists", name)
	(w.networks as Array).append(name)
	return _ok([_id(w)])


## curl, from the dock (outside every box): `curl localhost:8080`.
static func _curl(w: Dictionary, args: Array) -> Dictionary:
	if args.size() != 1 or str(args[0]).begins_with("-"):
		return {"refused": "curl", "token": str(args[0]) if not args.is_empty() else ""}
	var rest := str(args[0]).trim_prefix("http://").trim_suffix("/")
	var host := rest.get_slice(":", 0)
	var port := int(rest.get_slice(":", 1)) if rest.contains(":") else 80
	if host != "localhost" or rest.contains("/"):
		return {"refused": "curl", "token": str(args[0])}
	var body: Variant = serves(w, port)
	if body == null:
		return _fail(["curl: (7) Failed to connect to localhost port %d after 0 ms: Couldn't connect to server" % port], 7, "curl", str(port))
	return _ok(body)


## What answers on the dock's own `port`: a page's lines, or null if nothing
## is listening there (no running box publishes it, or the box's end of the
## door opens on a port nothing inside is serving).
static func serves(w: Dictionary, port: int) -> Variant:
	for c: Dictionary in w.containers:
		if str(c.state) != "running":
			continue
		for pair: Array in c.ports:
			if int(pair[0]) == port:
				return page(w, c, int(pair[1]))
	return null


# --- docker build -----------------------------------------------------------------

## `docker build -t TAG .` with `dockerfile`'s lines and the files in
## `context`. Returns {"lines", "code", "steps": [{"text", "cached"}], "why"}
## or {"refused"}. A build that works puts the image in the hold.
static func build(w: Dictionary, tag: String, dockerfile: Array, context: Dictionary) -> Dictionary:
	var froms := 0
	for line: String in dockerfile:
		if line.begins_with("FROM "):
			froms += 1
	if froms > 1:
		return {"refused": "later", "token": "FROM"}
	if dockerfile.is_empty():
		return {"refused": "empty"}
	if not str(dockerfile[0]).begins_with("FROM "):
		return _build_fail([], "no build stage in current context", "nofrom", "")
	var base_name := str(dockerfile[0]).substr(5).strip_edges()
	var base := image(w, base_name)
	if base.is_empty():
		var r := _fail(["ERROR: failed to build: failed to solve: %s: failed to resolve source metadata for docker.io/library/%s:latest" % [base_name, base_name]], 1, "registry", base_name)
		r["registry"] = true
		r["steps"] = []
		return r
	var img: Dictionary = base.duplicate(true)
	var total := 0
	for line: String in dockerfile:
		if line.get_slice(" ", 0) in ["FROM", "COPY", "RUN"]:
			total += 1
	var steps: Array = []
	var chain := "FROM %s" % base_name
	steps.append({"text": "[1/%d] FROM docker.io/library/%s:latest" % [total, base_name], "cached": false, "word": "FROM"})
	var n := 1
	if not img.has("files"):
		img["files"] = {}
	if not img.has("env"):
		img["env"] = {}
	for line: String in dockerfile.slice(1):
		var word := line.get_slice(" ", 0)
		var rest := line.substr(word.length()).strip_edges()
		match word:
			"COPY":
				n += 1
				var parts := rest.split(" ", false)
				if parts.size() != 2:
					return {"refused": "unsupported", "token": line}
				var step := {"text": "[%d/%d] %s" % [n, total, line], "cached": false, "word": line}
				steps.append(step)
				if not context.has(parts[0]):
					return _build_fail(steps, "failed to compute cache key: failed to calculate checksum of ref %s::%s: \"/%s\": not found" % [_id(w).left(36), _id(w).left(25), parts[0]], "nofile", parts[0])
				chain = (chain + "\n" + line + "\n" + "\n".join(PackedStringArray(context[parts[0]]))).sha256_text()
				step.cached = (w.cache as Dictionary).has(chain)
				w.cache[chain] = true
				img.files[parts[1]] = (context[parts[0]] as Array).duplicate()
			"RUN":
				n += 1
				var step := {"text": "[%d/%d] %s" % [n, total, line], "cached": false, "word": line}
				steps.append(step)
				var main := words(rest)
				var envs := PackedStringArray()
				for key: String in img.env:
					envs.append("%s=%s" % [key, img.env[key]])
				chain = (chain + "\n" + line + "\n" + "\n".join(envs)).sha256_text()
				step.cached = (w.cache as Dictionary).has(chain)
				var kind := _kind(img, main)
				if kind == "unsupported" or kind == "endless":
					return {"refused": "unsupported" if kind == "unsupported" else "attached", "token": rest}
				if kind == "missing":
					return _build_fail(steps, "process \"/bin/sh -c %s\" did not complete successfully: exit code: 127" % rest, "missing", str(main[0]))
				var ran := _program_in(w, img, main)
				if int(ran.code) != 0:
					return _build_fail(steps, "process \"/bin/sh -c %s\" did not complete successfully: exit code: %d" % [rest, int(ran.code)], "exit", str(main[0]))
				w.cache[chain] = true
			"CMD":
				var parsed: Variant = JSON.parse_string(rest)
				if not parsed is Array or (parsed as Array).is_empty():
					return {"refused": "unsupported", "token": line}
				var cmd: Array = []
				for part: Variant in parsed:
					cmd.append(str(part))
				img["cmd"] = cmd
			"ENV":
				var at := rest.find("=")
				if at <= 0:
					return {"refused": "unsupported", "token": line}
				img.env[rest.left(at)] = rest.substr(at + 1)
			"EXPOSE":
				pass
			_:
				return {"refused": "unsupported", "token": line}
	# The base is only fetched again (and found CACHED) when a step that isn't
	# cached needs it, or there's no step after it at all.
	var known := "FROM %s" % base_name
	steps[0].cached = (w.cache as Dictionary).has(known) and (steps.size() == 1 or not bool(steps[1].cached))
	w.cache[known] = true
	w.images[tag] = img
	var lines: Array = [["err", "[+] Building"]]
	for step: Dictionary in steps:
		lines.append(["err", " => %s%s" % ["CACHED " if bool(step.cached) else "", step.text]])
	lines.append(["err", " => => naming to docker.io/library/%s:latest" % tag])
	return {"lines": lines, "code": 0, "steps": steps}


static func _build_fail(steps: Array, said: String, why: String, token: String) -> Dictionary:
	var lines: Array = [["err", "[+] Building"]]
	for step: Dictionary in steps:
		lines.append(["err", " => %s%s" % ["CACHED " if bool(step.cached) else "", step.text]])
	lines.append(["err", "ERROR: failed to build: failed to solve: %s" % said])
	return {"lines": lines, "code": 1, "steps": steps, "why": why, "token": token}


## A program run at build time, writing into the image being made.
static func _program_in(w: Dictionary, img: Dictionary, main: Array) -> Dictionary:
	var before: Dictionary = w.images.get("", {})
	w.images[""] = img
	var box := {"image": "", "layer": img.files, "mounts": [], "env": {}, "name": "", "state": "created", "serving": {}}
	var ran := _program(w, box, main)
	if before.is_empty():
		(w.images as Dictionary).erase("")
	else:
		w.images[""] = before
	return ran


# --- What can be seen from outside --------------------------------------------------

## The world as a real daemon would let it be observed, for the judge, the
## dock's panel and the verifier: every container (oldest first), the
## volumes, the networks and the images, by name.
static func snapshot(w: Dictionary) -> Dictionary:
	var containers: Array = []
	for c: Dictionary in w.containers:
		var mounts: Array = []
		for mount: Array in c.mounts:
			mounts.append("%s:%s" % [mount[0], mount[1]])
		containers.append({
			"name": str(c.name), "auto": bool(c.auto), "image": str(c.image), "status": status(c), "ports": ports(c),
			"mounts": mounts, "network": str(c.network),
		})
	var volumes: Array = (w.volumes as Dictionary).keys()
	volumes.sort()
	var networks: Array = (w.networks as Array).duplicate()
	networks.sort()
	var images: Array = (w.images as Dictionary).keys()
	images.sort()
	return {"containers": containers, "volumes": volumes, "networks": networks, "images": images}

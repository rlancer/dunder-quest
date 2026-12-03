class_name Kube
extends RefCounted

## The ship's Kubernetes: pods, Deployments (with their ReplicaSets),
## Services, ConfigMaps and Secrets on a cluster of two decks, answering
## `kubectl apply -f clipboard.yaml` and a handful of other commands the way
## the real kubectl and API server do. A world is a plain Dictionary, so a
## scene can be copied and rewound.
##
## What comes back is real Kubernetes': the same lines from apply (created,
## configured, unchanged), the same errors in the same words, and, once the
## controllers have done their work, the same pods, ReplicaSets and answers
## from a Service. The Deployment controller here follows the real one's
## arithmetic (max surge and max unavailable, proportional scaling, unhealthy
## pods scaled down first), so a rollout that sticks sticks where a real one
## does. tests/replay.gd writes down what this makes of every manifest the
## game can make, and tests/verify_k8s.ts applies them all to a real cluster
## and demands the same.
##
## Three things are trimmed to fit the console, and say so on the lesson
## cards: `kubectl get pods` shows three of its five columns (no RESTARTS,
## no AGE), and `get deployments` and `get replicasets` four of their five
## (no AGE). Names Kubernetes makes up (a ReplicaSet's hash, a pod's last
## five letters, a Service's address) are made up here too, so the tests
## compare them by shape.
##
## A result marked "unmodelled" is something real Kubernetes would answer
## that this doesn't reproduce word for word (a Pod changed in a way pods
## can't be, a patch the server turns away with the whole patch quoted).
## tests/replay.gd fails if any manifest the game can make comes to one.

const FILE := "clipboard.yaml"
const NAMESPACE := "default"
## The letters Kubernetes makes names from (no vowels, no 0, 1 or 3).
const ALPHABET := "bcdfghjklmnpqrstvwxz2456789"
## What a pod's container listens on, in every image that serves.
const SERVING_PORT := 8080
## Each deck's CPU, in thousandths.
const DECK_CPU := 4000

## Where each slot goes, kind by kind: a path under the document.
const API := {"Pod": "v1", "Deployment": "apps/v1", "Service": "v1", "ConfigMap": "v1", "Secret": "v1"}
const RESOURCE := {"Pod": ["/v1", "pods"], "Deployment": ["apps/v1", "deployments"], "Service": ["/v1", "services"], "ConfigMap": ["/v1", "configmaps"], "Secret": ["/v1", "secrets"]}
const PREFIX := {"Pod": "pod", "Deployment": "deployment.apps", "Service": "service", "ConfigMap": "configmap", "Secret": "secret"}
## Slots each kind has a place for. Anything else on its clipboard is a field
## that kind doesn't have.
const SLOTS := {
	"Pod": ["name", "labels", "annotations", "nodeSelector", "image", "configMapRef", "secretRef", "tcpSocket", "requests"],
	"Deployment": ["name", "replicas", "matchLabels", "labels", "annotations", "nodeSelector", "image", "configMapRef", "secretRef", "tcpSocket", "requests"],
	"Service": ["name", "selector", "targetPort"],
	"ConfigMap": ["name", "annotations", "data"],
	"Secret": ["name", "data", "stringData"],
}
## Where a slot a Pod has no place for ends up in its YAML (and so the field
## the server names): a Deployment's fields, one level up.
const POD_STRAYS := {"replicas": "spec.replicas", "matchLabels": "spec.selector"}


# --- Chips and documents ---------------------------------------------------------

## A chip's words, as [slot, value]: "replicas: 3" is ["replicas", 3],
## "labels: {app: band}" is ["labels", {"app": "band"}].
static func chip(face: String) -> Array:
	var key := face.get_slice(":", 0).strip_edges()
	var rest := face.substr(face.find(":") + 1).strip_edges()
	return [key, _value(rest)]


static func _value(text: String) -> Variant:
	if text.begins_with("{") and text.ends_with("}"):
		var out := {}
		for pair: String in text.substr(1, text.length() - 2).split(",", false):
			var k := pair.get_slice(":", 0).strip_edges()
			out[k] = _value(pair.substr(pair.find(":") + 1).strip_edges())
		return out
	if text.is_valid_int():
		return int(text)
	return text


## A document: its kind (or null, if none's been chosen) and its slots.
static func doc(kind: Variant, chips: Array) -> Dictionary:
	var slots := {}
	var faces := {}
	var doc_kind: Variant = kind
	for face: String in chips:
		var c := chip(face)
		if str(c[0]) == "kind":
			doc_kind = str(c[1])
			continue
		slots[c[0]] = c[1]
		faces[c[0]] = face
	return {"kind": doc_kind, "slots": slots, "faces": faces}


## The scene's documents as the clipboard has them: each one's given chips
## and whichever of the player's are routed to it.
static func docs_of(specs: Array, chips: Array, route: Dictionary = {}) -> Array:
	var lists: Array = []
	for spec: Dictionary in specs:
		lists.append((spec.get("given", []) as Array).duplicate())
	for face: String in chips:
		var at := int(route.get(face, 0))
		lists[at].append(face)
	var out: Array = []
	for i in specs.size():
		out.append(doc((specs[i] as Dictionary).get("kind"), lists[i]))
	return out


# --- YAML ----------------------------------------------------------------------

## A value written the way the clipboard writes it: a flow mapping for a
## mapping, the word itself for anything else.
static func flow(value: Variant) -> String:
	if value is Dictionary:
		var parts := PackedStringArray()
		for k: String in value:
			parts.append("%s: %s" % [k, flow(value[k])])
		return "{%s}" % ", ".join(parts)
	return str(value)


## The documents as YAML, a line at a time: [text, the chip it shows (or "")].
## What's here is exactly what's handed to kubectl.
static func yaml(docs: Array) -> Array:
	var out: Array = []
	for i in docs.size():
		if i > 0:
			out.append(["---", ""])
		out.append_array(_yaml_doc(docs[i]))
	return out


static func yaml_text(docs: Array) -> String:
	var lines := PackedStringArray()
	for row: Array in yaml(docs):
		lines.append(str(row[0]))
	return "\n".join(lines) + "\n"


static func _yaml_doc(d: Dictionary) -> Array:
	var s: Dictionary = d.slots
	var f: Dictionary = d.faces
	var out: Array = []
	var kind: Variant = d.kind
	var line := func(indent: int, text: String, slot: String = "") -> void:
		out.append(["  ".repeat(indent) + text, str(f.get(slot, "")) if slot != "" else ""])
	var slot_line := func(indent: int, slot: String) -> void:
		if s.has(slot):
			line.call(indent, "%s: %s" % [slot, flow(s[slot])], slot)
	if kind != null:
		line.call(0, "apiVersion: %s" % API[kind])
		line.call(0, "kind: %s" % kind, "kind")
	var meta := func(indent: int, keys: Array) -> void:
		var here: Array = keys.filter(func(k: String) -> bool: return s.has(k))
		if here.is_empty():
			if keys.has("name"):
				line.call(indent, "metadata: {}")
			return
		if here.size() == 1:
			line.call(indent, "metadata: {%s: %s}" % [here[0], flow(s[here[0]])], here[0])
			return
		line.call(indent, "metadata:")
		for k: String in here:
			slot_line.call(indent + 1, k)
	var container := func(indent: int) -> void:
		line.call(indent, "containers:")
		line.call(indent, "- name: %s" % container_name(s))
		slot_line.call(indent + 1, "image")
		if s.has("configMapRef") or s.has("secretRef"):
			line.call(indent + 1, "envFrom:")
			for k: String in ["configMapRef", "secretRef"]:
				if s.has(k):
					line.call(indent + 1, "- %s: %s" % [k, flow(s[k])], k)
		if s.has("tcpSocket"):
			line.call(indent + 1, "readinessProbe:")
			slot_line.call(indent + 2, "tcpSocket")
		if s.has("requests"):
			line.call(indent + 1, "resources:")
			slot_line.call(indent + 2, "requests")
	match kind:
		"Pod":
			meta.call(0, ["name", "labels", "annotations"])
			line.call(0, "spec:")
			slot_line.call(1, "replicas")
			if s.has("matchLabels"):
				line.call(1, "selector: {matchLabels: %s}" % flow(s.matchLabels), "matchLabels")
			slot_line.call(1, "nodeSelector")
			container.call(1)
		"Service":
			meta.call(0, ["name"])
			line.call(0, "spec:")
			slot_line.call(1, "selector")
			if s.has("targetPort"):
				line.call(1, "ports: [{port: 80, targetPort: %s}]" % flow(s.targetPort), "targetPort")
			else:
				line.call(1, "ports: [{port: 80}]")
		"ConfigMap":
			meta.call(0, ["name", "annotations"])
			slot_line.call(0, "data")
		"Secret":
			meta.call(0, ["name"])
			slot_line.call(0, "data")
			slot_line.call(0, "stringData")
		_:
			# A Deployment, and a document with no kind yet, which is
			# laid out as one.
			meta.call(0, ["name"])
			line.call(0, "spec:")
			slot_line.call(1, "replicas")
			if s.has("matchLabels"):
				line.call(1, "selector: {matchLabels: %s}" % flow(s.matchLabels), "matchLabels")
			line.call(1, "template:")
			var here: Array = ["labels", "annotations"].filter(func(k: String) -> bool: return s.has(k))
			if here.size() == 1:
				line.call(2, "metadata: {%s: %s}" % [here[0], flow(s[here[0]])], here[0])
			elif here.size() == 2:
				line.call(2, "metadata:")
				slot_line.call(3, "labels")
				slot_line.call(3, "annotations")
			line.call(2, "spec:")
			slot_line.call(3, "nodeSelector")
			container.call(3)
	return out


## A container is named for what it belongs to (a pod changing its image
## keeps its container's name, which is all a pod may change).
static func container_name(s: Dictionary) -> String:
	return str(s.get("name", "main"))


# --- The world --------------------------------------------------------------------

## A ship with these decks (data/episodes.json's "nodes") and the images
## there are (its "images"), and nothing on it.
static func world(nodes: Array, images: Dictionary) -> Dictionary:
	var decks: Array = []
	for n: Dictionary in nodes:
		decks.append({"name": str(n.name), "labels": (n.get("labels", {}) as Dictionary).duplicate(), "unschedulable": false})
	return {"nodes": decks, "images": images.duplicate(true), "objects": {}, "rs": [], "pods": [], "seq": 0}


static func _seq(w: Dictionary) -> int:
	w.seq = int(w.seq) + 1
	return int(w.seq)


## Letters from the alphabet Kubernetes makes names from, from a seed.
static func _letters(seed: String, count: int) -> String:
	var hash := seed.sha256_text()
	var out := ""
	for i in count:
		out += ALPHABET[hash.substr(i * 2, 2).hex_to_int() % ALPHABET.length()]
	return out


static func object(w: Dictionary, kind: String, name: String) -> Dictionary:
	return (w.objects as Dictionary).get("%s/%s" % [kind, name], {})


static func objects_of(w: Dictionary, kind: String) -> Array:
	var out: Array = []
	for key: String in w.objects:
		if key.begins_with(kind + "/"):
			out.append(w.objects[key])
	out.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return str(a.name) < str(b.name))
	return out


static func pods_of(w: Dictionary, owner: String) -> Array:
	return (w.pods as Array).filter(func(p: Dictionary) -> bool: return str(p.owner) == owner or (str(p.owner) == "" and str(p.name) == owner))


# --- kubectl apply -------------------------------------------------------------------

## Hands the documents in, in order, as `kubectl apply -f clipboard.yaml`
## would, then lets the controllers settle. Returns {"lines": [[stream,
## text]], "code", "why" (a word for what went wrong), "token", "kind"},
## and "unmodelled" if it came to something this doesn't reproduce.
static func apply(w: Dictionary, docs: Array) -> Dictionary:
	var lines: Array = []
	var errors: Array = []
	var why := ""
	var token := ""
	var kind_of := ""
	var unmodelled := ""
	# kubectl checks every document before it sends any.
	for d: Dictionary in docs:
		if d.kind == null:
			return {"lines": [["err", "error: error validating \"%s\": error validating data: [apiVersion not set, kind not set]; if you choose to ignore these errors, turn validation off with --validate=false" % FILE]], "code": 1, "why": "kind"}
	for d: Dictionary in docs:
		var r := _apply_one(w, d)
		if r.has("unmodelled"):
			unmodelled = str(r.unmodelled)
		if r.has("error"):
			errors.append_array(r.error)
			if why == "":
				why = str(r.get("why", ""))
				token = str(r.get("token", ""))
				kind_of = str(d.kind)
		else:
			lines.append(["out", str(r.line)])
			if why == "" and str(r.line).ends_with(" unchanged") and docs.size() == 1:
				why = "unchanged"
	settle(w)
	for e: String in errors:
		for piece: String in e.split("\n"):
			lines.append(["err", piece])
	var out := {"lines": lines, "code": 1 if not errors.is_empty() else 0, "why": why, "token": token, "kind": kind_of}
	if unmodelled != "":
		out["unmodelled"] = unmodelled
	return out


static func _apply_one(w: Dictionary, d: Dictionary) -> Dictionary:
	var kind := str(d.kind)
	var s: Dictionary = d.slots
	var name := str(s.get("name", ""))
	if name == "":
		var res: Array = RESOURCE[kind]
		return {"why": "name", "error": ["error: error when retrieving current configuration of:\nResource: \"%s, Resource=%s\", GroupVersionKind: \"%s, Kind=%s\"\nName: \"\", Namespace: \"%s\"\nfrom server for: \"%s\": resource name may not be empty" % [res[0], res[1], res[0], kind, NAMESPACE, FILE]]}
	var old := object(w, kind, name)
	var verb := "creating" if old.is_empty() else "patching"
	# The server decodes it first: fields the kind hasn't got.
	var strays: Array = []
	for slot: String in s:
		if not (SLOTS[kind] as Array).has(slot):
			if kind == "Pod" and POD_STRAYS.has(slot):
				strays.append(POD_STRAYS[slot])
			else:
				return {"unmodelled": "a %s with %s" % [kind, slot], "error": ["(unmodelled)"]}
	if not strays.is_empty():
		if not old.is_empty():
			return {"unmodelled": "a patch with unknown fields", "error": ["(unmodelled)"], "why": "unknown"}
		strays.sort()
		var parts := PackedStringArray()
		for field: String in strays:
			parts.append("unknown field \"%s\"" % field)
		var version: String = str(API[kind]).get_slice("/", 1) if str(API[kind]).contains("/") else str(API[kind])
		return {"why": "unknown", "token": str(strays[0]).get_slice(".", 1), "error": ["Error from server (BadRequest): error when %s \"%s\": %s in version \"%s\" cannot be handled as a %s: strict decoding error: %s" % [verb, FILE, kind, version, kind, ", ".join(parts)]]}
	if kind == "Secret" and s.has("data"):
		for k: String in s.data:
			var bad := _base64_error(str(s.data[k]))
			if bad >= 0:
				if not old.is_empty():
					return {"unmodelled": "a patch with bad base64", "error": ["(unmodelled)"], "why": "base64"}
				return {"why": "base64", "error": ["Error from server (BadRequest): error when creating \"%s\": Secret in version \"v1\" cannot be handled as a Secret: illegal base64 data at input byte %d" % [FILE, bad]]}
	# Then validates it.
	var problems := _validate(kind, s, old)
	if not problems.is_empty():
		var text := "The %s \"%s\" is invalid: " % [kind, name]
		if problems.size() == 1:
			text += str(problems[0][1])
		else:
			for p: Array in problems:
				text += "\n* " + str(p[1])
		return {"why": str(problems[0][0]), "error": [text]}
	if kind == "Pod" and not old.is_empty():
		for slot: String in ["nodeSelector", "configMapRef", "secretRef", "tcpSocket", "requests"]:
			if JSON.stringify(s.get(slot)) != JSON.stringify((old.slots as Dictionary).get(slot)):
				return {"unmodelled": "a pod update that isn't allowed", "error": ["(unmodelled)"], "why": "forbidden"}
	var key := "%s/%s" % [kind, name]
	var applied := JSON.stringify(_canon(s))
	if not old.is_empty() and str(old.applied) == applied and not _quantity_as_number(s):
		return {"line": "%s/%s unchanged" % [PREFIX[kind], name]}
	var obj: Dictionary = old if not old.is_empty() else {"kind": kind, "name": name, "created": _seq(w)}
	obj["slots"] = s.duplicate(true)
	obj["applied"] = applied
	if kind == "Service" and not obj.has("ip"):
		var n := _seq(w)
		obj["ip"] = "10.%d.%d.%d" % [96 + n % 4, (n * 37) % 250 + 2, (n * 91) % 250 + 2]
	if kind == "Deployment":
		obj["replicas"] = int(s.get("replicas", 1))
	if kind == "Pod":
		if old.is_empty():
			_make_pod(w, obj.name, "", "", _template(s))
		else:
			for p: Dictionary in w.pods:
				if str(p.owner) == "" and str(p.name) == name:
					var t := _template(s)
					p.labels = t.labels
					if str(p.template.image) != str(t.image):
						p.status = "waiting"
					p.template = t
	(w.objects as Dictionary)[key] = obj
	return {"line": "%s/%s %s" % [PREFIX[kind], name, "created" if old.is_empty() else "configured"]}


## A CPU written as a bare number (cpu: 64) is kept by the server as the
## string "64", so the next apply always finds it different, and says
## configured even when nothing has changed.
static func _quantity_as_number(s: Dictionary) -> bool:
	for v: Variant in (s.get("requests", {}) as Dictionary).values():
		if v is int:
			return true
	return false


## The applied manifest in a form that compares as the server sees it.
static func _canon(s: Dictionary) -> Dictionary:
	var keys := s.keys()
	keys.sort()
	var out := {}
	for k: String in keys:
		out[k] = s[k]
	return out


## Where Go's base64 decoder gives up on `text`, or -1 if it doesn't.
static func _base64_error(text: String) -> int:
	const CHARS := "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
	var i := 0
	while i < text.length():
		var quantum := text.substr(i, 4)
		for j in quantum.length():
			var c := quantum[j]
			if c == "=":
				# Padding is only allowed as the last one or two of a full quantum.
				if quantum.length() < 4 or j < 2:
					return i + j
				for k in range(j, 4):
					if quantum[k] != "=":
						return i + k
				if i + 4 != text.length():
					return i + 4
				return -1
			if not CHARS.contains(c):
				return i + j
		if quantum.length() < 4:
			# A short last quantum with no padding: an error where it starts.
			return i
		i += 4
	return -1


static func _validate(kind: String, s: Dictionary, old: Dictionary) -> Array:
	var out: Array = []
	match kind:
		"Deployment":
			var selector: Variant = s.get("matchLabels")
			if selector == null:
				out.append(["selector", "spec.selector: Required value"])
			var labels: Variant = s.get("labels")
			if selector == null or not _matches(selector, labels):
				out.append(["selector", "spec.template.metadata.labels: Invalid value: %s: `selector` does not match template `labels`" % _json(labels)])
			if not s.has("image"):
				out.append(["required", "spec.template.spec.containers[0].image: Required value"])
			if not old.is_empty() and JSON.stringify(selector) != JSON.stringify((old.slots as Dictionary).get("matchLabels")):
				var shown: Variant = {"matchLabels": selector} if selector != null else null
				out.append(["immutable", "spec.selector: Invalid value: %s: field is immutable" % _json(shown)])
		"Pod":
			if not s.has("image"):
				out.append(["required", "spec.containers[0].image: Required value"])
	return out


## A value as the API server quotes it in an error: compact JSON, null for nothing.
static func _json(value: Variant) -> String:
	if value == null:
		return "null"
	return JSON.stringify(value, "", false)


static func _matches(selector: Variant, labels: Variant) -> bool:
	if not selector is Dictionary or (selector as Dictionary).is_empty():
		return false
	if not labels is Dictionary:
		return false
	for k: String in selector:
		if str((labels as Dictionary).get(k, "")) != str(selector[k]):
			return false
	return true


# --- Pods, ReplicaSets, and the controllers ------------------------------------------

## What a pod's containers are: everything in the template that makes a pod.
static func _template(s: Dictionary) -> Dictionary:
	var refs: Array = []
	if s.has("configMapRef"):
		refs.append(["ConfigMap", str(s.configMapRef.get("name", ""))])
	if s.has("secretRef"):
		refs.append(["Secret", str(s.secretRef.get("name", ""))])
	var cpu := 0
	if s.has("requests"):
		cpu = millicores(s.requests.get("cpu", 0))
	return {"labels": (s.get("labels", {}) as Dictionary).duplicate(), "annotations": (s.get("annotations", {}) as Dictionary).duplicate(),
		"image": str(s.get("image", "")), "container": container_name(s), "env": refs,
		"probe": int(s.tcpSocket.get("port", 0)) if s.has("tcpSocket") else 0, "cpu": cpu,
		"nodeSelector": (s.get("nodeSelector", {}) as Dictionary).duplicate()}


static func millicores(value: Variant) -> int:
	var text := str(value)
	if text.ends_with("m"):
		return int(text.trim_suffix("m"))
	return int(text) * 1000


static func template_hash(t: Dictionary) -> String:
	var n := 9 + JSON.stringify(t).sha256_text().substr(0, 2).hex_to_int() % 2
	return _letters("template " + JSON.stringify(t), n)


static func _make_pod(w: Dictionary, name: String, owner: String, rs: String, t: Dictionary) -> Dictionary:
	var p := {"name": name, "owner": owner, "rs": rs, "template": t, "labels": (t.labels as Dictionary).duplicate(),
		"node": "", "status": "Pending", "ready": false, "env": {}, "body": null, "created": _seq(w)}
	(w.pods as Array).append(p)
	return p


static func max_surge(replicas: int) -> int:
	return ceili(replicas * 0.25)


static func max_unavailable(replicas: int) -> int:
	var u := floori(replicas * 0.25)
	if u == 0 and max_surge(replicas) == 0:
		return 1
	return u


static func _rs_of(w: Dictionary, deployment: String) -> Array:
	var out: Array = (w.rs as Array).filter(func(r: Dictionary) -> bool: return str(r.owner) == deployment)
	out.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.created) < int(b.created))
	return out


static func _available(w: Dictionary, rs: Dictionary) -> int:
	var n := 0
	for p: Dictionary in w.pods:
		if str(p.rs) == str(rs.name) and bool(p.ready):
			n += 1
	return n


static func _scale(rs: Dictionary, replicas: int, d: Dictionary) -> void:
	rs.replicas = replicas
	rs.desired = int(d.replicas)
	rs.max = int(d.replicas) + max_surge(int(d.replicas))


## Runs the controllers, the scheduler and the decks' kubelets until nothing
## changes: what a real cluster comes to when it's left alone.
static func settle(w: Dictionary) -> void:
	for _i in 200:
		var before := JSON.stringify([w.rs, w.pods])
		_kubelets(w)
		for d: Dictionary in objects_of(w, "Deployment"):
			_sync_deployment(w, d)
		_sync_replicasets(w)
		_schedule(w)
		_kubelets(w)
		if JSON.stringify([w.rs, w.pods]) == before:
			return
	push_error("The ship never settled.")


## One pass of the Deployment controller over `d`, doing what the real one
## does in one sync: a scaling event first, if the number has changed;
## otherwise the rollout's next step.
static func _sync_deployment(w: Dictionary, d: Dictionary) -> void:
	var t := _template(d.slots)
	var hash := template_hash(t)
	var all := _rs_of(w, str(d.name))
	var new_rs: Dictionary = {}
	var olds: Array = []
	for rs: Dictionary in all:
		if str(rs.hash) == hash:
			new_rs = rs
		else:
			olds.append(rs)
	var replicas := int(d.replicas)
	# A scaling event: an active ReplicaSet was sized for another number.
	for rs: Dictionary in all:
		if int(rs.replicas) > 0 and int(rs.get("desired", replicas)) != replicas:
			_scale_event(w, d, new_rs, olds)
			return
	if new_rs.is_empty():
		var rs := {"name": "%s-%s" % [d.name, hash], "owner": str(d.name), "hash": hash, "template": t, "replicas": 0, "created": _seq(w)}
		_scale(rs, _new_replicas(d, all, rs), d)
		(w.rs as Array).append(rs)
		return
	# Scale the new ReplicaSet up, or down.
	if int(new_rs.replicas) > replicas:
		_scale(new_rs, replicas, d)
		return
	if int(new_rs.replicas) < replicas:
		var count := _new_replicas(d, all, new_rs)
		if count != int(new_rs.replicas):
			_scale(new_rs, count, d)
			return
	# Then the old ones down.
	var old_count := 0
	var all_pods := 0
	for rs: Dictionary in all:
		all_pods += int(rs.replicas)
		if rs != new_rs:
			old_count += int(rs.replicas)
	if old_count == 0:
		return
	var min_available := replicas - max_unavailable(replicas)
	var new_unavailable := int(new_rs.replicas) - _available(w, new_rs)
	var max_down := all_pods - min_available - new_unavailable
	if max_down <= 0:
		return
	# Unhealthy pods first, oldest ReplicaSet first.
	var cleaned := 0
	for rs: Dictionary in olds:
		if cleaned >= max_down:
			break
		if int(rs.replicas) == 0:
			continue
		var unhealthy := int(rs.replicas) - _available(w, rs)
		if unhealthy == 0:
			continue
		var down := mini(max_down - cleaned, unhealthy)
		_scale(rs, int(rs.replicas) - down, d)
		cleaned += down
	if cleaned > 0:
		return
	# Then as many healthy ones as can go and leave enough serving.
	var available := 0
	for rs: Dictionary in all:
		available += _available(w, rs)
	if available <= min_available:
		return
	var total := available - min_available
	var done := 0
	for rs: Dictionary in olds:
		if done >= total:
			break
		if int(rs.replicas) == 0:
			continue
		var down := mini(int(rs.replicas), total - done)
		_scale(rs, int(rs.replicas) - down, d)
		done += down


## How many pods a Deployment's new ReplicaSet should have now: up to the
## surge, and no more than are wanted.
static func _new_replicas(d: Dictionary, all: Array, new_rs: Dictionary) -> int:
	var replicas := int(d.replicas)
	var current := 0
	for rs: Dictionary in all:
		current += int(rs.replicas)
	var max_total := replicas + max_surge(replicas)
	if current >= max_total:
		return int(new_rs.replicas)
	return int(new_rs.replicas) + mini(max_total - current, replicas - int(new_rs.replicas))


## The number of pods has changed: one active ReplicaSet takes the new
## number, and if there are several they share the change in proportion.
static func _scale_event(w: Dictionary, d: Dictionary, new_rs: Dictionary, olds: Array) -> void:
	var replicas := int(d.replicas)
	var everyone: Array = olds.duplicate()
	if not new_rs.is_empty():
		everyone.append(new_rs)
	var active: Array = everyone.filter(func(rs: Dictionary) -> bool: return int(rs.replicas) > 0)
	if active.size() <= 1:
		var pick: Dictionary = {}
		if active.size() == 1:
			pick = active[0]
		elif not new_rs.is_empty():
			pick = new_rs
		else:
			var newest := olds.duplicate()
			newest.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.created) > int(b.created))
			pick = newest[0]
		_scale(pick, replicas, d)
		return
	if not new_rs.is_empty() and int(new_rs.replicas) == replicas and int(new_rs.get("desired", -1)) == replicas and _available(w, new_rs) == replicas:
		for rs: Dictionary in olds:
			if int(rs.replicas) > 0:
				_scale(rs, 0, d)
		return
	var total := 0
	for rs: Dictionary in active:
		total += int(rs.replicas)
	var allowed := replicas + max_surge(replicas) if replicas > 0 else 0
	var to_add := allowed - total
	if to_add > 0:
		# Biggest first, the newer of two the same size.
		active.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
			return int(a.replicas) > int(b.replicas) if int(a.replicas) != int(b.replicas) else int(a.created) > int(b.created))
	elif to_add < 0:
		active.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
			return int(a.replicas) > int(b.replicas) if int(a.replicas) != int(b.replicas) else int(a.created) < int(b.created))
	var added := 0
	var sizes := {}
	for rs: Dictionary in active:
		if to_add != 0:
			var share := _proportion(rs, replicas, to_add, added)
			sizes[rs.name] = int(rs.replicas) + share
			added += share
		else:
			sizes[rs.name] = int(rs.replicas)
	for i in active.size():
		var rs: Dictionary = active[i]
		if i == 0 and to_add != 0:
			sizes[rs.name] = maxi(0, int(sizes[rs.name]) + to_add - added)
		_scale(rs, int(sizes[rs.name]), d)


static func _proportion(rs: Dictionary, replicas: int, to_add: int, added: int) -> int:
	if int(rs.replicas) == 0 or to_add == 0 or to_add == added:
		return 0
	var fraction := 0
	if replicas == 0:
		fraction = -int(rs.replicas)
	else:
		var max_now := replicas + max_surge(replicas)
		var max_before := int(rs.get("max", 0))
		if max_before == 0:
			max_before = int(rs.replicas)
		fraction = roundi(float(int(rs.replicas) * max_now) / float(max_before)) - int(rs.replicas)
	var allowed := to_add - added
	return mini(fraction, allowed) if to_add > 0 else maxi(fraction, allowed)


## Each ReplicaSet makes or removes pods until it has as many as it says.
static func _sync_replicasets(w: Dictionary) -> void:
	for rs: Dictionary in w.rs:
		var mine: Array = (w.pods as Array).filter(func(p: Dictionary) -> bool: return str(p.rs) == str(rs.name))
		var want := int(rs.replicas)
		if mine.size() < want:
			for i in want - mine.size():
				var name := "%s-%s" % [rs.name, _letters("pod %d" % _seq(w), 5)]
				_make_pod(w, name, str(rs.owner), str(rs.name), rs.template)
		elif mine.size() > want:
			# The ones that matter least go first: not on a deck, then not
			# started, then not ready; the newest of those.
			mine.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
				var ra := _rank(a)
				var rb := _rank(b)
				return ra < rb if ra != rb else int(a.created) > int(b.created))
			for i in mine.size() - want:
				(w.pods as Array).erase(mine[i])


static func _rank(p: Dictionary) -> int:
	if str(p.node) == "":
		return 0
	if str(p.status) != "Running":
		return 1
	if not bool(p.ready):
		return 2
	return 3


## Every pod not yet on a deck goes to one with room, and the labels its
## nodeSelector asks for. If no deck will do, it waits: Pending.
static func _schedule(w: Dictionary) -> void:
	for p: Dictionary in w.pods:
		if str(p.node) != "":
			continue
		var best: Dictionary = {}
		var best_load := 0
		for n: Dictionary in w.nodes:
			if bool(n.unschedulable):
				continue
			var fits := true
			for k: String in p.template.nodeSelector:
				fits = fits and str((n.labels as Dictionary).get(k, "")) == str(p.template.nodeSelector[k])
			var used := 0
			var load := 0
			for q: Dictionary in w.pods:
				if str(q.node) == str(n.name):
					used += int(q.template.cpu)
					load += 1
			fits = fits and used + int(p.template.cpu) <= DECK_CPU
			if fits and (best.is_empty() or load < best_load):
				best = n
				best_load = load
		if not best.is_empty():
			p.node = str(best.name)
			p.status = "waiting"


## Each deck's kubelet: a pod on a deck pulls its image and starts, if it
## can, reading its settings as it does; and it's ready when it answers the
## doctor's knock.
static func _kubelets(w: Dictionary) -> void:
	for p: Dictionary in w.pods:
		if str(p.node) == "":
			p.status = "Pending"
			p.ready = false
			continue
		if str(p.status) == "Running":
			continue
		var t: Dictionary = p.template
		var image: Dictionary = (w.images as Dictionary).get(str(t.image), {})
		if image.is_empty():
			p.status = "ImagePullBackOff"
			p.ready = false
			continue
		var env := {}
		var missing := false
		for ref: Array in t.env:
			var o := object(w, str(ref[0]), str(ref[1]))
			if o.is_empty():
				missing = true
				break
			var values := _values(o)
			for k: String in values:
				env[k] = values[k]
		if missing:
			p.status = "CreateContainerConfigError"
			p.ready = false
			continue
		p.status = "Running"
		p.env = env
		var serves: Variant = image.get("serves")
		if serves != null and str(serves).begins_with("$"):
			serves = str(env.get(str(serves).substr(1), ""))
		p.body = serves
		var port := int(t.probe)
		p.ready = port == 0 or (serves != null and port == SERVING_PORT)


## A ConfigMap's or a Secret's settings, as a pod reads them.
static func _values(o: Dictionary) -> Dictionary:
	var s: Dictionary = o.slots
	var out := {}
	if str(o.kind) == "Secret":
		for k: String in s.get("data", {}):
			out[k] = Marshalls.base64_to_utf8(str(s.data[k]))
		for k: String in s.get("stringData", {}):
			out[k] = str(s.stringData[k])
	else:
		for k: String in s.get("data", {}):
			out[k] = str(s.data[k])
	return out


# --- Other commands ---------------------------------------------------------------------

## The ops a scene's setup (or a lesson card) runs: {"apply": [docs]},
## {"delete": owner} (one of its pods), {"storm": deck} (the deck closed,
## and every Deployment's pod on it sent off), {"run": "kubectl ..."}.
## Returns [command, result] for the console.
static func op(w: Dictionary, step: Variant) -> Array:
	if step is String:
		return [str(step), run(w, str(step))]
	var o: Dictionary = step
	if o.has("apply"):
		var docs: Array = []
		for spec: Dictionary in o.apply:
			docs.append(doc(spec.kind, spec.chips))
		return ["kubectl apply -f %s" % FILE, apply(w, docs)]
	if o.has("delete"):
		var mine := pods_of(w, str(o.delete))
		mine.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return str(a.name) < str(b.name))
		var target: Dictionary = mine[0]
		(w.pods as Array).erase(target)
		if str(target.owner) == "":
			(w.objects as Dictionary).erase("Pod/%s" % target.name)
		settle(w)
		return ["kubectl delete pod %s" % target.name, {"lines": [["out", "pod \"%s\" deleted from %s namespace" % [target.name, NAMESPACE]]], "code": 0}]
	if o.has("storm"):
		for n: Dictionary in w.nodes:
			if str((n.labels as Dictionary).get("deck", "")) == str(o.storm):
				n.unschedulable = true
				for p: Dictionary in (w.pods as Array).duplicate():
					if str(p.node) == str(n.name) and str(p.owner) != "":
						(w.pods as Array).erase(p)
		settle(w)
		return ["", {"lines": [], "code": 0}]
	if o.has("run"):
		return [str(o.run), run(w, str(o.run))]
	return ["", {"lines": [], "code": 0}]


## One of the commands a scene watches with, or a setup runs.
static func run(w: Dictionary, line: String) -> Dictionary:
	var words := line.split(" ", false)
	if words.size() >= 3 and words[1] == "get":
		match words[2]:
			"pods":
				return _get_pods(w)
			"deployments":
				return _get_deployments(w)
			"replicasets":
				return _get_replicasets(w)
			"secret":
				return _get_secret(w, words[3], line.get_slice("{.data.", 1).trim_suffix("}"))
	if words.size() >= 6 and words[1] == "exec":
		return _exec(w, words[2], Array(words.slice(4)))
	return {"lines": [["err", "(unmodelled: %s)" % line]], "code": 1, "unmodelled": line}


## A table as kubectl prints it: each column as wide as its widest cell and
## three spaces, the last one as it is.
static func table(rows: Array) -> Array:
	var widths: Array = []
	for row: Array in rows:
		for i in row.size():
			if widths.size() <= i:
				widths.append(0)
			widths[i] = maxi(int(widths[i]), str(row[i]).length())
	var out: Array = []
	for row: Array in rows:
		var text := ""
		for i in row.size():
			text += str(row[i]) if i == row.size() - 1 else str(row[i]).rpad(int(widths[i]) + 3)
		out.append(["out", text])
	return out


static func _none() -> Dictionary:
	return {"lines": [["err", "No resources found in %s namespace." % NAMESPACE]], "code": 0}


static func _get_pods(w: Dictionary) -> Dictionary:
	var pods: Array = (w.pods as Array).duplicate()
	if pods.is_empty():
		return _none()
	pods.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return str(a.name) < str(b.name))
	var rows: Array = [["NAME", "READY", "STATUS"]]
	for p: Dictionary in pods:
		rows.append([p.name, "%d/1" % (1 if bool(p.ready) else 0), p.status])
	return {"lines": table(rows), "code": 0}


static func _get_deployments(w: Dictionary) -> Dictionary:
	var all := objects_of(w, "Deployment")
	if all.is_empty():
		return _none()
	var rows: Array = [["NAME", "READY", "UP-TO-DATE", "AVAILABLE"]]
	for d: Dictionary in all:
		var hash := template_hash(_template(d.slots))
		var ready := 0
		var updated := 0
		for p: Dictionary in pods_of(w, str(d.name)):
			if bool(p.ready):
				ready += 1
			if str(p.rs).ends_with("-" + hash):
				updated += 1
		rows.append([d.name, "%d/%d" % [ready, int(d.replicas)], str(updated), str(ready)])
	return {"lines": table(rows), "code": 0}


static func _get_replicasets(w: Dictionary) -> Dictionary:
	var all: Array = (w.rs as Array).duplicate()
	if all.is_empty():
		return _none()
	all.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return str(a.name) < str(b.name))
	var rows: Array = [["NAME", "DESIRED", "CURRENT", "READY"]]
	for rs: Dictionary in all:
		var current := 0
		for p: Dictionary in w.pods:
			if str(p.rs) == str(rs.name):
				current += 1
		rows.append([rs.name, str(rs.replicas), str(current), str(_available(w, rs))])
	return {"lines": table(rows), "code": 0}


static func _get_secret(w: Dictionary, name: String, key: String) -> Dictionary:
	var o := object(w, "Secret", name)
	if o.is_empty():
		return {"lines": [["err", "Error from server (NotFound): secrets \"%s\" not found" % name]], "code": 1}
	var s: Dictionary = o.slots
	var value := ""
	if (s.get("stringData", {}) as Dictionary).has(key):
		value = Marshalls.utf8_to_base64(str(s.stringData[key]))
	elif (s.get("data", {}) as Dictionary).has(key):
		value = str(s.data[key])
	return {"lines": [["out", value]] if value != "" else [], "code": 0}


## kubectl exec: wget from a pod to a Service, or printenv in a pod.
static func _exec(w: Dictionary, target: String, argv: Array) -> Dictionary:
	var pod: Dictionary = {}
	if target.begins_with("deploy/"):
		var mine := pods_of(w, target.substr(7))
		mine.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return _rank(a) > _rank(b))
		if not mine.is_empty():
			pod = mine[0]
	else:
		for p: Dictionary in w.pods:
			if str(p.name) == target:
				pod = p
	if pod.is_empty():
		return {"lines": [["err", "(unmodelled: no pod %s)" % target]], "code": 1, "unmodelled": "exec into nothing"}
	if str(pod.status) != "Running":
		return {"lines": [["err", "error: unable to upgrade connection: container not found (\"%s\")" % pod.template.container]], "code": 1, "why": "notrunning"}
	var failed := func(message: String) -> Dictionary:
		var lines: Array = []
		if message != "":
			lines.append(["err", message])
		lines.append(["err", "command terminated with exit code 1"])
		return {"lines": lines, "code": 1}
	if str(argv[0]) == "printenv":
		var key := str(argv[1])
		if not (pod.env as Dictionary).has(key):
			return failed.call("")
		return {"lines": [["out", str(pod.env[key])]], "code": 0}
	if str(argv[0]) == "wget":
		var name := str(argv[argv.size() - 1])
		var svc := object(w, "Service", name)
		if svc.is_empty():
			return failed.call("wget: bad address '%s'" % name)
		var body: Variant = serves(w, name)
		if body == null:
			return failed.call("wget: can't connect to remote host (%s): Connection refused" % svc.ip)
		if body is Array:
			return {"lines": [["err", "(unmodelled: the band disagree)"]], "code": 1, "unmodelled": "endpoints that answer differently"}
		return {"lines": [["out", str(body)]], "code": 0}
	return {"lines": [["err", "(unmodelled)"]], "code": 1, "unmodelled": "exec"}


## What a Service answers with: the body every pod behind it serves, null if
## nobody answers, or every different answer if they disagree.
static func serves(w: Dictionary, name: String) -> Variant:
	var svc := object(w, "Service", name)
	if svc.is_empty():
		return null
	var s: Dictionary = svc.slots
	var selector: Variant = s.get("selector")
	if int(s.get("targetPort", 80)) != SERVING_PORT or not selector is Dictionary:
		return null
	var bodies: Array = []
	for p: Dictionary in endpoints(w, name):
		if p.body != null and not bodies.has(str(p.body)):
			bodies.append(str(p.body))
	if bodies.is_empty():
		return null
	return bodies[0] if bodies.size() == 1 else bodies


## The pods behind a Service: matching its selector, running and ready.
static func endpoints(w: Dictionary, name: String) -> Array:
	var svc := object(w, "Service", name)
	if svc.is_empty() or not (svc.slots as Dictionary).get("selector") is Dictionary:
		return []
	return (w.pods as Array).filter(func(p: Dictionary) -> bool:
		return str(p.status) == "Running" and bool(p.ready) and _matches(svc.slots.selector, p.labels))

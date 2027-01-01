"""Buffer's cast for 16:9: a sheet of four poses each (transparent), and wide scenes with several of them, drawn from
art/cast/ and the places. A first draft, made on 1 January 2027 to try the Gemini API. Run from the repo root; name what
to make (buffer, vlad, wide_graveyard...). PNGs land in content/videos/blood/wide/out/ (git-ignored)."""
import sys,io,json,base64,time,urllib.request
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
R=Path(__file__).resolve().parents[4]; O=R/"content/videos/blood/wide/out"; O.mkdir(parents=True,exist_ok=True)
sys.path.insert(0,str(R/"games/dunder-quest/tools"))
import google_image as g
from PIL import Image
B=R/"content/videos/blood"; C=json.loads((B/"cast.json").read_text())
def png(p):
    b=io.BytesIO(); Image.open(p).convert("RGB").save(b,"PNG"); return b.getvalue()
SHEET=(C["look"]+"A character pose sheet on a fully transparent background: EXACTLY the character in the attached picture, same face, hair, clothes, colours, proportions "
 "and drawing style, drawn four times side by side, each from the thighs up, evenly spaced with wide clear gaps, nothing overlapping or cut off at the sides, no ground, no shadow, no frames, no labels. A grown adult. ")
P={"buffer":"1: arms folded, dry and unimpressed, one eyebrow up. 2: mid-sentence, explaining something with one open hand, the stake in the other. 3: lunging, stake raised, fierce. 4: looking off to one side, soft and wistful, caught out missing her ex.",
"vlad":"1: brooding, chin down, looking up through the falling lock of hair, rose in hand. 2: one hand on his heart, pleading, wounded. 3: recoiling in alarm behind his raised coat sleeve. 4: a slow, smug, charming half smile, fangs just showing.",
"files":"1: peering over her glasses, one eyebrow raised, book under her arm. 2: the book open in one hand, pointing into it, explaining. 3: pinching the bridge of her nose, eyes shut, out of patience. 4: laughing, head tipped back.",
"kevin":"1: finger guns and a hopeful wink. 2: crestfallen, shoulders dropped. 3: sneaking on tiptoe, finger to his lips, shifty. 4: arms thrown wide, thrilled with himself.",
"ferrous":"1: writing on his clipboard, absorbed. 2: holding out a blank form and a pen, kind and patient. 3: stake drawn, coat flying, heroic. 4: clipboard hugged to his chest, moved, almost tearful."}
def sheet(w):
    t=time.time(); im=g.request_image(SHEET+"The poses, left to right: "+P[w],"16:9",True,reference=png(B/f"art/cast/{w}.webp")); im.save(O/f"{w}_poses.png"); return f"{w} {im.size} {time.time()-t:.0f}s"
W=(C["frame"].replace("vertical 9:16","widescreen 16:9").split("Faces sit between")[0]+"Recompose the location for a wide frame. Everyone's whole head is in the picture. SHOT: ")
SC={"wide_graveyard":(["buffer","vlad","files","kevin","ferrous"],"graveyard","the whole cast in the misty graveyard under the moon, a series poster without words: Buffer front and centre, stake in hand; Vlad brooding just behind her shoulder with his rose; Ms. Files to the left with her book, eyebrow raised; Ferrous to the right, tall, clipboard to his chest; Kevin climbing out of the open grave at the far right, doing finger guns. Each of the five appears once."),
"wide_library":(["buffer","files","vlad"],"library","a three-hander at night in the library: Ms. Files at a desk by a green lamp, pointing at a page in her open book and telling Buffer the truth; Buffer leaning on the desk, arms folded, pretending not to care; far behind them, outside the big round window, Vlad hovers in the dark, peering in longingly with his rose. Each of them appears once.")}
def scene(n):
    who,place,shot=SC[n]; t=time.time()
    parts=[{"text":W+shot}]+[{"inlineData":{"mimeType":"image/png","data":base64.b64encode(png(p)).decode()}} for p in [*(B/f"art/cast/{w}.webp" for w in who),B/f"art/{place}.jpg"]]
    b={"contents":[{"parts":parts}],"generationConfig":{"responseModalities":["IMAGE"],"imageConfig":{"aspectRatio":"16:9","imageSize":"2K"}}}
    d=json.loads(urllib.request.urlopen(urllib.request.Request(g.URL,json.dumps(b).encode(),{"Content-Type":"application/json",**({"x-goog-api-key":g.api_key()} if g.api_key() else {})}),timeout=110).read())
    x=next(p["inlineData"] for p in d["candidates"][0]["content"]["parts"] if "inlineData" in p and not p.get("thought"))
    im=Image.open(io.BytesIO(base64.b64decode(x["data"]))).convert("RGB"); im.save(O/f"{n}.png"); return f"{n} {im.size} {time.time()-t:.0f}s"
names=sys.argv[1:] or sys.exit(__doc__)
def go(n):
    try: return scene(n) if n in SC else sheet(n)
    except Exception as e: return f"{n} FAILED {str(e)[:300]}"
with ThreadPoolExecutor(7) as ex:
    for r in ex.map(go,names): print(r,flush=True)

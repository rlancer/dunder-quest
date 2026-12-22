"""Episode 5's dining room with the bell off its cushion (Senhor Duarte is holding it): episode 2's dining room, with the
window painted over the bell and the cushion's red carried across.

  python3 content/videos/ai/tools/bare.py"""
from pathlib import Path
from PIL import Image

AI = Path(__file__).resolve().parents[1]
im = Image.open(AI / "ai-agent-loop/art/dining.png").convert("RGB")
X, Y = 470, 180  # the corner these numbers are counted from
im.paste(im.crop((X + 36, Y + 4, X + 78, Y + 31)), (X + 36, Y + 31))
for x in range(36, 78):  # the cushion's top, from the clear strip on its left
    im.paste(im.crop((X + 30 + x % 5, Y + 58, X + 31 + x % 5, Y + 63)), (X + x, Y + 58))
im.save(AI / "ai-evals-safety/art/dining_bare.png", optimize=True)

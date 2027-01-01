"""Ask Google's Gemini API for an image.

Every script that generates art comes through here: generate_scenery.py (and
with it each game's tools/scenery.py), generate_assets.py and the video
lessons' pixel.py. Blood's film.ts makes the same request in TypeScript.

In a cloud session on the dunder-quest environment the proxy adds the key, so
none is needed here. Anywhere else, put GEMINI_API_KEY in the repo's .env.
"""

from __future__ import annotations

import base64
import io
import json
import os
import urllib.error
import urllib.request
from pathlib import Path

from PIL import Image

MODEL = "gemini-nano-banana-3"
URL = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent"
ENV = Path(__file__).resolve().parents[3] / ".env"


def api_key() -> str:
    """GEMINI_API_KEY from the environment or .env, or "" to leave it to the cloud session's proxy."""
    if os.environ.get("GEMINI_API_KEY"):
        return os.environ["GEMINI_API_KEY"]
    if ENV.exists():
        for line in ENV.read_text(encoding="utf-8").splitlines():
            name, _, value = line.partition("=")
            if name.strip() == "GEMINI_API_KEY":
                return value.strip().strip("\"'")
    return ""


def request_image(prompt: str, aspect: str, transparent: bool, size: str = "2K", reference: bytes | None = None) -> Image.Image:
    """One picture, as RGBA. `reference` is a PNG to draw from, such as a character's earlier poses."""
    parts: list[dict] = [{"text": prompt}]
    if reference:
        parts.append({"inlineData": {"mimeType": "image/png", "data": base64.b64encode(reference).decode()}})
    body = {
        "contents": [{"parts": parts}],
        "generationConfig": {
            "responseModalities": ["IMAGE"],
            "imageConfig": {"aspectRatio": aspect, "imageSize": size, "background": "transparent" if transparent else "opaque"},
        },
    }
    key = api_key()
    headers = {"Content-Type": "application/json"}
    if key:
        headers["x-goog-api-key"] = key
    req = urllib.request.Request(URL, data=json.dumps(body).encode("utf-8"), headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=400) as response:
            payload = json.loads(response.read())
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", "replace")[:600]
        if key:
            detail = detail.replace(key, "[REDACTED]")
        elif exc.code in (401, 403):
            detail += " (no GEMINI_API_KEY in the environment or .env, and no proxy added one)"
        raise RuntimeError(f"HTTP {exc.code} {detail}") from exc
    candidate = (payload.get("candidates") or [{}])[0]
    for part in candidate.get("content", {}).get("parts", []):
        if "inlineData" in part and not part.get("thought"):
            image = Image.open(io.BytesIO(base64.b64decode(part["inlineData"]["data"])))
            image.load()
            return image.convert("RGBA")
    why = candidate.get("finishReason") or payload.get("promptFeedback") or "no reason given"
    raise RuntimeError(f"no image came back: {why}")

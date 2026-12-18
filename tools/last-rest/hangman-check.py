"""Check the exported Aseprite and game assets. Requires Pillow."""

import hashlib
import json
from pathlib import Path
from struct import unpack

from PIL import Image


root = Path(__file__).resolve().parents[2]
art = root / "public/six-feet-under/lab/art"
data = json.loads((art / "hangman.js").read_text().split("=", 1)[1].strip(" \n;"))
assert data["cell"] == 400 and data["columns"] == 5
assert data["pivot"] == [200, 310] and data["height"] == 215
assert len(data["glow"]) == len(data["blade"]) == 20
assert [i for phase in ("idle", "walk", "wind", "strike") for i in data[phase]] == list(range(20))
source = root / "assets/source/last-rest/hangman.aseprite"
with source.open("rb") as doc:
    assert unpack("<4x4H", doc.read(12)) == (0xA5E0, 20, 400, 400)

atlas = Image.open(art / "hangman.png").convert("RGBA")
assert atlas.size == (2000, 1600)
poses = set()
for i in range(20):
    x, y = i % 5 * 400, i // 5 * 400
    image = atlas.crop((x, y, x + 400, y + 400))
    mask = image.getchannel("A")
    poses.add(hashlib.sha256(mask.tobytes()).digest())
    left, top, right, bottom = mask.getbbox()
    assert min(left, top, 400 - right, 400 - bottom) > 0, (i, "clipped pose")
    assert 300 <= bottom <= 360 and bottom - top >= 190, (i, "unanchored pose")
    u, v = data["blade"][i]
    assert mask.crop((u - 6, v - 6, u + 7, v + 7)).getbbox(), (i, "blade")
    u, v = data["glow"][i]
    patch = image.crop((u - 15, v - 15, u + 16, v + 16))
    assert patch.getchannel("G").getextrema()[1] >= 165, (i, "unlit knot")
    # Preserve the dark space inside the rope after compositing in indexed color.
    if i in data["idle"]:
        assert image.getpixel((u, v + 29))[0] < 180, (i, "filled loop")
assert len(poses) == 20
print("Hangman passed, 20 distinct poses with visible noose and axe anchors")

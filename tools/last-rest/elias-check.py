"""Verify the production sprites, pivots and clip layout. Requires Pillow."""

import hashlib
import json
from pathlib import Path

from PIL import Image


root = Path(__file__).resolve().parents[2]
art = root / "public/six-feet-under/lab/art"
meta = json.loads((art / "elias.js").read_text().split("=", 1)[1].strip(" \n;"))
assert meta["cell"] == 224 and meta["cols"] == 16
assert (meta["x"], meta["y"]) == (112, 176)
path = root / "assets/source/last-rest/elias.aseprite"
with path.open("rb") as source:
    header = source.read(12)
    assert header[4:6] == b"\xe0\xa5" and int.from_bytes(header[6:8], "little") == 160
    assert header[8:12] == b"\xe0\0\xe0\0"
atlas = Image.open(art / "elias.png").convert("RGBA")
assert atlas.size == (16 * 224, 10 * 224)
assert len(meta["frames"]) == 160
heights = []
poses = set()
for direction in range(8):
    start = 20 * direction
    idle, kick, settle = [meta["frames"][start + k]["muzzle"][1] for k in (0, 8, 9)]
    assert kick < settle < idle, (direction, "recoil")
    for frame in range(20):
        slot = start + frame
        x, y = slot % 16 * 224, slot // 16 * 224
        image = atlas.crop((x, y, x + 224, y + 224))
        alpha = image.getchannel("A")
        left, top, right, bottom = alpha.getbbox()
        assert left and top and right < 224 and bottom < 224, (slot, "cropped")
        assert 110 < bottom - top < 203 and 172 <= bottom <= 209, (slot, top, bottom)
        assert alpha.histogram()[255] > 1300, (slot, "too few opaque pixels")
        heights.append(bottom - top)
        for point in ("head", "muzzle", "flame"):
            u, v = meta["frames"][slot][point]
            assert 0 <= u < 224 and 0 <= v < 224, (slot, point)
            assert alpha.crop((u - 5, v - 5, u + 6, v + 6)).getbbox(), (slot, point)
        poses.add(hashlib.sha256(alpha.tobytes()).digest())
assert len(poses) == 160, "repeated poses"
portrait = Image.open(art / "elias-portrait.png").convert("RGBA")
assert portrait.size == (256, 256)
assert portrait.getchannel("A").getextrema() == (0, 255)
print(f"Elias Bell passed, 160 distinct poses, heights {min(heights)} to {max(heights)} px")

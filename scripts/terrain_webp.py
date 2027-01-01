"""Encode the existing terrain raster as lossless WebP, retaining every RGBA pixel."""
from pathlib import Path
from PIL import Image, __version__

root = Path(__file__).resolve().parent.parent
source = root / "public/relief.png"
output = root / "public/relief.webp"
with Image.open(source) as image:
    image.save(output, format="WEBP", lossless=True, method=6, exact=True)
    with Image.open(output) as decoded:
        if decoded.convert("RGBA").tobytes() != image.convert("RGBA").tobytes():
            raise ValueError("Terrain conversion changed pixels")
print(f"Pillow {__version__}. Identical RGBA pixels. {source.stat().st_size} to {output.stat().st_size} bytes.")

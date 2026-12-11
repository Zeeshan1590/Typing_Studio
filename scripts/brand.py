"""Reproduce the local PNG and multi-resolution Windows icon from the supplied reference."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance

root = Path(__file__).resolve().parents[1]
with Image.open(root / "images" / "animation.png") as source:
    image = source.convert("RGB").crop((210, 45, 580, 415)).resize((512, 512), Image.Resampling.LANCZOS)
image = ImageEnhance.Contrast(image).enhance(1.10).convert("RGBA")
mask = Image.new("L", image.size)
ImageDraw.Draw(mask).rounded_rectangle((2, 2, 509, 509), radius=94, fill=255)
image.putalpha(mask)
dest = root / "assets" / "brand"
dest.mkdir(parents=True, exist_ok=True)
image.save(dest / "studio.png", optimize=True)
image.save(dest / "studio.ico", sizes=[(n, n) for n in [16, 24, 32, 48, 64, 128, 256]])

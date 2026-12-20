from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "icons"
OUT.mkdir(parents=True, exist_ok=True)


def make_icon(size: int) -> None:
    image = Image.new("RGB", (size, size), "#0f3d3e")
    draw = ImageDraw.Draw(image)
    margin = int(size * 0.12)
    draw.rounded_rectangle(
        (margin, margin, size - margin, size - margin),
        radius=int(size * 0.16),
        fill="#d7c4a3",
    )
    text = "SAB"
    font_size = int(size * 0.28)
    try:
        font = ImageFont.truetype("arial.ttf", font_size)
    except OSError:
        font = ImageFont.load_default()
    bbox = draw.textbbox((0, 0), text, font=font)
    x = (size - (bbox[2] - bbox[0])) / 2
    y = (size - (bbox[3] - bbox[1])) / 2 - size * 0.03
    draw.text((x, y), text, fill="#0f3d3e", font=font)
    image.save(OUT / f"icon-{size}.png")


make_icon(192)
make_icon(512)
print("icons ready")

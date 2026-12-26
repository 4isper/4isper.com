#!/usr/bin/env python3
"""Generate per-app social preview images (1200x630) into assets/og/<id>.png."""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
APPS = json.loads((ROOT / 'tools/apps.json').read_text(encoding='utf-8'))

BOLD = '/System/Library/Fonts/Supplemental/Arial Bold.ttf'
REG = '/System/Library/Fonts/Supplemental/Arial.ttf'
MONO = '/System/Library/Fonts/Menlo.ttc'

BG = (10, 11, 13)
TEXT = (236, 238, 241)
MUTED = (143, 151, 163)
ACCENT = (139, 213, 196)
SURF = (18, 20, 24)
LINE = (36, 40, 48)

W, H = 1200, 630


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)


def wrap(draw: ImageDraw.ImageDraw, text: str, fnt, max_width: int) -> list:
    lines, line = [], ''
    for word in text.split():
        probe = f'{line} {word}'.strip()
        if draw.textlength(probe, font=fnt) <= max_width:
            line = probe
        else:
            lines.append(line)
            line = word
    if line:
        lines.append(line)
    return lines


def render(app: dict, lang: str) -> None:
    data = app[lang]
    img = Image.new('RGB', (W, H), BG)
    draw = ImageDraw.Draw(img)

    draw.text((80, 68), '4isper.com', font=font(MONO, 22), fill=MUTED)
    draw.rectangle((80, 122, 132, 128), fill=ACCENT)

    f_name = font(BOLD, 84)
    name_lines = wrap(draw, data['name'], f_name, 780)
    y = 160
    for line in name_lines:
        draw.text((76, y), line, font=f_name, fill=TEXT)
        y += 96

    f_tag = font(REG, 30)
    y += 14
    for line in wrap(draw, data['tagline'], f_tag, 780)[:3]:
        draw.text((80, y), line, font=f_tag, fill=MUTED)
        y += 42

    footer = 'Бесплатно · APKPure · RuStore' if lang == 'ru' else 'Free · APKPure · RuStore'
    draw.text((80, 548), footer, font=font(MONO, 22), fill=MUTED)

    icon_path = ROOT / 'assets/icons' / app['icon']
    size = 176
    icon = Image.open(icon_path).convert('RGB').resize((size, size), Image.LANCZOS)
    mask = Image.new('L', (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size - 1, size - 1), radius=38, fill=255)
    tile = Image.new('RGB', (size, size), SURF)
    td = ImageDraw.Draw(tile)
    td.rounded_rectangle((0, 0, size - 1, size - 1), radius=38, outline=LINE, width=2)
    tile.paste(icon, (0, 0), mask)
    img.paste(tile, (944, 228))

    out = ROOT / 'assets/og' / f"{app['id']}.png"
    img.save(out, 'PNG', optimize=True)
    print(out.relative_to(ROOT), out.stat().st_size)


def main() -> None:
    out_dir = ROOT / 'assets/og'
    if not out_dir.exists():
        out_dir.mkdir(parents=True)
    for app in APPS:
        render(app, 'en')


if __name__ == '__main__':
    main()

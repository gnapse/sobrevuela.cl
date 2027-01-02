"""Shared terrain tiles for local flights in the Andes."""

import json
from pathlib import Path
import subprocess

from PIL import Image, ImageEnhance, ImageFilter
import rasterio
from rasterio.windows import from_bounds

from andes import relief


raw = Path('data/rios')
raw.mkdir(exist_ok=True, parents=True)


def download(url, name):
    f = raw / name
    if not f.exists():
        tmp = f.with_suffix('.part')
        subprocess.run(['curl', '-fsSL', '--retry', '3', url, '-o', tmp], check=True)
        tmp.rename(f)


def surface(page, left, top, info, prepare=None):
    out = Path(page) / 'data/web'
    out.mkdir(exist_ok=True, parents=True)
    (out / 'valle.json').write_text(json.dumps(info, separators=(',', ':')))
    h = relief(left, top, 40, 2201, 1401)
    if prepare:
        prepare(h, info, left, top)
    for step, suffix in [(1, ''), (2, '-lite')]:
        h[::step, ::step].round().astype('<u2').tofile(out / f'height{suffix}.bin')
    for j in range(7):
        for i in range(11):
            x, y = left + i * 8000, top - j * 8000
            tile = ('C' if i < 8 else 'D') + ('D' if y > 6300000 else 'C')
            with rasterio.open(raw / (tile + '.tif')) as src:
                window = from_bounds(x, y - 8000, x + 8000, y, src.transform)
                a = src.read(window=window)
            assert a.shape == (3, 800, 800) and (a.max(axis=0) == 0).mean() < 0.005, (tile, i, j, a.shape)
            im = Image.fromarray(a.transpose(1, 2, 0))
            im = ImageEnhance.Color(im).enhance(1.18).filter(ImageFilter.UnsharpMask(1.2, 65, 3))
            if i >= 8:
                im = im.resize((400, 400), Image.Resampling.LANCZOS)
            im.save(out / f'{i}-{j}.webp', quality=88)
            im.resize((im.width // 2, im.height // 2), Image.Resampling.LANCZOS).save(
                out / f'{i}-{j}-lite.webp', quality=84
            )
    sizes(out)
    print(page, h.min(), h.max(), flush=True)

def sizes(out):
    files={p.name:p.stat().st_size for p in sorted(out.iterdir()) if p.is_file() and not p.name.startswith('.') and p.name!='index.json'}
    (out/'index.json').write_text(json.dumps(files,separators=(',',':')))

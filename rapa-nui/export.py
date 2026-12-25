"""Writes data/web: heights, images as AVIF, objects."""

import json, sys, subprocess, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from grid import *
from sites import PATCH
import pack

Image.MAX_IMAGE_PIXELS = None
LX, LY, LW, LH = 640, 704, 9216, 6784  # the part of land.png that holds the island, in pixels of 2.5 m


def avif(n, im, q):
    im.save(WEB / (n + '.avif'), quality=q, speed=4, subsampling='4:2:0')
    print(n, im.size, round((WEB / (n + '.avif')).stat().st_size / 1e6, 2), 'MB', flush=True)


def main():
    z = np.load(WORK / 'z10.npy').clip(-14)
    head = dict(
        rows=z.shape[0],
        cols=z.shape[1],
        step=10,
        x0=X0 - C[0],
        z0=-(Y1 - C[1]),
        land=[X0 - C[0] + LX * 2.5, -(Y1 - C[1]) + LY * 2.5, LW * 2.5, LH * 2.5],
        sea=[X0 - C[0], -(Y1 - C[1]), X1 - X0, Y1 - Y0],
        patch={},
    )
    p = [pack.grid(z, 0.1)]
    for k, (x, y, w, h, st, _) in PATCH.items():
        a = np.load(WORK / f'p_{k}.npy')
        head['patch'][k] = dict(x=x, z=-(y + h), w=w, h=h, step=st, rows=a.shape[0], cols=a.shape[1])
        p.append(pack.grid(a, 0.05))
    pack.write('terrain.bin', head, p)
    with ThreadPoolExecutor(8) as e:
        j = [
            e.submit(avif, 'land', Image.open(WORK / 'land.png').convert('RGB').crop((LX, LY, LX + LW, LY + LH)), 86),
            e.submit(avif, 'sea', Image.open(WORK / 'sea.png').convert('RGB'), 92),
        ]
        s = Image.open(WORK / 'surf.png').resize(Image.open(WORK / 'coast.png').size, Image.BICUBIC)
        c = Image.open(WORK / 'coast.png')
        j.append(e.submit(avif, 'shore', Image.merge('RGB', (c, c, c)), 94))
        j.append(e.submit(avif, 'surf', Image.merge('RGB', (s, s, s)), 88))
        j.append(e.submit(avif, 'town', Image.open(WORK / 'town.png'), 74))
        for k in PATCH:
            j.append(e.submit(avif, 'p_' + k, Image.open(WORK / f'p_{k}.png').convert('RGB'), 84))
        for i in j:
            i.result()
    phones()


def phones():
    """Smaller copies for phones, which have less graphics memory: ground and coast at half size. The town too. Patches and sea stay the same."""
    with ThreadPoolExecutor(8) as e:
        c = Image.open(WORK / 'coast.png')
        w, h = c.width // 2, c.height // 2
        j = [
            e.submit(
                avif,
                'land-m',
                Image.open(WORK / 'land.png')
                .convert('RGB')
                .crop((LX, LY, LX + LW, LY + LH))
                .resize((LW // 2, LH // 2), Image.LANCZOS),
                86,
            )
        ]
        c = c.resize((w, h), Image.LANCZOS)
        s = Image.open(WORK / 'surf.png').resize((w, h), Image.BICUBIC)
        j += [
            e.submit(avif, 'shore-m', Image.merge('RGB', (c, c, c)), 94),
            e.submit(avif, 'surf-m', Image.merge('RGB', (s, s, s)), 88),
        ]
        t = Image.open(WORK / 'town.png')
        j.append(e.submit(avif, 'town-m', t.resize((t.width // 2, t.height // 2), Image.LANCZOS), 74))
        for i in j:
            i.result()
    pack.manifest()


if __name__ == '__main__':
    main()

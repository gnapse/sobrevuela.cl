"""Outlines of lakes and glaciers on the 10 m grid."""

import json, numpy as np
from PIL import Image, ImageDraw
from grid import *
from stack import BOX

# Where the Grey glacier has gone since the heights were measured, the lake: read in the satellite image. x, y in metres
RETREAT = [(-14230, 680), (-13620, 1230), (-13180, 420), (-13020, 60), (-13280, -220), (-13620, -200), (-13900, 180)]
GREY = 42  # metres above the sea


def join(ways):
    """Ways that touch at their ends become one line."""
    left, out = [list(w) for w in ways], []
    while left:
        c = left.pop(0)
        grew = True
        while grew:
            grew = False
            for i, w in enumerate(left):
                if w[0] == c[-1]:
                    c += w[1:]
                elif w[-1] == c[-1]:
                    c += w[-2::-1]
                elif w[-1] == c[0]:
                    c = w[:-1] + c
                elif w[0] == c[0]:
                    c = w[:0:-1] + c
                else:
                    continue
                left.pop(i)
                grew = True
                break
        out.append(c)
    return out


def shapes(kind):
    """Lakes ('water') or glaciers ('glacier') of the map, on the 10 m grid."""
    im = Image.new('1', ((BOX[2] - BOX[0]) // 10, (BOX[3] - BOX[1]) // 10))
    d = ImageDraw.Draw(im)
    E = [e for e in json.load(open(RAW / 'osm.json'))['elements'] if e.get('tags', {}).get('natural') == kind]
    for hole in (0, 1):
        for e in E:
            ways = (
                [e['geometry']]
                if 'geometry' in e and not hole
                else [
                    m['geometry']
                    for m in e.get('members', [])
                    if (m.get('role') == 'inner') == bool(hole) and 'geometry' in m
                ]
            )
            for g in join([[(p['lon'], p['lat']) for p in w] for w in ways]):
                if len(g) > 3 and g[0] == g[-1]:
                    x, y = utm(*np.array(g).T)
                    d.polygon(list(zip((x - BOX[0]) / 10, (BOX[3] - y) / 10)), fill=1 - hole)
    return np.array(im)


def cells(pts):
    """The cells of the 10 m grid inside an outline."""
    im = Image.new('1', ((BOX[2] - BOX[0]) // 10, (BOX[3] - BOX[1]) // 10))
    ImageDraw.Draw(im).polygon([((x - BOX[0]) / 10, (BOX[3] - y) / 10) for x, y in pts], fill=1)
    return np.array(im)

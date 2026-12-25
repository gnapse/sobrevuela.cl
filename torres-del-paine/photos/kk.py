from PIL import Image

SW = {'NIKON D3': 36.0, 'NIKON D3S': 36.0, 'NIKON D2Xs': 23.7, 'NIKON D4': 36.0, 'NIKON D5': 35.9}


def intr(n):
    im = Image.open(f'data/raw/iss/large_{n}.jpg')
    w, h = im.size
    if n == 'ISS015-E-32741':
        return 800 / 27.6 * 3032, 1516, 1004, 2008
    m = im.getexif()
    e = m.get_ifd(0x8769)
    H = {4256: 2832, 4288: 2848}.get(w, h)
    return float(e[37386]) / SW[m[272].strip()] * w, w / 2, H / 2, H

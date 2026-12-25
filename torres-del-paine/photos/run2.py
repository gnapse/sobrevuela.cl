import os, sys, time

sys.path.insert(0, os.path.dirname(__file__))
part = int(sys.argv[1])
out = sys.argv[2]
ps = sys.argv[3]
from lib import *
import torch
from scipy import ndimage as nd

P = load('data/work/' + ps)
S = {k[4:6] + k[-2:]: k for k in P}
A = (-9996, -4998, 4998, 8004)
r = 6
D = np.load('data/work/start.npy')
IM = {}


def orth(n, box, q=2.8):
    im = IM.setdefault(n, cv2.imread(f'data/raw/iss/large_{n}.jpg'))
    x0, y0, x1, y1 = box
    X, Y = np.meshgrid(np.arange(x0 + q / 2, x1, q), np.arange(y1 - q / 2, y0, -q))
    Z = cv2.remap(
        D, ((X - A[0]) / r - 0.5).astype('f4'), ((A[3] - Y) / r - 0.5).astype('f4'), 1, borderMode=cv2.BORDER_REPLICATE
    )
    uv = proj(P[n], np.stack([X, Y, Z], -1).astype('f8')).astype('f4')
    h = 2832 if im.shape[1] == 4256 else 2848 if im.shape[1] == 4288 else im.shape[0]
    o = cv2.remap(im[:h], uv[..., 0], uv[..., 1], cv2.INTER_CUBIC, borderValue=(0, 0, 0))
    l = cv2.cvtColor(o, cv2.COLOR_BGR2LAB)
    l[..., 0] = cv2.createCLAHE(3, (8, 8)).apply(l[..., 0])
    return cv2.cvtColor(l, cv2.COLOR_LAB2BGR), uv, (o.sum(2) > 0).mean()


Q = [
    ('2055', '2967'),
    ('2055', '2969'),
    ('2055', '2926'),
    ('3834', '2926'),
    ('2055', '3834'),
    ('6034', '2967'),
    ('6034', '2966'),
    ('6034', '2969'),
    ('6034', '2055'),
    ('6034', '2926'),
    ('6034', '3834'),
    ('2226', '2055'),
    ('2226', '3834'),
    ('2226', '6034'),
    ('2226', '2926'),
    ('3833', '2967'),
    ('3834', '2969'),
    ('2225', '2054'),
    ('2227', '2055'),
    ('2225', '2055'),
]
Q = [(S[a], S[b]) for a, b in Q if a in S and b in S]
T = [
    (-1700, -3700),
    (100, 3300),
    (-1700, 3300),
    (1700, -100),
    (-7000, -3400),
    (-7000, -1400),
    (-2400, -1700),
    (1700, -2300),
    (-2400, 300),
    (-5000, -1700),
    (-5000, 3000),
    (-3300, 3300),
    (-7600, 1000),
    (-7600, 2600),
    (-9000, -1400),
    (-2300, 5000),
    (300, -3700),
    (300, 5000),
    (2400, 1700),
    (-9000, 600),
    (-100, 1700),
]
if __name__ == '__main__':
    from romatch import roma_outdoor

    m = roma_outdoor(device='mps', coarse_res=560, upsample_res=864, amp_dtype=torch.float32)
    m.symmetric = False
    for x, y in T[part::2]:
        t0 = time.time()
        box = (x, y, x + 2400, y + 2400)
        I = {}
        c0 = 0
        for a, b in Q:
            o = f'data/work/{out}/{x}_{y}_{a}_{b}.npz'
            if os.path.exists(o):
                continue
            for n in (a, b):
                if n not in I:
                    I[n] = orth(n, box)
            if min(I[a][2], I[b][2]) < 0.35:
                continue
            w, c = m.match(
                *[
                    (cv2.imwrite(f'/tmp/r{part}{k}.png', I[n][0]), f'/tmp/r{part}{k}.png')[1]
                    for k, n in (('a', a), ('b', b))
                ],
                device='mps',
            )
            c = c[0].cpu().numpy()
            w = w[0].cpu().numpy()
            s = I[a][0].shape
            k = c > 0.05
            k[1::2] = 0
            k[:, 1::2] = 0
            f = lambda n, u: np.stack(
                [
                    nd.map_coordinates(
                        I[n][1][..., i],
                        [(u[:, 1] + 1) / 2 * s[0] - 0.5, (u[:, 0] + 1) / 2 * s[1] - 0.5],
                        order=1,
                        mode='nearest',
                    )
                    for i in (0, 1)
                ],
                1,
            )
            np.savez(o, a=f(a, w[k][:, :2]), b=f(b, w[k][:, 2:]), c=c[k].astype('f2'))
            c0 += 1
        print('tile', x, y, c0, round(time.time() - t0), flush=True)

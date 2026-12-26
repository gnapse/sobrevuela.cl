"""The salt range at close range: heights every 4 m and colour every 2 m, over the box A of export.py."""

import sys, numpy as np
from scipy import ndimage as nd
from grid import *
from stack import BOX
from export import A
from heights import dem
from pan import BOX as P


def main():
    np.save(WORK / 'mid10.npy', dem('cop', *BOX, 10))
    cut = lambda a, r: a[(P[3] - A[3]) // r : (P[3] - A[1]) // r, (A[0] - P[0]) // r : (A[2] - P[0]) // r]
    np.save(WORK / 'near.npy', cut(np.load(WORK / 'near_box.npy'), 4))
    # tint from Sentinel-2, brightness from the images of 2 m
    r = cut(np.load(WORK / 'rho2.npy'), 2)
    c = np.load(WORK / 'mid_c.npy')
    x = (np.arange(A[0] + 1, A[2], 2) - BOX[0]) / 10 - 0.5
    y = (BOX[3] - np.arange(A[3] - 1, A[1], -2)) / 10 - 0.5
    i = np.meshgrid(y, x, indexing='ij')
    c = np.stack([nd.map_coordinates(b, i, order=1).astype('f4') for b in c])
    l = c.mean(0)
    wide = lambda a: nd.zoom(nd.gaussian_filter(a[::8, ::8], 25), 8, order=1)[: a.shape[0], : a.shape[1]]
    k = r / np.maximum(wide(r), 0.05) * wide(l)
    np.save(WORK / 'near_c.npy', (c / np.maximum(l, 0.01) * np.clip(k, 0.02, 0.95)).astype('f4'))


if __name__ == '__main__':
    main()

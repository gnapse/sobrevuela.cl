"""see.py FILE X0 Y0 X1 Y1 OUT: a look at a colour array of 2 m over BAY."""

import sys, numpy as np
from PIL import Image
from grid import *

a = np.load(WORK / sys.argv[1], mmap_mode='r')
x0, y0, x1, y1 = map(float, sys.argv[2:6])
b = a[:3, int((BAY[3] - y1) / 2) : int((BAY[3] - y0) / 2), int((x0 - BAY[0]) / 2) : int((x1 - BAY[0]) / 2)] / 10000
i = Image.fromarray((255 * np.clip(b * 1.6, 0, 1) ** (1 / 2.2)).astype('u1').transpose(1, 2, 0))
k = max(1, 1000 // max(i.size))
i.resize((i.width * k, i.height * k)).save(sys.argv[6])

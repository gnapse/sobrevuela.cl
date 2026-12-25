import sys, os

sys.path.insert(0, os.path.dirname(__file__))
from lib import *

p = load('data/work/ba2.json')
A = 'ISS020-E-39155'
B = 'ISS038-E-35634'
C = 'ISS022-E-83926'
D = 'ISS029-E-25526'
F = 'ISS060-E-58834'


def T(n, **k):
    N = {'a': A, 'b': B, 'c': C, 'd': D, 'f': F}
    k = {N[i]: np.array([v], 'f8') for i, v in k.items()}
    ks = list(k)
    M = np.zeros((3, 3))
    q = np.zeros(3)
    for i in ks:
        c, d = ray(p[i], k[i])
        d = d[0]
        m = np.eye(3) - np.outer(d, d)
        M += m
        q += m @ c
    X = np.linalg.solve(M, q)
    print(n, X.round(), 'err px', [(i[4:], np.linalg.norm(proj(p[i], X[None])[0] - k[i][0]).round(1)) for i in ks])


if __name__ == '__main__':
    T('Sur NE top a,b', a=(1262, 708), b=(257, 602))
    T('Sur NE top a,c', a=(1262, 708), c=(1560, 930))
    T('Sur all', a=(1262, 708), b=(257, 602), c=(1560, 930))
    T('Sur S top a,b', a=(1207, 742), b=(288, 632))
    T('Central N a,b', a=(1260, 600), b=(181, 552))
    T('Central S a,b', a=(1262, 650), b=(208, 570))
    T('Central N a,c', a=(1260, 600), c=(1650, 815))
    T('Central S a,c', a=(1262, 650), c=(1622, 853))
    T('Central S abc', a=(1262, 650), c=(1622, 853), b=(208, 570))
    T('Central N abc', a=(1260, 600), b=(181, 552), c=(1650, 815))
    for X in [(1227, 3481, 2501), (1365, 3840, 2450), (1551, 4355, 2240)]:
        for z in (X[2], 1500):
            print(
                X[:2], z, {i[4:]: proj(p[i], np.array([[X[0], X[1], z]], 'f8'))[0].round().tolist() for i in (A, B, C)}
            )

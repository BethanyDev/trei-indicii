# Scoate dintr-o carte un detaliu greșit (o mână în plus, un omuleț prea mult), fără să redeseneze cartea și fără să coste ceva.
#   blender -b --factory-startup -P atelier/retus.py -- [nume…]      retușurile din retusuri.json, toate ori doar cele numite
# Cum: golul se umple bucățică cu bucățică din restul aceleiași cărți, începând de unde vin linii în el (Criminisi, 2004).
# În retusuri.json: "nume": [pas, pas, …], unde un pas e fie
#   { "gol": contur, "din": contur, "r": raza bucățicii }     umple golul doar cu ce se vede înăuntrul conturului „din”
#   { "copie": contur, "cu": [dx, dy], "oglinda": true }      mută o copie a bucății din contur, întoarsă ori nu în oglindă
# Un contur e o listă de puncte [x, y].
# Punctele sunt cele din desenul de 1024×1536, numărate din stânga sus. Originalul cumpărat rămâne în lucru/incercari/<nume>-neretusat.png.
import json, os, shutil, sys
import numpy as np
AICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AICI)
argumente = sys.argv[sys.argv.index('--') + 1:]
sys.argv = sys.argv[:sys.argv.index('--')] + ['--']  # neted.py citește și el argumentele; aici nu are ce netezi
from neted import citeste, scrie, cutie


def contur(puncte, h, l):  # True înăuntrul poligonului
    y, x = np.mgrid[0:h, 0:l] + 0.5
    m, p = np.zeros((h, l), bool), np.array(puncte, float)
    for (x1, y1), (x2, y2) in zip(p, np.roll(p, -1, 0)):
        if y1 != y2:
            m ^= ((y1 > y) != (y2 > y)) & (x < (x2 - x1) * (y - y1) / (y2 - y1) + x1)
    return m


def umple(a, gol, din, r):
    n, (ry, rx) = 2 * r + 1, np.nonzero(gol | din)
    y, x = max(0, ry.min() - r), max(0, rx.min() - r)
    h, l = ry.max() + r + 1 - y, rx.max() + r + 1 - x
    z = np.pad(a[y:y + h, x:x + l], ((r, r), (r, r), (0, 0)), 'edge').astype(np.float32)
    marime = a[y:y + h, x:x + l].shape[:2]
    stare = np.pad(gol[y:y + h, x:x + l].astype(np.int8), r, constant_values=2)  # 0 știut, 1 gol, 2 în afară
    bun = np.pad((din & ~gol)[y:y + h, x:x + l], r, constant_values=False)
    plin = cutie((~bun).astype(np.float32), r) < 1e-4
    ferestre = np.lib.stride_tricks.sliding_window_view(z, (n, n), axis=(0, 1))  # [rând, coloană, culoare, n, n]
    cy, cx = np.nonzero(plin[r:-r, r:-r])
    P = ferestre[cy, cx].reshape(len(cy), -1).copy()
    P2, sigur = P * P, (stare == 0).astype(np.float32)
    while (stare == 1).any():
        g = z.mean(2)
        gx, gy = np.zeros_like(g), np.zeros_like(g)
        ok = stare == 0
        b = ok[:, 2:] & ok[:, :-2] & ok[:, 1:-1]; gx[:, 1:-1][b] = (g[:, 2:] - g[:, :-2])[b]
        b = ok[2:] & ok[:-2] & ok[1:-1]; gy[1:-1][b] = (g[2:] - g[:-2])[b]
        m = (stare == 1).astype(np.float32)
        nx, ny = np.gradient(m, axis=1), np.gradient(m, axis=0)
        vecin = np.zeros_like(ok); vecin[1:] |= ok[:-1]; vecin[:-1] |= ok[1:]; vecin[:, 1:] |= ok[:, :-1]; vecin[:, :-1] |= ok[:, 1:]
        ey, ex = np.nonzero((stare == 1) & vecin)
        if not len(ey):
            raise SystemExit('golul nu are margine în zona de căutat')
        incred = cutie(sigur, r)[ey, ex]
        F = lambda q: np.lib.stride_tricks.sliding_window_view(q, (n, n))[ey - r, ex - r].reshape(len(ey), -1)
        vx, vy = F(gx), F(gy)
        k = np.argmax(vx * vx + vy * vy, 1); i = np.arange(len(ey))
        linie = np.abs(-vy[i, k] * nx[ey, ex] + vx[i, k] * ny[ey, ex])
        j = np.argmax(incred * (0.02 + linie))
        Y, X = ey[j], ex[j]
        bucata = (slice(Y - r, Y + r + 1), slice(X - r, X + r + 1))
        stiu = (stare[bucata] == 0)
        K = np.broadcast_to(stiu, (3, n, n)).reshape(-1).astype(np.float32)
        T = z[bucata].transpose(2, 0, 1).reshape(-1) * K
        c = int(np.argmin(P2 @ K - 2 * (P @ T)))
        nou = P[c].reshape(3, n, n).transpose(1, 2, 0)
        u = stare[bucata] == 1
        z[bucata][u] = nou[u]
        sigur[bucata][u] = incred[j]
        stare[bucata][u] = 0
    a[y:y + marime[0], x:x + marime[1]] = z[r:-r, r:-r]


lista = json.load(open(os.path.join(AICI, 'retusuri.json'), encoding='utf-8'))
for nume in argumente or lista:
    f = os.path.join(AICI, 'lucru', 'carti', nume + '.png')
    vechi = os.path.join(AICI, 'lucru', 'incercari', nume + '-neretusat.png')
    if not os.path.exists(vechi):
        shutil.copy2(f, vechi)
    im = citeste(vechi)[::-1, :, :3].copy()
    for t in lista[nume]:
        if 'gol' in t:
            umple(im, contur(t['gol'], *im.shape[:2]), contur(t['din'], *im.shape[:2]), t.get('r', 6))
            continue
        m, (dx, dy) = contur(t['copie'], *im.shape[:2]), t['cu']
        ry, rx = np.nonzero(m)
        xs = rx.min() + rx.max() - rx if t.get('oglinda') else rx
        ny, nx = ry + dy, xs + dx
        ok = (ny >= 0) & (ny < im.shape[0]) & (nx >= 0) & (nx < im.shape[1])
        im[ny[ok], nx[ok]] = im[ry[ok], rx[ok]].copy()
    scrie(f, np.dstack([im, np.ones(im.shape[:2], np.float32)])[::-1])
    print('retușat', nume, flush=True)

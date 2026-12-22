# Taie planșele cu desene mici (lucru/semne/<planșa>.png) în semne separate, cu fondul gol: lucru/semne/taiate/<nume>.png
# blender -b --factory-startup -P atelier/semne.py
# Fiecare pată de culoare e dusă la desenul de care ține, așa că un corn ori o steluță care iese din căsuța ei nu se pierde.
import bpy, os
import numpy as np

AICI = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lucru', 'semne')
PLANSE = {  # planșa: coloane, rânduri, numele în ordinea citirii
    'animale-1': (4, 2, 'magarita corb cocos porumbel leu furnica camila vultur'),
    'animale-2': (4, 2, 'oaie berbec peste cal cerb albina ied behemot'),
    'sunete': (6, 3, 's-apa s-vant s-tunet s-foc s-pasari s-raget s-pasi s-galop s-ciocan s-toba s-trambita s-clopot s-minune s-bani s-sforait palme ochi-mari ochi-inchisi'),
    'roluri': (4, 2, 'r-ochi r-culoare r-cuvant r-mima r-momeala r-vot r-raspuns r-coroana'),
    'mana': (1, 1, 'mana'),
}
PAS = 4  # petele se caută pe un desen de patru ori mai mic


def citeste(f):
    im = bpy.data.images.load(f, check_existing=False); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'
    l, i = im.size; a = np.empty(l * i * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    return a.reshape(i, l, 4)[::-1].copy()


def scrie(f, a):
    i, l = a.shape[:2]
    im = bpy.data.images.new('x', l, i, alpha=True, float_buffer=False); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'
    im.pixels.foreach_set(np.clip(a[::-1], 0, 1).astype(np.float32).ravel()); im.filepath_raw = f; im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)


def pete(m):  # petele legate între ele, cu vecini în opt direcții
    i, l = m.shape; nr = np.zeros((i, l), np.int32); k = 0
    for y0, x0 in zip(*np.nonzero(m)):
        if nr[y0, x0]: continue
        k += 1; nr[y0, x0] = k; coada = [(y0, x0)]
        while coada:
            y, x = coada.pop()
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    a, b = y + dy, x + dx
                    if 0 <= a < i and 0 <= b < l and m[a, b] and not nr[a, b]: nr[a, b] = k; coada.append((a, b))
    return nr, k


os.makedirs(os.path.join(AICI, 'taiate'), exist_ok=True)
for plansa, (col, ran, nume) in PLANSE.items():
    f = os.path.join(AICI, plansa + '.png')
    if not os.path.exists(f): continue
    a = citeste(f); nume = nume.split(); i, l = a.shape[:2]
    mic = a[:i // PAS * PAS, :l // PAS * PAS, 3].reshape(i // PAS, PAS, l // PAS, PAS).max((1, 3)) > 0.25
    nr, k = pete(mic); yy, xx = np.mgrid[0:nr.shape[0], 0:nr.shape[1]]
    arie = np.bincount(nr.ravel(), minlength=k + 1); cy = np.bincount(nr.ravel(), yy.ravel(), k + 1) / np.maximum(arie, 1); cx = np.bincount(nr.ravel(), xx.ravel(), k + 1) / np.maximum(arie, 1)
    casa = np.full(k + 1, -1)
    mari = [q for q in range(1, k + 1) if arie[q] > 260]
    for q in mari: casa[q] = min(ran - 1, int(cy[q] / nr.shape[0] * ran)) * col + min(col - 1, int(cx[q] / nr.shape[1] * col))
    for q in range(1, k + 1):  # petele mici țin de desenul mare cel mai apropiat
        if casa[q] >= 0 or arie[q] < 3: continue
        yq, xq = np.nonzero(nr == q); yq, xq = yq.mean(), xq.mean()
        dist = []
        for g in mari:
            yg, xg = np.nonzero(nr == g); dist.append(((yg - yq) ** 2 + (xg - xq) ** 2).min())
        casa[q] = casa[mari[int(np.argmin(dist))]]
    for c, n in enumerate(nume):
        m = np.isin(nr, np.nonzero(casa == c)[0]) & (nr > 0)
        if not m.any(): print('LIPSEȘTE', plansa, n); continue
        g = m.copy()  # puțin mai lat, ca marginea fină să nu se taie
        for _ in range(2): g = g | np.roll(g, 1, 0) | np.roll(g, -1, 0) | np.roll(g, 1, 1) | np.roll(g, -1, 1)
        g &= ~((nr > 0) & ~m)
        M = np.zeros((i, l), np.float32); M[:g.shape[0] * PAS, :g.shape[1] * PAS] = np.kron(g, np.ones((PAS, PAS), np.float32))
        b = a.copy(); b[..., 3] *= M; b[b[..., 3] < 0.02] = 0
        ys, xs = np.nonzero(b[..., 3] > 0.04); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        L = int(max(y1 - y0, x1 - x0) * 1.03); p = np.zeros((L, L, 4), np.float32); dy, dx = (L - (y1 - y0)) // 2, (L - (x1 - x0)) // 2
        p[dy:dy + y1 - y0, dx:dx + x1 - x0] = b[y0:y1, x0:x1]
        scrie(os.path.join(AICI, 'taiate', n + '.png'), p); print('tăiat', n, L)

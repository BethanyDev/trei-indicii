# Trece desenele de acum (forme plate) în cerneală și acuarelă pe pergament, ca hărțile pictate: contur tremurat, hașuri, pigmenți stinși.
# O pornește cerneala.js, care îi pregătește culorile și liniile: blender -b --factory-startup -P cerneala.py -- <dosar de lucru> id1 id2 …
import bpy, numpy as np, sys, os
arg = sys.argv[sys.argv.index('--') + 1:]
LUCRU, arg = os.path.abspath(arg[0]), arg[1:]
H, W = 1500, 1000
rng = np.random.default_rng(5)

def citeste(f):
    im = bpy.data.images.load(f); im.colorspace_settings.name = 'Non-Color'
    a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a)
    a = a.reshape(im.size[1], im.size[0], 4)[::-1, :, :3]; bpy.data.images.remove(im); return a
def scrie(f, a):
    h, w = a.shape[:2]; im = bpy.data.images.new('x', w, h, alpha=False); im.colorspace_settings.name = 'Non-Color'
    b = np.ones((h, w, 4), np.float32); b[:, :, :3] = np.clip(a, 0, 1); im.pixels.foreach_set(b[::-1].ravel())
    im.filepath_raw = f; im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)

fy, fx = np.fft.fftfreq(H)[:, None], np.fft.rfftfreq(W)[None, :]; F2 = fx * fx + fy * fy
def gauss(a, s): return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * s) ** 2 * F2), (H, W)).astype(np.float32)
def zg(s, sem):   # zgomot neted, normat la 0 ± 1
    a = gauss(np.random.default_rng(sem).standard_normal((H, W)), s); return (a - a.mean()) / a.std()
def fbm(s, sem, n=5, p=0.55): 
    t = sum(zg(max(0.6, s / 2 ** i), sem * 31 + i) * p ** i for i in range(n)); return (t - t.mean()) / t.std()
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
def proba(a, dx, dy):     # citește imaginea deplasat, cu interpolare
    x, y = np.clip(X + dx, 0, W - 1.001), np.clip(Y + dy, 0, H - 1.001); x0, y0 = x.astype(int), y.astype(int); u, v = x - x0, y - y0
    if a.ndim == 3: u, v = u[..., None], v[..., None]
    return (a[y0, x0] * (1 - u) + a[y0, x0 + 1] * u) * (1 - v) + (a[y0 + 1, x0] * (1 - u) + a[y0 + 1, x0 + 1] * u) * v
trep = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
hx = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255

# culoarea de sticlă → pigment, felul hașurii: (unghi, pas, desime pe toată suprafața)
P = [('#1f4f9c', '#4a6d9a', 'cer'), ('#4f8fd0', '#86a6c2', 'cer'), ('#a9cfe8', '#b9cdd0', 'cer'), ('#d5e6ef', '#cfd8d0', 'cer'),
     ('#b3202c', '#a5352a', 'haina'), ('#d8433f', '#bd5237', 'haina'), ('#992630', '#8d3027', 'haina'),
     ('#d9772b', '#b9713a', 'lemn'), ('#efa04b', '#cf9a58', 'pamant'), ('#e9b93a', '#cda343', 'pamant'), ('#f6dc83', '#e6d090', 'lumina'), ('#f0c25a', '#d6b260', 'lumina'),
     ('#2f7d4f', '#566f45', 'iarba'), ('#4f9a5d', '#72874a', 'iarba'), ('#6fae62', '#979f58', 'iarba'),
     ('#452273', '#4d4a68', 'cer'), ('#5b2f86', '#6b6382', 'cer'), ('#9a6cc2', '#9288a0', 'cer'), ('#c6a6e2', '#b9acb6', 'cer'),
     ('#f4efe1', '#f0e6cf', 'alb'), ('#d9d3c4', '#d3c6aa', 'piatra'), ('#2a2333', '#4a3d38', 'piatra'), ('#3a3344', '#655549', 'piatra'),
     ('#5c3217', '#6c4a2f', 'lemn'), ('#7c4520', '#8d6239', 'lemn'), ('#aaa2b4', '#a59b8d', 'piatra'), ('#e9ba8b', '#e0bd96', 'piele'), ('#17121c', '#2b211b', 'negru')]
FEL = {'cer': (0.05, 13, 0.00), 'haina': (1.25, 10, 0.0), 'lemn': (0.12, 12, 0.15), 'pamant': (0.35, 12, 0.06), 'lumina': (0.8, 12, 0.0), 'iarba': (1.45, 12, 0.12),
       'alb': (0.9, 12, 0.0), 'piatra': (0.75, 12, 0.04), 'piele': (0.7, 11, 0.0), 'negru': (0, 12, 0.0)}
BAZA = list(P)

# pergamentul, același pentru toate, dar citit din alt loc
perg_n1, perg_n2, perg_n3 = fbm(160, 1), fbm(22, 2), zg(0.8, 3)
def pergament(sem):
    r = np.random.default_rng(sem); a, b = int(r.integers(H)), int(r.integers(W))
    n1, n2, n3 = (np.roll(np.roll(q, a, 0), b, 1) for q in (perg_n1, perg_n2, perg_n3))
    c = np.ones((H, W, 3), np.float32) * hx('#dccba2') + (n1 * 0.028 + n2 * 0.020 + n3 * 0.014)[..., None] * np.array([1, 0.95, 0.8], np.float32)
    pete = trep(1.35, 2.6, n1 * 0.7 + n2 * 0.7)[..., None]; c = c * (1 - pete * 0.30 * np.array([0.35, 0.6, 0.9], np.float32))
    puncte = trep(3.35, 3.9, n3)[..., None]; return c * (1 - 0.45 * puncte)

for id in arg:
    sem = sum(ord(c) * (i + 3) for i, c in enumerate(id)) % 1000      # aceeași carte iese mereu la fel
    # razele cerului: tonuri apropiate, socotite o singură suprafață
    P = list(BAZA); raze = [l.split() for l in open(f'{LUCRU}/svg/{id}.txt').read().split('\n') if l]
    if raze:
        pig = {p[0]: hx(p[1]) for p in BAZA}; ale = [pig[min(pig, key=lambda q: ((hx(q) - hx(a)) ** 2).sum())] for a, _ in raze]; mij = sum(ale) / len(ale)
        for (a, b), q in zip(raze, ale): z = mij * 0.62 + q * 0.38; P.append((b, '#%02x%02x%02x' % tuple(int(round(v * 255)) for v in z), 'cer'))
    SRC, DST = np.stack([hx(p[0]) for p in P]), np.stack([hx(p[1]) for p in P])
    c, li = citeste(f'{LUCRU}/png/{id}-c.png'), citeste(f'{LUCRU}/png/{id}-l.png').mean(2)
    et = np.empty((H, W), np.int16)
    for r in range(0, H, 100): et[r:r + 100] = ((c[r:r + 100, :, None, :] - SRC[None, None]) ** 2).sum(3).argmin(2)
    unit = np.where(et >= len(BAZA), len(BAZA), et)
    pg = pergament(sem + 11)
    # tremurul mâinii
    dx, dy = zg(46, 40 + sem) * 2.6 + zg(9, 41 + sem) * 0.75, zg(46, 42 + sem) * 2.6 + zg(9, 43 + sem) * 0.75
    lin = gauss(proba(li, dx, dy), 1.3); gr = zg(28, 44 + sem) * 0.10 + zg(5, 45 + sem) * 0.05
    cern = 1 - trep(0.50 + gr - 0.10, 0.50 + gr + 0.10, lin)
    # umbra formei: aproape de marginea din dreapta-jos a fiecărei suprafețe
    um = np.zeros((H, W), np.float32); pasi = list(range(5, 65, 5))
    for t in pasi: um += (np.roll(np.roll(unit, -t, 1), -int(t * 0.75), 0) != unit)
    um /= len(pasi); um = proba(gauss(um, 2.0), dx, dy)
    lu = np.zeros((H, W), np.float32)
    for t in pasi[:6]: lu += (np.roll(np.roll(unit, t, 1), int(t * 0.75), 0) != unit)
    lu = proba(gauss(lu / 6, 2.5), dx, dy)
    # hașurile, pe felul suprafeței
    et2 = np.round(proba(et.astype(np.float32), dx, dy)).astype(int); et2 = np.clip(et2, 0, len(P) - 1)
    has = np.zeros((H, W), np.float32); w1, w2, w3 = fbm(70, 50 + sem, 3), zg(16, 51 + sem), fbm(34, 52 + sem, 3)
    for fel, (a, pas, desime) in FEL.items():
        m = np.isin(et2, [i for i, p in enumerate(P) if p[2] == fel])
        if not m.any(): continue
        for rr, prag in ((0, 1.0), (1, 0.0)):
            a2 = a + rr * 0.9
            v = (X * -np.sin(a2) + Y * np.cos(a2)) / pas + w1 * 0.55 + w2 * 0.06; k = np.floor(v); fr = np.abs(v - k - 0.5)
            lung = np.sin((X * np.cos(a2) + Y * np.sin(a2)) / 47 + k * 2.4 + w3 * 1.2)          # liniuțe întrerupte
            um2 = np.clip(um * (1.15 if fel != 'cer' else 0.85) - 0.30 - rr * 0.38 + 0.10 * lung, 0, 1)
            pl = np.clip(desime * (lung - 0.15) * (1 - rr) + desime * 0.35 * w3 * (1 - rr), 0, 0.10)
            gros = np.maximum(um2 * 0.36, pl * 1.6) * (1 + 0.25 * w2)
            h = 1 - trep(gros - 0.5 / pas, gros + 0.5 / pas, fr); has = np.where(m, np.maximum(has, h * (gros > 0.02)), has)
    has *= (et2 != len(BAZA) - 1)      # pe negru nu se vede nicio hașură
    # culoarea: spălată, cu pigment adunat la margini și mici scăpări față de contur
    cu = proba(DST[et], dx + zg(120, 60 + sem) * 1.6 + 1.5, dy + zg(120, 61 + sem) * 1.6 - 1.0)
    cu = np.stack([gauss(cu[..., i], 1.6) for i in range(3)], 2)
    ap = fbm(90, 62 + sem); gran = zg(1.1, 63 + sem)
    dens = np.clip(0.86 + 0.07 * ap + 0.025 * gran, 0.55, 1.0)[..., None]
    um_m = gauss(um, 9)[..., None]; lu_m = gauss(lu, 7)[..., None]
    cu = cu * (1 - 0.34 * trep(0.25, 1.0, um_m)) * (1 + 0.10 * lu_m) + 0.05 * lu_m
    im = pg * (1 - dens) + cu * (0.86 + 0.14 * pg / pg.mean()) * dens
    im *= 1 + 0.035 * ap[..., None] + 0.018 * gran[..., None]
    neg = hx('#241a14')
    tus = np.clip(np.maximum(cern, has * 0.86), 0, 1) * (0.93 + 0.05 * zg(3, 64 + sem))
    im = im * (1 - tus[..., None]) + neg * tus[..., None]
    # chenarul: pergament, apoi linia neagră, tremurată puțin
    e = np.minimum(np.minimum(X, W - 1 - X), np.minimum(Y, H - 1 - Y)) + zg(60, 70 + sem) * 0.8 + zg(8, 71 + sem) * 0.35
    MG = 34; af = 1 - trep(MG - 1, MG + 1, e); ln = trep(MG - 1, MG + 1, e) * (1 - trep(MG + 8, MG + 10, e))
    im = im * (1 - af[..., None]) + pg * af[..., None]; im = im * (1 - ln[..., None]) + neg * ln[..., None]
    im *= (0.90 + 0.10 * trep(0, 60, e))[..., None]
    scrie(f'{LUCRU}/carti/{id}.png', im); print('gata', id)

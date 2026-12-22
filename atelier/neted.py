# Ultimul pas al unei cărți: scoate boabele și petele lăsate de model și păstrează tușul. Nu schimbă scena și nu costă nimic.
#   blender -b --factory-startup -P atelier/neted.py -- lucru/carti/leu.png lucru/gata/leu.png [alta.png alta-gata.png …]
# Cum: găsește liniile după contrastul local, pune sub ele culoarea vecină, netezește vopseaua cu un filtru ghidat
# (marginile rămân ascuțite) și așază liniile la loc. Merge în Blender doar pentru că are deja numpy.
import bpy, sys
import numpy as np

perechi = sys.argv[sys.argv.index('--') + 1:]


def citeste(f):
    im = bpy.data.images.load(f, check_existing=False)
    im.colorspace_settings.name = 'Non-Color'
    l, i = im.size
    a = np.empty(l * i * 4, np.float32)
    im.pixels.foreach_get(a)
    bpy.data.images.remove(im)
    return a.reshape(i, l, 4)


def scrie(f, a):
    i, l = a.shape[:2]
    im = bpy.data.images.new('x', l, i, alpha=False, float_buffer=False)
    im.colorspace_settings.name = 'Non-Color'
    im.pixels.foreach_set(np.clip(a, 0, 1).astype(np.float32).ravel())
    im.filepath_raw = f
    im.file_format = 'PNG'
    im.save()
    bpy.data.images.remove(im)


def cutie(a, r):  # media pe un pătrat de latura 2r+1
    p = np.pad(a, ((r + 1, r), (r + 1, r)) + ((0, 0),) * (a.ndim - 2), 'edge').cumsum(0).cumsum(1)
    n = 2 * r + 1
    return (p[n:, n:] - p[:-n, n:] - p[n:, :-n] + p[:-n, :-n]) / (n * n)


def extrem(a, r, f):  # maximul ori minimul pe același pătrat
    for ax in (0, 1):
        p = np.pad(a, [(r, r) if k == ax else (0, 0) for k in range(2)], 'edge')
        o = a
        for d in range(2 * r + 1):
            o = f(o, p[d:d + a.shape[0]] if ax == 0 else p[:, d:d + a.shape[1]])
        a = o
    return a


def ghidat(I, P, r, eps):  # filtrul ghidat: netezește P, dar ține marginile din I
    mI, mP = cutie(I, r), cutie(P, r)
    cov = cutie(I[..., None] * P, r) - mI[..., None] * mP
    var = cutie(I * I, r) - mI * mI
    a = cov / (var[..., None] + eps)
    b = mP - a * mI[..., None]
    return cutie(a, r) * I[..., None] + cutie(b, r)


def pas(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


GRI = np.array([.299, .587, .114])
for x, y in zip(perechi[::2], perechi[1::2]):
    a = citeste(x)
    c = a[..., :3].astype(np.float64)
    lum = c @ GRI
    fin = cutie(lum, 1)
    fond = extrem(extrem(fin, 4, np.maximum), 4, np.minimum)       # culoarea din jurul liniilor
    linie = np.maximum(pas(fond - fin, .085, .17), pas(.30 - lum, 0, .14))
    alb = extrem(extrem(fin, 3, np.minimum), 3, np.maximum)        # luminile mici: ochi, stele, firimituri
    lumina = pas(fin - alb, .11, .2)
    tine = np.clip(np.maximum(linie, lumina), 0, 1)
    g = 1 - linie
    w = cutie(g, 5) + 1e-3
    m = c * g[..., None] + (cutie(c * g[..., None], 5) / w[..., None]) * linie[..., None]
    for r, eps in ((4, .0045), (7, .0030), (4, .0016)):
        m = ghidat(m @ GRI, m, r, eps)
    cerneala = c * .55 + ghidat(lum, c, 1, .002) * .45
    a[..., :3] = m * (1 - tine[..., None]) + cerneala * tine[..., None]
    scrie(y, a)
    print('gata', y)

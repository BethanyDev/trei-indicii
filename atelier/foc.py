# Flacăra lumânării, calculată, nu desenată: câtă lumină dă fiecare punct din ea, adunată de-a lungul privirii.
#   jos, un inel albastru; lângă fitil, un miez aproape stins, prin care se vede fitilul; apoi funinginea aprinsă, galben-albă;
#   vârful e portocaliu și moale. Se leagănă: undele pornesc de jos și urcă, tot mai largi.
# 96 de cadre care se leagă la capăt (4 secunde), pe o singură foaie de 12 × 8. Rulează cu Python-ul din Blender (are numpy):
#   blender -b --factory-startup -P atelier/foc.py -- <iesire.png> [latimea unui cadru]
# Scrie și cum îi joacă lumina, pe cadre, pentru @keyframes licar din stil.css.
import sys
import numpy as np
arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
IESIRE, L = arg[0], int(arg[1]) if len(arg) > 1 else 128
H, COL, RAND, SUPRA = L * 2, 12, 8, 2
N = COL * RAND
# în lățimi de flacără: raza cea mai mare e 1; un cadru are 5 × 10, iar fitilul iese la 1 deasupra marginii de jos
LAT, JOS, INALT = 5.0, 1.0, 7.4
lw, lh = L * SUPRA, H * SUPRA
x = (np.arange(lw) + 0.5) / lw * LAT - LAT / 2
y = (1 - (np.arange(lh) + 0.5) / lh) * LAT * 2 - JOS
X, Y = np.meshgrid(x, y)


def neted(u, puncte):  # o linie dusă lin prin puncte (Catmull-Rom monoton)
    px, py = np.array(puncte, float).T
    d = np.diff(py) / np.diff(px); m = np.zeros_like(py); m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(py) - 1): m[i] = 0 if d[i - 1] * d[i] <= 0 else 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])
    k = np.clip(np.searchsorted(px, u, 'right') - 1, 0, len(px) - 2); h = px[k + 1] - px[k]; t = np.clip((u - px[k]) / h, 0, 1)
    return (2 * t**3 - 3 * t**2 + 1) * py[k] + (t**3 - 2 * t**2 + t) * h * m[k] + (-2 * t**3 + 3 * t**2) * py[k + 1] + (t**3 - t**2) * h * m[k + 1]


rng = np.random.default_rng(1517)
def unde(k, amp):  # o tremurare care se întoarce de unde a plecat după N cadre
    f = rng.uniform(0, 2 * np.pi, len(k)); return lambda t, faza=0.0: sum(a * np.sin(2 * np.pi * kk * t - faza * (1 + 0.25 * i) + ff) for i, (kk, a, ff) in enumerate(zip(k, amp, f)))
leagan = unde([1, 2, 3, 5], [0.42, 0.34, 0.22, 0.12])
tremur = unde([11, 14, 19], [0.10, 0.08, 0.05])
crestere = unde([1, 2, 3, 5, 7], [0.030, 0.034, 0.030, 0.022, 0.016])
tarie = unde([2, 3, 5, 8, 13], [0.03, 0.03, 0.03, 0.022, 0.016])
gatuire = unde([9, 13], [0.030, 0.022])
rafala = unde([1, 2], [0.5, 0.5])

s = np.linspace(0, 1.5, 44); ds = s[1] - s[0]
cadre, lumini = [], []
for n in range(N):
    t = n / N
    vant = 0.55 + 0.45 * np.clip(rafala(t) + 0.3, 0, 1)
    h = INALT * (1 + crestere(t)); u = Y / h; uu = np.clip(u, 0, 1)
    axa = (leagan(t, 2.3 * uu) * 0.62 + tremur(t, 5.0 * uu) * vant) * uu ** 1.75 * 1.25
    raza = neted(uu, [(0, .34), (.03, .54), (.08, .77), (.15, .93), (.23, 1.0), (.34, .97), (.47, .84), (.60, .65), (.73, .42), (.84, .235), (.93, .10), (1, .015)])
    raza = raza * (1 + gatuire(t, 7.0 * uu) * uu) * np.sqrt(np.clip((Y + 0.24) / 0.34, 0.0009, 1))  # jos se închide rotund, în jurul fitilului
    # funinginea aprinsă: jos, doar în coaja flăcării; mai sus umple tot
    coaja = neted(uu, [(0, .92), (.14, .84), (.28, .62), (.42, .32), (.55, .08), (.66, 0), (1, 0)]) * raza
    grosime = neted(uu, [(0, .10), (.14, .17), (.28, .30), (.42, .46), (.55, .56), (.75, .60), (1, .70)]) * raza + 0.015
    cat = neted(uu, [(0, 0), (.05, .02), (.11, .16), (.19, .55), (.30, .95), (.44, 1.0), (.60, .92), (.75, .70), (.88, .38), (.96, .13), (1, 0)])
    fierbinte = neted(uu, [(0, .55), (.2, .85), (.38, 1), (.6, .90), (.8, .66), (1, .42)])
    d = X - axa; galben = np.zeros_like(X); albastru = np.zeros_like(X); miez = np.zeros_like(X)
    for si in s:
        r = np.sqrt(d * d + si * si)
        margine = 1 / (1 + np.exp((r - raza * 1.02) / (0.035 + 0.05 * raza)))
        galben += np.exp(-((r - coaja) / grosime) ** 2) * margine
        albastru += np.exp(-((r - raza * 0.97) / (0.10 + 0.05 * raza)) ** 2)
        miez += margine
    baza = 1 / (1 + np.exp(-(Y + 0.05) / 0.07)); varf = np.clip((1 - u) / 0.10, 0, 1) ** 0.8
    galben *= 2 * ds * cat * varf * (Y > -0.2)
    albastru *= 2 * ds * np.exp(-(np.clip(Y, 0, None) / (0.095 * INALT)) ** 1.6) * baza
    miez *= 2 * ds * np.exp(-((uu - .12) / .14) ** 2) * baza
    p = (1 + tarie(t)) * 5.2
    rosu = p * galben * 1.0 + 0.035 * albastru + 0.12 * miez
    verde = p * galben * (0.29 + 0.20 * fierbinte) + 0.10 * albastru + 0.045 * miez
    alb = p * galben * (0.016 + 0.098 * fierbinte ** 2) + 0.44 * albastru + 0.012 * miez
    # fitilul, puțin aplecat, cu vârful în jar; se vede prin miezul întunecat
    fx = 0.10 * np.clip(Y / 1.05, 0, 1.2) ** 2.2; fitil = 1 / (1 + np.exp((np.abs(X - fx) - 0.075) / 0.018)) / (1 + np.exp((Y - 1.02) / 0.03)) / (1 + np.exp(-(Y + 0.62) / 0.03))
    jar = np.exp(-(((X - 0.10) / 0.12) ** 2 + ((Y - 0.98) / 0.15) ** 2)) * 1.2
    acopera = 1 - 0.86 * fitil
    rosu, verde, alb = rosu * acopera + 1.7 * jar, verde * acopera + 0.42 * jar, alb * acopera + 0.04 * jar
    im = np.stack([1 - np.exp(-c) for c in (rosu, verde, alb)], -1)
    fitil = fitil.reshape(H, SUPRA, L, SUPRA).mean((1, 3))
    im = im.reshape(H, SUPRA, L, SUPRA, 3).mean((1, 3))  # marginile, netezite
    lumini.append(float((im * [0.3, 0.6, 0.1]).sum()))
    im = np.clip(im, 0, 1) ** (1 / 2.2)
    a = im.max(-1); a = np.clip((a - 0.02) / 0.98, 0, 1)
    c = np.where(a[..., None] > 0, im / np.maximum(im.max(-1), 1e-4)[..., None], 1.0)
    f = 0.92 * fitil; tot = a + f * (1 - a)  # fitilul e întunecat și acoperă ce e în spate; lumina flăcării se vede peste el
    c = (c * a[..., None] + np.array([0.09, 0.05, 0.035]) * (f * (1 - a))[..., None]) / np.maximum(tot, 1e-4)[..., None]
    cadre.append(np.dstack([np.where(tot[..., None] > 0.002, c, 1.0), tot]))

margini = max(max(c[0, :, 3].max(), c[:, 0, 3].max(), c[:, -1, 3].max(), c[-1, :, 3].max()) for c in cadre)
foaie = np.zeros((H * RAND, L * COL, 4))
for n, c in enumerate(cadre): foaie[(n // COL) * H:(n // COL + 1) * H, (n % COL) * L:(n % COL + 1) * L] = c
import bpy
img = bpy.data.images.new('foc', L * COL, H * RAND, alpha=True); img.alpha_mode = 'STRAIGHT'; img.colorspace_settings.name = 'Non-Color'
img.pixels.foreach_set(foaie[::-1].astype(np.float32).ravel()); img.filepath_raw = IESIRE; img.file_format = 'PNG'; img.save()
lumini = np.array(lumini) / np.mean(lumini)
print('cea mai mare opacitate pe marginea unui cadru: %.3f' % margini)
print('lumina, din 6 în 6 cadre:', ' '.join('%.3f' % lumini[k] for k in range(0, N, 6)))

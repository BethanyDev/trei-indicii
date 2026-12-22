# Altarul de vot: cadrul sculptat și aurit în care stau cărțile pe ecranul mare.
# blender -b --factory-startup -P atelier/altar.py -- atelier/lucru/altar.png <latime> <esantioane> [nise] [carte1.png,carte2.png…]
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from unelte import *
arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
IESIRE = os.path.abspath(arg[0] if len(arg) > 0 else 'altar.png')
LAT = int(arg[1]) if len(arg) > 1 else 960
ESANT = int(arg[2]) if len(arg) > 2 else 48
NISE = int(arg[3]) if len(arg) > 3 else 5
CARTI = [os.path.abspath(c) for c in arg[4].split(',')] if len(arg) > 4 and arg[4] else []

# ——— împărțirea ecranului ———
MARG = 3.4
PAS = (100 - 2 * MARG) / NISE
CX = [-50 + MARG + PAS * (i + 0.5) for i in range(NISE)]
W = PAS / 2 - 1.62                        # jumătate din deschiderea nișei
CARTE_W = 2 * W - 0.9; CARTE_H = CARTE_W * 1.5
Y_NAST = sus(13.6)                        # nașterea arcelor
Y_JOS = sus(37.2)                         # pragul pe care stau cărțile
Y_CARTE = Y_JOS + 0.55 + CARTE_H / 2
INALT = 9.0

# fundalul: panoul din spate, cu stele de aur
cutie(-52, 52, Y_JOS - 2, sus(-2), -4.2, -3.8, ALBASTRU, 0)
def stea(x, y, r, d):
    pts = []
    for k in range(12):
        a = math.pi / 2 + k * math.pi / 6; q = r if k % 2 == 0 else r * 0.42
        pts.append(V(x + q * math.cos(a), y + q * math.sin(a), d))
    c = V(x, y, d + r * 0.30)
    return pts + [c], [(k, (k + 1) % 12, 12) for k in range(12)]
st = []
for cx in CX:
    for r in range(7):
        for c in range(-4, 5):
            x = cx + (c + (0.5 if r % 2 else 0)) * 2.05; y = Y_NAST - 1.0 + r * 1.75
            st.append(stea(x, y, 0.40 if (r + c) % 3 else 0.52, -3.76))
aduna(st, STELE, 'stele', 5)

EMAIL = fa_vopsea('email', (0.004, 0.010, 0.034), (0.010, 0.026, 0.080), 0.30)

# nișele
for i, cx in enumerate(CX):
    matura(ogiva(cx, Y_NAST, W + 0.62, INALT + 0.75, 30, Y_JOS), profil_mare(0.72, 1.35), LEMN, nume='arc mare')
    matura(ogiva(cx, Y_NAST, W + 1.02, INALT + 1.24, 30, Y_NAST - 0.2), [(a, b + 0.62) for a, b in profil_mic(0.20, 0.4)], AUR, nume='fir de aur')
    matura(ogiva(cx, Y_NAST, W + 0.02, INALT - 0.02, 30, Y_JOS), [(a, b - 1.05) for a, b in profil_mic(0.13, 0.3)], AUR, nume='fir de aur dinăuntru')

    # traforul: două arce mici, o roată cu patru lobi și golurile dintre ele, calculate din aceleași arce
    w2 = (W - 0.10) / 2; hh = w2 * 1.16; yb = Y_NAST - 0.35
    rr = W * 0.37; yr = yb + INALT * 0.605
    def jum(w, h, y0, y):          # jumătatea de lățime a unui arc frânt, la înălțimea y
        e = (h * h - w * w) / (2 * w); R = w + e; t = y - y0
        return -1.0 if t < 0 or t > h else math.sqrt(max(0, R * R - t * t)) - e
    mare = lambda y: jum(W - 0.52, INALT - 0.55, Y_NAST, y)
    x2 = w2 + 0.05
    mic = lambda y: jum(w2 + 0.34, hh + 0.36, yb, y)
    roata = lambda y: math.sqrt(max(0, (rr + 0.40) ** 2 - (y - yr) ** 2)) if abs(y - yr) < rr + 0.40 else -1.0
    def regiune(stanga, dreapta, y0, y1, n=60, prag=0.10):
        A, B = [], []
        for k in range(n + 1):
            y = y0 + (y1 - y0) * k / n; l, r = stanga(y), dreapta(y)
            if r - l > prag: A.append((l, y)); B.append((r, y))
        return A + B[::-1] if len(A) > 3 else None
    gol = [ogiva(cx, Y_NAST, W + 0.05, INALT + 0.10, 30, yb - 0.55)]
    gauri = [lobi(cx - x2, yb + hh * 0.36, 3, w2 * 0.40, w2 * 0.40, math.pi / 2, 12), lobi(cx + x2, yb + hh * 0.36, 3, w2 * 0.40, w2 * 0.40, math.pi / 2, 12), lobi(cx, yr, 4, rr * 0.50, rr * 0.46, math.pi / 4, 14)]
    lat_st = lambda y: max(roata(y), (x2 + mic(y)) if mic(y) >= 0 else -9, 0.0)
    r1 = regiune(lat_st, mare, yb + 0.6, yr + rr * 0.95, 70)
    if r1:
        for sg in (-1, 1): gauri.append([(cx + sg * x, y) for x, y in r1])
    r2 = regiune(lambda y: -(x2 - mic(y)) if mic(y) >= 0 else -x2, lambda y: (x2 - mic(y)) if mic(y) >= 0 else x2, yb + 0.5, yr - rr - 0.42, 30, 0.16)
    if r2: gauri.append([(cx + x, y) for x, y in r2])
    placa(gol + gauri, AURVECHI, 0.42, 0.06, -1.75, 'trafor')
    muc = [(a, b - 1.50) for a, b in profil_mic(0.17, 0.3)]
    matura(cerc(cx, yr, rr + 0.02, 56), muc, AUR, True, 'roata')
    matura(gauri[2], [(q * 0.75, w - 1.48) for q, w in profil_mic(0.14, 0.25)], AUR, True, 'lobi')
    for sg in (-1, 1):
        matura(ogiva(cx + sg * x2, yb, w2 - 0.02, hh, 20, yb - 0.55), muc, AUR, False, 'arc mic')
        matura(gauri[0 if sg < 0 else 1], [(q * 0.7, w - 1.50) for q, w in profil_mic(0.14, 0.25)], AUR, True, 'trilob')
    # floarea din mijlocul roții
    p, f = [], frunza(1.0, 0.40, 1.2, 10, 7, 1.5, 0.4)
    for k in range(4): p.append(asaza(f, cx, yr, -1.62, k * math.pi / 2, 0, 0.95))
    p.append(bila(cx, yr, -1.45, 0.34, 8))
    aduna(p, AUR, 'floare', 60, 0.06)
    # pragul traforului
    matura([(cx - W - 0.1, yb - 0.62), (cx + W + 0.1, yb - 0.62)], [(a, b - 1.45) for a, b in profil_mic(0.26, 0.5)], AUR, nume='prag')

    # creasta: frunze pe arc și fleuron în vârf
    cale = ogiva(cx, Y_NAST, W + 1.28, INALT + 1.52, 60)
    p, f = [], frunza(1.45, 0.66, 3.5, 18, 9, 2.5, 0.30)
    n = len(cale)
    for k in range(7):
        for s in (0, 1):
            u = 0.07 + 0.41 * (k + 0.2) / 7; idx = int(u * (n - 1)); idx = idx if s == 0 else n - 1 - idx
            (xa, ya), (xb, yb2) = cale[max(0, idx - 1)], cale[min(n - 1, idx + 1)]
            t = math.atan2(yb2 - ya, xb - xa); nr = t + math.pi / 2
            p.append(asaza(f, cale[idx][0], cale[idx][1], 0.45, nr - math.pi / 2 + (0.55 if s == 0 else -0.55), (-1 if s == 0 else 1) * 0.95, 1.0))
    aduna(p, AUR, 'creastă', 60, 0.14)
    fleuron(cx, Y_NAST + INALT + 1.45, 0.45, 1.15)

# coloanele răsucite, cu capiteluri, socluri și pinacluri
XC = [-50 + MARG + PAS * i for i in range(NISE + 1)]
for i, x in enumerate(XC):
    cutie(x - 1.05, x + 1.05, Y_JOS, sus(-2), -3.8, -0.55, LEMN, 0.12, 'stâlp')
    coloana(x, Y_JOS + 1.9, Y_NAST - 2.1, 0.45, 0.74, 3.1, 3, 1 if i % 2 else -1)
    capitel(x, Y_NAST - 2.15, 0.45, 0.84, 1.75)
    soclu(x, Y_JOS, 0.45, 0.84)
    pinaclu(x, Y_NAST + 0.05, 0.45, 12.4, 0.72)

# dantela sculptată de sus: arcade mici care atârnă
for i in range(NISE):
    x0, x1 = XC[i] + 1.0, XC[i + 1] - 1.0; n = 7; q = (x1 - x0) / n; yt, yj = sus(-1), sus(3.1)
    c = [(x0, yt), (x0, yj)]
    for k in range(n):
        a = ogiva(x0 + (k + 0.5) * q, yj + 0.05, q / 2 - 0.10, 1.35, 9); c += [(x0 + k * q + 0.02, yj)] + a + [(x0 + (k + 1) * q - 0.02, yj)]
    c += [(x1, yj), (x1, yt)]
    ok = [c[0]]
    for z in c[1:]:
        if math.dist(z, ok[-1]) > 0.03: ok.append(z)
    placa([ok[::-1]], AURVECHI, 0.35, 0.05, -2.6, 'dantelă')
    matura([(x0, sus(1.15)), (x1, sus(1.15))], [(a, b - 2.35) for a, b in profil_mic(0.16, 0.3)], AUR, nume='cornișă de sus')
    p, f = [], frunza(0.60, 0.24, 1.6, 10, 5, 2, 0.4)
    for k in range(n):
        xx = x0 + (k + 0.5) * q; p += [asaza(f, xx, sus(0.35), -2.42, r * math.tau / 5, 0, 0.75) for r in range(5)] + [bila(xx, sus(0.35), -2.36, 0.12, 6)]
    for k in range(n + 1):
        xx = x0 + k * q
        if 0 < k < n: p.append(asaza(f, xx, yj + 0.10, -2.45, math.pi, 0, 1.0)); p.append(bila(xx, yj + 0.10, -2.4, 0.13, 6))
    aduna(p, AUR, 'picuri', 60, 0.04)

# marginile: fâșii roșii cu flori de aur
for s in (-1, 1):
    x = s * (50 - MARG / 2 + 0.95)
    cutie(x - 1.9, x + 1.9, sus(60), sus(-2), -2.4, -0.9, ROSU, 0.05, 'fâșie')
    for k in range(9):
        y = sus(4 + k * 4.2); f = frunza(0.62, 0.26, 0.9, 8, 5, 1.2, 0.4)
        aduna([asaza(f, x - 0.35 * s, y, -0.85, r, 0, 0.9) for r in (0, 0.95, -0.95)] + [bila(x - 0.35 * s, y - 0.05, -0.82, 0.13, 6)], AUR, 'floricică', 60, 0.05)

# pragul de jos: trepte, friză cu lobi, plăcuțele pentru litere
def lat(y, prof, mat): return matura([(-52, y), (52, y)], prof, mat, nume='cornișă')
cutie(-52, 52, Y_JOS - 3.6, Y_JOS - 0.02, -3.0, 0.9, LEMN, 0.08, 'prag')
lat(Y_JOS - 0.28, [(a * 0.55, b * 0.7 + 1.35) for a, b in profil_mare(0.8, 0.8)][::1], AUR)
lat(Y_JOS - 3.45, [(a * 0.55, 1.35 - abs(b) * 0.4) for a, b in profil_mare(0.8, 0.8)], AUR)
fr = []; n = int(104 / 1.52)
for k in range(n):
    x = -52 + (k + 0.5) * 104 / n
    fr.append(lobi(x, Y_JOS - 1.85, 4, 0.30, 0.29, math.pi / 4, 7))
placa([[(-52, Y_JOS - 2.9), (52, Y_JOS - 2.9), (52, Y_JOS - 0.85), (-52, Y_JOS - 0.85)]] + fr, AURVECHI, 0.22, 0.05, 1.28, 'friză')
cutie(-52, 52, Y_JOS - 2.95, Y_JOS - 0.8, 0.9, 1.05, ROSU, 0, 'fund de friză')
for cx in CX:
    # plăcuță cu margini în lobi, ca o foiță de aur
    b = lobi(cx, Y_JOS - 1.85, 4, 1.25, 1.12, 0, 18)
    placa([b], AUR, 0.5, 0.12, 1.75, 'plăcuță')
    placa([lobi(cx, Y_JOS - 1.85, 4, 1.20, 0.86, 0, 18)], EMAIL, 0.10, 0.02, 2.06, 'email')
    matura(lobi(cx, Y_JOS - 1.85, 4, 1.22, 0.96, 0, 18), [(a, d2 + 2.06) for a, d2 in profil_mic(0.10, 0.3)], AUR, True, 'marginea plăcuței')

# panoul de cerneală
YP0, YP1 = sus(55.4), Y_JOS - 4.6
cutie(-52, 52, sus(60), Y_JOS - 3.6, -1.6, 0.35, LEMN, 0.05, 'rama panoului')
cutie(-47.6, 47.6, YP0 + 0.6, YP1 - 0.5, 0.30, 0.42, CERNEALA, 0, 'panou')
matura([(-47.6, YP0 + 0.6), (-47.6, YP1 - 0.5), (47.6, YP1 - 0.5), (47.6, YP0 + 0.6)], [(a * 0.6, b * 0.5 + 0.95) for a, b in profil_mare(0.8, 0.8)], AUR, True, 'rama de aur')

for sx in (-1, 1):
    for sy, y in ((1, YP0 + 1.15), (-1, YP1 - 1.05)):
        p, f = [], frunza(2.6, 0.46, 1.1, 18, 7, 3, 0.3)
        for r, m in ((-math.pi / 2, 1.0), (-math.pi / 4, 0.62), (0, 0.80)): p.append(asaza(f, 0, 0, 0, r, 0, m))
        p.append(bila(0.1, 0.1, 0.1, 0.24, 7))
        vs = [([(sx * 47.0 - sx * a, b, y + sy * c) for a, b, c in v], q) for v, q in p]
        o = aduna(vs, AUR, 'colț', 60, 0.05); o.location = V(0, 0, 0.55)

# fereastra cu lumina care e indiciu: ramă de aur și sticlă aprinsă
XV, YV, WV, HV = -40.6, YP0 + 1.45, 3.0, 9.4
STICLA, nt, b = material('sticlă'); L = nt.links; poz, _ = baza(nt)
mp = nod(nt, 'ShaderNodeMapping'); L.new(poz, mp.inputs[0]); mp.inputs['Rotation'].default_value = (0, math.pi / 4, 0); mp.inputs['Scale'].default_value = (0.62, 0, 0.62)
vo = nod(nt, 'ShaderNodeTexVoronoi', feature='F1', distance='CHEBYCHEV'); L.new(mp.outputs[0], vo.inputs['Vector']); vo.inputs['Randomness'].default_value = 0.0; vo.inputs['Scale'].default_value = 1.0
ve = nod(nt, 'ShaderNodeTexVoronoi', feature='F1', distance='CHEBYCHEV'); L.new(mp.outputs[0], ve.inputs['Vector']); ve.inputs['Randomness'].default_value = 0.0; ve.inputs['Scale'].default_value = 1.0
sc = nod(nt, 'ShaderNodeSeparateColor'); L.new(vo.outputs['Color'], sc.inputs[0])
gl = rampa(nt, [(0.0, (0.006, 0.035, 0.34)), (0.5, (0.012, 0.085, 0.66)), (1.0, (0.050, 0.220, 1.0))]); L.new(sc.outputs[0], gl.inputs[0])
nz = zgomot(nt, poz, 2.2, 5, 0.6); gz = rampa(nt, [(0.3, (0.55, 0.55, 0.55)), (0.75, (1.25, 1.25, 1.25))]); L.new(nz, gz.inputs[0])
c1 = amestec(nt, 1.0, gl.outputs[0], gz.outputs[0], 'MULTIPLY')
pl = rampa(nt, [(0.445, (1, 1, 1)), (0.462, (0, 0, 0))]); L.new(ve.outputs['Distance'], pl.inputs[0])
c2 = amestec(nt, 1.0, c1, pl.outputs[0], 'MULTIPLY')
b.inputs['Base Color'].default_value = (0.005, 0.008, 0.02, 1); L.new(c2, b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 2.1; b.inputs['Roughness'].default_value = 0.2
placa([ogiva(XV, YV + HV - 4.1, WV, 4.1, 20, YV)], STICLA, 0.10, 0.0, 0.62, 'sticla')
matura(ogiva(XV, YV + HV - 4.1, WV + 0.16, 4.3, 24, YV), [(a, b2 + 1.10) for a, b2 in profil_mare(0.42, 0.40)], AUR, nume='rama ferestrei')
matura([(XV - WV - 0.7, YV - 0.05), (XV + WV + 0.7, YV - 0.05)], [(a, b2 + 1.25) for a, b2 in profil_mic(0.30, 0.7)], AUR, nume='pervaz')
matura([(XV, YV), (XV, YV + HV - 4.1 + 0.4)], [(a, b2 + 0.85) for a, b2 in profil_mic(0.13, 0.25)], AUR, nume='menou')
for sg in (-1, 1): matura(ogiva(XV + sg * WV / 2, YV + HV - 4.1 - 0.5, WV / 2 - 0.02, 1.9, 14, YV), [(a, b2 + 0.85) for a, b2 in profil_mic(0.12, 0.25)], AUR, nume='arc de fereastră')
matura(cerc(XV, YV + HV - 1.75, 0.95, 36), [(a, b2 + 0.85) for a, b2 in profil_mic(0.12, 0.25)], AUR, True, 'ochi de fereastră')

# lumânarea: arde cât e timpul de vot
XL, YL = 0.0, YP0 + 0.62
strung([(1.75, 0), (1.80, 0.18), (1.55, 0.34), (0.55, 0.62), (0.42, 1.0), (0.62, 1.2), (0.42, 1.4), (0.42, 1.7), (1.25, 2.05), (1.36, 2.25), (1.20, 2.36), (0.0, 2.36)], AUR, 40, XL, YL, 2.6, 'sfeșnic')
CEARA, nt, b = material('ceară'); b.inputs['Base Color'].default_value = (0.80, 0.60, 0.32, 1); b.inputs['Roughness'].default_value = 0.42
b.inputs['Subsurface Weight'].default_value = 0.55; b.inputs['Subsurface Radius'].default_value = (1.2, 0.5, 0.2); b.inputs['Subsurface Scale'].default_value = 0.6
b.inputs['Emission Color'].default_value = (1.0, 0.50, 0.16, 1); b.inputs['Emission Strength'].default_value = 0.05
hl = 6.1; vs, fs, na, nh = [], [], 40, 40
for i in range(nh + 1):
    for j in range(na):
        a = math.tau * j / na; cur = max(0, math.sin(a * 3 + 1) * math.sin(a * 5)) ** 2
        r = 0.80 + 0.10 * cur * (1 if i / nh > 0.35 + 0.4 * abs(math.sin(a * 2)) else 0.2); h = hl * i / nh + (0.10 * math.sin(a * 2 + 0.6) + 0.05 * math.sin(a * 5) if i == nh else 0)
        vs.append(V(XL + r * math.sin(a), YL + 2.3 + h, 2.6 + r * math.cos(a)))
for i in range(nh):
    for j in range(na): fs.append((i * na + j, i * na + (j + 1) % na, (i + 1) * na + (j + 1) % na, (i + 1) * na + j))
vs.append(V(XL, YL + 2.3 + hl - 0.22, 2.6)); fs += [(nh * na + j, nh * na + (j + 1) % na, len(vs) - 1) for j in range(na)]
pune('lumânare', vs, fs, CEARA, 60)
FITIL = fa_vopsea('fitil', (0.01, 0.006, 0.004), (0.02, 0.012, 0.008)); strung([(0.07, 0), (0.06, 0.55), (0.0, 0.58)], FITIL, 8, XL, YL + 2.3 + hl - 0.2, 2.6, 'fitil')
FLA, nt, b = material('flacără'); b.inputs['Base Color'].default_value = (0, 0, 0, 1); g = nod(nt, 'ShaderNodeNewGeometry'); se = nod(nt, 'ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Position'], se.inputs[0])
yf = YL + 2.3 + hl + 0.12; mr = nod(nt, 'ShaderNodeMapRange'); nt.links.new(se.outputs[2], mr.inputs[0]); mr.inputs[1].default_value = yf; mr.inputs[2].default_value = yf + 2.3
rf = rampa(nt, [(0.0, (0.10, 0.16, 0.9)), (0.14, (1.0, 0.36, 0.06)), (0.42, (1.0, 0.70, 0.28)), (0.75, (1.0, 0.52, 0.12)), (1.0, (0.9, 0.22, 0.03))]); nt.links.new(mr.outputs[0], rf.inputs[0])
nt.links.new(rf.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 9.0
fl = strung([(0.0, 0)] + [(0.46 * math.sin(math.pi * u ** 0.62) ** 0.9 * (1 - 0.25 * u), 2.3 * u) for u in [k / 18 for k in range(1, 18)]] + [(0.0, 2.3)], FLA, 24, XL, yf, 2.6, 'flacără')
fl.visible_shadow = False
lf = bpy.data.lights.new('lf', 'POINT'); lf.energy = 900; lf.color = (1.0, 0.56, 0.22); lf.shadow_soft_size = 0.5; ol = bpy.data.objects.new('lf', lf); COL.objects.link(ol); ol.location = V(XL, yf + 1.0, 4.2)

# cărțile
for i, cx in enumerate(CX):
    if i < len(CARTI):
        im = bpy.data.images.load(CARTI[i]); m, nt, b = material(f'carte {i}')
        t = nod(nt, 'ShaderNodeTexImage', image=im); nt.links.new(t.outputs[0], b.inputs['Base Color'])
        b.inputs['Roughness'].default_value = 0.7
        nt.links.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 0.30
    else:
        m = fa_vopsea(f'pergament {i}', (0.44, 0.34, 0.20), (0.66, 0.54, 0.36), 0.75, 0.5)
    o = pune('carte', [V(cx - CARTE_W / 2, Y_CARTE - CARTE_H / 2, -1.2), V(cx + CARTE_W / 2, Y_CARTE - CARTE_H / 2, -1.2), V(cx + CARTE_W / 2, Y_CARTE + CARTE_H / 2, -1.35), V(cx - CARTE_W / 2, Y_CARTE + CARTE_H / 2, -1.35)], [(0, 1, 2, 3)], m, 0)
    u = o.data.uv_layers.new(name='uv')
    for k, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): u.data[k].uv = c
    o.modifiers.new('g', 'SOLIDIFY').thickness = 0.12

print('IMPARTIRE', dict(cx=[round(50 + c, 2) for c in CX], w=round(CARTE_W, 2), h=round(CARTE_H, 2), sus=round(28.125 - (Y_CARTE + CARTE_H / 2), 2), litera=round(28.125 - (Y_JOS - 1.85), 2), panou=[round(28.125 - (YP1 - 0.5), 2), round(28.125 - (YP0 + 0.6), 2)]))

lumina('SPOT', (-60, 62, 80), (-17, 6, 0), 560000, (1.0, 0.77, 0.46), 6, con=0.80)
lumina('AREA', (46, 16, 58), (16, 4, 0), 9500, (1.0, 0.68, 0.40), 26)
lumina('AREA', (-6, -30, 54), (0, -8, 0), 5200, (0.70, 0.78, 1.0), 40)
lumina('AREA', (0, 46, 10), (0, 16, -2), 6500, (1.0, 0.84, 0.58), 26)
randeaza(IESIRE, LAT, round(LAT * 9 / 16), ESANT, 100)

# Piesele care se mișcă ori își schimbă culoarea pe ecran: vitraliul în culoarea aleasă, sfeșnicul, ceara și flacăra, chenarele.
# Toate au fondul gol. blender -b --factory-startup -P atelier/piese.py -- <piesa> <iesire.png> <latime> <esantioane>
#   piesa: fereastra-<culoarea ori stins> | sfesnic | ceara | flacara | chenar | buton
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from unelte import *
arg = sys.argv[sys.argv.index('--') + 1:]
PIESA, IESIRE, LAT, ESANT = arg[0], os.path.abspath(arg[1]), int(arg[2]), int(arg[3])
AURIU = fa_aur('aur de piesă', (0.93, 0.57, 0.165), (0.30, 0.05, 0.02), (0.050, 0.020, 0.007), 0.60, (0.17, 0.36))
AURIU2 = fa_aur('aur de piesă, mai vechi', (0.74, 0.45, 0.14), (0.24, 0.04, 0.02), (0.045, 0.020, 0.008), 0.52, (0.22, 0.44))
OGLINDA = [(-1, (0.02, 0.012, 0.008)), (-0.1, (0.09, 0.05, 0.03)), (0.25, (0.45, 0.28, 0.14)), (0.7, (1.0, 0.76, 0.42)), (1, (1.0, 0.86, 0.60))]


def burta(p, q, s, n=12):  # arcul dintre două puncte, umflat cu s spre stânga drumului
    (x0, y0), (x1, y1) = p, q; l = math.dist(p, q); ux, uy = (x1 - x0) / l, (y1 - y0) / l; r = (l * l / 4 + s * s) / (2 * s)
    cx, cy = (x0 + x1) / 2 - uy * (s - r), (y0 + y1) / 2 + ux * (s - r)
    a0, a1 = math.atan2(y0 - cy, x0 - cx), math.atan2(y1 - cy, x1 - cx)
    if s > 0:
        while a1 > a0: a1 -= math.tau
    else:
        while a1 < a0: a1 += math.tau
    return [(cx + abs(r) * math.cos(a0 + (a1 - a0) * i / n), cy + abs(r) * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


def intors(c, x, y, u):  # rotește și mută un contur
    return [(x + a * math.cos(u) - b * math.sin(u), y + a * math.sin(u) + b * math.cos(u)) for a, b in c]


if PIESA.startswith('fereastra'):
    CUL = PIESA.split('-', 1)[1]
    TONURI = {  # întunecat, mijlociu, luminos; cât luminează; plumbul dintre geamuri
        'rosu': ((0.150, 0.0030, 0.0030), (0.470, 0.0085, 0.0070), (0.95, 0.045, 0.022), 2.3, 0),
        'portocaliu': ((0.360, 0.0380, 0.0), (0.760, 0.1050, 0.0), (1.0, 0.200, 0.0), 1.05, 0),
        'galben': ((0.560, 0.2500, 0.0), (0.900, 0.4700, 0.0), (1.0, 0.640, 0.0), 1.15, 0),
        'verde': ((0.0030, 0.0750, 0.0140), (0.0110, 0.2500, 0.0420), (0.065, 0.600, 0.110), 2.3, 0),
        'albastru': ((0.0050, 0.0300, 0.3000), (0.0100, 0.0750, 0.6000), (0.045, 0.210, 1.0), 2.3, 0),
        'violet': ((0.0600, 0.0070, 0.2100), (0.1900, 0.0240, 0.5600), (0.440, 0.120, 1.0), 2.3, 0),
        'alb': ((0.4400, 0.4300, 0.3900), (0.8000, 0.7800, 0.7100), (1.0, 0.985, 0.930), 2.0, 0),
        'negru': ((0.0010, 0.0010, 0.0016), (0.0040, 0.0036, 0.0060), (0.012, 0.011, 0.018), 1.0, 0.55),
        'stins': ((0.0100, 0.0130, 0.0260), (0.0170, 0.0210, 0.0400), (0.030, 0.036, 0.062), 0.35, 0),
    }[CUL]
    L, H = 24.0, 36.0
    y0 = -H / 2 + 2.3; W = 8.4; YS = y0 + 14.6; HA = 13.8          # pragul, jumătatea deschiderii, nașterea și înălțimea arcului

    def geam(nume, scara=0.40, roata=None):
        # ochiuri rotunde legate în plumb; fiecare geam are tonul lui, dar toate țin de aceeași culoare
        m, nt, b = material(nume); K = nt.links; poz, _ = baza(nt); s = nod(nt, 'ShaderNodeSeparateXYZ'); K.new(poz, s.inputs[0]); X, Y = s.outputs[0], s.outputs[2]
        if roata:
            dx, dy = mat_calc(nt, 'SUBTRACT', X, roata[0]), mat_calc(nt, 'SUBTRACT', Y, roata[1])
            u = mat_calc(nt, 'MULTIPLY', mat_calc(nt, 'ARCTAN2', dy, dx), 12 / math.tau); w = mat_calc(nt, 'MULTIPLY', mat_calc(nt, 'SQRT', mat_calc(nt, 'ADD', mat_calc(nt, 'MULTIPLY', dx, dx), mat_calc(nt, 'MULTIPLY', dy, dy))), 0.62)
        else:
            u = mat_calc(nt, 'MULTIPLY', mat_calc(nt, 'ADD', X, mat_calc(nt, 'MULTIPLY', Y, 0.70)), scara); w = mat_calc(nt, 'MULTIPLY', mat_calc(nt, 'SUBTRACT', X, mat_calc(nt, 'MULTIPLY', Y, 0.70)), scara)
        fu, fw = (mat_calc(nt, 'SUBTRACT', mat_calc(nt, 'FRACT', q), 0.5) for q in (u, w))
        cb = nod(nt, 'ShaderNodeCombineXYZ'); K.new(mat_calc(nt, 'FLOOR', u), cb.inputs[0]); K.new(mat_calc(nt, 'FLOOR', w), cb.inputs[1])
        alb = nod(nt, 'ShaderNodeTexWhiteNoise', noise_dimensions='2D'); K.new(cb.outputs[0], alb.inputs['Vector'])
        r = mat_calc(nt, 'SQRT', mat_calc(nt, 'ADD', mat_calc(nt, 'MULTIPLY', fu, fu), mat_calc(nt, 'MULTIPLY', fw, fw)))
        # în mijlocul geamului, un ochi mai luminos, cu un inel pictat
        ochi = rampa(nt, [(0.0, (1, 1, 1)), (0.16, (0.72, 0.72, 0.72)), (0.24, (0.30, 0.30, 0.30)), (0.265, (0.0, 0.0, 0.0)), (0.30, (0.42, 0.42, 0.42)), (0.60, (0.30, 0.30, 0.30))]); K.new(r, ochi.inputs[0])
        se = nod(nt, 'ShaderNodeSeparateColor'); K.new(ochi.outputs[0], se.inputs[0])
        nz = zgomot(nt, poz, 0.55, 4, 0.55, 0.4)
        ton = mat_calc(nt, 'ADD', mat_calc(nt, 'MULTIPLY', alb.outputs['Value'], 0.46), mat_calc(nt, 'ADD', mat_calc(nt, 'MULTIPLY', se.outputs[0], 0.40), mat_calc(nt, 'MULTIPLY', nz, 0.16)))
        cul = rampa(nt, [(0.14, TONURI[0]), (0.52, TONURI[1]), (1.0, TONURI[2])]); K.new(ton, cul.inputs[0])
        a = mat_calc(nt, 'MAXIMUM', mat_calc(nt, 'ABSOLUTE', fu), mat_calc(nt, 'ABSOLUTE', fw)); pl = rampa(nt, [(0.452, (0, 0, 0)), (0.470, (1, 1, 1))]); K.new(a, pl.inputs[0])
        plumb = TONURI[4]; c = amestec(nt, pl.outputs[0], cul.outputs[0], (plumb, plumb * 0.80, plumb * 0.52) if plumb else tuple(q * 0.05 for q in TONURI[0]))
        # lumina de afară: mai tare sus, în mijloc
        g = mat_calc(nt, 'MULTIPLY_ADD', mat_calc(nt, 'SUBTRACT', Y, y0), 0.016, 0.52)
        b.inputs['Base Color'].default_value = (*(q * 0.25 for q in TONURI[1]), 1); K.new(c, b.inputs['Emission Color']); K.new(mat_calc(nt, 'MULTIPLY', g, TONURI[3]), b.inputs['Emission Strength'])
        b.inputs['Roughness'].default_value = 0.16
        return m

    # traforul: două ferestre lungi, iar deasupra lor o roză atinsă de amândouă și de arcul mare
    raza = lambda w, h: (h * h + w * w) / (2 * w)
    a1 = W / 2; h1 = 1.52 * a1; yl = YS - 1.7; xl = a1; R, R1 = raza(W, HA), raza(a1, h1)
    jos_, sus_ = YS, YS + HA                                       # caută înălțimea la care roza le atinge pe toate trei
    for _ in range(60):
        yr = (jos_ + sus_) / 2; s_ = math.hypot(R - W, yr - YS) + math.hypot(xl + R1 - a1, yr - yl)
        jos_, sus_ = (yr, sus_) if s_ < R + R1 else (jos_, yr)
    RR = R - math.hypot(R - W, yr - YS); bara = 0.40; rr = RR - bara          # raza rozei cu tot cu inelul ei
    a = a1 - bara; varf = yl + h1 - bara * 1.7
    P1 = (-0.46 * a, yl + 0.70 * a)
    st = [(-a, y0 + 0.02), (-a, yl)] + burta((-a, yl), P1, 0.24 * a, 12)[1:] + burta(P1, (0, varf), 0.21 * a, 16)[1:]
    lung = st + [(-x, y) for x, y in st[::-1]][1:]
    def petala(r0, r1, d):
        m = r0 + (r1 - r0) * 0.60; l_ = r1 - r0
        return burta((r0, 0), (m, d), 0.06 * l_, 6) + burta((m, d), (r1, 0), 0.24 * l_, 12)[1:] + burta((r1, 0), (m, -d), 0.24 * l_, 12)[1:] + burta((m, -d), (r0, 0), 0.06 * l_, 6)[1:-1]
    gauri = [[(x + sg * xl, y) for x, y in lung] for sg in (-1, 1)] + [intors(petala(rr * 0.33, rr, rr * 0.265), 0, yr, math.pi / 2 + k * math.pi / 4) for k in range(8)] + [cerc(0, yr, rr * 0.22, 30)]
    def jum(w, h, yj, y):
        e = (h * h - w * w) / (2 * w); q = w + e; t = y - yj
        return -1.0 if t < 0 or t > h else math.sqrt(max(0, q * q - t * t)) - e
    mare = lambda y: jum(W - bara, HA - bara * 1.4, YS, y); mic = lambda y: jum(a1 + bara * 0.6, h1 + bara, yl, y)
    roata = lambda y: math.sqrt(max(0, (RR + 0.22) ** 2 - (y - yr) ** 2)) if abs(y - yr) < RR + 0.22 else -1.0
    def regiune(stanga, dreapta, ya, yb, n=70, prag=0.20):
        A, B = [], []
        for k in range(n + 1):
            y = ya + (yb - ya) * k / n; l, r = stanga(y), dreapta(y)
            if r - l > prag: A.append((l, y)); B.append((r, y))
        return A + B[::-1] if len(A) > 3 else None
    r1 = regiune(lambda y: max(roata(y), (xl + mic(y)) if mic(y) >= 0 else -9, 0.0), mare, YS + 0.2, yr, 90)
    if r1: gauri += [[(sg * x, y) for x, y in r1] for sg in (-1, 1)]
    r2 = regiune(lambda y: -(xl - mic(y)) if mic(y) >= 0 else -xl, lambda y: (xl - mic(y)) if mic(y) >= 0 else xl, yl + 0.6, yr - RR - 0.30, 50, 0.24)
    if r2: gauri.append(r2)
    r3 = regiune(lambda y: -mare(y), mare, yr + RR + 0.30, YS + HA, 40, 0.24)
    if r3: gauri.append(r3)
    contur = ogiva(0, YS, W + 0.05, HA + 0.05, 40, y0)
    placa([contur] + gauri, AURIU2, 0.62, 0.10, 0.0, 'trafor')
    for g in gauri: matura(g, [(q * 0.85, w + 0.36) for q, w in profil_mic(0.15, 0.25)], AURIU, True, 'fir')
    # geamurile, în spatele traforului
    def plan(nume, x0, x1, ya, yb, d, m): return pune(nume, [V(x0, ya, d), V(x1, ya, d), V(x1, yb, d), V(x0, yb, d)], [(0, 1, 2, 3)], m, 0)
    contur2 = ogiva(0, YS, W - 0.02, HA - 0.02, 40, y0)
    pune('geam', [V(x, y, -0.55) for x, y in contur2], [tuple(range(len(contur2)))], geam('geam'), 0)
    roz = cerc(0, yr, rr + 0.18, 60); pune('geamul rozei', [V(x, y, -0.50) for x, y in roz], [tuple(range(60))], geam('geam de roză', roata=(0, yr)), 0)
    # medalioanele: câte două în fiecare fereastră, cu o stea luminoasă
    SM, nt, b = material('stea de sticlă'); b.inputs['Base Color'].default_value = (0, 0, 0, 1); lum = {'negru': (0.60, 0.48, 0.32), 'stins': TONURI[2]}.get(CUL, (1.0, 0.88, 0.64))
    b.inputs['Emission Color'].default_value = (*lum, 1); b.inputs['Emission Strength'].default_value = {'negru': 0.8, 'stins': 0.5}.get(CUL, 1.55); b.inputs['Roughness'].default_value = 0.2
    FM, nt, b = material('geam de medalion'); inch = tuple(0.62 * p_ + 0.38 * q_ for p_, q_ in zip(TONURI[0], TONURI[1])); b.inputs['Base Color'].default_value = (*(q * 0.3 for q in inch), 1)
    b.inputs['Emission Color'].default_value = (*inch, 1); b.inputs['Emission Strength'].default_value = TONURI[3] * 0.72; b.inputs['Roughness'].default_value = 0.16
    for sg in (-1, 1):
        for ym in (y0 + 3.6, y0 + 10.0):
            c = lobi(sg * xl, ym, 4, 1.42, 1.30, math.pi / 4, 14)
            pune('medalion', [V(x, y, -0.44) for x, y in c], [tuple(range(len(c)))], FM, 0)
            matura(c, [(q * 0.9, w - 0.18) for q, w in profil_mic(0.17, 0.26)], AURIU, True, 'chenar de medalion')
            s8 = [(sg * xl + (1.72 if k % 2 == 0 else 0.62) * math.cos(math.pi / 2 + k * math.pi / 8), ym + (1.72 if k % 2 == 0 else 0.62) * math.sin(math.pi / 2 + k * math.pi / 8)) for k in range(16)]
            pune('stea', [V(x, y, -0.40) for x, y in s8], [tuple(range(16))], SM, 0)
            matura(s8, [(q * 0.5, w - 0.30) for q, w in profil_mic(0.10, 0.14)], AURIU2, True, 'plumbul stelei')
    # rama: ciubuc mare, fir de aur, frunze pe creastă și prag
    matura(ogiva(0, YS, W + 0.78, HA + 0.86, 44, y0 - 0.1), [(q, w + 0.75) for q, w in profil_mare(0.80, 1.0)], AURIU, nume='rama')
    matura(ogiva(0, YS, W + 0.10, HA + 0.10, 44, y0), [(q, w + 0.35) for q, w in profil_mic(0.13, 0.4)], AURIU, nume='fir din rama')
    cale = ogiva(0, YS, W + 1.50, HA + 1.70, 70); p, f = [], frunza(2.05, 0.78, 2.7, 20, 9, 2.5, 0.34); n = len(cale)
    for k in range(7):
        for s in (0, 1):
            u = 0.06 + 0.42 * (k + 0.2) / 7; idx = int(u * (n - 1)); idx = idx if s == 0 else n - 1 - idx
            (xa, ya), (xb, yb) = cale[max(0, idx - 1)], cale[min(n - 1, idx + 1)]; t = math.atan2(yb - ya, xb - xa)
            p.append(asaza(f, cale[idx][0], cale[idx][1], 0.60, t + (0.55 if s == 0 else -0.55), (-1 if s == 0 else 1) * 0.95, 1.0))
    aduna(p, AURIU, 'creastă', 60, 0.14)
    fleuron(0, YS + HA + 1.55, 0.6, 1.15)
    cutie(-W - 2.1, W + 2.1, y0 - 1.35, y0 - 0.05, -0.6, 1.9, AURIU2, 0.10, 'prag')
    for y, g in ((y0 - 0.12, 0.42), (y0 - 1.30, 0.34)): matura([(-W - 2.2, y), (W + 2.2, y)], [(q, w + 2.0) for q, w in profil_mic(g, 0.9)], AURIU, nume='pervaz')
    fr = []
    for k in range(13): fr += [bila((k - 6) * 1.62, y0 - 0.72, 1.92, 0.24, 8)]
    aduna(fr, AURIU, 'bobițe', 70)
    lumina('SPOT', (-46, 58, 70), (0, 2, 0), 560000, (1.0, 0.80, 0.50), 9, con=1.0)
    lumina('AREA', (-12, 46, 30), (0, 6, 0), 6200, (1.0, 0.86, 0.60), 10)
    lumina('AREA', (40, 6, 46), (4, 0, 0), 5200, (1.0, 0.72, 0.44), 12)
    lumina('AREA', (-4, -46, 44), (0, -8, 0), 5200, (0.58, 0.70, 1.0), 26)
    randeaza(IESIRE, LAT, round(LAT * H / L), ESANT, L, 0.30, True, [(-1, (0.03, 0.018, 0.010)), (-0.12, (0.30, 0.18, 0.09)), (0.10, (0.62, 0.40, 0.20)), (0.6, (1.0, 0.76, 0.42)), (1, (1.0, 0.86, 0.60))])

elif PIESA in ('sfesnic', 'ceara', 'flacara'):
    # aceeași scenă de 8 × 24 pentru toate trei, ca să se potrivească una peste alta
    L, H = 8.0, 24.0; y0 = -H / 2 + 0.4; hl = 17.0; yc = y0 + 2.75
    if PIESA == 'sfesnic':
        strung([(2.75, 0), (2.85, 0.22), (2.50, 0.44), (0.80, 0.80), (0.58, 1.30), (0.92, 1.55), (0.58, 1.80), (0.60, 2.10), (1.85, 2.50), (2.05, 2.78), (1.80, 2.95), (1.35, 2.80), (0.0, 2.75)], AURIU, 56, 0, y0, 0, 'sfeșnic')
        p, f = [], frunza(0.9, 0.42, 2.6, 12, 7, 2, 0.35)
        for k in range(10): u = k * math.tau / 10; p.append(asaza(f, 1.30 * math.sin(u), y0 + 2.05, 1.30 * math.cos(u), 0, u, 0.8))
        aduna(p, AURIU, 'frunze', 60, 0.04)
    if PIESA == 'ceara':
        CEARA, nt, b = material('ceară'); b.inputs['Base Color'].default_value = (0.80, 0.60, 0.32, 1); b.inputs['Roughness'].default_value = 0.42
        b.inputs['Subsurface Weight'].default_value = 0.55; b.inputs['Subsurface Radius'].default_value = (1.4, 0.6, 0.25); b.inputs['Subsurface Scale'].default_value = 0.7
        b.inputs['Emission Color'].default_value = (1.0, 0.50, 0.16, 1); b.inputs['Emission Strength'].default_value = 0.05
        vs, fs, na, nh = [], [], 72, 80
        cur = lambda a: 0.10 * max(0, math.sin(a * 2 + 0.4)) ** 6 + 0.13 * max(0, math.sin(a * 3 + 2.2)) ** 8
        lungi = lambda a: 0.22 + 0.20 * (0.5 + 0.5 * math.sin(a * 5 + 1.0)) + 0.16 * (0.5 + 0.5 * math.sin(a * 2 + 0.7))
        for i in range(nh + 1):
            for j in range(na):
                a = math.tau * j / na; dinsus = 1 - i / nh; g = max(0, 1 - (dinsus / lungi(a)) ** 6) if dinsus < lungi(a) else 0
                r = 1.02 + cur(a) * g; h = hl * i / nh + (0.13 * math.sin(a * 2 + 0.6) + 0.07 * math.sin(a * 5) if i == nh else 0)
                vs.append(V(r * math.sin(a), yc + h, r * math.cos(a)))
        for i in range(nh):
            for j in range(na): fs.append((i * na + j, i * na + (j + 1) % na, (i + 1) * na + (j + 1) % na, (i + 1) * na + j))
        vs.append(V(0, yc + hl - 0.30, 0)); fs += [(nh * na + j, nh * na + (j + 1) % na, len(vs) - 1) for j in range(na)]
        pune('ceară', vs, fs, CEARA, 60)
        FITIL = fa_vopsea('fitil', (0.01, 0.006, 0.004), (0.02, 0.012, 0.008)); strung([(0.09, 0), (0.08, 0.70), (0.0, 0.74)], FITIL, 10, 0, yc + hl - 0.28, 0, 'fitil')
    yf = yc + hl + 0.18
    if PIESA == 'flacara':
        FLA, nt, b = material('flacără'); b.inputs['Base Color'].default_value = (0, 0, 0, 1); g = nod(nt, 'ShaderNodeNewGeometry'); se = nod(nt, 'ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Position'], se.inputs[0])
        mr = nod(nt, 'ShaderNodeMapRange'); nt.links.new(se.outputs[2], mr.inputs[0]); mr.inputs[1].default_value = yf; mr.inputs[2].default_value = yf + 3.3
        rf = rampa(nt, [(0.0, (0.16, 0.10, 0.45)), (0.10, (1.0, 0.20, 0.01)), (0.30, (1.0, 0.58, 0.10)), (0.62, (1.0, 0.42, 0.03)), (1.0, (0.9, 0.12, 0.0))]); nt.links.new(mr.outputs[0], rf.inputs[0])
        nt.links.new(rf.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 2.6
        strung([(0.0, 0)] + [(0.62 * math.sin(math.pi * u ** 0.60) ** 0.9 * (1 - 0.25 * u), 3.3 * u) for u in [k / 24 for k in range(1, 24)]] + [(0.0, 3.3)], FLA, 32, 0, yf, 0, 'flacără')
    else:
        l = bpy.data.lights.new('lf', 'POINT'); l.energy = 620; l.color = (1.0, 0.56, 0.22); l.shadow_soft_size = 0.5; o = bpy.data.objects.new('lf', l); COL.objects.link(o); o.location = V(0, yf + 1.4, 0.9)
        lumina('SPOT', (-46, 58, 70), (0, 0, 0), 520000, (1.0, 0.80, 0.52), 8, con=1.0)
        lumina('AREA', (30, 6, 40), (0, 0, 0), 5200, (1.0, 0.70, 0.44), 14)
        lumina('AREA', (-20, -20, 40), (0, -6, 0), 3000, (0.58, 0.70, 1.0), 20)
    randeaza(IESIRE, LAT, round(LAT * H / L), ESANT, L, 0.24, True, OGLINDA)

elif PIESA in ('chenar', 'buton'):
    # chenare pentru border-image: colțurile rămân, laturile se întind. Lumina e aceeași pe toată lungimea laturilor.
    # chenar: 16 × 16, colțul de 4; buton: 10 × 10, colțul de 2
    L = 16.0 if PIESA == 'chenar' else 10.0; q = L / 2
    if PIESA == 'chenar':
        m = q - 0.62; c = [(-m, -m), (-m, m), (m, m), (m, -m)]
        matura(c, [(a * 0.56, b * 0.62 + 0.55) for a, b in profil_mare(1.0, 1.0)], AURIU, True, 'ramă', 50)
        for sx in (-1, 1):
            for sy in (-1, 1):
                x, y = sx * m, sy * m
                placa([lobi(x, y, 4, 0.34, 0.33, 0, 16)], AURIU, 0.40, 0.09, 0.62, 'plăcuță') if False else None
                p, f = [], frunza(2.5, 0.50, 1.1, 18, 7, 3, 0.3)
                for r, s in ((math.pi / 2, 1.0), (math.pi / 4, 0.60), (0.0, 1.0)):
                    p.append(asaza(f, 0, 0, 0, r - math.pi / 2, 0, s))
                p.append(bila(0.12, 0.12, 0.10, 0.27, 8))
                aduna([([(sx * -1 * a + x + sx * -0.10, b, sy * -1 * c_ + y + sy * -0.10) for a, b, c_ in v], k) for v, k in p], AURIU, 'colț', 60, 0.05).location = V(0, 0, 0.62)
    else:
        def rotund(m, r, n=8):
            o = []
            for cx, cy, a0 in ((-m + r, m - r, math.pi), (m - r, m - r, math.pi / 2), (m - r, -m + r, 0), (-m + r, -m + r, -math.pi / 2)):
                o += [(cx + r * math.cos(a0 - k * math.pi / 2 / n), cy + r * math.sin(a0 - k * math.pi / 2 / n)) for k in range(n + 1)]
            return o
        matura(rotund(q - 0.42, 0.62), [(-0.36, -0.40), (-0.36, 0.0), (-0.30, 0.04), (-0.20, 0.04)] + rol(0.06, 0.06, 0.26, 176, -4, 14) + [(0.36, 0.0), (0.36, -0.45)], AURIU, True, 'ramă', 50)
    def soare(dir_, put, cul, unghi):
        l = bpy.data.lights.new('s', 'SUN'); l.energy = put; l.color = cul; l.angle = unghi; o = bpy.data.objects.new('s', l); COL.objects.link(o)
        from mathutils import Vector
        o.rotation_euler = (-Vector(V(*dir_))).to_track_quat('-Z', 'Y').to_euler()
    soare((-0.55, 0.75, 0.75), 5.2, (1.0, 0.80, 0.50), 0.18); soare((0.7, 0.1, 0.8), 1.3, (1.0, 0.72, 0.44), 0.5); soare((-0.1, -0.8, 0.8), 1.0, (0.58, 0.70, 1.0), 0.6)
    randeaza(IESIRE, LAT, LAT, ESANT, L, 0.30, True, OGLINDA)

# Logo-urile jocului Arcana Ecclesiae, sculptate în aur, sticlă colorată și ceară. Le pornește sculpteaza.sh.
#   blender -b --factory-startup -P atelier/logo/sigla.py -- <piesa> <iesire.png> <puncte pe unitate> <esantioane>
#   catedrala           32 × 38: biserica singură; roza și ușa luminată fac împreună o gaură de cheie
#   catedrala-cuvinte   78 × 50: biserica și numele sub ea („Taina”)
#   cheie               118 × 27: roza e capul cheii, biserica îi e floarea, numele stă pe tijă („Cheia”)
#   trei                42 × 42: cele trei ferestre; panglica cu numele o pune sculpteaza.sh („Trei lumini”)
#   initiala            82 × 30: inițială de manuscris și numele pe două rânduri („Inițiala”, logo-ul jocului)
#   initiala-rand       160 × 30: același logo, cu numele pe un singur rând
#   pecete              32 × 42: pecete bisericească de ceară („Pecetea”)
# Cu MASCA=1 iese, în loc de sculptură, unde e fiecare geam: roșu = cele galbene, verde = cele roșii, albastru = cele albastre.
import os, sys
AICI = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [AICI, os.path.dirname(AICI)]
from unelte import *
from vitraliu import TONURI
import forme as F
arg = sys.argv[sys.argv.index('--') + 1:]
PIESA, IESIRE, PPU, ESANT = arg[0], os.path.abspath(arg[1]), float(arg[2]), int(arg[3])
OGLINDA = [(-1, (0.03, 0.018, 0.010)), (-0.30, (0.10, 0.055, 0.03)), (0.02, (0.52, 0.33, 0.16)), (0.35, (0.80, 0.55, 0.28)), (0.7, (1.0, 0.78, 0.45)), (1, (1.0, 0.86, 0.60))]
AURIU = fa_aur('auriu', (0.92, 0.61, 0.22), uzura=0.62, asprime=(0.20, 0.40))
LITERE = fa_aur('aur de litere', (1.0, 0.74, 0.33), uzura=0.92, asprime=(0.22, 0.36))
FIR = fa_aur('fir', (0.98, 0.70, 0.30), uzura=0.9, asprime=(0.16, 0.30))
FOND = fa_vopsea('fond', (0.006, 0.010, 0.030), (0.012, 0.022, 0.060), 0.5)
cercs = lambda x, y, r, n=72: cerc(x, y, r, n)[::-1]

def fa_zid(nume, H, L_, x0=0.0, y0=0.0, adanc=0.9):
    # aur bătut în formă de zid: rânduri de blocuri țesute, cu rosturi scobite
    m = fa_aur(nume, (1.0, 0.70, 0.29), uzura=0.90, asprime=(0.24, 0.40)); nt = m.node_tree; K = nt.links; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    g = nod(nt, 'ShaderNodeNewGeometry'); s = nod(nt, 'ShaderNodeSeparateXYZ'); K.new(g.outputs['Position'], s.inputs[0])
    v = mat_calc(nt, 'DIVIDE', mat_calc(nt, 'SUBTRACT', s.outputs[2], y0), H); rand = mat_calc(nt, 'FLOOR', v)
    u = mat_calc(nt, 'ADD', mat_calc(nt, 'DIVIDE', mat_calc(nt, 'SUBTRACT', s.outputs[0], x0), L_), mat_calc(nt, 'MULTIPLY', rand, 0.5))
    fv, fu = mat_calc(nt, 'ABSOLUTE', mat_calc(nt, 'SUBTRACT', mat_calc(nt, 'FRACT', v), 0.5)), mat_calc(nt, 'ABSOLUTE', mat_calc(nt, 'SUBTRACT', mat_calc(nt, 'FRACT', u), 0.5))
    dv, du = mat_calc(nt, 'MULTIPLY', mat_calc(nt, 'SUBTRACT', 0.5, fv), H), mat_calc(nt, 'MULTIPLY', mat_calc(nt, 'SUBTRACT', 0.5, fu), L_)
    dd = mat_calc(nt, 'MINIMUM', dv, du); h = rampa(nt, [(0.0, (0, 0, 0)), (0.05, (0.45, 0.45, 0.45)), (0.11, (0.86, 0.86, 0.86)), (0.20, (1, 1, 1))]); K.new(mat_calc(nt, 'DIVIDE', dd, H), h.inputs[0])
    cb = nod(nt, 'ShaderNodeCombineXYZ'); K.new(mat_calc(nt, 'FLOOR', u), cb.inputs[0]); K.new(rand, cb.inputs[1]); w = nod(nt, 'ShaderNodeTexWhiteNoise', noise_dimensions='2D'); K.new(cb.outputs[0], w.inputs['Vector'])
    vechi = b.inputs['Normal'].links[0].from_socket if b.inputs['Normal'].links else None
    bu = nod(nt, 'ShaderNodeBump'); bu.inputs['Strength'].default_value = adanc; bu.inputs['Distance'].default_value = H * 0.075; K.new(h.outputs[0], bu.inputs['Height'])
    if vechi: K.new(vechi, bu.inputs['Normal'])
    K.new(bu.outputs['Normal'], b.inputs['Normal'])
    cul = b.inputs['Base Color'].links[0].from_socket
    um = rampa(nt, [(0.0, (0.20, 0.13, 0.08)), (0.045, (0.52, 0.44, 0.36)), (0.11, (1, 1, 1))]); K.new(mat_calc(nt, 'DIVIDE', dd, H), um.inputs[0])
    c1 = amestec(nt, 1.0, cul, um.outputs[0], 'MULTIPLY'); ton = rampa(nt, [(0.0, (0.80, 0.76, 0.70)), (1.0, (1.10, 1.08, 1.04))]); K.new(w.outputs['Value'], ton.inputs[0])
    K.new(amestec(nt, 1.0, c1, ton.outputs[0], 'MULTIPLY'), b.inputs['Base Color'])
    return m

GEAMURI = {}                                                              # materialele de sticlă, pe culori: din ele se face masca

def geam(nume, ton, cx, cy, R, putere=1.0, ochiuri=0.0, plin=0.20):
    # sticlă pictată, luminată din spate: mai aprinsă spre (cx, cy), cu unde în ea; ochiuri: mărimea romburilor legate în plumb
    TON = TONURI[ton]; m, nt, b = material(nume); K = nt.links; poz, _ = baza(nt); GEAMURI.setdefault(ton, []).append(m)
    s = nod(nt, 'ShaderNodeSeparateXYZ'); K.new(poz, s.inputs[0])
    dx, dy = mat_calc(nt, 'SUBTRACT', s.outputs[0], cx), mat_calc(nt, 'SUBTRACT', s.outputs[2], cy)
    r = mat_calc(nt, 'DIVIDE', mat_calc(nt, 'SQRT', mat_calc(nt, 'ADD', mat_calc(nt, 'MULTIPLY', dx, dx), mat_calc(nt, 'MULTIPLY', dy, dy))), R)
    n = mat_calc(nt, 'ADD', mat_calc(nt, 'MULTIPLY', zgomot(nt, poz, 0.9 / max(1, R / 6), 5, 0.6, 0.8), 0.7), mat_calc(nt, 'MULTIPLY', mat_calc(nt, 'SUBTRACT', 1.0, r), 0.55))
    if ochiuri:
        u, w = (mat_calc(nt, 'DIVIDE', mat_calc(nt, op, s.outputs[0], mat_calc(nt, 'MULTIPLY', s.outputs[2], 0.68)), ochiuri) for op in ('ADD', 'SUBTRACT'))
        cb = nod(nt, 'ShaderNodeCombineXYZ'); K.new(mat_calc(nt, 'FLOOR', u), cb.inputs[0]); K.new(mat_calc(nt, 'FLOOR', w), cb.inputs[1])
        al = nod(nt, 'ShaderNodeTexWhiteNoise', noise_dimensions='2D'); K.new(cb.outputs[0], al.inputs['Vector'])
        n = mat_calc(nt, 'ADD', n, mat_calc(nt, 'MULTIPLY', mat_calc(nt, 'SUBTRACT', al.outputs['Value'], 0.5), 0.34))
        a = mat_calc(nt, 'MAXIMUM', *(mat_calc(nt, 'ABSOLUTE', mat_calc(nt, 'SUBTRACT', mat_calc(nt, 'FRACT', q), 0.5)) for q in (u, w)))
        pl = rampa(nt, [(0.440, (0, 0, 0)), (0.465, (1, 1, 1))]); K.new(a, pl.inputs[0])
    c = rampa(nt, [(plin, TON[0]), (plin + 0.24, TON[1]), (plin + 0.60, TON[2])]); K.new(n, c.inputs[0]); cul = c.outputs[0]
    if ochiuri: cul = amestec(nt, pl.outputs[0], cul, tuple(q * 0.05 for q in TON[0]))
    b.inputs['Base Color'].default_value = (*(q * 0.25 for q in TON[1]), 1); K.new(cul, b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = TON[3] * putere
    b.inputs['Roughness'].default_value = 0.18
    return m

def lumina_usii(nume, cx, cy, R, putere=1.6, raze=26):
    # lumina care iese pe ușă: albă-aurie jos, în prag, tot mai caldă în sus, cu raze în ea
    m, nt, b = material(nume); K = nt.links; poz, _ = baza(nt); GEAMURI.setdefault('galben', []).append(m)
    s = nod(nt, 'ShaderNodeSeparateXYZ'); K.new(poz, s.inputs[0]); dx, dy = mat_calc(nt, 'SUBTRACT', s.outputs[0], cx), mat_calc(nt, 'SUBTRACT', s.outputs[2], cy)
    r = mat_calc(nt, 'DIVIDE', mat_calc(nt, 'SQRT', mat_calc(nt, 'ADD', mat_calc(nt, 'MULTIPLY', dx, dx), mat_calc(nt, 'MULTIPLY', dy, dy))), R)
    a = mat_calc(nt, 'ARCTAN2', dy, dx); dungi = mat_calc(nt, 'MULTIPLY', mat_calc(nt, 'SINE', mat_calc(nt, 'MULTIPLY', a, raze)), 0.055)
    q = mat_calc(nt, 'ADD', r, dungi)
    c = rampa(nt, [(0.0, (1.0, 0.94, 0.70)), (0.20, (1.0, 0.74, 0.24)), (0.55, (0.95, 0.40, 0.03)), (1.0, (0.50, 0.12, 0.002))]); K.new(q, c.inputs[0])
    b.inputs['Base Color'].default_value = (0.10, 0.05, 0.0, 1); K.new(c.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = putere; b.inputs['Roughness'].default_value = 0.5
    return m

def pe_x(profil, mat, x, y, d, seg=48, nume='strung', neted=38):
    # piesă strunjită cu axul culcat: profil = (raza, x)
    vs, fs, q = [], [], len(profil)
    for i in range(seg):
        a = math.tau * i / seg
        for r, h in profil: vs.append(V(x + h, y + r * math.cos(a), d + r * math.sin(a)))
    for i in range(seg):
        j = (i + 1) % seg
        for s in range(q - 1): fs.append((i * q + s, i * q + s + 1, j * q + s + 1, j * q + s))
    return pune(nume, vs, fs, mat, neted)

def rasucita(x0, x1, y, d, r, pas=3.4, fire=3, mat=None):
    # bară răsucită, ca stâlpii altarului, dar culcată
    nz, na = int((x1 - x0) * 10), 60; vs, fs = [], []
    for i in range(nz + 1):
        h = x0 + (x1 - x0) * i / nz
        for j in range(na):
            a = math.tau * j / na; f = fire * (a + math.tau * (h - x0) / (pas * fire)); rr = r * (0.80 + 0.26 * abs(math.cos(f / 2)) ** 0.62)
            vs.append(V(h, y + rr * math.cos(a), d + rr * math.sin(a)))
    for i in range(nz):
        for j in range(na): fs.append((i * na + j, (i + 1) * na + j, (i + 1) * na + (j + 1) % na, i * na + (j + 1) % na))
    return pune('bară', vs, fs, mat or AURIU, 70)

def boabe(locuri, raza, mat=None): return aduna([bila(x, y, d, raza * k, 9) for x, y, d, k in locuri], mat or FIR, 'boabe', 60)

def rozeta(cx, cy, d, R, tonuri=('rosu', 'albastru'), n=8, perle=32, putere=0.42, mijloc='galben'):
    # roza: traforul de aur, sticla din spate, inelul cu bobițe
    ST = {t: geam('geam ' + t, t, cx, cy, R, putere) for t in set(tonuri) | {mijloc}}
    rp = 0.715 * R; des = math.pi / n * 0.80
    pet = lambda k, m=1.0: F.petala(cx, cy, R * 0.335 / m, rp * m, math.pi / 2 + k * math.tau / n, des * m, 0.10, 18)
    ochi = lambda k, m=1.0: cerc(cx + R * 0.822 * math.cos(math.pi / 2 + (k + 0.5) * math.tau / n), cy + R * 0.822 * math.sin(math.pi / 2 + (k + 0.5) * math.tau / n), R * 0.044 * m, 20)
    inima = F.lobi(cx, cy, 4, R * 0.095, R * 0.090, math.pi / 4, 12)
    dalta([cerc(cx, cy, R * 0.92, 120)] + [pet(k)[::-1] for k in range(n)] + [ochi(k)[::-1] for k in range(n)] + [inima[::-1]], LITERE, R * 0.085, d, R * 0.016, TESIT(R * 0.050, R * 0.040), 'trafor')
    for k in range(n):
        placa([pet(k, 1.05)], ST[tonuri[k % len(tonuri)]], 0.05, 0.0, d - R * 0.05, 'geam')
        placa([ochi(k, 1.2)], ST[mijloc], 0.05, 0.0, d - R * 0.05, 'geam')
    placa([cerc(cx, cy, R * 0.24, 40)], ST[mijloc], 0.05, 0.0, d - R * 0.05, 'geam')
    # nervura subțire de pe petale și inelul din mijloc
    pl = [(-0.012 * R, -0.03 * R), (-0.010 * R, 0.0), (0.0, 0.006 * R), (0.010 * R, 0.0), (0.012 * R, -0.03 * R)]
    matura(cercs(cx, cy, R * 0.535, 96), pl, AURVECHI, True, 'plumb', 60).location = V(0, 0, d - R * 0.030)
    for k in range(n): a = math.pi / 2 + k * math.tau / n; matura([(cx + R * q * math.cos(a), cy + R * q * math.sin(a)) for q in (0.535, 0.80)], pl, AURVECHI, False, 'plumb', 60).location = V(0, 0, d - R * 0.030)
    matura(cercs(cx, cy, R * 0.262), [(-0.035 * R, -0.02 * R)] + rol(0, 0.03 * R, 0.030 * R, 180, 0, 8) + [(0.035 * R, -0.02 * R)], FIR, True, 'inel').location = V(0, 0, d + R * 0.04)
    pr = [(-0.075, -0.10), (-0.075, 0.030)] + [(a / 100, b / 100) for a, b in rol(-4.2, 4.2, 3.0, 190, 20, 8)] + [(0.010, 0.040), (0.030, 0.030)] + [(a / 100, b / 100) for a, b in rol(6.2, 4.0, 3.2, 180, 0, 8)] + [(0.105, 0.010), (0.105, -0.10)]
    matura(cercs(cx, cy, R * 0.93, 120), [(a * R, b * R) for a, b in pr], AURIU, True, 'ramă', 50).location = V(0, 0, d)
    if perle: boabe([(cx + R * 0.943 * math.cos(k * math.tau / perle), cy + R * 0.943 * math.sin(k * math.tau / perle), d + R * 0.055, 1) for k in range(perle)], R * 0.026)

def bisericuta(x, y, d, s=1.0):
    # floarea cheii: o biserică în picioare pe tijă. x = mijlocul, y = baza, s = mărimea (1: lată de 10, înaltă de 15)
    P = lambda *pp: [(x + a * s, y + b * s) for a, b in pp]; T = lambda c: [(x + a * s, y + b * s) for a, b in c]
    CALD = geam('lumină caldă', 'galben', x, y + 3 * s, 8 * s, 0.75); ALB = geam('lumină albastră', 'albastru', x, y + 5.6 * s, 2 * s, 0.5)
    # nava: fronton ascuțit, roză și portal
    placa([P((-2.7, 0), (2.7, 0), (2.7, 5.2), (0, 9.4), (-2.7, 5.2)), T(F.ogiva(0, 1.7, 0.98, 1.55, 12, 0.35))[::-1], T(cerc(0, 5.15, 0.98, 32))[::-1]], LITERE, 1.5 * s, 0.09 * s, d + 0.25 * s, 'nava')
    placa([T(F.ogiva(0, 1.7, 1.1, 1.7, 12, 0.3))], CALD, 0.05, 0, d + 0.65 * s, 'lumină'); placa([T(cerc(0, 5.15, 1.1, 32))], ALB, 0.05, 0, d + 0.65 * s, 'lumină')
    matura(P((2.95, 5.0), (0, 9.62), (-2.95, 5.0)), [(-0.26 * s, -0.5 * s), (-0.26 * s, 0.1 * s)] + rol(0, 0.12 * s, 0.24 * s, 180, 0, 8) + [(0.26 * s, -0.5 * s)], FIR, False, 'fronton', 50).location = V(0, 0, d + 0.95 * s)
    matura(T(F.ogiva(0, 1.7, 1.12, 1.75, 12, 0.35))[::-1], [(-0.12 * s, -0.1 * s)] + rol(0, 0.0, 0.13 * s, 180, 0, 6) + [(0.12 * s, -0.1 * s)], FIR, False, 'chenar', 50).location = V(0, 0, d + 1.02 * s)
    matura(T(cercs(0, 5.15, 1.12, 32)), [(-0.12 * s, -0.1 * s)] + rol(0, 0.0, 0.13 * s, 180, 0, 6) + [(0.12 * s, -0.1 * s)], FIR, True, 'chenar', 50).location = V(0, 0, d + 1.02 * s)
    for k in range(3):
        a = k * math.pi / 3; matura(P((0.95 * math.cos(a), 5.15 + 0.95 * math.sin(a)), (-0.95 * math.cos(a), 5.15 - 0.95 * math.sin(a))), [(-0.06 * s, 0), (0, 0.07 * s), (0.06 * s, 0)], FIR, False, 'spiță').location = V(0, 0, d + 0.80 * s)
    for sx in (-1, 1):
        cx = 3.75 * sx; w = 1.28
        placa([P((cx - w, 0), (cx + w, 0), (cx + w, 6.9), (cx - w, 6.9)), T(F.ogiva(cx, 5.25, 0.42, 0.75, 10, 3.6))[::-1], T(F.ogiva(cx, 2.1, 0.42, 0.75, 10, 0.75))[::-1]], LITERE, 2.2 * s, 0.09 * s, d + 0.45 * s, 'turn')
        for yy in (3.5, 0.65): placa([P((cx - 0.55, yy), (cx + 0.55, yy), (cx + 0.55, yy + 2.6), (cx - 0.55, yy + 2.6))], CALD, 0.05, 0, d + 1.0 * s, 'lumină')
        for yy, r in ((3.02, 0.16), (6.85, 0.24)): cutie(x + (cx - w - r) * s, x + (cx + w + r) * s, y + (yy - 0.17) * s, y + (yy + 0.17) * s, d - 0.8 * s, d + (1.60 + r) * s, FIR, 0.06 * s, 'brâu')
        strung([(1.62 * s, 0), (0.10 * s, 4.7 * s), (0.0, 4.72 * s)], LITERE, 4, x + cx * s, y + 7.0 * s, d + 0.45 * s, 'săgeată', math.pi / 4, 20)
        p, f = [], frunza(0.52 * s, 0.19 * s, 4.3, 10, 5, 2, 0.35)
        for k in range(5):
            t = (k + 0.3) / 5; rr = 1.62 * s * (1 - t)
            for q in (0, 1, 3): a = math.pi / 4 + q * math.pi / 2 - (math.pi / 2 if q == 3 else 0) * 0; p.append(asaza(f, x + cx * s + rr * math.sin(a), y + 7.0 * s + 4.7 * s * t, d + 0.45 * s + rr * math.cos(a), 0, a, 1.0 - 0.4 * t))
        aduna(p, FIR, 'frunze', 60, 0.03 * s); aduna([bila(x + cx * s, y + 11.95 * s, d + 0.45 * s, 0.30 * s, 10)], FIR, 'măr', 60)
    placa([T(F.cruce(0, 11.5, 1.22, 0.20, 0.34))], FIR, 0.42 * s, 0.07 * s, d + 0.9 * s, 'cruce'); strung([(0.16 * s, 0), (0.16 * s, 1.4 * s)], FIR, 16, x, y + 9.4 * s, d + 0.9 * s, 'picior')
    cutie(x - 5.55 * s, x + 5.55 * s, y - 0.35 * s, y + 0.32 * s, d - 0.9 * s, d + 1.95 * s, FIR, 0.08 * s, 'treaptă')

def dalta(cc, mat, gros=0.8, d=0.0, pas=0.10, forma=None, nume='litere', neted=32, lat_=None):
    # litere cioplite: suprafața urcă de la margine spre mijlocul fiecărei linii, după „forma” (distanța până la margine → înălțimea)
    ar = lambda c: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(c, c[1:] + c[:1])) / 2
    def in_(p, c):
        r = False
        for (x0, y0), (x1, y1) in zip(c, c[1:] + c[:1]):
            if (y0 > p[1]) != (y1 > p[1]) and p[0] < (x1 - x0) * (p[1] - y0) / (y1 - y0) + x0: r = not r
        return r
    # ce e în interiorul altui contur e gol, oricum ar fi fost desenat
    cc = [[tuple(p) for p in c] for c in cc]; ad = [sum(in_(c[0], q) for q in cc if q is not c) % 2 for c in cc]
    cc = [c if (ar(c) > 0) == (a == 0) else c[::-1] for c, a in zip(cc, ad)]; pline, goluri = [c for c in cc if ar(c) > 0], [c for c in cc if ar(c) <= 0]
    for p in sorted(pline, key=ar):
        ale = [g for g in goluri if in_(g[0], p)]; goluri = [g for g in goluri if not any(g is q for q in ale)]
        _dalta([p] + ale, mat, gros, d, pas, forma, nume, neted)

def _dalta(cc, mat, gros, d, pas, forma, nume, neted):
    from mathutils.geometry import delaunay_2d_cdt
    from mathutils import Vector
    pts, muc, A, B = [], [], [], []
    for c in cc:
        c = np.array(c, float); q = []
        for p0, p1 in zip(c, np.roll(c, -1, 0)):       # marginea, împărțită des
            n = max(1, int(np.linalg.norm(p1 - p0) / (pas * 0.75))); q += [p0 + (p1 - p0) * i / n for i in range(n)]
        b0 = len(pts); pts += q; m = len(q); muc += [(b0 + i, b0 + (i + 1) % m) for i in range(m)]; A += q; B += q[1:] + q[:1]
    A, B = np.array(A), np.array(B); AB = B - A; L2 = np.maximum((AB ** 2).sum(1), 1e-12); K = max(200, 1500000 // len(A))
    def dist(P):
        o = np.empty(len(P))
        for i in range(0, len(P), K):
            q = P[i:i + K, None, :] - A[None]; t = np.clip((q * AB).sum(2) / L2, 0, 1); o[i:i + K] = np.sqrt(((q - t[..., None] * AB) ** 2).sum(2).min(1))
        return o
    def inauntru(P):
        o = np.zeros(len(P), bool)
        for i in range(0, len(P), K):
            x, y = P[i:i + K, 0][:, None], P[i:i + K, 1][:, None]
            s_ = (A[:, 1] > y) != (B[:, 1] > y); xi = A[:, 0] + (y - A[:, 1]) * AB[:, 0] / np.where(AB[:, 1] == 0, 1e-12, AB[:, 1]); o[i:i + K] = ((s_ & (x < xi)).sum(1) % 2) == 1
        return o
    # coama: linia din mijlocul literei, unde marginile sunt la fel de departe. O iau din centrele cercurilor care ating marginea
    # și o dau de-a gata plasei, ca muchiile să iasă drepte
    r0 = delaunay_2d_cdt([Vector(p) for p in pts], muc, [], 1, 1e-6); Q0 = np.array([tuple(v) for v in r0[0]]); T0 = np.array([tuple(t) for t in r0[2] if len(t) == 3]); T0 = T0[inauntru(Q0[T0].mean(1))]
    a_, b_, c_ = (Q0[T0[:, k]] for k in range(3)); ba, ca = b_ - a_, c_ - a_; dd = 2 * (ba[:, 0] * ca[:, 1] - ba[:, 1] * ca[:, 0]); dd = np.where(np.abs(dd) < 1e-12, 1e-12, dd); l1, l2 = (ba ** 2).sum(1), (ca ** 2).sum(1)
    CC = a_ + np.stack([(ca[:, 1] * l1 - ba[:, 1] * l2) / dd, (ba[:, 0] * l2 - ca[:, 0] * l1) / dd], 1); RR = np.linalg.norm(CC - a_, axis=1)
    lat_t = {}
    for t, (x, y, z) in enumerate(T0):
        for e in ((x, y), (y, z), (z, x)): lat_t.setdefault((min(e), max(e)), []).append(t)
    seg = [(t[0], t[1]) for (p, q), t in lat_t.items() if len(t) == 2 and np.linalg.norm(Q0[p] - Q0[q]) > 0.70 * max(RR[t[0]], RR[t[1]]) and np.linalg.norm(CC[t[0]] - CC[t[1]]) < 6 * pas]
    nod_ = {}; BIS = []; nb = len(pts); u_ = pas * 0.30
    if seg:
        cap = sorted({t for q in seg for t in q}); bun = dict(zip(cap, inauntru(CC[cap]) & (dist(CC[cap]) > pas * 0.12)))
        def al(t):
            k = tuple(np.round(CC[t] / u_).astype(int))
            if k not in nod_: nod_[k] = nb + len(BIS); BIS.append(CC[t])
            return nod_[k]
        for p, q in seg:
            if bun[p] and bun[q]:
                p, q = al(p), al(q)
                if p != q: muc.append((p, q))
    pts += BIS; BIS = np.array(BIS).reshape(-1, 2)
    def liber(R):
        if not len(BIS) or not len(R): return R
        o = np.ones(len(R), bool)
        for i in range(0, len(R), 2000): o[i:i + 2000] = (((R[i:i + 2000, None, :] - BIS[None]) ** 2).sum(2).min(1) > (0.55 * pas) ** 2)
        return R[o]
    # inele paralele cu marginea, apoi o plasă rară în mijloc
    nor = np.stack([-AB[:, 1], AB[:, 0]], 1) / np.sqrt(L2)[:, None]; M_ = (A + B) / 2; P = [np.array(pts)]
    for k in range(1, 40):
        e = pas * 0.95 * k * (1 + 0.05 * k)
        R = M_ + nor * e if k % 2 else A + nor * e
        R = R[(np.abs(dist(R) - e) < pas * 0.12)]; R = R[inauntru(R)]
        if not len(R): break
        # la colțurile ieșite punctele se îndesesc: păstrez câte unul
        _, u = np.unique(np.round(R / (pas * 0.55)).astype(int), axis=0, return_index=True); P.append(liber(R[u]))
    lo, hi = A.min(0), A.max(0); g = pas * 1.0; gx, gy = np.meshgrid(np.arange(lo[0], hi[0], g), np.arange(lo[1], hi[1], g * 0.866)); gx[1::2] += g / 2
    G = np.stack([gx.ravel(), gy.ravel()], 1); G = G[inauntru(G)]; G = liber(G[dist(G) > pas * 0.8])
    T_ = np.concatenate(P[1:]) if len(P) > 1 else np.zeros((0, 2))
    if len(T_) and len(G):
        ocupat = set(map(tuple, np.round(T_ / (pas * 0.9)).astype(int))); G = np.array([p for p, k in zip(G, map(tuple, np.round(G / (pas * 0.9)).astype(int))) if k not in ocupat]).reshape(-1, 2)
    P = np.concatenate(P + [G]); r = delaunay_2d_cdt([Vector(p) for p in P], muc, [], 1, 1e-6)
    Q = np.array([tuple(v) for v in r[0]]); T = np.array([tuple(t) for t in r[2] if len(t) == 3]); T = T[inauntru(Q[T].mean(1))]
    h = np.array([forma(x) for x in dist(Q)]); vs = [V(x, y, d + z) for (x, y), z in zip(Q, h)]; fs = [tuple(t) for t in T]
    for c in cc:                                       # pereții din jur
        b0 = len(vs); m = len(c); vs += [V(x, y, d) for x, y in c] + [V(x, y, d - gros) for x, y in c]; fs += [(b0 + i, b0 + m + i, b0 + m + (i + 1) % m, b0 + (i + 1) % m) for i in range(m)]
    return pune(nume, vs, fs, mat, neted)
TESIT = lambda a, h: (lambda x: h * (1 - (1 - min(x, a) / a) ** 1.7))                      # urcă repede de la margine și se rotunjește spre creastă

def cuvinte(font, em, x, y, d, spatiu=0.24, contur=0.0, pas=0.08, texte=('Arcana', 'Ecclesiae')):
    # cele două cuvinte pe un rând
    cc = F.scris(font, texte[0], em, x, y) + F.scris(font, texte[1], em, x + F.lat(font, texte[0], em) + spatiu * em, y)
    dalta(cc, LITERE, 0.9, d, pas, TESIT(0.062 * em, 0.060 * em))
    return F.lat(font, texte[0], em) + spatiu * em + F.lat(font, texte[1], em)

def fir(puncte, raza, mat, subtiere=None):
    # sârmă de aur prin puncte (x, y, d)
    cu = bpy.data.curves.new('fir', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = raza; cu.bevel_resolution = 4; cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(len(puncte) - 1); n = len(puncte)
    for i, (p, (x, y, d)) in enumerate(zip(sp.points, puncte)):
        p.co = (*V(x, y, d), 1)
        if subtiere: p.radius = subtiere[0] + (subtiere[1] - subtiere[0]) * i / (n - 1)
    cu.materials.append(mat); o = bpy.data.objects.new('fir', cu); COL.objects.link(o)
def lumini(a=1.0, razanta=False):
    from mathutils import Vector
    L_ = (((-0.62, 0.72, 0.34), 5.0, (1.0, 0.86, 0.68), 0.12), ((0.6, -0.2, 0.7), 0.7, (1.0, 0.74, 0.60), 0.6), ((-0.2, -0.8, 0.5), 0.5, (0.70, 0.76, 1.0), 0.6)) if razanta else (((-0.42, 0.82, 0.70), 4.6, (1.0, 0.84, 0.58), 0.18), ((0.7, 0.1, 0.8), 1.25, (1.0, 0.74, 0.46), 0.5), ((-0.25, 0.30, 1.0), 0.16, (1.0, 0.74, 0.42), 0.5), ((-0.1, -0.8, 0.8), 0.6, (0.62, 0.70, 1.0), 0.6))
    for dir_, put, cul, unghi in L_:
        l = bpy.data.lights.new('s', 'SUN'); l.energy = put * a; l.color = cul; l.angle = unghi; o = bpy.data.objects.new('s', l); COL.objects.link(o)
        o.rotation_euler = (-Vector(V(*dir_))).to_track_quat('-Z', 'Y').to_euler()

def catedrala(x, y, d, s=1.0):
    # fațada cu taină: roza și portalul luminat fac împreună gaura cheii. y = pragul; s = 1: lată de 26, înaltă de 34
    T = lambda c: [(x + a * s, y + b * s) for a, b in c]; P = lambda *pp: T(pp)
    YR, RR = 14.6, 4.9                                                    # roza
    LUM = lumina_usii('lumina din portal', x, y + 0.6 * s, 11.5 * s); ZID = fa_zid('zid', 1.42 * s, 3.1 * s, x + 0.2 * s, y); TURLA = fa_zid('turlă', 1.42 * s, 2.45 * s, x + 0.35 * s, y); CALD = geam('lumină caldă', 'galben', x, y + 10 * s, 14 * s, 0.70); ALB = geam('ferestre albastre', 'albastru', x, y + 12 * s, 16 * s, 0.45)
    usa = [(-2.6, YR - 4.0), (-4.30, 0.9), (4.30, 0.9), (2.6, YR - 4.0)]
    u = 0.5; af = math.asin(2.75 / (RR + u)); cheia = arc(0, YR, RR + u, -math.pi / 2 + af, 1.5 * math.pi - af, 60) + [(-4.35, 0.9), (4.35, 0.9)]
    fata = [(-7.4, 0), (7.4, 0), (7.4, 17.4), (0, 27.0), (-7.4, 17.4)]
    placa([P((-13, 0.4), (13, 0.4), (13, 18), (7, 18), (0, 26), (-7, 18), (-13, 18))], FOND, 0.1, 0, d - 1.5 * s, 'fund')
    dalta([P(*fata), T(cheia)[::-1]], ZID, 2.0 * s, d + 0.2 * s, 0.22 * s, TESIT(0.35 * s, 0.22 * s), 'fața')
    # chenarul găurii cheii, un tor gros și un șir de boabe
    matura(T(cheia)[::-1], [(-0.05 * s, -0.8 * s), (-0.05 * s, 0.1 * s)] + rol(0.34 * s, 0.12 * s, 0.36 * s, 180, 0, 9) + [(0.74 * s, -0.4 * s)], FIR, True, 'chenar', 45).location = V(0, 0, d + 0.2 * s)
    rozeta(x, y + YR * s, d - 0.1 * s, RR * s, perle=28, putere=0.55)
    placa([P(*usa)], LUM, 0.05, 0, d - 0.5 * s, 'lumina')
    # treptele
    for k in range(3): cutie(x - (5.2 + k * 0.9) * s, x + (5.2 + k * 0.9) * s, y + (0.55 - k * 0.55) * s, y + (1.05 - k * 0.55) * s, d - 0.8 * s, d + (1.0 + k * 0.75) * s, LITERE, 0.10 * s, 'treaptă')
    # frontonul cu frunze
    sus_ = [(7.9, 16.9), (0, 27.4), (-7.9, 16.9)]
    matura(P(*sus_), [(-0.45 * s, -0.8 * s), (-0.45 * s, 0.1 * s)] + rol(-0.12 * s, 0.10 * s, 0.30 * s, 180, 20, 7) + rol(0.36 * s, 0.05 * s, 0.22 * s, 180, 0, 7) + [(0.60 * s, -0.8 * s)], FIR, False, 'fronton', 45).location = V(0, 0, d + 0.35 * s)
    p, f = [], frunza(1.35 * s, 0.44 * s, 4.2, 14, 7, 2, 0.35)
    for sx in (-1, 1):
        a = math.atan2(10.5, 7.9)
        for k in range(6):
            t = (k + 0.75) / 6.6; p.append(asaza(f, x + sx * 7.9 * (1 - t) * s, y + (16.9 + 10.5 * t + 0.45) * s, d + 0.35 * s, sx * (math.pi / 2 - a) * 0.9 - sx * 0.25, 0 if sx > 0 else math.pi, 1.0))
    aduna(p, FIR, 'frunze', 60, 0.05 * s)
    dalta([T(F.cruce(0, 31.2, 2.15, 0.20, 0.36))], FIR, 0.7 * s, d + 0.4 * s, 0.10 * s, TESIT(0.42 * s, 0.34 * s), 'cruce'); strung([(0.62 * s, 0), (0.50 * s, 0.4 * s), (0.30 * s, 0.7 * s), (0.62 * s, 1.0 * s), (0.62 * s, 1.25 * s), (0.28 * s, 1.5 * s), (0.28 * s, 2.6 * s)], FIR, 24, x, y + 27.2 * s, d + 0.2 * s, 'picior')
    for sx in (-1, 1):
        cx = 10.3 * sx; w = 2.75
        g = [T(F.ogiva(cx, yy, 0.95, 1.7, 14, yj))[::-1] for yy, yj in ((15.0, 11.0), (6.0, 2.4))]
        dalta([P((cx - w, 0), (cx + w, 0), (cx + w, 18.6), (cx - w, 18.6))] + g, TURLA, 3.0 * s, d + 0.9 * s, 0.22 * s, TESIT(0.30 * s, 0.20 * s), 'turn')
        for yy, yj in ((15.0, 11.0), (6.0, 2.4)):
            placa([P((cx - 1.2, yj - 0.2), (cx + 1.2, yj - 0.2), (cx + 1.2, yy + 2), (cx - 1.2, yy + 2))], ALB if yy > 10 else CALD, 0.05, 0, d + 0.35 * s, 'lumină')
            matura(T(F.ogiva(cx, yy, 1.05, 1.85, 14, yj))[::-1], [(-0.10 * s, -0.4 * s), (-0.10 * s, 0.05 * s)] + rol(0.10 * s, 0.05 * s, 0.20 * s, 180, 0, 7) + [(0.32 * s, -0.4 * s)], FIR, False, 'chenar', 45).location = V(0, 0, d + 1.0 * s)
        for yy, r in ((0.45, 0.55), (9.0, 0.32), (18.5, 0.55)): cutie(x + (cx - w - r) * s, x + (cx + w + r) * s, y + (yy - 0.40) * s, y + (yy + 0.40) * s, d - 1.4 * s, d + (1.35 + r) * s, FIR, 0.14 * s, 'brâu')
        strung([(3.35 * s, 0), (0.16 * s, 10.6 * s), (0.0, 10.65 * s)], fa_zid('țiglă', 0.92 * s, 1.35 * s, x, y + 18.9 * s, 0.7), 4, x + cx * s, y + 18.9 * s, d + 0.2 * s, 'săgeată', math.pi / 4, 20)
        p, f = [], frunza(1.05 * s, 0.38 * s, 4.3, 12, 5, 2, 0.35)
        for k in range(6):
            t = (k + 0.35) / 6.3; rr = 3.35 * s * (1 - t)
            for q in (0, 3): a = math.pi / 4 + q * math.pi / 2; p.append(asaza(f, x + cx * s + rr * math.sin(a), y + 18.9 * s + 10.6 * s * t, d + 0.2 * s + rr * math.cos(a), 0, a, 1.0 - 0.45 * t))
        aduna(p, FIR, 'frunze', 60, 0.04 * s); aduna([bila(x + cx * s, y + 29.9 * s, d + 0.2 * s, 0.62 * s, 12)], FIR, 'măr', 60)

if PIESA == 'cheie':
    em = 11.0; W = F.lat('cook', 'Arcana', em) + 0.24 * em + F.lat('cook', 'Ecclesiae', em)
    LAT, INALT = 118.0, 27.0; x0 = -LAT / 2 + 1.2; R = 9.4; yt = -5.2                       # yt: axul tijei
    cx = x0 + R + 1.2; rozeta(cx, yt + 1.2, 0, R)
    xs = cx + R; xt = xs + 1.5
    # gulerul: mai multe inele strunjite
    pe_x([(0.0, -1.2), (0.9, -1.2), (1.05, -0.2), (1.75, 0.0), (1.95, 0.35), (1.75, 0.7), (1.15, 0.85), (1.05, 1.2), (1.40, 1.45), (1.50, 1.75), (1.40, 2.05), (1.0, 2.25), (0.85, 2.9)], AURIU, xs + 0.4, yt, 0)
    xe = xt + 2.0 + W + 3.2
    rasucita(xs + 2.6, xe, yt, 0, 0.98)
    pe_x([(0.85, -0.6), (1.35, -0.3), (1.50, 0.05), (1.35, 0.4), (1.0, 0.6), (1.0, 1.0), (1.75, 1.25), (1.95, 1.6), (1.75, 1.95), (1.0, 2.2), (0.95, 2.6), (0.95, 13.4), (1.45, 13.6), (1.65, 13.95), (1.45, 14.3), (0.85, 14.5), (0.75, 14.9), (1.05, 15.2), (1.20, 15.7), (1.05, 16.2), (0.6, 16.6), (0.0, 16.75)], AURIU, xe, yt, 0)
    bisericuta(xe + 7.95, yt + 0.95, 0, 1.08)
    cuvinte('cook', em, xt + 2.4, yt + 3.35, 0.4)

elif PIESA in ('catedrala', 'catedrala-cuvinte'):
    LAT, INALT = 32.0, 38.0
    if PIESA == 'catedrala': catedrala(0, -16.9, 0, 1.0)
    else:
        em = 11.0; W = F.lat('cook', 'Arcana', em) + 0.24 * em + F.lat('cook', 'Ecclesiae', em); LAT, INALT = 78.0, 50.0
        catedrala(0, -10.6, 0, 1.02); cuvinte('cook', em, -W / 2 + 0.6, -21.4, 0.4)

elif PIESA == 'trei':
    LAT, INALT = 42.0, 42.0; y0 = -20.0
    EMAIL = {'rosu': fa_vopsea('email roșu', (0.10, 0.004, 0.004), (0.20, 0.010, 0.008), 0.25), 'galben': fa_vopsea('email cald', (0.16, 0.05, 0.002), (0.30, 0.11, 0.006), 0.25), 'albastru': fa_vopsea('email albastru', (0.004, 0.018, 0.10), (0.008, 0.040, 0.22), 0.25)}
    pr = [(-0.25, -0.9), (-0.25, 0.10)] + rol(0.10, 0.10, 0.30, 180, 20, 7) + rol(0.78, 0.22, 0.42, 180, 10, 8) + [(1.22, 0.15), (1.30, 0.0), (1.52, 0.0)] + rol(1.74, -0.02, 0.20, 180, 0, 6) + [(1.94, -0.9)]
    for x, ton, h, w in ((-12.3, 'rosu', 0, 4.0), (12.3, 'albastru', 0, 4.0), (0, 'galben', 4.4, 4.3)):
        nast = y0 + 18.2 + h; d = 0.5 if ton == 'galben' else 0; vf = 1.72 * w
        placa([F.ogiva(x, nast, w + 0.3, vf + 0.4, 26, y0 + 3.1)], geam('geam ' + ton, ton, x, nast - 1, 15, {'rosu': 0.40, 'albastru': 0.42, 'galben': 0.62}[ton], 1.9), 0.05, 0, d - 0.35, 'geam')
        matura(F.ogiva(x, nast, w, vf, 30, y0 + 3.4), pr, AURIU, True, 'ramă', 45).location = V(0, 0, d)
        boabe([(px, py, d + 0.10, 1) for px, py in [(x + sx * (w + 1.40), y0 + 3.6 + 1.25 * k) for sx in (-1, 1) for k in range(int((nast - y0 - 3.4) / 1.25) + 1)]], 0.21)
        # medalionul: inel, email și un semn aurit
        my = nast - 3.6; matura(cercs(x, my, 2.75), [(-0.30, -0.4)] + rol(0, 0.1, 0.30, 180, 0, 8) + [(0.42, 0.10), (0.50, -0.4)], FIR, True, 'inel', 45).location = V(0, 0, d + 0.05)
        placa([cerc(x, my, 2.8, 48)], EMAIL[ton], 0.25, 0.0, d + 0.0, 'email')
        if ton == 'galben': sm = [F.cruce(x, my, 1.95, 0.22, 0.42)]
        elif ton == 'rosu': sm = [[(x + a, my + b) for a, b in F.FLACARA]]
        else: sm = [[(x + a, my + b) for a, b in F.PESTELE]]                 # peștele
        if F.aria(sm[0]) < 0: sm = [sm[0][::-1]]
        dalta(sm, LITERE, 0.4, d + 0.35, 0.08, TESIT(0.5, 0.36), 'semn')
        if ton == 'galben': dalta([F.cruce(x, nast + vf + 5.25, 1.75, 0.20, 0.38)], FIR, 0.6, d + 0.5, 0.08, TESIT(0.32, 0.28), 'cruce'); strung([(0.55, 0), (0.42, 0.35), (0.25, 0.6), (0.5, 0.85), (0.5, 1.05), (0.22, 1.25), (0.22, 1.6)], FIR, 24, x, nast + vf + 2.10, d + 0.2, 'picior')
        else: fleuron(x, nast + vf + 2.15, d + 0.2, 1.25)
    for k, r in enumerate((18.9, 19.9)): cutie(-r, r, y0 + 0.75 - k * 0.85, y0 + 1.65 - k * 0.85, -1.4, 1.5 + k * 0.6, LITERE, 0.14, 'prag')

elif PIESA in ('initiala', 'initiala-rand'):
    RAND = PIESA == 'initiala-rand'; em = 22.0 if RAND else 13.2; S = 12.6; LAT, INALT = 160.0 if RAND else 82.0, 30.0; cx, cy = -LAT / 2 + S + 1.2, 0.0
    ALB_ = fa_vopsea('email albastru', (0.004, 0.022, 0.135), (0.010, 0.055, 0.300), 0.22); RO_ = fa_vopsea('email roșu', (0.16, 0.005, 0.006), (0.32, 0.014, 0.012), 0.22)
    pat = lambda q: [(cx - q, cy - q), (cx - q, cy + q), (cx + q, cy + q), (cx + q, cy - q)]
    matura(pat(S - 1.5), [(-0.30, -0.9), (-0.30, 0.10)] + rol(0.05, 0.12, 0.28, 180, 20, 7) + rol(0.72, 0.28, 0.42, 180, 10, 8) + [(1.18, 0.15), (1.42, 0.10)] + rol(1.70, 0.05, 0.24, 180, 0, 6) + [(1.94, -0.9)], AURIU, True, 'ramă', 45)
    placa([pat(S - 1.4)[::-1]], RO_, 0.2, 0, -0.55, 'email'); placa([pat(S - 3.4)[::-1]], ALB_, 0.3, 0, -0.42, 'email')
    matura(pat(S - 3.4), [(-0.16, -0.3)] + rol(0, 0.0, 0.17, 180, 0, 6) + [(0.16, -0.3)], FIR, True, 'fir', 45).location = V(0, 0, -0.25)
    q = S - 2.35; boabe([(cx + sx * q * a, cy + sy * q * b, -0.35, 1) for k in range(-6, 7) for sx, sy, a, b in ((1, 1, k / 6.0, 1), (1, -1, k / 6.0, 1), (1, 1, 1, k / 6.0), (-1, 1, 1, k / 6.0))], 0.27)
    # vrejurile: în fiecare colț câte o spirală cu frunze și boabe
    FR = []
    for sx in (-1, 1):
        for sy, R, ox, oy in ((1, 3.35, 5.55, 5.35), (-1, 2.55, 6.35, 2.0)):
            c0 = (cx + sx * ox, cy + (oy if sy > 0 else -oy))
            p = F.spirala(*c0, 0.55, R, (-math.pi / 2 if sy > 0 else math.pi / 2) , -sx * sy * 1.60, 110)
            fir([(x, y, -0.08) for x, y in p], 0.20, FIR, (0.62, 1.15)); boabe([(*c0, 0.0, 1)], 0.50)
            for k, l in ((38, 1.05), (56, 1.25), (74, 1.45), (92, 1.60)):
                (xa, ya), (xb, yb) = p[k - 1], p[k + 1]; t = math.atan2(yb - ya, xb - xa); af = math.atan2(p[k][1] - c0[1], p[k][0] - c0[0])
                FR += [F.muta(F.frunzulita(l * R / 3.35), p[k][0], p[k][1], 1, af - (0.75 if math.sin(af - t) > 0 else -0.75))]
    dalta(FR, FIR, 0.3, 0.02, 0.08, TESIT(0.30, 0.26), 'frunze')
    A_ = F.scris('uncial', 'A', 1, 0, 0); P_ = np.array([p for c in A_ for p in c]); lo, hi = P_.min(0), P_.max(0); k = 14.6 / (hi[1] - lo[1])
    A_ = [[(cx + (x - (lo[0] + hi[0]) / 2) * k, cy + (y - (lo[1] + hi[1]) / 2) * k) for x, y in c] for c in A_]
    dalta(A_, LITERE, 1.0, 0.45, 0.10, TESIT(1.0, 0.95), 'inițiala')
    TAIE = TESIT(0.062 * em, 0.060 * em)
    if RAND:
        # literele stau pe linia lui A
        dalta(F.rcana(em, cx + S + 2.3, -7.3), LITERE, 0.9, 0.3, 0.12, TAIE)
        dalta(F.scris('cook', 'Ecclesiae', em, cx + S + 2.3 + 2.27 * em, -7.3), LITERE, 0.9, 0.3, 0.12, TAIE)
    else:
        x0 = cx + S + 1.7
        # rândul de sus e mai scurt: îl umple un vrej, cum făceau copiștii
        va, vb = x0 + F.lat('cook', 'Arcana', em) - F.lat('cook', 'A', em) * 0.97 + 1.6, x0 + F.lat('cook', 'Ecclesiae', em) - 0.4; vy = 1.35 + 0.245 * em; n = 120; L_ = vb - va
        und = [(va + L_ * i / n, vy + 1.05 * math.sin(math.tau * 2.0 * i / n) * (1 - 0.35 * i / n)) for i in range(n + 1)]
        fir([(x, y, 0.55) for x, y in und], 0.24, FIR, (1.15, 0.55)); FR = []
        for q in range(8):
            i = int((q + 0.55) / 8 * n); (xa, ya), (xb, yb) = und[i - 1], und[i + 1]; t = math.atan2(yb - ya, xb - xa); FR.append(F.muta(F.frunzulita(2.5 - 0.10 * q), *und[i], 1, t + (0.80 if q % 2 else -0.80)))
        for q in (-0.75, 0, 0.75): FR.append(F.muta(F.frunzulita(1.9), *und[-1], 1, q))
        dalta(FR, FIR, 0.4, 0.55, 0.08, TESIT(0.36, 0.32), 'frunze'); boabe([(*und[0], 0.6, 1)], 0.46)
        dalta(F.rcana(em, x0, 1.35), LITERE, 0.9, 0.3, 0.09, TAIE)
        dalta(F.scris('cook', 'Ecclesiae', em, x0 + 0.2, -10.9), LITERE, 0.9, 0.3, 0.09, TAIE)

elif PIESA == 'pecete':
    LAT, INALT = 32.0, 42.0; rng = np.random.default_rng(5)
    CEARA, nt, b = material('ceară roșie'); L = nt.links; poz, _ = baza(nt)
    t = rampa(nt, [(0.3, (0.200, 0.0032, 0.0054)), (0.7, (0.330, 0.0078, 0.0096))]); L.new(zgomot(nt, poz, 0.22, 4, 0.5), t.inputs[0])
    ao = umbrire(nt, 1.5); ad = rampa(nt, [(0.18, (0.16, 0.10, 0.10)), (0.62, (0.80, 0.78, 0.78)), (0.90, (1, 1, 1))]); L.new(ao, ad.inputs[0]); L.new(amestec(nt, 1.0, t.outputs[0], ad.outputs[0], 'MULTIPLY'), b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.34; b.inputs['Coat Weight'].default_value = 0.55; b.inputs['Coat Roughness'].default_value = 0.20
    b.inputs['Subsurface Weight'].default_value = 0.22; b.inputs['Subsurface Radius'].default_value = (0.8, 0.1, 0.06); b.inputs['Subsurface Scale'].default_value = 0.5
    bp = nod(nt, 'ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.20; bp.inputs['Distance'].default_value = 0.10; L.new(zgomot(nt, poz, 1.1, 6, 0.6), bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    migdala = F.migdala
    W, H = 12.4, 17.4
    und = [(k, rng.normal() * 0.42 / k ** 0.55, rng.uniform(0, math.tau)) for k in range(2, 13)]
    pata = []
    for i, (x, y) in enumerate(migdala(W + 1.3, H + 0.9, 120)):
        a = math.tau * i / 240; l = math.hypot(x, y); g = 1 + sum(p * math.sin(k * a + f) for k, p, f in und) / l; pata.append((x * g, y * g))
    pata = [tuple(p) for p in F.neteda(pata[::3], 5)]
    dalta([pata], CEARA, 1.2, -0.6, 0.34, TESIT(2.2, 1.5), 'pata', 80)
    d0 = 0.72
    inel = lambda w, h, l, inalt, nume: setattr(matura([tuple(p) for p in migdala(w - l / 2, h - l * 0.6, 140)][::-1], [(-l / 2, -0.7), (-l / 2, -0.05)] + [(-l / 2 * math.cos(math.pi * k / 12), inalt * math.sin(math.pi * k / 12)) for k in range(13)] + [(l / 2, -0.05), (l / 2, -0.7)], CEARA, True, nume, 80), 'location', V(0, 0, d0))
    inel(W, H, 0.95, 0.62, 'rama'); inel(W - 4.05, H - 4.85, 0.62, 0.62, 'rama mică')
    # legenda: literele stau pe un drum paralel cu rama, cu capul în afară
    lt = placa(F.pe_margine((('ARCANA', (0, 2.9), (0.5, -2.7)), ('ECCLESIAE', (0.5, 2.0), (1, -2.3))), 3.28, W - 3.52, H - 4.18), CEARA, 0.9, 0.20, d0 + 0.42, 'legenda').data; lt.offset = 0.02; lt.bevel_resolution = 5
    dalta([F.cruce(0, H - 2.55, 0.92, 0.22, 0.42)], CEARA, 0.5, d0, 0.10, TESIT(0.26, 0.40), 'cruce', 60); dalta([[(0, -H + 3.35), (0.62, -H + 2.55), (0, -H + 1.75), (-0.62, -H + 2.55)][::-1]], CEARA, 0.5, d0, 0.10, TESIT(0.4, 0.35), 'romb', 60)
    # biserica din mijloc, cu gaura cheii scobită în ea
    s_ = 0.555; yb = -4.7; X = lambda c: [(a * s_, yb + b * s_) for a, b in c]
    af = math.asin(2.6 / 4.9); cheia = arc(0, 11.6, 4.5, -math.pi / 2 + af, 1.5 * math.pi - af, 50) + [(-3.7, 1.4), (3.7, 1.4)]
    dalta([X([(-6.3, 0), (6.3, 0), (6.3, 15.6), (0, 24.0), (-6.3, 15.6)]), X(cheia)[::-1]], CEARA, 0.5, d0 + 0.35, 0.13, TESIT(0.36, 0.55), 'fața', 60)
    matura(X([(7.0, 14.9), (0, 24.4), (-7.0, 14.9)]), [(-0.30, -0.6), (-0.30, 0.1)] + rol(0, 0.15, 0.30, 180, 0, 8) + [(0.30, -0.6)], CEARA, False, 'fronton', 60).location = V(0, 0, d0 + 0.75)
    dalta([X(F.lobi(0, 11.6, 6, 1.75, 0.95))], CEARA, 0.4, d0, 0.09, TESIT(0.5, 0.60), 'roza', 60)
    for sx in (-1, 1):
        g = [X(F.ogiva(8.9 * sx, yy, 1.02, 1.7, 10, yj))[::-1] for yy, yj in ((11.9, 9.2), (4.9, 2.0))]
        dalta([X([(8.9 * sx - 2.3, 0), (8.9 * sx + 2.3, 0), (8.9 * sx + 2.3, 15.8), (8.9 * sx - 2.3, 15.8)])] + g, CEARA, 0.6, d0 + 0.45, 0.10, TESIT(0.20, 0.42), 'turn', 60)
        dalta([X([(8.9 * sx - 2.75, 15.8), (8.9 * sx + 2.75, 15.8), (8.9 * sx, 24.6)])], CEARA, 0.6, d0 + 0.45, 0.11, TESIT(0.8, 0.85), 'coif', 60)
    dalta([X(F.cruce(0, 27.0, 2.2, 0.24, 0.44))], CEARA, 0.5, d0 + 0.2, 0.09, TESIT(0.34, 0.60), 'cruce', 60)
    dalta([X([(-12.4, -1.7), (12.4, -1.7), (12.4, -0.3), (-12.4, -0.3)])], CEARA, 0.6, d0 + 0.4, 0.12, TESIT(0.34, 0.50), 'prag', 60)
    # cheia culcată, sub prag, și un trifoi în vârful de jos
    cap, gaura, tija = F.cheita(0, yb - 3.2)
    for c in ([cap, gaura[::-1]], [tija], [F.lobi(0, yb - 5.95, 4, 0.36, 0.42, 0)]): dalta([[tuple(p) for p in q] for q in c], CEARA, 0.5, d0 + 0.1, 0.08, TESIT(0.27, 0.45), 'cheia', 60)

if os.environ.get('MASCA'):
    CARE = {id(m): t for t, l in GEAMURI.items() for m in l}; CUL = {'galben': (1, 0, 0), 'rosu': (0, 1, 0), 'albastru': (0, 0, 1)}
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        nt = m.node_tree; o = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'), None)
        if not o: continue
        e = nod(nt, 'ShaderNodeEmission'); e.inputs[0].default_value = (*CUL.get(CARE.get(id(m)), (0, 0, 0)), 1); nt.links.new(e.outputs[0], o.inputs[0])
    SC.display_settings.display_device = 'sRGB'
    ESANT = 16
lumini(razanta=PIESA == 'pecete')
randeaza(IESIRE, round(LAT * PPU), round(INALT * PPU), ESANT, LAT, 0.48 if PIESA != 'pecete' else 0.32, True, OGLINDA, True)

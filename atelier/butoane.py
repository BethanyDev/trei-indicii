# Butoanele jocului, lucrate ca bijuteriile vechi: email lucios, ramă aurită, fir de aur răsucit și pietre.
#   blender -b --factory-startup -P atelier/butoane.py -- <piesa> <iesire.png> <puncte pe unitate> <esantioane>
#   placa-rosu | placa-albastru              44 × 10: capetele de 11,7 rămân, mijlocul, unde se scrie, se întinde
#   dala | dala-aleasa | camp                 10 × 10, colțurile de 3: laturile și mijlocul se întind
#   nastur-<semn>                             12 × 12, medalion albastru cu semnul în relief
#   nastur-gol-rosu | nastur-gol-albastru     12 × 12, medalionul gol, mare, peste care pagina pune un desen
#   numar-1 … numar-7                         12 × 12, floarea cu patru lobi care stă pe fiecare carte, cu numărul ei
# Lumina e aceeași pe toată lungimea laturilor, ca bucățile întinse să nu se vadă.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from unelte import *
arg = sys.argv[sys.argv.index('--') + 1:]
PIESA, IESIRE, PPU, ESANT = arg[0], os.path.abspath(arg[1]), float(arg[2]), int(arg[3])
OGLINDA = [(-1, (0.02, 0.012, 0.008)), (-0.1, (0.09, 0.05, 0.03)), (0.25, (0.45, 0.28, 0.14)), (0.7, (1.0, 0.76, 0.42)), (1, (1.0, 0.86, 0.60))]
AURIU = fa_aur('auriu', (0.92, 0.61, 0.22), uzura=0.62, asprime=(0.20, 0.40))
FIR = fa_aur('fir', (0.98, 0.70, 0.30), uzura=0.9, asprime=(0.16, 0.30))

def fa_email(nume, c1, c2, asprime=0.10):
    m, nt, b = material(nume); L = nt.links
    poz, _ = baza(nt)
    ton = rampa(nt, [(0.30, c1), (0.75, c2)]); L.new(zgomot(nt, poz, 0.35, 3, 0.5), ton.inputs[0])
    ao = umbrire(nt, 1.3); ad = rampa(nt, [(0.10, (0.25, 0.25, 0.25)), (0.85, (1, 1, 1))]); L.new(ao, ad.inputs[0])
    L.new(amestec(nt, 1.0, ton.outputs[0], ad.outputs[0], 'MULTIPLY'), b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.35; b.inputs['Coat Weight'].default_value = 1.0; b.inputs['Coat Roughness'].default_value = asprime
    return m
EMAIL = {'rosu': ((0.175, 0.0030, 0.0056), (0.225, 0.0044, 0.0078)), 'albastru': ((0.0070, 0.032, 0.165), (0.0100, 0.044, 0.215)), 'noapte': ((0.0046, 0.0120, 0.046), (0.0062, 0.0165, 0.062))}
email = lambda c: fa_email('email ' + c, *EMAIL[c])
def piatra(nume, inchis, aprins):
    # piatră lustruită fără fațete: întunecată sus, iar jos strânge lumina și se aprinde
    m, nt, b = material(nume); L = nt.links; b.inputs['Base Color'].default_value = (*inchis, 1); b.inputs['Roughness'].default_value = 0.12; b.inputs['Coat Weight'].default_value = 1.0; b.inputs['Coat Roughness'].default_value = 0.03
    g = nod(nt, 'ShaderNodeNewGeometry'); se = nod(nt, 'ShaderNodeSeparateXYZ'); L.new(g.outputs['Normal'], se.inputs[0])
    r = rampa(nt, [(0.0, aprins), (0.42, tuple(c * 0.25 for c in aprins)), (0.62, (0, 0, 0))]); L.new(mat_calc(nt, 'MULTIPLY_ADD', se.outputs[2], 0.5, 0.5), r.inputs[0])
    L.new(r.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 0.8
    return m
RUBIN = lambda: piatra('rubin', (0.17, 0.002, 0.008), (0.85, 0.030, 0.045)); SAFIR = lambda: piatra('safir', (0.004, 0.022, 0.150), (0.030, 0.22, 0.95))
def fa_semn():
    # aurul semnelor: mai mat și mai luminos, ca semnul să se citească dintr-o privire
    m, nt, b = material('semn'); L = nt.links; poz, _ = baza(nt)
    t = rampa(nt, [(0.30, (0.80, 0.40, 0.075)), (0.70, (0.95, 0.54, 0.13))]); L.new(zgomot(nt, poz, 1.6, 5, 0.6), t.inputs[0]); L.new(t.outputs[0], b.inputs['Base Color'])
    b.inputs['Metallic'].default_value = 0.55; b.inputs['Roughness'].default_value = 0.34; b.inputs['Emission Color'].default_value = (1.0, 0.50, 0.08, 1); b.inputs['Emission Strength'].default_value = 0.10
    return m
SEMNUL = fa_semn()
FOAIE = lambda: fa_aur('foaie de aur', (0.90, 0.50, 0.115), uzura=0.97, asprime=(0.34, 0.50))
cercs = lambda x, y, r, n=48: cerc(x, y, r, n)[::-1]   # în sensul acelor de ceas: la matura(), „afară” e spre margine

def fir(puncte, raza, mat=FIR, subtiere=None):
    # sârmă de aur prin puncte (x, y, d); „subtiere” spune cât de groasă e la fiecare capăt (1 = întreagă)
    cu = bpy.data.curves.new('fir', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = raza; cu.bevel_resolution = 4; cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(len(puncte) - 1); n = len(puncte)
    for i, (p, (x, y, d)) in enumerate(zip(sp.points, puncte)):
        p.co = (*V(x, y, d), 1)
        if subtiere: a, b_ = subtiere; p.radius = a + (b_ - a) * i / (n - 1)
    cu.materials.append(mat); o = bpy.data.objects.new('fir', cu); COL.objects.link(o)
    return o
def boabe(locuri, raza, mat=FIR):
    return aduna([bila(x, y, d, raza * k, 8) for x, y, d, k in locuri], mat, 'boabe', 60)
def spirala(cx, cy, r0, r1, a0, tururi, n=70):
    return [(cx + (r0 + (r1 - r0) * i / n) * math.cos(a0 + math.tau * tururi * i / n), cy + (r0 + (r1 - r0) * i / n) * math.sin(a0 + math.tau * tururi * i / n)) for i in range(n + 1)]
def bezier(p0, p1, p2, p3, n=18):
    return [tuple(((1 - t) ** 3) * a + 3 * ((1 - t) ** 2) * t * b + 3 * (1 - t) * t * t * c + (t ** 3) * d for a, b, c, d in zip(p0, p1, p2, p3)) for t in [i / n for i in range(n + 1)]]
def soare(dir_, put, cul, unghi):
    l = bpy.data.lights.new('s', 'SUN'); l.energy = put; l.color = cul; l.angle = unghi; o = bpy.data.objects.new('s', l); COL.objects.link(o)
    from mathutils import Vector
    o.rotation_euler = (-Vector(V(*dir_))).to_track_quat('-Z', 'Y').to_euler()
def nestemata(x, y, d, r, mat, perle=10):
    # piatră lustruită, prinsă într-un guler cu bobițe
    aduna([bila(x, y, d + 0.10, r, 20)], mat, 'piatră', 80)
    matura(cercs(x, y, r * 1.02), [(-0.12, -0.35), (-0.10, 0.34)] + rol(0.03, 0.34, 0.13, 180, 0, 8) + [(0.16, 0.10), (0.62, 0.02), (0.70, -0.10), (0.70, -0.5)], AURIU, True, 'guler', 40)
    boabe([(x + (r + 0.46) * math.cos(k * math.tau / perle), y + (r + 0.46) * math.sin(k * math.tau / perle), d + 0.10, 1) for k in range(perle)], 0.19)

# ——— placa mare: capete ca arcul altarului, culcat ———
def contur(H, x0, x1, T, H1):
    # jumătatea de sus a capătului drept: umărul, apoi arcul răsfrânt până în vârf
    r = H - H1
    umar = [(x0 + r * math.sin(t * math.pi / 2), H - r * (1 - math.cos(t * math.pi / 2))) for t in [i / 8 for i in range(9)]]
    return [(0, H)] + umar + bezier((x1, H1), (x1 + 0.62 * T, H1), (x1 + 0.60 * T, 0.42), (x1 + T, 0.0), 22)[0 if x1 > x0 + r else 1:]

if PIESA.startswith('placa-'):
    CARE = PIESA.split('-')[1]; LAT, INALT = 44.0, 10.0
    H, X0, H1, T = 3.72, 11.2, 2.94, 6.7; X1 = X0 + (H - H1) + 0.35
    sf = contur(H, X0, X1, T, H1)
    tot = [(-x, y) for x, y in sf[::-1]][:-1] + sf[:-1] + [(x, -y) for x, y in sf[::-1]][:-1] + [(-x, -y) for x, y in sf][:-1]
    curat = [tot[0]]
    for p in tot[1:]:
        if math.dist(p, curat[-1]) > 1e-4: curat.append(p)
    matura(curat, [(-0.42, -0.60), (-0.42, 0.02), (-0.36, 0.08), (-0.26, 0.08), (-0.22, 0.00), (-0.16, 0.00)] + rol(0.14, 0.12, 0.30, 180, 0, 14) + [(0.46, 0.0), (0.58, -0.04), (0.64, -0.16), (0.64, -0.7)], AURIU, True, 'ramă', 48)
    # emailul: bombat, ca lumina să alunece pe el de sus în jos
    xs = sorted(set([0.0] + [x for x, _ in sf])); inalt = {}
    for x, y in sf: inalt[x] = max(y, inalt.get(x, 0))
    capat = [(x, inalt[x]) for x in sorted(inalt)]
    def h_la(x):
        x = abs(x)
        for (xa, ha), (xb, hb) in zip(capat, capat[1:]):
            if xa <= x <= xb: return ha + (hb - ha) * (x - xa) / max(1e-9, xb - xa)
        return 0.01
    nv = 28; vs, fs = [], []
    bomb = lambda v: 0.55 * (1 - abs(v) ** 2.4) - 0.42
    # peste umăr, emailul trece lin de la o înălțime la alta (ce iese în plus rămâne sub ramă)
    lin = lambda t: t * t * (3 - 2 * t)
    def neted_(x):
        a, b_ = X0 - 1.6, X1 + 1.4
        return h_la(x) if abs(x) <= a or abs(x) >= b_ else H + (h_la(b_) - H) * lin((abs(x) - a) / (b_ - a))
    ix = [(-1 + 2 * i / 240) * capat[-1][0] for i in range(241)]
    for x in ix:
        h = neted_(x)
        for j in range(nv + 1): v = -1 + 2 * j / nv; vs.append(V(x, v * h * 0.985, bomb(v) * min(1, h / H + 0.12)))
    for i in range(len(ix) - 1):
        for j in range(nv): a = i * (nv + 1) + j; fs.append((a, a + 1, a + nv + 2, a + nv + 1))
    pune('email', vs, fs, email(CARE), 80)
    zs = lambda x, y: bomb(min(1, abs(y) / max(0.01, neted_(x)))) * min(1, neted_(x) / H + 0.12) + 0.05
    # firul de aur: din vârf pleacă două ramuri care se răsucesc, cu bobițe la capete
    for s in (-1, 1):
        for q in (-1, 1):
            L3 = lambda l: [(s * x, q * y, zs(x, y)) for x, y in l]
            volta = spirala(13.05, 1.22, 1.02, 0.16, math.radians(-50), 1.55)
            fir(L3(bezier((18.6, 0.06), (16.6, 0.12), (14.9, -0.05), volta[0], 14)[:-1] + volta), 0.135, FIR, (1.0, 0.72))
            fir(L3(bezier((14.35, 0.62), (14.9, 1.05), (15.35, 1.15), (15.62, 0.86), 12)), 0.098, FIR, (1.0, 0.6))
            boabe([(s * x, q * y, zs(x, y) + 0.02, k) for x, y, k in [(volta[-1][0], volta[-1][1], 1.35), (15.62, 0.84, 1.1), (13.7, 2.28, 0.9), (11.55, 0.62, 0.8)]], 0.18)
        boabe([(s * x, 0, zs(x, 0) + 0.02, k) for x, k in [(11.35, 1.25), (10.62, 0.8)]], 0.18)
        nestemata(s * (X1 + T + 0.55), 0, 0.12, 0.86, (SAFIR if CARE == 'rosu' else RUBIN)(), 13)

elif PIESA in ('dala', 'dala-aleasa', 'camp'):
    LAT = INALT = 10.0; q = 5.0 - 0.52; r = 1.15
    # colțuri scobite, ca la plăcile sculptate
    c = []
    for cx, cy, a0 in ((-q, q, 0.0), (q, q, -math.pi / 2), (q, -q, math.pi), (-q, -q, math.pi / 2)):
        c += [(cx + r * math.cos(a0 - math.pi / 2 + k * math.pi / 2 / 10), cy + r * math.sin(a0 - math.pi / 2 + k * math.pi / 2 / 10)) for k in range(11)]
    lat_ = [(-0.30, -0.45), (-0.30, 0.0), (-0.22, 0.03)] + rol(0.04, 0.05, 0.22, 180, 0, 12) + [(0.30, -0.02), (0.34, -0.12), (0.34, -0.5)]
    matura(c, lat_, AURIU if PIESA != 'dala-aleasa' else FIR, True, 'ramă', 48)
    n = 40; vs, fs = [], []
    for i in range(n + 1):
        for j in range(n + 1):
            x, y = -q + 2 * q * i / n, -q + 2 * q * j / n; m = max(abs(x), abs(y)) / q
            vs.append(V(x, y, -0.10 - (0.0 if PIESA != 'dala' else 0.22 * (1 - m ** 4)) + (0.16 * (1 - m ** 3) if PIESA != 'dala' else 0)))
    for i in range(n):
        for j in range(n): a = i * (n + 1) + j; fs.append((a, a + 1, a + n + 2, a + n + 1))
    if PIESA == 'dala': M = email('noapte')
    elif PIESA == 'dala-aleasa': M = FOAIE()
    else: M = fa_vopsea('pergament', (0.62, 0.47, 0.27), (0.86, 0.73, 0.50), 0.75, 0.35)
    o = pune('câmp', vs, fs, M, 80)
    # mijlocul trebuie să se oprească la ramă, și în colțurile scobite
    tai = placa([c], M, 6.0, 0.0, 0.0, 'tăietura'); md = o.modifiers.new('b', 'BOOLEAN'); md.operation = 'INTERSECT'; md.solver = 'EXACT'
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(tai.evaluated_get(dg)); bpy.data.objects.remove(tai)
    t2 = bpy.data.objects.new('t', me); COL.objects.link(t2); t2.rotation_euler = (math.pi / 2, 0, 0); t2.hide_render = True
    so = o.modifiers.new('g', 'SOLIDIFY'); so.thickness = 0.4; so.offset = 1; o.modifiers.move(1, 0); md.object = t2
    boabe([(sx * (q - 0.36), sy * (q - 0.36), 0.02, 1) for sx in (-1, 1) for sy in (-1, 1)], 0.30, AURIU if PIESA != 'dala-aleasa' else FIR)

elif PIESA.startswith('numar-'):
    # Cifrele sunt cele din Grenze (litere/), scoase ca linii în cifre.json: înalte cât 1 și așezate cu mijlocul în 0,0,
    # deci stau exact în centrul florii. Fildeș pe email închis, ca să se citească din fundul sălii.
    import json
    LAT = INALT = 12.0; C = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cifre.json')))[PIESA.split('-')[1]]
    k = 5.55 / 2.37; fl = lambda c, r, pas=26: lobi(0, 0, 4, c * k, r * k, 0, pas)
    placa([fl(1.05, 1.32)], AURIU, 1.2, 0.20, -1.15, 'plăcuță')
    matura(fl(1.05, 1.20)[::-1], [(-0.50, -0.9), (-0.50, 0.02), (-0.42, 0.08), (-0.32, 0.02)] + rol(-0.08, 0.10, 0.23, 180, 0, 12) + [(0.18, 0.0), (0.24, -0.2), (0.24, -0.9)], AURIU, True, 'ramă', 50)
    placa([fl(1.05, 1.12)], email('noapte'), 0.30, 0.0, -0.24, 'email')
    FILDES, nt, b = material('fildeș'); L_ = nt.links; poz, _ = baza(nt)
    t = rampa(nt, [(0.30, (0.88, 0.70, 0.38)), (0.72, (0.98, 0.86, 0.56))]); L_.new(zgomot(nt, poz, 0.9, 5, 0.6), t.inputs[0]); L_.new(t.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.30; b.inputs['Coat Weight'].default_value = 0.6; b.inputs['Coat Roughness'].default_value = 0.12
    b.inputs['Emission Color'].default_value = (1.0, 0.84, 0.50, 1); b.inputs["Emission Strength"].default_value = 0.20
    H = 5.0
    placa([[(x * H, y * H) for x, y in c] for c in C], FILDES, 0.62, 0.09, 0.22, 'cifra')

elif PIESA.startswith('nastur-'):
    LAT = INALT = 12.0; SEMN = PIESA.split('-', 1)[1]; gol = SEMN.startswith('gol-')
    CARE = SEMN.split('-')[1] if gol else 'rosu' if SEMN == 'inchide' else 'albastru'
    R = 5.05
    matura(cercs(0, 0, R, 120), [(-0.62, -0.7), (-0.62, 0.0), (-0.52, 0.05), (-0.42, 0.0)] + rol(-0.18, 0.06, 0.22, 180, 0, 10) + [(0.08, -0.02), (0.16, -0.06), (0.48, -0.06), (0.56, 0.02)] + rol(0.70, 0.0, 0.13, 180, 0, 8) + [(0.84, -0.2), (0.84, -0.8)], AURIU, True, 'inel', 50)
    nb = 72 if gol else 44
    boabe([((R + 0.32) * math.cos(k * math.tau / nb), (R + 0.32) * math.sin(k * math.tau / nb), 0.02, 1) for k in range(nb)], 0.17 if gol else 0.27)
    vs, fs, nr, na = [], [], 24, 96; r0 = R - 0.55
    for i in range(nr + 1):
        u = i / nr
        for j in range(na): a = math.tau * j / na; vs.append(V(r0 * u * math.cos(a), r0 * u * math.sin(a), 0.62 * (1 - u ** 2.2) - 0.52))
    for i in range(nr):
        for j in range(na): fs.append((i * na + j, i * na + (j + 1) % na, (i + 1) * na + (j + 1) % na, (i + 1) * na + j))
    pune('email', vs, fs, email(CARE), 80)
    zs = lambda x, y: 0.62 * (1 - min(1, math.hypot(x, y) / r0) ** 2.2) - 0.47
    if gol:
        # pe margine, un fir în lobi, ca la rozetele de pe altar, dar lăsat subțire
        l = lobi(0, 0, 16, r0 - 1.02, 0.70, math.pi / 2, 10); fir([(x, y, zs(x, y)) for x, y in l + l[:1]], 0.055, FIR)
        boabe([(q_ * math.cos(a), q_ * math.sin(a), zs(q_, 0) + 0.02, 1) for q_ in [r0 - 0.42] for a in [(k + .5) * math.tau / 16 + math.pi / 2 for k in range(16)]], 0.12)
    D = 0.42
    p = lambda *c, gros=0.50, tesit=0.13: placa(list(c), SEMNUL, gros, tesit, D)
    drept = lambda x0, x1, y0, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    def fasie(l, g):   # o bandă de grosime g de-a lungul punctelor
        P = np.array(l, float); d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; n_ = np.stack([-d[:, 1], d[:, 0]], 1) * g / 2
        return [tuple(q_) for q_ in P + n_] + [tuple(q_) for q_ in (P - n_)[::-1]]
    def rotit(l, a, cx=0, cy=0): c_, s_ = math.cos(a), math.sin(a); return [(cx + (x - cx) * c_ - (y - cy) * s_, cy + (x - cx) * s_ + (y - cy) * c_) for x, y in l]
    if SEMN in ('sunet', 'fara-sunet'):
        dx = -0.25 if SEMN == 'sunet' else -0.15
        p([(x + dx, y) for x, y in [(-2.75, -0.85), (-1.75, -0.85), (-0.15, -2.35), (0.10, -2.20), (0.10, 2.20), (-0.15, 2.35), (-1.75, 0.85), (-2.75, 0.85)]])
        if SEMN == 'sunet':
            for r_ in (1.35, 2.55): p(fasie(arc(0.15 + dx, 0, r_, -0.86, 0.86, 18), 0.50))
        else:
            for a in (math.pi / 4, -math.pi / 4): p(rotit(drept(1.95 - 1.35, 1.95 + 1.35, -0.27, 0.27), a, 1.95, 0))
    elif SEMN in ('ecran', 'ecran-mic'):
        for a in range(4):
            col = [(2.55, 2.55), (0.75, 2.55), (0.75, 1.95), (1.95, 1.95), (1.95, 0.75), (2.55, 0.75)]
            if SEMN == 'ecran-mic': col = [(3.35 - x, 3.35 - y) for x, y in col]
            p(rotit(col, a * math.pi / 2))
    elif SEMN == 'pauza':
        for x in (-1.15, 1.15):  # două coloane mici, cu soclu și capitel
            p(drept(x - 0.46, x + 0.46, -1.75, 1.75)); p(drept(x - 0.74, x + 0.74, 1.62, 2.22)); p(drept(x - 0.74, x + 0.74, -2.22, -1.62))
    elif SEMN == 'reia': p([(-1.35, -2.25), (2.35, -0.12), (2.35, 0.12), (-1.35, 2.25), (-1.62, 2.10), (-1.62, -2.10)])
    elif SEMN == 'timp':  # clepsidra, cu un plus
        X = -0.72
        p(drept(X - 1.55, X + 1.55, 2.02, 2.50)); p(drept(X - 1.55, X + 1.55, -2.50, -2.02))
        gat = [(X - 1.12, 1.98)] + bezier((X - 1.12, 1.4), (X - 1.12, 0.55), (X - 0.18, 0.35), (X - 0.18, 0.0), 10) + bezier((X - 0.18, 0.0), (X - 0.18, -0.35), (X - 1.12, -0.55), (X - 1.12, -1.4), 10)[1:] + [(X - 1.12, -1.98)]
        oglinda = [(2 * X - x, y) for x, y in gat[::-1]]; plin = gat + oglinda; p(plin, tesit=0.09)
        p([(1.62, 0.42), (2.10, 0.42), (2.10, 1.10), (2.78, 1.10), (2.78, 1.58), (2.10, 1.58), (2.10, 2.26), (1.62, 2.26), (1.62, 1.58), (0.94, 1.58), (0.94, 1.10), (1.62, 1.10)], tesit=0.09)
    elif SEMN == 'inchide':
        g = 0.36; p(rotit([(g, g), (2.45, g), (2.45, -g), (g, -g), (g, -2.45), (-g, -2.45), (-g, -g), (-2.45, -g), (-2.45, g), (-g, g), (-g, 2.45), (g, 2.45)], math.pi / 4))
    elif SEMN in ('stanga', 'dreapta'):
        s = 1 if SEMN == 'dreapta' else -1; l = [(-1.15, 2.35), (-0.55, 2.55), (1.75, 0.15), (1.75, -0.15), (-0.55, -2.55), (-1.15, -2.35), (-1.15, -1.95), (0.55, -0.08), (0.55, 0.08), (-1.15, 1.95)]
        l = [(s * x, y) for x, y in l]; p(l if s < 0 else l[::-1])
    elif SEMN == 'acasa':     # o casă cu horn și ușă boltită
        p([(-1.72, -2.35), (1.72, -2.35), (1.72, -0.42), (0, 1.22), (-1.72, -0.42)], ([(-0.52, -2.05), (0.52, -2.05)] + arc(0, -1.10, 0.52, 0, math.pi, 12))[::-1], tesit=0.09)
        p([(0, 1.72), (2.32, -0.50), (2.80, 0.02), (1.98, 0.80), (1.98, 2.15), (1.28, 2.15), (1.28, 1.47), (0, 2.68), (-2.80, 0.02), (-2.32, -0.50)], tesit=0.09)
    elif SEMN == 'proba':     # telefonul de probă
        rot = lambda x0, x1, y0, y1, r_: [q_ for cx, cy, a0 in ((x1 - r_, y1 - r_, 0), (x0 + r_, y1 - r_, math.pi / 2), (x0 + r_, y0 + r_, math.pi), (x1 - r_, y0 + r_, 1.5 * math.pi)) for q_ in arc(cx, cy, r_, a0, a0 + math.pi / 2, 6)]
        p(rot(-1.55, 1.55, -2.65, 2.65, 0.45), rot(-1.12, 1.12, -1.75, 2.12, 0.12)[::-1]); p(cerc(0, -2.20, 0.24, 20), tesit=0.05)

if PIESA.startswith('nastur'):
    lumina('AREA', (-14, 18, 26), (0, 0, 0), 2600, (1.0, 0.86, 0.62), 7)
soare((-0.40, 0.85, 0.75), 4.6, (1.0, 0.82, 0.54), 0.20); soare((0.7, 0.1, 0.8), 1.2, (1.0, 0.72, 0.44), 0.5); soare((-0.1, -0.8, 0.8), 0.55, (0.62, 0.70, 1.0), 0.6)
randeaza(IESIRE, round(LAT * PPU), round(INALT * PPU), ESANT, LAT, 0.34, True, OGLINDA)

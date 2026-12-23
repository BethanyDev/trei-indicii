# Sulul de pergament pe care stă orice mesaj al jocului, panglica pentru numele scurte, pecetea și pana care scrie.
#   blender -b --factory-startup -P atelier/sul.py -- <piesa> <iesire.png> <puncte pe unitate> <esantioane>
#   foaie              40 × 10: marginile de sus și de jos (câte 2) rămân, mijlocul se întinde în sus și în jos; la dreapta și la
#                      stânga se repetă fără cusătură, deci foaia poate fi oricât de lungă
#   capat-stanga | capat-dreapta   4 × 18: pergamentul rulat pe un băț aurit; cele 6 de sus și cele 6 de jos rămân, mijlocul se întinde.
#                      Pergamentul are 11,8 din cele 18; restul sunt măciuliile, care ies în afara foii
#   panglica           24 × 5: capetele de 5 rămân, mijlocul se întinde
#   pecete             6 × 6: ceară roșie, cu o coroană
#   pana               8 × 12: vârful ei e la 0,8 de marginea din stânga și 0,6 de cea de jos
# Lumina e aceeași peste tot, ca bucățile întinse ori puse una lângă alta să nu se vadă.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from unelte import *
arg = sys.argv[sys.argv.index('--') + 1:]
PIESA, IESIRE, PPU, ESANT = arg[0], os.path.abspath(arg[1]), float(arg[2]), int(arg[3])
OGLINDA = [(-1, (0.02, 0.012, 0.008)), (-0.1, (0.09, 0.05, 0.03)), (0.25, (0.45, 0.28, 0.14)), (0.7, (1.0, 0.76, 0.42)), (1, (1.0, 0.86, 0.60))]
AURIU = fa_aur('auriu', (0.92, 0.61, 0.22), uzura=0.62, asprime=(0.20, 0.40))
rng = np.random.default_rng(11)


def fa_pergament(nume, luminos=1.0):
    # culoarea vine din două atribute ale plasei: „loc” (unde e punctul, ca zgomotul să se repete la margini) și „margine” (0 la margine)
    m, nt, b = material(nume); L = nt.links
    a = nod(nt, 'ShaderNodeAttribute', attribute_name='loc'); poz = a.outputs['Vector']
    e = nod(nt, 'ShaderNodeAttribute', attribute_name='margine')
    n1, n2, n3 = zgomot(nt, poz, 0.22, 5, 0.55), zgomot(nt, poz, 1.5, 8, 0.62), zgomot(nt, poz, 9.0, 5, 0.6)
    c = lambda *x: tuple(q * luminos for q in x)
    ton = rampa(nt, [(0.25, c(0.60, 0.395, 0.165)), (0.48, c(0.80, 0.585, 0.290)), (0.72, c(0.90, 0.710, 0.400))]); L.new(mat_calc(nt, 'ADD', mat_calc(nt, 'MULTIPLY', n1, 0.62), mat_calc(nt, 'MULTIPLY', n2, 0.38)), ton.inputs[0])
    pete = rampa(nt, [(0.60, (0, 0, 0)), (0.78, (1, 1, 1))]); L.new(zgomot(nt, poz, 0.55, 7, 0.68), pete.inputs[0])
    cul = amestec(nt, mat_calc(nt, 'MULTIPLY', pete.outputs[0], 0.35), ton.outputs[0], c(0.50, 0.30, 0.125))
    # marginea, înnegrită de mâini și de vreme
    d = mat_calc(nt, 'ADD', e.outputs['Fac'], mat_calc(nt, 'MULTIPLY', mat_calc(nt, 'SUBTRACT', n2, 0.5), 1.5))
    arsa = rampa(nt, [(0.0, (1, 1, 1)), (0.16, (0.62, 0.62, 0.62)), (0.50, (0.16, 0.16, 0.16)), (1.0, (0, 0, 0))]); L.new(d, arsa.inputs[0])
    cul = amestec(nt, arsa.outputs[0], cul, c(0.235, 0.105, 0.032))
    ao = umbrire(nt, 1.2); ad = rampa(nt, [(0.10, (0.30, 0.22, 0.16)), (0.80, (1, 1, 1))]); L.new(ao, ad.inputs[0])
    L.new(amestec(nt, 1.0, cul, ad.outputs[0], 'MULTIPLY'), b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.62; b.inputs['Subsurface Weight'].default_value = 0.0
    bp = nod(nt, 'ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.30; bp.inputs['Distance'].default_value = 0.05
    L.new(mat_calc(nt, 'ADD', n2, mat_calc(nt, 'MULTIPLY', n3, 0.55)), bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    return m


def plasa(nume, verts, fete, mat, loc, margine, gros=0.0):
    o = pune(nume, verts, fete, mat, 70)
    a = o.data.attributes.new('loc', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', np.array(loc, float).ravel())
    a = o.data.attributes.new('margine', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.array(margine, float))
    if gros: md = o.modifiers.new('g', 'SOLIDIFY'); md.thickness = gros; md.offset = 0
    return o


def soare(dir_, put, cul, unghi):
    from mathutils import Vector
    l = bpy.data.lights.new('s', 'SUN'); l.energy = put; l.color = cul; l.angle = unghi; o = bpy.data.objects.new('s', l); COL.objects.link(o)
    o.rotation_euler = (-Vector(V(*dir_))).to_track_quat('-Z', 'Y').to_euler()


def val(perioada, armonici, amp, cade=0.8):
    # o undă întâmplătoare care se repetă după „perioada”
    f = [(k, amp * rng.normal() / (k ** cade), rng.uniform(0, math.tau)) for k in armonici]
    return lambda x: sum(a * math.sin(math.tau * k * x / perioada + p) for k, a, p in f)


def rupturi(perioada, cate, adanc):
    # mici rupturi în margine: (unde, cât de adâncă, cât de lată)
    r = [((i + rng.uniform(0.10, 0.90)) * perioada / cate, adanc * rng.uniform(0.25, 1.0) ** 1.6, rng.uniform(0.08, 0.60)) for i in range(cate)]
    def f(x):
        t = 0
        for u, a, l in r:
            d = abs((x - u + perioada / 2) % perioada - perioada / 2)
            if d < l: t = max(t, a * (1 - d / l) ** 0.8)
        return t
    return f


if PIESA == 'foaie':
    LAT, INALT, P = 40.0, 10.0, 40.0; R = P / math.tau
    sus_, jos_ = val(P, range(3, 42), 0.10, 0.45), val(P, range(3, 42), 0.10, 0.45); rs, rj = rupturi(P, 6, 0.55), rupturi(P, 5, 0.55)
    unda, unda2 = val(P, range(2, 7), 0.55, 0.5), val(P, range(3, 9), 0.22, 0.4)
    NX, NY = 1500, 84; vs, loc, mar, fs = [], [], [], []
    for i in range(NX + 1):
        x = -23 + 46 * i / NX; yt, yj = 4.42 + sus_(x) - rs(x), -4.42 + jos_(x) + rj(x); z0, z1 = unda(x), unda2(x)
        for j in range(NY + 1):
            v = j / NY; v = v - 0.10 * math.sin(math.tau * v) / math.tau * 1.0     # rânduri mai dese spre margini
            y = yj + (yt - yj) * v; ds, dj = yt - y, y - yj
            z = z0 * 0.55 + z1 * (y / 5) + 0.42 * math.exp(-ds / 0.55) * (0.6 + 0.4 * math.sin(x * math.tau * 3 / P + 1)) - 0.30 * math.exp(-dj / 0.7)
            vs.append(V(x, y, z)); a = x / R; loc.append((R * math.cos(a), R * math.sin(a), y + 20)); mar.append(min(1, min(ds, dj) / 1.7))
    for i in range(NX):
        for j in range(NY): a = i * (NY + 1) + j; fs.append((a, a + NY + 1, a + NY + 2, a + 1))
    plasa('foaie', vs, fs, fa_pergament('pergament'), loc, mar, 0.05)

elif PIESA.startswith('capat-'):
    LAT, INALT = 4.0, 18.0; s = -1 if PIESA.endswith('stanga') else 1      # spre ce parte e capătul
    TOT = bpy.data.objects.new('tot', None); COL.objects.link(TOT); INAINTE = set(COL.objects)
    H, r0, pas, ture = 5.90, 0.46, 0.215, 3.6                              # jumătate din înălțimea pergamentului, raza bățului
    cx = 0.0                                                              # axul sulului
    sus_, jos_ = val(12, range(1, 16), 0.075, 0.45), val(12, range(1, 16), 0.075, 0.45); rs, rj = rupturi(12, 4, 0.30), rupturi(12, 4, 0.30)
    # secțiunea: o spirală care se desface și trece în foaie, prin spate
    pct, lung = [], 0.0; N = 420
    for k in range(N + 1):
        t = k / N; a = math.tau * ture * t; r = r0 + 0.05 + pas * ture * t + 0.02 * math.sin(a * 2.0 + 1)
        # se termină în spate (d minim), de unde pleacă foaia spre mijlocul ecranului
        u = -math.pi / 2 - s * (math.tau * ture - a)
        pct.append((cx + r * math.cos(u), r * math.sin(u)))
    for k in range(1, 7): pct.append((cx - s * k * 0.14, pct[-1][1]))
    vs, loc, mar, fs = [], [], [], []; NY = 90
    for k, (x, d) in enumerate(pct):
        if k: lung += math.dist(pct[k], pct[k - 1])
        yt, yj = H + sus_(lung) - rs(lung), -H + jos_(lung) + rj(lung)
        for j in range(NY + 1):
            v = j / NY; y = yj + (yt - yj) * v
            vs.append(V(x, y, d)); loc.append((lung + 50, d * 0.2, y + 20)); mar.append(min(1, min(yt - y, y - yj) / 1.4))
    for k in range(len(pct) - 1):
        for j in range(NY): a = k * (NY + 1) + j; fs.append((a, a + NY + 1, a + NY + 2, a + 1))
    plasa('sul', vs, fs, fa_pergament('pergament', 0.94), loc, mar, 0.05)
    # bățul cu măciulii strunjite
    BAT = fa_lemn('băț', (0.050, 0.014, 0.007), (0.120, 0.036, 0.016), aurit=0.2, raza=0.05)
    for q in (-1, 1):
        prof = [(0.36, 0.0), (0.36, 0.50), (0.62, 0.52), (0.70, 0.62), (0.62, 0.72), (0.42, 0.80), (0.36, 0.92), (0.50, 1.04), (0.74, 1.22), (0.86, 1.48), (0.84, 1.74), (0.66, 1.98), (0.40, 2.12), (0.28, 2.20), (0.34, 2.30), (0.26, 2.42), (0.0, 2.48)]
        strung([(r, h * q) for r, h in prof][:: 1], AURIU, 40, cx, q * (H - 0.05), 0, 'măciulie')
        p, f = [], frunza(0.86, 0.34, 1.9, 12, 7, 1.6, 0.4)
        for k in range(8):
            a = k * math.tau / 8; o_ = asaza(f, cx + 0.46 * math.sin(a), 0, 0.46 * math.cos(a), 0, a, 0.80)
            p.append(([(x, y, q * (H + 0.88 + z)) for x, y, z in o_[0]], o_[1]))
        aduna(p, AURIU, 'frunze de măciulie', 60, 0.04)
    strung([(0.42, -H), (0.42, H)], BAT, 28, cx, 0, 0, 'băț')
    for o in COL.objects:
        if o not in INAINTE and o is not TOT: o.parent = TOT
    TOT.rotation_euler = (math.radians(17), 0, 0)                         # văzut puțin de sus, ca să se vadă spirala

elif PIESA == 'panglica':
    LF = float(os.environ.get('FATA', 8.7)); LAT, INALT = 2 * LF + 6.6, 5.0       # până unde ține fața; logo-ul „Trei lumini” o cere mai lungă
    # o fâșie îngustă de pergament: mijlocul stă în față, capetele se îndoaie în spate și ies afară, tăiate în coadă de rândunică
    M = fa_pergament('pergament', 1.0); M2 = fa_pergament('dos', 0.62)
    sus_, jos_ = val(24, range(2, 30), 0.040, 0.4), val(24, range(2, 30), 0.040, 0.4)
    def fasie(x0, x1, z, yh, mat, coada=0, n=260, dy=0.0, nume='fâșie'):
        vs, loc, mar, fs = [], [], [], []; NY = 34
        for i in range(n + 1):
            u = i / n
            for j in range(NY + 1):
                v = -1 + 2 * j / NY; x = x0 + (x1 - x0) * u
                if coada: x += coada * 1.15 * (abs(v) - 1) * max(0, u - 0.35) / 0.65 if coada > 0 else -coada * 1.15 * (1 - abs(v)) * max(0, u - 0.35) / 0.65
                y = dy(x) + v * yh + (sus_(x) if v > 0 else jos_(x)) * abs(v)
                vs.append(V(x, y, z(x, v))); loc.append((x + 60, z(x, v) * 0.3, y + 20))
                mar.append(min(1, min((1 - abs(v)) * yh, (x1 - x) * (1 if x1 > x0 else -1) if coada else 9) / 0.95))
        for i in range(n):
            for j in range(NY): a = i * (NY + 1) + j; fs.append((a, a + NY + 1, a + NY + 2, a + 1) if x1 > x0 else (a, a + 1, a + NY + 2, a + NY + 1))
        return plasa(nume, vs, fs, mat, loc, mar, 0.05)
    fasie(-LF, LF, lambda x, v: 0.55 - 0.55 * max(0, (abs(x) - LF + 1.6) / 1.6) ** 2 + 0.05 * math.cos(x * 1.1), 1.55, M, dy=lambda x: 0.22)
    for s in (-1, 1):
        fasie(s * (LF - 2.3), s * (LF + 2.85), lambda x, v: -0.75 + 0.16 * math.sin((abs(x) - 6) * 1.5), 1.50, M, coada=s, dy=lambda x: -0.62, nume='coadă')
        # îndoitura dintre ele: un triunghi întunecat, care trece din față în spate
        vs = [V(s * LF, 0.22 - 1.55, 0.02), V(s * LF, 0.22 - 1.10, -0.02), V(s * (LF - 2.25), -0.62 - 1.50, -0.70), V(s * (LF - 2.25), 0.22 - 1.5, -0.70)]
        plasa('îndoitură', vs, [(0, 1, 3, 2)] if s > 0 else [(0, 2, 3, 1)], M2, [(1, 1, 1), (1, 1, 2), (2, 1, 1), (2, 1, 2)], [0.3, 0.6, 0.3, 0.6], 0.04)

elif PIESA == 'pecete':
    LAT = INALT = 6.0
    m, nt, b = material('ceară roșie'); L = nt.links; poz, _ = baza(nt)
    t = rampa(nt, [(0.3, (0.200, 0.0036, 0.0060)), (0.7, (0.330, 0.0085, 0.0100))]); L.new(zgomot(nt, poz, 0.7, 4, 0.5), t.inputs[0])
    ao = umbrire(nt, 0.5); ad = rampa(nt, [(0.1, (0.35, 0.3, 0.3)), (0.8, (1, 1, 1))]); L.new(ao, ad.inputs[0]); L.new(amestec(nt, 1.0, t.outputs[0], ad.outputs[0], 'MULTIPLY'), b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.30; b.inputs['Coat Weight'].default_value = 0.6; b.inputs['Coat Roughness'].default_value = 0.18
    b.inputs['Subsurface Weight'].default_value = 0.25; b.inputs['Subsurface Radius'].default_value = (0.8, 0.1, 0.06); b.inputs['Subsurface Scale'].default_value = 0.25
    bp = nod(nt, 'ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.16; bp.inputs['Distance'].default_value = 0.06; L.new(zgomot(nt, poz, 2.2, 5, 0.6), bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    marg = val(math.tau, range(2, 9), 0.22, 0.6); NA, NR = 180, 60; vs, fs = [], []
    prof = [(0.0, 0.10), (0.55, 0.10), (0.62, 0.12), (0.66, 0.30), (0.71, 0.34), (0.76, 0.30), (0.80, 0.24), (0.90, 0.20), (0.965, 0.08), (1.0, -0.30)]
    for i in range(NR + 1):
        u = i / NR
        for (ua, ha), (ub, hb) in zip(prof, prof[1:]):
            if ua <= u <= ub: h = ha + (hb - ha) * (u - ua) / (ub - ua); break
        for j in range(NA):
            a = math.tau * j / NA; r = u * (2.45 + (marg(a) * max(0, (u - 0.7) / 0.3))); vs.append(V(r * math.cos(a), r * math.sin(a), h * 1.25))
    for i in range(NR):
        for j in range(NA): fs.append((i * NA + j, i * NA + (j + 1) % NA, (i + 1) * NA + (j + 1) % NA, (i + 1) * NA + j))
    pune('pecete', vs, fs, m, 80)
    # coroana, în relief
    c = [(-0.98, -0.72), (0.98, -0.72), (1.12, 0.62), (0.58, 0.02), (0.0, 0.92), (-0.58, 0.02), (-1.12, 0.62)]
    placa([c], m, 0.36, 0.09, 0.22, 'coroană'); placa([[(-0.98, -1.06), (0.98, -1.06), (0.98, -0.84), (-0.98, -0.84)]], m, 0.36, 0.06, 0.22, 'coroană')
    aduna([bila(x, y, 0.32, 0.17, 10) for x, y in ((-1.12, 0.74), (0.0, 1.06), (1.12, 0.74))], m, 'bobițe', 60)

elif PIESA == 'pana':
    # o pană de gâscă tăiată pentru scris: vârful despicat jos în stânga, cotorul gol cât îl ții în mână, apoi steagul, fir cu fir
    LAT, INALT = 8.0, 12.0
    P0, P1, P2, P3 = (-3.2, -5.4), (-2.05, -1.7), (0.10, 3.1), (2.95, 5.30)
    ax = lambda t: tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d for a, b, c, d in zip(P0, P1, P2, P3))
    def dirtia(t):
        (xa, ya), (xb, yb) = ax(max(0, t - 0.004)), ax(min(1, t + 0.004)); l = math.dist((xa, ya), (xb, yb)); return (xb - xa) / l, (yb - ya) / l
    COTOR, nt, b = material('cotor'); poz, _ = baza(nt)
    a = nod(nt, 'ShaderNodeAttribute', attribute_name='margine'); r = rampa(nt, [(0.0, (0.010, 0.006, 0.004)), (0.075, (0.016, 0.010, 0.006)), (0.105, (0.62, 0.46, 0.26)), (0.35, (0.80, 0.68, 0.47)), (1.0, (0.30, 0.17, 0.08))])
    nt.links.new(a.outputs['Fac'], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = 0.30; b.inputs['Coat Weight'].default_value = 0.4
    raza = lambda t: 0.02 + 0.115 * min(1, t / 0.10) ** 0.8 if t < 0.10 else 0.135 * (1 - ((t - 0.10) / 0.90) ** 1.5 * 0.86)
    vs, loc, mar, fs = [], [], [], []; NT, NA = 160, 16
    for i in range(NT + 1):
        t = i / NT; x, y = ax(t); dx, dy = dirtia(t); r_ = raza(t)
        for j in range(NA):
            u = math.tau * j / NA; vs.append(V(x - dy * r_ * math.cos(u), y + dx * r_ * math.cos(u), 0.25 + 1.0 * t * (1 - t) + r_ * math.sin(u) * 0.9)); loc.append((0, 0, 0)); mar.append(t)
    for i in range(NT):
        for j in range(NA): fs.append((i * NA + j, i * NA + (j + 1) % NA, (i + 1) * NA + (j + 1) % NA, (i + 1) * NA + j))
    plasa('cotor', vs, fs, COTOR, loc, mar)
    STEAG, nt, b = material('steag'); L = nt.links
    c_ = nod(nt, 'ShaderNodeAttribute', attribute_name='loc'); se = nod(nt, 'ShaderNodeSeparateXYZ'); L.new(c_.outputs['Vector'], se.inputs[0])
    ton = rampa(nt, [(0.0, (0.84, 0.74, 0.58)), (0.22, (0.72, 0.56, 0.37)), (0.46, (0.30, 0.150, 0.062)), (1.0, (0.036, 0.016, 0.008))]); L.new(se.outputs[0], ton.inputs[0])
    L.new(amestec(nt, mat_calc(nt, 'MULTIPLY', se.outputs[1], 0.30), ton.outputs[0], (0.10, 0.05, 0.025)), b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.55; b.inputs['Sheen Weight'].default_value = 0.3
    vs, loc, mar, fs = [], [], [], []; T0 = 0.30
    for s in (-1, 1):
        N, q = 330, 0.0
        for i in range(N):
            t = T0 + (1 - T0) * i / (N - 1) * 0.995; u = (t - T0) / (1 - T0)
            # firele stau în mănunchiuri: în fiecare, unghiul e puțin altul, iar între ele rămâne câte o crăpătură
            m_ = i // 27; ab = math.sin(m_ * 12.9 + s) * 0.10; stramb = 0.07 * (((i % 27) / 27) - 0.5) * (1 + 1.3 * abs(math.sin(m_ * 7.7 + s)))
            lung = (2.35 if s > 0 else 1.30) * (math.sin(math.pi * min(1, (u * 0.93 + 0.07)) ** 0.72) ** 0.62) * (1 + 0.05 * math.sin(i * 1.7) + 0.05 * math.sin(m_ * 5.1)) * (0.55 + 0.45 * min(1, u / 0.10))
            x, y = ax(t); dx, dy = dirtia(t); fi = (0.80 - 0.34 * u) + ab * 0.4 + stramb; k0 = len(vs); NS = 9
            for j in range(NS + 1):
                w = j / NS; l = lung * w; f2 = fi - 0.34 * w * w
                px, py = x + l * (dx * math.cos(f2) - s * -dy * math.sin(f2)) , y + l * (dy * math.cos(f2) - s * dx * math.sin(f2))
                g = 0.034 * (1 - 0.30 * w); z = 0.25 + 1.0 * t * (1 - t) + 0.05 + 0.30 * w * (1 - w) - 0.22 * w * w + 0.010 * (i % 3)
                banda = 0.5 + 0.5 * math.sin(u * 17 - w * 2.2); cul_ = min(1, max(0, u * 0.92 + 0.02 + 0.34 * (banda - 0.5) * min(1, u / 0.15) + 0.16 * w))
                vs += [V(px - dx * g, py - dy * g, z), V(px + dx * g, py + dy * g, z + 0.012)]; loc += [(cul_, w * 0.6 + 0.25 * (i % 2), 0)] * 2; mar += [1, 1]
            for j in range(NS): a = k0 + 2 * j; fs.append((a, a + 1, a + 3, a + 2))
    # puful de la baza steagului
    for i in range(70):
        s = -1 if i % 2 else 1; t = T0 - 0.055 + 0.10 * rng.random(); x, y = ax(t); dx, dy = dirtia(t); k0 = len(vs); lung = rng.uniform(0.30, 0.75); fi = rng.uniform(0.5, 1.5); r2 = rng.uniform(-1.2, 1.2)
        for j in range(8):
            w = j / 7; l = lung * w; f2 = fi + r2 * w; px, py = x + l * (dx * math.cos(f2) + s * dy * math.sin(f2)), y + l * (dy * math.cos(f2) - s * dx * math.sin(f2)); g = 0.016 * (1 - 0.6 * w)
            vs += [V(px - dx * g, py - dy * g, 0.55 + 0.2 * w), V(px + dx * g, py + dy * g, 0.56 + 0.2 * w)]; loc += [(0.0, 0.0, 0)] * 2; mar += [1, 1]
        for j in range(7): a = k0 + 2 * j; fs.append((a, a + 1, a + 3, a + 2))
    plasa('steag', vs, fs, STEAG, loc, mar)

soare((-0.42, 0.80, 0.62), 4.3, (1.0, 0.86, 0.64), 0.16); soare((0.7, 0.1, 0.8), 1.15, (1.0, 0.78, 0.54), 0.5); soare((-0.1, -0.8, 0.8), 0.7, (0.70, 0.76, 1.0), 0.6)
randeaza(IESIRE, round(LAT * PPU), round(INALT * PPU), ESANT, LAT, 0.42, True, OGLINDA, True)

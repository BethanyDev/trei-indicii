# Unelte pentru cadrele sculptate ale jocului (altar, telefon): materiale, muluri, arce gotice, frunze, lumină, randare.
# Totul e desenat din cod, în Blender; nu se folosește nicio imagine din afară.
# Coordonate: x spre dreapta, y în sus, d spre privitor; 1 = 1/100 din lățimea ecranului (ca în stil.css).
import bpy, bmesh, math, random, sys
import numpy as np

random.seed(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
SC = bpy.context.scene
COL = SC.collection
sus = lambda y: 28.125 - y            # din „rânduri de ecran” (0 sus) în coordonate cu 0 la mijloc
V = lambda x, y, d: (x, -d, y)

# ——— materiale ———
def nod(nt, tip, **k):
    n = nt.nodes.new(tip)
    for a, v in k.items():
        if a.startswith('i_'):
            n.inputs[a[2:].replace('_', ' ')].default_value = v
        else:
            setattr(n, a, v)
    return n

def material(nume):
    m = bpy.data.materials.new(nume); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    o = nod(nt, 'ShaderNodeOutputMaterial'); b = nod(nt, 'ShaderNodeBsdfPrincipled')
    nt.links.new(b.outputs[0], o.inputs[0])
    return m, nt, b

def rampa(nt, puncte, interp='LINEAR'):
    r = nod(nt, 'ShaderNodeValToRGB'); r.color_ramp.interpolation = interp
    e = r.color_ramp.elements
    while len(e) > 1: e.remove(e[-1])
    e[0].position, e[0].color = puncte[0][0], (*puncte[0][1], 1)
    for p, c in puncte[1:]:
        q = e.new(p); q.color = (*c, 1)
    return r

def amestec(nt, fac, a, b, tip='MIX'):
    m = nod(nt, 'ShaderNodeMix', data_type='RGBA', blend_type=tip)
    L = nt.links
    for sursa, idx in ((fac, 0), (a, 6), (b, 7)):
        if hasattr(sursa, 'links'): L.new(sursa, m.inputs[idx])
        else: m.inputs[idx].default_value = sursa if idx == 0 else (*sursa, 1)
    return m.outputs[2]

def mat_calc(nt, op, a, b=0.5, c=None, clamp=False):
    m = nod(nt, 'ShaderNodeMath', operation=op, use_clamp=clamp)
    for i, s in enumerate((a, b, c)):
        if s is None: continue
        if hasattr(s, 'links'): nt.links.new(s, m.inputs[i])
        else: m.inputs[i].default_value = s
    return m.outputs[0]

def baza(nt):
    co = nod(nt, 'ShaderNodeTexCoord'); g = nod(nt, 'ShaderNodeNewGeometry')
    return g.outputs['Position'], g

def zgomot(nt, poz, scara, detaliu=6, asprime=0.6, dist=0.0):
    n = nod(nt, 'ShaderNodeTexNoise'); nt.links.new(poz, n.inputs['Vector'])
    n.inputs['Scale'].default_value = scara; n.inputs['Detail'].default_value = detaliu
    n.inputs['Roughness'].default_value = asprime; n.inputs['Distortion'].default_value = dist
    return n.outputs[0]

def muchii(nt, raza):
    # 1 pe muchii, 0 pe suprafețe netede
    b = nod(nt, 'ShaderNodeBevel', samples=6); b.inputs['Radius'].default_value = raza
    g = nod(nt, 'ShaderNodeNewGeometry')
    d = nod(nt, 'ShaderNodeVectorMath', operation='DOT_PRODUCT')
    nt.links.new(b.outputs[0], d.inputs[0]); nt.links.new(g.outputs['Normal'], d.inputs[1])
    return mat_calc(nt, 'SUBTRACT', 1.0, d.outputs['Value'])

def umbrire(nt, dist, samples=8):
    a = nod(nt, 'ShaderNodeAmbientOcclusion', samples=samples); a.inputs['Distance'].default_value = dist
    return a.outputs['AO']

def fa_aur(nume, culoare=(0.86, 0.56, 0.20), bol=(0.20, 0.035, 0.015), patina=(0.05, 0.024, 0.010), uzura=0.5, asprime=(0.24, 0.50)):
    m, nt, b = material(nume); L = nt.links
    poz, _ = baza(nt)
    n1, n2, n3 = zgomot(nt, poz, 0.9, 5), zgomot(nt, poz, 5.5, 8, 0.7), zgomot(nt, poz, 28, 4, 0.6)
    ao = umbrire(nt, 0.55)
    adanc = rampa(nt, [(0.18, (0, 0, 0)), (0.78, (1, 1, 1))]); L.new(ao, adanc.inputs[0])
    ton = rampa(nt, [(0.30, tuple(c * 0.74 for c in culoare)), (0.60, culoare), (0.85, tuple(min(1, c * 1.12 + 0.03) for c in culoare))]); L.new(n1, ton.inputs[0])
    rosu = rampa(nt, [(uzura + 0.10, (0, 0, 0)), (uzura + 0.17, (1, 1, 1))]); L.new(n2, rosu.inputs[0])
    c1 = amestec(nt, mat_calc(nt, 'MULTIPLY', rosu.outputs[0], 0.75), ton.outputs[0], bol)
    c2 = amestec(nt, adanc.outputs[0], patina, c1)
    L.new(c2, b.inputs['Base Color'])
    met = mat_calc(nt, 'MULTIPLY', adanc.outputs[0], mat_calc(nt, 'SUBTRACT', 1.0, mat_calc(nt, 'MULTIPLY', rosu.outputs[0], 0.8)))
    L.new(met, b.inputs['Metallic'])
    asp = nod(nt, 'ShaderNodeMapRange'); L.new(n2, asp.inputs[0])
    asp.inputs[1].default_value, asp.inputs[2].default_value, asp.inputs[3].default_value, asp.inputs[4].default_value = 0.3, 0.75, *asprime
    L.new(asp.outputs[0], b.inputs['Roughness'])
    bp = nod(nt, 'ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.22; bp.inputs['Distance'].default_value = 0.05
    L.new(mat_calc(nt, 'ADD', n2, mat_calc(nt, 'MULTIPLY', n3, 0.4)), bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    return m

def fa_lemn(nume, c1=(0.060, 0.026, 0.012), c2=(0.150, 0.070, 0.030), aurit=0.9, raza=0.10):
    m, nt, b = material(nume); L = nt.links
    poz, _ = baza(nt)
    mp = nod(nt, 'ShaderNodeMapping'); L.new(poz, mp.inputs[0]); mp.inputs['Scale'].default_value = (2.6, 2.6, 0.22)
    fibra = zgomot(nt, mp.outputs[0], 1.6, 9, 0.65, 0.6)
    ton = rampa(nt, [(0.34, c1), (0.66, c2)]); L.new(fibra, ton.inputs[0])
    ao = umbrire(nt, 0.9)
    adanc = rampa(nt, [(0.15, (0.22, 0.22, 0.22)), (0.8, (1, 1, 1))]); L.new(ao, adanc.inputs[0])
    cul = amestec(nt, 1.0, ton.outputs[0], adanc.outputs[0], 'MULTIPLY')
    n2 = zgomot(nt, poz, 4.0, 7, 0.7)
    mu = mat_calc(nt, 'MULTIPLY', muchii(nt, raza), 7.0, clamp=True)
    mu = mat_calc(nt, 'MULTIPLY', mu, mat_calc(nt, 'MULTIPLY', mat_calc(nt, 'GREATER_THAN', n2, 0.36), aurit))
    cul = amestec(nt, mu, cul, (0.85, 0.54, 0.19))
    L.new(cul, b.inputs['Base Color']); L.new(mu, b.inputs['Metallic'])
    asp = nod(nt, 'ShaderNodeMapRange'); L.new(fibra, asp.inputs[0])
    asp.inputs[1].default_value, asp.inputs[2].default_value, asp.inputs[3].default_value, asp.inputs[4].default_value = 0.3, 0.7, 0.30, 0.52
    L.new(asp.outputs[0], b.inputs['Roughness'])
    bp = nod(nt, 'ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.25; bp.inputs['Distance'].default_value = 0.05
    L.new(fibra, bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    return m

def fa_vopsea(nume, c1, c2, asprime=0.55, scara=1.4, fisuri=0.0):
    m, nt, b = material(nume); L = nt.links
    poz, _ = baza(nt)
    n = zgomot(nt, poz, scara, 9, 0.68)
    ton = rampa(nt, [(0.30, c1), (0.72, c2)]); L.new(n, ton.inputs[0])
    ao = umbrire(nt, 1.6)
    ad = rampa(nt, [(0.1, (0.30, 0.30, 0.30)), (0.85, (1, 1, 1))]); L.new(ao, ad.inputs[0])
    cul = amestec(nt, 1.0, ton.outputs[0], ad.outputs[0], 'MULTIPLY')
    L.new(cul, b.inputs['Base Color']); b.inputs['Roughness'].default_value = asprime
    bp = nod(nt, 'ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.18; bp.inputs['Distance'].default_value = 0.05
    L.new(zgomot(nt, poz, 9, 6, 0.7), bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    return m

AUR = fa_aur('aur')
AURVECHI = fa_aur('aur vechi', (0.60, 0.36, 0.12), uzura=0.42)
LEMN = fa_lemn('lemn', aurit=0.95, raza=0.055)
LEMNSIMPLU = fa_lemn('lemn simplu', aurit=0.35, raza=0.05)
STELE = material('stele'); STELE[2].inputs['Base Color'].default_value = (0.95, 0.68, 0.26, 1); STELE[2].inputs['Metallic'].default_value = 0.35
STELE[2].inputs['Roughness'].default_value = 0.45; STELE[2].inputs['Emission Color'].default_value = (1.0, 0.66, 0.24, 1); STELE[2].inputs['Emission Strength'].default_value = 0.16; STELE = STELE[0]
ALBASTRU = fa_vopsea('azurit', (0.012, 0.040, 0.150), (0.036, 0.110, 0.330))
ROSU = fa_vopsea('roșu', (0.075, 0.006, 0.006), (0.190, 0.018, 0.014))
CERNEALA = fa_vopsea('cerneală', (0.0050, 0.0130, 0.042), (0.0120, 0.0300, 0.088), 0.66, 0.5)

# ——— plase ———
def pune(nume, verts, fete, mat, neted=38, uv=None):
    me = bpy.data.meshes.new(nume); me.from_pydata([tuple(map(float, v)) for v in verts], [], fete); me.materials.append(mat)
    bm = bmesh.new(); bm.from_mesh(me)
    if neted:
        pr = math.radians(neted)
        for f in bm.faces: f.smooth = True
        for e in bm.edges:
            if len(e.link_faces) == 2 and e.calc_face_angle(0) > pr: e.smooth = False
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(nume, me); COL.objects.link(o)
    return o

def copie(o, dx=0, dy=0, dd=0, sx=1, s=1, rot=0):
    c = bpy.data.objects.new(o.name, o.data); COL.objects.link(c)
    c.location = (o.location.x + dx, o.location.y - dd, o.location.z + dy)
    c.scale = (s * sx, s, s); c.rotation_euler = (o.rotation_euler.x, rot, o.rotation_euler.z)
    return c

def matura(cale, profil, mat, inchis=False, nume='mulura', neted=38):
    P = np.array(cale, float); N = len(P)
    seg = (np.roll(P, -1, 0) - P) if inchis else (P[1:] - P[:-1])
    seg = seg / np.maximum(np.linalg.norm(seg, axis=1), 1e-9)[:, None]
    nor = np.stack([-seg[:, 1], seg[:, 0]], 1)
    vs, fs, q = [], [], len(profil)
    for i in range(N):
        n0, n1 = (nor[i - 1], nor[i]) if inchis else (nor[max(i - 1, 0)], nor[min(i, N - 2)])
        m = n0 + n1; m = m / max(np.linalg.norm(m), 1e-9); k = 1 / max(0.35, float(m @ n0))
        for a, d in profil:
            x, y = P[i] + m * a * k
            vs.append(V(x, y, d))
    for i in range(N if inchis else N - 1):
        j = (i + 1) % N
        for s in range(q - 1): fs.append((i * q + s, j * q + s, j * q + s + 1, i * q + s + 1))
    return pune(nume, vs, fs, mat, neted)

def placa(contururi, mat, gros=0.35, tesit=0.07, d=0.0, nume='placa'):
    cu = bpy.data.curves.new(nume, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    cu.extrude = gros / 2; cu.bevel_depth = tesit; cu.bevel_resolution = 2; cu.offset = -tesit
    for c in contururi:
        sp = cu.splines.new('POLY'); sp.points.add(len(c) - 1); sp.use_cyclic_u = True
        for p, (x, y) in zip(sp.points, c): p.co = (x, y, 0, 1)
    cu.materials.append(mat)
    o = bpy.data.objects.new(nume, cu); COL.objects.link(o); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, -d, 0)
    return o

def cutie(x0, x1, y0, y1, d0, d1, mat, tes=0.06, nume='cutie'):
    vs = [V(x, y, d) for d in (d0, d1) for y in (y0, y1) for x in (x0, x1)]
    fs = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
    o = pune(nume, vs, fs, mat, 0)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    if tes:
        md = o.modifiers.new('t', 'BEVEL'); md.width = tes; md.segments = 2
    return o

def strung(profil, mat, seg=32, x=0, y=0, d=0, nume='strung', faza=0.0, neted=38, tur=1.0):
    # profil: (raza, y)
    vs, fs, q = [], [], len(profil)
    for i in range(seg):
        a = math.tau * (i / seg) + faza
        for r, h in profil: vs.append(V(x + r * math.sin(a), y + h, d + r * math.cos(a)))
    for i in range(seg):
        j = (i + 1) % seg
        for s in range(q - 1): fs.append((i * q + s, j * q + s, j * q + s + 1, i * q + s + 1))
    return pune(nume, vs, fs, mat, neted)

# ——— forme gotice ———
def arc(cx, cy, r, a0, a1, n=24):
    return [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cy + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]

def ogiva(cx, y0, w, inalt, n=26, picior=None):
    # arc frânt: jumătate de deschidere w, vârful la „inalt” peste naștere
    e = (inalt ** 2 - w ** 2) / (2 * w); R = w + e
    if e < 0: e, R = 0, w
    st = math.atan2(inalt, e) if e else math.pi / 2
    stg = arc(cx + e, y0, R, math.pi, math.pi - st, n)
    dr = arc(cx - e, y0, R, st, 0, n)
    c = stg + dr[1:]
    if picior is not None: c = [(cx - w, picior)] + c + [(cx + w, picior)]
    return c

def lobi(cx, cy, n, c, r, a0=math.pi / 2, pas=14):
    b = math.pi / n; ro = c * math.cos(b) + math.sqrt(max(0, r * r - (c * math.sin(b)) ** 2))
    fi = math.atan2(ro * math.sin(b), ro * math.cos(b) - c)
    out = []
    for i in range(n):
        a = a0 + i * math.tau / n
        out += arc(cx + c * math.cos(a), cy + c * math.sin(a), r, a - fi, a + fi, pas)[:-1]
    return out

def cerc(cx, cy, r, n=48): return arc(cx, cy, r, 0, math.tau, n)[:-1]

def rol(cx, cd, r, a0, a1, n=7):
    a0, a1 = math.radians(a0), math.radians(a1)
    return [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cd + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]

def profil_mare(w=1.0, h=1.0):
    # de la gol (n mic, adânc) spre afară (n mare, ieșit)
    p = [(-1.00, -1.30), (-1.00, -0.95), (-0.92, -0.92)] + rol(-0.74, -0.80, 0.17, 200, 20) + [(-0.52, -0.80)]
    p += rol(-0.30, -0.42, 0.30, 230, 150)[::-1][::-1][:0] + [(-0.50, -0.55), (-0.36, -0.34), (-0.20, -0.24), (-0.10, -0.22)]
    p += rol(0.10, -0.06, 0.22, 200, 20) + [(0.36, -0.12), (0.46, -0.06), (0.54, 0.06), (0.58, 0.18)]
    p += rol(0.76, 0.22, 0.17, 180, 0) + [(0.95, 0.10), (1.0, 0.0), (1.0, -1.0)]
    return [(a * w, d * h) for a, d in p]

def profil_mic(w=0.3, h=0.35):
    return [(-w, -h)] + [(-w, 0)] + rol(0, 0, w * 0.72, 180, 0, 8) + [(w, 0), (w, -h)]

def frunza(l=1.0, w=0.5, rasucire=3.6, nu=16, nv=7, lobes=3, adanc=0.25):
    # întoarce (verts locale: x lateral, y în lungul, z spre afară), fețe
    vs, fs = [], []
    y = z = 0.0; ds = l / nu
    for i in range(nu + 1):
        u = i / nu; a = rasucire * u ** 2.0
        if i: y += math.cos(a) * ds; z += math.sin(a) * ds
        lat = w * (math.sin(math.pi * min(1, u * 0.86 + 0.14)) ** 0.8) * (1 - 0.32 * abs(math.sin(lobes * math.pi * u)) ** 0.7 + 0.12)
        for j in range(nv):
            v = -1 + 2 * j / (nv - 1)
            ad = adanc * w * (abs(v) ** 1.6) - 0.10 * w * math.exp(-(v * 6) ** 2)
            vs.append((v * lat, y + math.sin(a) * ad, z - math.cos(a) * ad))
    for i in range(nu):
        for j in range(nv - 1):
            k = i * nv + j; fs.append((k, k + 1, k + nv + 1, k + nv))
    return vs, fs

def aduna(parti, mat, nume, neted=50, grosime=0.0):
    vs, fs = [], []
    for v, f in parti:
        b = len(vs); vs += v; fs += [tuple(b + i for i in q) for q in f]
    o = pune(nume, vs, fs, mat, neted)
    if grosime:
        md = o.modifiers.new('g', 'SOLIDIFY'); md.thickness = grosime; md.offset = 0
    return o

def carlig(marime=1.0):
    # frunză de creastă (crochet): se ridică și se răsucește în afară. local: x lateral, y sus, z afară
    v1, f1 = frunza(1.35 * marime, 0.42 * marime, 4.4, 18, 7, 2.0, 0.35)
    return v1, f1

def asaza(p, x, y, d, rz=0.0, ry=0.0, s=1.0):
    # rotește frunza: ry în jurul axei verticale (spre ce parte iese), rz în planul ecranului
    vs, fs = p; out = []
    for a, b, c in vs:
        a, b, c = a * s, b * s, c * s
        X = a * math.cos(ry) + c * math.sin(ry); D = -a * math.sin(ry) + c * math.cos(ry); Y = b
        X, Y = X * math.cos(rz) - Y * math.sin(rz), X * math.sin(rz) + Y * math.cos(rz)
        out.append(V(x + X, y + Y, d + D))
    return out, fs

def bila(x, y, d, r, n=10, sy=1.0):
    vs, fs = [], []
    for i in range(n + 1):
        t = math.pi * i / n
        for j in range(n * 2):
            a = math.tau * j / (n * 2); vs.append(V(x + r * math.sin(t) * math.cos(a), y + r * sy * math.cos(t), d + r * math.sin(t) * math.sin(a)))
    m = n * 2
    for i in range(n):
        for j in range(m): fs.append((i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j))
    return vs, fs

def fleuron(x, y, d, s=1.0, nume='fleuron'):
    p = []
    f = frunza(1.0, 0.46, 3.3, 14, 7, 2, 0.35)
    for k in range(6): p.append(asaza(f, x, y, d, 0, k * math.tau / 6, s))
    f2 = frunza(0.75, 0.34, 2.8, 12, 7, 2, 0.35)
    for k in range(4): p.append(asaza(f2, x, y + 0.75 * s, d, 0, k * math.tau / 4 + 0.5, s))
    p += [bila(x, y + 1.45 * s, d, 0.24 * s, 8, 1.3), bila(x, y + 0.02 * s, d, 0.30 * s, 8, 0.8)]
    return aduna(p, AUR, nume, 60, 0.05 * s)

def capitel(x, y, d, r=0.95, h=1.9):
    strung([(r * 0.80, 0), (r * 1.02, 0.02), (r * 1.10, 0.14), (r * 1.02, 0.26), (r * 0.80, 0.28), (r * 0.80, 0.5), (r * 0.92, h * 0.55), (r * 1.18, h * 0.80), (r * 1.35, h * 0.92)], AURVECHI, 28, x, y, d, 'clopot')
    p = []
    f = frunza(h * 0.92, r * 0.44, 3.1, 14, 7, 2.6, 0.4)
    for k in range(9): p.append(asaza(f, x + 0.80 * r * math.sin(k * math.tau / 9), y + 0.26, d + 0.80 * r * math.cos(k * math.tau / 9), 0, k * math.tau / 9, 0.82))
    for k in range(9): a = (k + 0.5) * math.tau / 9; p.append(asaza(f, x + 0.92 * r * math.sin(a), y + 0.55, d + 0.92 * r * math.cos(a), 0, a, 0.90))
    aduna(p, AUR, 'frunze de capitel', 60, 0.05)
    strung([(r * 1.35, 0), (r * 1.62, 0.05), (r * 1.70, 0.22), (r * 1.58, 0.34), (r * 1.80, 0.40), (r * 1.80, 0.62), (0.01, 0.62)], AUR, 8, x, y + h * 0.92, d, 'abacă', math.pi / 8, 20)

def soclu(x, y, d, r=0.95):
    strung([(r * 1.95, 0), (r * 1.95, 0.55), (r * 1.72, 0.72), (r * 1.72, 1.15), (r * 1.45, 1.35), (r * 1.55, 1.46), (r * 1.45, 1.58), (r * 1.05, 1.66), (r * 1.18, 1.80), (r * 1.05, 1.94), (r * 0.8, 1.98)], AURVECHI, 8, x, y, d, 'soclu', math.pi / 8, 20)

def coloana(x, y0, y1, d, r=0.72, pas=3.0, fire=3, sens=1):
    nz, na = int((y1 - y0) * 9), 54
    vs, fs = [], []
    for i in range(nz + 1):
        h = y0 + (y1 - y0) * i / nz
        for j in range(na):
            a = math.tau * j / na; f = fire * (a + sens * math.tau * (h - y0) / (pas * fire))
            rr = r * (0.80 + 0.26 * abs(math.cos(f / 2)) ** 0.62)
            vs.append(V(x + rr * math.sin(a), h, d + rr * math.cos(a)))
    for i in range(nz):
        for j in range(na): fs.append((i * na + j, i * na + (j + 1) % na, (i + 1) * na + (j + 1) % na, (i + 1) * na + j))
    return pune('coloana', vs, fs, AUR, 70)

def pinaclu(x, y, d, h=11.0, r=0.62):
    # trunchi în patru muchii, fronton mic, săgeată cu frunze și fleuron
    hc = h * 0.36
    strung([(r * 1.30, 0), (r * 1.30, 0.25), (r * 1.05, 0.40), (r, 0.45), (r, hc), (r * 1.35, hc + 0.12), (r * 1.35, hc + 0.36), (r * 1.05, hc + 0.44)], LEMN, 4, x, y, d, 'trunchi', 0, 20)
    for sgn in (-1, 1):       # panouri oarbe pe cele două fețe care se văd
        pass
    ys = y + hc + 0.40; hs = h - hc - 1.6
    strung([(r * 1.12, 0), (0.10, hs)], AURVECHI, 4, x, ys, d, 'săgeată', 0, 20)
    p, f = [], frunza(0.80, 0.28, 4.3, 12, 5, 2, 0.35)
    nr = max(3, int(hs / 1.05))
    for k in range(nr):
        t = (k + 0.35) / nr; rr = r * 1.12 * (1 - t) + 0.08 * t
        for q in range(4): a = q * math.pi / 2; p.append(asaza(f, x + rr * math.sin(a), ys + hs * t, d + rr * math.cos(a), 0, a, 1.0 - 0.35 * t))
    aduna(p, AUR, 'frunze de pinaclu', 60, 0.04)
    fleuron(x, ys + hs - 0.15, d, 0.72)

# ——— lumina și camera ———
def lumina(tip, loc, tinta, putere, cul, marime=8, con=1.0):
    l = bpy.data.lights.new('l', tip); l.energy = putere; l.color = cul
    if tip == 'AREA': l.size = marime; l.shape = 'DISK'
    if tip == 'SPOT': l.shadow_soft_size = marime; l.spot_size = con; l.spot_blend = 0.9
    o = bpy.data.objects.new('l', l); COL.objects.link(o); o.location = V(*loc)
    from mathutils import Vector
    o.rotation_euler = (Vector(V(*tinta)) - Vector(V(*loc))).to_track_quat('-Z', 'Y').to_euler()
    return o

def cer(nt, fu, puncte):
    # ce se oglindește în aur: o lumină care scade de sus în jos (puncte: înălțimea de la -1 la 1, culoarea)
    co = nod(nt, 'ShaderNodeTexCoord'); se = nod(nt, 'ShaderNodeSeparateXYZ'); nt.links.new(co.outputs['Generated'], se.inputs[0])
    r = rampa(nt, [((h + 1) / 2, c) for h, c in puncte]); nt.links.new(mat_calc(nt, 'MULTIPLY_ADD', se.outputs[2], 0.5, 0.5), r.inputs[0])
    nt.links.new(r.outputs[0], fu.inputs[0])

def randeaza(iesire, lat, inalt, esant, latime_scena, ambient=0.14, transparent=False, oglinda=None, drept=False):
    w = bpy.data.worlds.new('w'); SC.world = w; w.use_nodes = True
    fu = w.node_tree.nodes['Background']; fu.inputs[0].default_value = (0.55, 0.40, 0.28, 1); fu.inputs[1].default_value = ambient
    if oglinda: cer(w.node_tree, fu, oglinda)
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); COL.objects.link(co); SC.camera = co
    D = 230; co.location = V(0, 0, D); co.rotation_euler = (math.pi / 2, 0, 0)
    cam.sensor_fit = 'HORIZONTAL'; cam.sensor_width = 36; cam.lens = 36 * D / latime_scena; cam.clip_end = 1000
    if drept: cam.type = 'ORTHO'; cam.ortho_scale = latime_scena        # fără perspectivă, pentru bucățile care se repetă
    SC.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices()
    for dv in p.devices: dv.use = dv.type == 'METAL'
    SC.cycles.device = 'GPU'; SC.cycles.samples = esant; SC.cycles.use_denoising = True; SC.cycles.denoiser = 'OPENIMAGEDENOISE'
    SC.cycles.max_bounces = 6; SC.cycles.sample_clamp_indirect = 6
    SC.render.resolution_x = lat; SC.render.resolution_y = inalt; SC.render.resolution_percentage = 100
    SC.view_settings.view_transform = 'AgX'; SC.view_settings.look = 'AgX - Medium High Contrast'
    SC.render.film_transparent = transparent
    SC.render.image_settings.file_format = 'PNG'; SC.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'; SC.render.filepath = iesire
    bpy.ops.render.render(write_still=True)

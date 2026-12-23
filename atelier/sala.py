# Sala: fundalul ecranului mare cât nu e altarul. Două coloane răsucite, un arc turtit cu trafor în colțuri și un panou de
# cerneală pe care stau textele. E făcută din aceleași bucăți ca altarul.
# blender -b --factory-startup -P atelier/sala.py -- atelier/lucru/sala.png <latime> <esantioane>
# Cu „rama” la sfârșit, peretele din spate rămâne gol: ecranul pune arcul și coloanele peste lumina colorată de pe perete.
# Cu „slava”, aceeași sală când intră soarele printr-o fereastră gotică înaltă și cade pe perete, în spatele câștigătorilor.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from predela import *
arg = sys.argv[sys.argv.index('--') + 1:]
IESIRE, LAT, ESANT = os.path.abspath(arg[0]), int(arg[1]), int(arg[2])
XK = 46.6                                 # axul coloanelor
EMAIL = fa_vopsea('email', (0.004, 0.010, 0.034), (0.010, 0.026, 0.080), 0.30)

cutie(-52, 52, -30, 30, -4.6, -4.2, ALBASTRU, 0, 'fund')
NOAPTE = fa_vopsea('noapte', (0.0010, 0.0080, 0.0560), (0.0030, 0.0210, 0.1250), 0.62, 0.42)

# arcul turtit
w, sg = XK - 1.25, 6.4; R = (w * w + sg * sg) / (2 * sg); yn = sus(11.6)
t = math.asin(w / R); A = [(R * math.sin(-t + 2 * t * k / 90), yn + sg - R + R * math.cos(-t + 2 * t * k / 90)) for k in range(91)]
A = [(-w, yn - 1.2)] + A + [(w, yn - 1.2)]
matura(A, profil_mare(0.80, 1.4), LEMN, nume='arc')
off = lambda q: [(x * (1 + q / R), yn + sg - R + (y - (yn + sg - R)) * (1 + q / R)) for x, y in A[1:-1]]
matura(off(0.95), [(a, b + 0.62) for a, b in profil_mic(0.21, 0.4)], AUR, nume='fir')
matura(off(-0.70), [(a, b - 1.05) for a, b in profil_mic(0.15, 0.3)], AUR, nume='fir')

# panoul din mijloc: cer de noapte cu stele mici de aur, ca pe bolțile vechi; marginea de sus merge după arc
P = [(x * (1 + 0.4 / R), yn + sg - R + (y - (yn + sg - R)) * (1 + 0.4 / R)) for x, y in A[1:-1]]
P = [(-XK + 0.4, -30), (-XK + 0.4, P[0][1])] + P + [(XK - 0.4, P[-1][1]), (XK - 0.4, -30)]
pune('panou', [V(x, y, -2.6) for x, y in P], [tuple(range(len(P)))[::-1]], NOAPTE, 0)
STINSE, nt, b = material('stele stinse'); b.inputs['Base Color'].default_value = (0.240, 0.165, 0.070, 1); b.inputs['Metallic'].default_value = 0.25; b.inputs['Roughness'].default_value = 0.55
arcul = lambda x: yn + sg - R + math.sqrt(max(0, R * R - x * x))
st = []
for r in range(16):
    for c in range(-12, 13):
        x, y, q = (c + (0.5 if r % 2 else 0)) * 4.0, sus(7.4 + r * 3.05), 0.40 if (r // 2 + c) % 2 == 0 else 0.27
        if abs(x) > XK - 3 or y > arcul(x) - 1.7 or y < sus(51.4): continue
        a = [V(x + (q if k % 2 == 0 else q * 0.36) * math.cos(math.pi / 2 + k * math.pi / 6), y + (q if k % 2 == 0 else q * 0.36) * math.sin(math.pi / 2 + k * math.pi / 6), -2.56) for k in range(12)]
        st.append((a + [V(x, y, -2.48)], [(k, (k + 1) % 12, 12) for k in range(12)]))
aduna(st, STINSE, 'stele stinse', 5)

# stelele din spatele traforului
st = []
for r in range(8):
    for c in range(-24, 25):
        x, y, q = (c + (0.5 if r % 2 else 0)) * 2.05, sus(0.6 + r * 1.75), 0.46 if (r + c) % 3 == 0 else 0.36
        a = []
        for k in range(12): u = math.pi / 2 + k * math.pi / 6; z = q if k % 2 == 0 else q * 0.42; a.append(V(x + z * math.cos(u), y + z * math.sin(u), -4.16))
        st.append((a + [V(x, y, -4.02)], [(k, (k + 1) % 12, 12) for k in range(12)]))
aduna(st, STELE, 'stele', 5)

# traforul din colțuri: goluri în lobi, din ce în ce mai mici spre mijloc
sus_arc = lambda x: yn + sg - R + math.sqrt(R * R - x * x) + 0.70
cont = [(-w - 0.8, sus(-1)), (w + 0.8, sus(-1))] + [(x, sus_arc(x)) for x in np.linspace(w + 0.45, -w - 0.45, 90)]
gauri, x = [], w - 0.2
while x > 6:
    h = sus(0.95) - sus_arc(x); m = h * 0.86 / 2                    # cât încape între cornișă și arc
    if m < 0.42: break
    x -= m * 1.04; h = sus(0.95) - sus_arc(x); m = min(m, h * 0.86 / 2); yy = (sus(0.95) + sus_arc(x)) / 2
    n = 4 if m > 1.5 else 3
    for sx in (-1, 1): gauri.append(lobi(sx * x, yy - (0 if n == 4 else m * 0.08), n, m * 0.50, m * 0.50, math.pi / 4 if n == 4 else math.pi / 2, 14))
    if m > 1.9:                                                     # în golul triunghiular dintre roate, un trifoi mic
        for sx in (-1, 1): gauri.append(lobi(sx * (x - m * 1.02), sus(0.95) - m * 0.30, 3, m * 0.115, m * 0.115, -math.pi / 2, 8))
    x -= m * 1.04
placa([cont[::-1]] + gauri, AURVECHI, 0.46, 0.07, -1.7, 'trafor')
for g in gauri: matura(g, [(a, b - 1.38) for a, b in profil_mic(0.15, 0.27)], AUR, True, 'lob')
matura([(-52, sus(0.40)), (52, sus(0.40))], [(a, b + 0.3) for a, b in profil_mare(0.6, 0.7)], AUR, nume='cornișă')

# cheia arcului: o plăcuță cu stea
yk = sus_arc(0) - 0.55
placa([lobi(0, yk, 4, 1.30, 1.16, 0, 18)], AUR, 0.6, 0.12, 0.95, 'plăcuță')
placa([lobi(0, yk, 4, 1.25, 0.88, 0, 18)], EMAIL, 0.10, 0.02, 1.30, 'email')
matura(lobi(0, yk, 4, 1.27, 1.0, 0, 18), [(a, d + 1.30) for a, d in profil_mic(0.11, 0.3)], AUR, True, 'marginea plăcuței')
f = frunza(1.30, 0.42, 1.0, 12, 7, 1.0, 0.45); f2 = frunza(0.85, 0.30, 1.0, 12, 7, 1.0, 0.45)
aduna([asaza(f, 0, yk, 1.34, k * math.pi / 2, 0, 1.0) for k in range(4)] + [asaza(f2, 0, yk, 1.34, k * math.pi / 2 + math.pi / 4, 0, 1.0) for k in range(4)] + [bila(0, yk, 1.42, 0.24, 9)], AUR, 'stea de aur', 60, 0.04)

# coloanele și fâșiile de pe margini
YP = sus(Y_SUS - 0.35)
for s in (-1, 1):
    x = s * XK
    cutie(x - 1.5, x + 1.5, YP, 31, -4.0, -0.85, LEMN, 0.12, 'stâlp')
    coloana(x, YP + 2.2, yn - 2.6, 0.45, 0.88, 3.7, 3, s)
    capitel(x, yn - 2.7, 0.45, 1.00, 2.0)
    soclu(x, YP, 0.45, 1.00)
    pinaclu(x, yn - 0.15, 0.45, 11.6, 0.86)
    xm = s * 50.1
    cutie(xm - 1.95, xm + 1.95, -30, 31, -2.6, -1.1, ROSU, 0.05, 'fâșie')
    for k in range(13):
        y = sus(3 + k * 4.2); fl = frunza(0.66, 0.28, 0.9, 8, 5, 1.2, 0.4)
        aduna([asaza(fl, xm - 0.62 * s, y, -1.05, r, 0, 0.9) for r in (0, 0.95, -0.95)] + [bila(xm - 0.62 * s, y - 0.05, -1.02, 0.14, 6)], AUR, 'floricică', 60, 0.05)

predela(EMAIL)

lumina('SPOT', (-60, 62, 80), (-17, 6, 0), 620000, (1.0, 0.77, 0.46), 6, con=0.95)
lumina('AREA', (46, 16, 58), (16, 4, 0), 11500, (1.0, 0.68, 0.40), 26)
lumina('AREA', (-6, -30, 54), (0, -8, 0), 6200, (0.70, 0.78, 1.0), 40)
lumina('AREA', (0, 46, 12), (0, 18, -2), 7500, (1.0, 0.84, 0.58), 30)

# ——— soarele prin fereastră ———
def fereastra_gotica(n=900):
    # Ce lasă vitraliul să treacă: două lancete cu chenar colorat, sticlă aurie în romburi și câte trei medalioane, o roză cu șase
    # petale și ochiurile dintre ele. Plumbul și piatra opresc lumina. Marginile sunt moi, fiindcă soarele nu e un punct, iar
    # fereastra e la câțiva pași de perete.
    u, v = np.meshgrid((np.arange(n) + 0.5) / n * 2 - 1, (np.arange(n) + 0.5) / n * 2 - 1)            # v în sus
    AUR_, CHIHLIMBAR, PAL, RUBIN, SAFIR, SMARALD = map(np.array, ((1.0, .54, .10), (1.0, .38, .05), (1.0, .72, .30), (1.0, .045, .025), (.07, .17, 1.0), (.14, .70, .16)))
    def arc(cx, jos, umar, w, k=1.12):
        r = 2 * w * k; e = r - 2 * w
        return ((np.abs(u - cx) < w) & (v > jos) & (v <= umar)) | ((v > umar) & (np.hypot(u - (cx - w - e), v - umar) < r) & (np.hypot(u - (cx + w + e), v - umar) < r))
    im, J, US, W = np.zeros((n, n, 3)), -0.80, -0.06, 0.232
    def pune_sticla(unde, cul): im[unde] = cul
    for sx in (-1, 1):
        cx = sx * 0.262; tot, miez = arc(cx, J, US, W), arc(cx, J + 0.05, US, W - 0.05)
        rand = np.floor((v - J) / 0.082).astype(int)
        for k, c in enumerate((RUBIN, SAFIR, CHIHLIMBAR)): pune_sticla(tot & ~miez & (rand % 3 == k), c)
        im[tot & (np.abs((v - J) / 0.082 - np.round((v - J) / 0.082)) < 0.10) & ~miez] = 0
        p, q = (u - cx) / 0.092 + v / 0.128, (u - cx) / 0.092 - v / 0.128
        ro = np.random.default_rng(5 + sx); al = ro.random((99, 99))[np.floor(p).astype(int) % 99, np.floor(q).astype(int) % 99]
        pune_sticla(miez, PAL); pune_sticla(miez & (al < 0.52), AUR_); pune_sticla(miez & (al < 0.12), CHIHLIMBAR)
        im[miez & ((np.abs(p - np.round(p)) < 0.045) | (np.abs(q - np.round(q)) < 0.045))] *= 0.12
        im[tot & ~arc(cx, J + 0.044, US, W - 0.044) & arc(cx, J + 0.054, US, W - 0.054)] = 0
        for j, y in enumerate((-0.60, -0.33, -0.06)):
            d, un = np.hypot(u - cx, v - y), np.arctan2(v - y, u - cx); r = 0.098 * (0.80 + 0.20 * np.abs(np.cos(2 * un)))
            im[(d < r + 0.010)] = 0; pune_sticla(d < r, (SAFIR, RUBIN, SMARALD)[j] if sx < 0 else (RUBIN, SAFIR, RUBIN)[j]); im[np.abs(d - 0.046) < 0.006] = 0; pune_sticla(d < 0.040, PAL)
    ry = 0.455; d, un = np.hypot(u, v - ry), np.arctan2(v - ry, u)
    petala = d < 0.215 * (0.74 + 0.26 * np.abs(np.cos(3 * un))); k = np.floor((un + math.pi) / (math.pi / 3) + 0.5).astype(int) % 2
    pune_sticla(petala & (k == 0), RUBIN); pune_sticla(petala & (k == 1), SAFIR); pune_sticla(petala & (d < 0.125), AUR_); im[np.abs(d - 0.125) < 0.007] = 0; im[np.abs(d - 0.052) < 0.006] = 0; pune_sticla(d < 0.046, PAL)
    colt = arc(0, J, 0.08, 0.50) & (v > -0.04) & (d > 0.262) & ~arc(-0.262, J, US, W + 0.035) & ~arc(0.262, J, US, W + 0.035)
    pune_sticla(colt, AUR_); pune_sticla(colt & (v < 0.20) & (np.abs(u) < 0.14), SMARALD)
    for h in np.arange(J + 0.205, 0.0, 0.205): im[np.abs(v - h) < 0.0085] *= 0.2                      # vergelele de fier
    def moale(m, s):
        k = np.exp(-0.5 * (np.arange(-int(3 * s), int(3 * s) + 1) / s) ** 2); k /= k.sum()
        for ax in (0, 1): m = np.apply_along_axis(lambda q: np.convolve(q, k, 'same'), ax, m)
        return m
    return 0.86 * moale(im, 6.0) + 0.14 * moale(im[::3, ::3], 14.0).repeat(3, 0).repeat(3, 1)

def soarele(tinta, lat, putere):
    # E departe, deci razele cad paralel, nu în evantai.
    from mathutils import Vector
    masca = fereastra_gotica(); n = len(masca)
    im = bpy.data.images.new('fereastra', n, n, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    im.pixels.foreach_set(np.dstack([masca, np.ones((n, n))]).astype(np.float32).ravel())
    s = Vector((-0.50, 0.58, 0.64)).normalized(); D, d0 = 340.0, -2.6
    o = lumina('SPOT', (tinta[0] + s.x * D, tinta[1] + s.y * D, d0 + s.z * D), (*tinta, d0), putere, (1.0, 0.86, 0.62), 0.5, con=0.34)
    l = o.data; l.spot_blend = 0.2; l.use_nodes = True; nt = l.node_tree; em = next(q for q in nt.nodes if q.type == 'EMISSION')
    tc = nod(nt, 'ShaderNodeTexCoord'); se = nod(nt, 'ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Normal'], se.inputs[0]); k = -D / lat / 2
    c = [mat_calc(nt, 'MULTIPLY_ADD', mat_calc(nt, 'DIVIDE', se.outputs[i], se.outputs[2]), k, 0.5) for i in (0, 1)]
    cb = nod(nt, 'ShaderNodeCombineXYZ'); nt.links.new(c[0], cb.inputs[0]); nt.links.new(c[1], cb.inputs[1])
    ti = nod(nt, 'ShaderNodeTexImage'); ti.image = im; ti.extension = 'CLIP'; nt.links.new(cb.outputs[0], ti.inputs[0]); nt.links.new(ti.outputs[0], em.inputs[0])
    return o

def slava():
    # Trei randări adunate ca lumina adevărată, înainte de a fi trecute în culorile ecranului: sala ei, soarele pe zid (varul de
    # sub vopsea îl arată auriu; albastrul singur l-ar face cenușiu) și praful din aer, care îi arată drumul.
    inalt = round(LAT * 9 / 16); mic = IESIRE + '.mic.png'; randeaza(mic, 64, 36, 1, 100); os.remove(mic)   # pune camera și setările
    set1 = SC.render.image_settings; set1.file_format = 'OPEN_EXR'; set1.color_depth = '32'
    def trece(nume, lat, esant):
        f = f'{IESIRE}.{nume}.exr'; SC.render.resolution_x, SC.render.resolution_y, SC.cycles.samples, SC.render.filepath = lat, round(lat * 9 / 16), esant, f
        bpy.ops.render.render(write_still=True); i = bpy.data.images.load(f); p = np.empty(len(i.pixels), np.float32); i.pixels.foreach_get(p)
        w, h = i.size; bpy.data.images.remove(i); os.remove(f); return p.reshape(h, w, 4)[..., :3]
    def mareste(m):
        h, w = m.shape[:2]; yy, xx = np.linspace(0, h - 1, inalt), np.linspace(0, w - 1, LAT); y0, x0 = np.minimum(yy.astype(int), h - 2), np.minimum(xx.astype(int), w - 2)
        fy, fx = (yy - y0)[:, None, None].astype(np.float32), (xx - x0)[None, :, None].astype(np.float32); r = m[y0] * (1 - fy) + m[y0 + 1] * fy
        return r[:, x0] * (1 - fx) + r[:, x0 + 1] * fx
    sala = trece('sala', LAT, ESANT)
    for o in COL.objects:
        if o.type == 'LIGHT': o.hide_render = True
    SC.world.node_tree.nodes['Background'].inputs[1].default_value = 0
    soarele((-27.6, 0.4), 20.6, 6.4e7)
    ZID = fa_vopsea('var', (0.060, 0.046, 0.034), (0.118, 0.092, 0.068), 0.7, 0.42)
    for o in COL.objects:
        if o.name.split('.')[0] in ('panou', 'fund'): o.data.materials[0] = ZID
    zid = trece('zid', LAT, ESANT)
    NEGRU, _, b = material('negru'); b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0
    for o in COL.objects:
        if o.type in ('MESH', 'CURVE'): o.data.materials.clear(); o.data.materials.append(NEGRU)
    PRAF = bpy.data.materials.new('praf'); PRAF.use_nodes = True; nt = PRAF.node_tree; nt.nodes.clear(); vs = nod(nt, 'ShaderNodeVolumeScatter')
    nt.links.new(vs.outputs[0], nod(nt, 'ShaderNodeOutputMaterial').inputs['Volume']); vs.inputs['Anisotropy'].default_value = 0.3; vs.inputs['Color'].default_value = (1.0, 0.92, 0.80, 1)
    poz, _ = baza(nt); mr = nod(nt, 'ShaderNodeMapRange'); nt.links.new(zgomot(nt, poz, 0.05, 3, 0.55, 0.9), mr.inputs[0])
    for i, q in enumerate((0.32, 0.72, 0.0030, 0.0110)): mr.inputs[i + 1].default_value = q
    nt.links.new(mr.outputs[0], vs.inputs['Density']); cutie(-75, 75, -45, 70, -2.4, 44, PRAF, 0, 'praf')
    praf = mareste(trece('praf', min(LAT, 1280), 160))
    # spre marginile planșei soarele se stinge lin: acolo începe altă imagine (ce se vede în jur pe ecranele care nu sunt 16:9)
    neted = lambda q: np.clip(q, 0, 1) ** 2 * (3 - 2 * np.clip(q, 0, 1)); X, Y = (np.arange(LAT) + 0.5) / LAT * 100, (1 - (np.arange(inalt) + 0.5) / inalt) * 56.25
    lin = (neted(Y / 5.5)[:, None] * (neted(X / 11) * neted((100 - X) / 11))[None, :])[..., None].astype(np.float32)
    tot = np.dstack([sala + lin * (1.35 * zid + 1.5 * praf), np.ones((inalt, LAT), np.float32)])
    i = bpy.data.images.new('slava', LAT, inalt, float_buffer=True); i.pixels.foreach_set(tot.astype(np.float32).ravel())
    set1.file_format = 'PNG'; set1.color_mode = 'RGB'; set1.color_depth = '8'; i.save_render(IESIRE, scene=SC)

RAMA = 'rama' in arg
if RAMA:
    for o in COL.objects:
        if o.name.split('.')[0] in ('fund', 'panou', 'stele stinse', 'stele'): o.visible_camera = False
if 'slava' in arg: slava()
else: randeaza(IESIRE, LAT, round(LAT * 9 / 16), ESANT, 100, transparent=RAMA)

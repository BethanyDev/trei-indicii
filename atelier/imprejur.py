# Ce e în jurul planșei pe ecranele care nu sunt 16:9: aripile altarului, cu vitralii, pe cele late; coama și poala pe cele înalte.
# Totul se lipește de marginea planșei cu un ciubuc aurit și se pierde în întuneric spre capete.
# blender -b --factory-startup -P atelier/imprejur.py -- <stanga|dreapta|coama|poala|tot> atelier/lucru/imprejur-<bucata>.png <puncte pe rem> <esantioane>
#   stanga, dreapta: 50 × 56,25 rem; coama, poala: 100 × 20 rem; tot: 200 × 96,25, cu locul planșei gol, ca să se vadă împreună
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vitraliu import *
arg = sys.argv[sys.argv.index('--') + 1:]
BUCATA, IESIRE, PPR, ESANT = arg[0], os.path.abspath(arg[1]), float(arg[2]), int(arg[3])
FUM = fa_vopsea('perete', (0.0010, 0.0070, 0.0480), (0.0028, 0.0190, 0.1120), 0.62, 0.42)
B = 28.125                                 # jumătatea înălțimii planșei
laturi = {'stanga': (-1,), 'dreapta': (1,), 'tot': (-1, 1)}.get(BUCATA, ())

STINSE, nt, b = material('stele stinse'); b.inputs['Base Color'].default_value = (0.240, 0.165, 0.070, 1); b.inputs['Metallic'].default_value = 0.25; b.inputs['Roughness'].default_value = 0.55
def stele(x0, x1, y0, y1, d, pas=2.05, r0=0.34, mat=STELE):
    st = []
    for r in range(int((y1 - y0) / (pas * 0.853)) + 1):
        for c in range(int((x1 - x0) / pas) + 1):
            x, y, q = x0 + (c + (0.5 if r % 2 else 0)) * pas, y0 + r * pas * 0.853, r0 if (r + c) % 3 else r0 * 1.3
            if x > x1 or y > y1: continue
            a = [V(x + (q if k % 2 == 0 else q * 0.42) * math.cos(math.pi / 2 + k * math.pi / 6), y + (q if k % 2 == 0 else q * 0.42) * math.sin(math.pi / 2 + k * math.pi / 6), d) for k in range(12)]
            st.append((a + [V(x, y, d + 0.12)], [(k, (k + 1) % 12, 12) for k in range(12)]))
    aduna(st, mat, 'stele', 5)

# dantela sculptată de sus: arcade mici care atârnă între stâlpi, ca pe altar
def dantela(x0, x1, yt, yj, n=7):
    q = (x1 - x0) / n; c = [(x0, yt), (x0, yj)]
    for k in range(n): c += [(x0 + k * q + 0.02, yj)] + ogiva(x0 + (k + 0.5) * q, yj + 0.05, q / 2 - 0.10, 1.35, 9) + [(x0 + (k + 1) * q - 0.02, yj)]
    c += [(x1, yj), (x1, yt)]; ok = [c[0]]
    for z in c[1:]:
        if math.dist(z, ok[-1]) > 0.03: ok.append(z)
    placa([ok[::-1]], AURVECHI, 0.35, 0.05, -2.6, 'dantelă')
    matura([(x0, yj + 1.95), (x1, yj + 1.95)], [(a, b - 2.35) for a, b in profil_mic(0.16, 0.3)], AUR, nume='cornișă de sus')
    p, f = [], frunza(0.60, 0.24, 1.6, 10, 5, 2, 0.4)
    for k in range(1, n): p += [asaza(f, x0 + k * q, yj + 0.10, -2.45, math.pi, 0, 1.0), bila(x0 + k * q, yj + 0.10, -2.4, 0.13, 6)]
    aduna(p, AUR, 'picuri', 60, 0.04)

# ——— aripile ———
SEMNE = ('stea', 'peste', 'floare', 'coroana', 'potir')
PAS, X0 = 12.7, 2.75                       # de la o coloană la alta; prima coloană, de la marginea planșei
YS_, YP = sus(9.0), sus(43.2)              # nașterea arcelor și pragul ferestrelor
for s in laturi:
    X = lambda q: s * (50 + q)
    lat = lambda a, b: (min(X(a), X(b)), max(X(a), X(b)))
    cutie(*lat(-1, 53), -30, 30, -4.6, -4.2, FUM, 0, 'fund')
    stele(*lat(0.6, 52), sus(12.5), sus(0), -4.1)
    # ciubucul de lângă planșă: o vargă groasă, un șir de mărgele și un fir
    matura([(X(0.55), -31), (X(0.55), 31)], [(a, b + 0.95) for a, b in profil_mic(0.52, 1.6)], AUR, nume='ciubuc')
    matura([(X(1.52), -31), (X(1.52), 31)], [(a, b + 0.55) for a, b in profil_mic(0.16, 1.2)], AURVECHI, nume='fir')
    aduna([bila(X(1.18), sus(0.5 + k * 0.78), 0.72, 0.29, 8) for k in range(73)], AUR, 'mărgele', 70)
    cutie(*lat(1.0, 4.6), -30, 31, -4.0, -0.85, LEMN, 0.10, 'stâlp')
    for i in range(5):
        x = X(X0 + i * PAS)
        if i: cutie(x - 1.35, x + 1.35, YP, 31, -4.0, -0.75, LEMN, 0.12, 'stâlp')
        coloana(x, YP + 2.0, YS_ - 2.3, 0.45, 0.86, 3.5, 3, s if i % 2 else -s)
        capitel(x, YS_ - 2.35, 0.45, 0.98, 1.95)
        soclu(x, YP, 0.45, 0.98)
        pinaclu(x, YS_ + 0.05, 0.45, 9.0, 0.80)
    for i in range(4):
        cx = X(X0 + (i + 0.5) * PAS)
        k_ = 0.56; W_ = (PAS / 2 - 1.42) / k_                     # vitraliul umple locul dintre stâlpi
        cul, med = (('albastru', 'rosu'), ('rosu', 'albastru'), ('albastru', 'verde'), ('violet', 'rosu'))[i]
        inalt = (YS_ - YP) / k_
        vitraliu(cul, W=W_ - 0.9, y0=-inalt + 0.4, YS=0.0, HA=12.6, medalioane=tuple(4.6 + q * (inalt - 12.0) / 4 for q in range(5)), cul_medalion=med, rama=False, cx=cx, cy=YS_, marime=k_, aprins=0.25, semne=SEMNE[i:] + SEMNE[:i])
        matura(ogiva(cx, YS_, PAS / 2 - 1.55, 12.6 * k_ + 0.5, 34, YP), profil_mare(0.62, 1.2), LEMN, nume='arc mare')
        matura(ogiva(cx, YS_, PAS / 2 - 1.18, 12.6 * k_ + 0.92, 34, YS_ - 0.2), [(a, b + 0.60) for a, b in profil_mic(0.18, 0.4)], AUR, nume='fir de aur')
        matura(ogiva(cx, YS_, PAS / 2 - 2.05, 12.6 * k_ - 0.02, 34, YP), [(a, b - 0.55) for a, b in profil_mic(0.13, 0.3)], AUR, nume='fir de aur dinăuntru')
        cale = ogiva(cx, YS_, PAS / 2 - 0.95, 12.6 * k_ + 1.2, 60); p, f = [], frunza(1.35, 0.60, 3.5, 18, 9, 2.5, 0.30); n = len(cale)
        for q in range(6):
            for t_ in (0, 1):
                u = 0.08 + 0.41 * (q + 0.2) / 6; idx = int(u * (n - 1)); idx = idx if t_ == 0 else n - 1 - idx
                (xa, ya), (xb, yb) = cale[max(0, idx - 1)], cale[min(n - 1, idx + 1)]; t = math.atan2(yb - ya, xb - xa)
                p.append(asaza(f, cale[idx][0], cale[idx][1], 0.45, t + (0.55 if t_ == 0 else -0.55), (-1 if t_ == 0 else 1) * 0.95, 1.0))
        aduna(p, AUR, 'creastă', 60, 0.14)
        fleuron(cx, YS_ + 12.6 * k_ + 1.15, 0.45, 1.0)
        dantela(cx - PAS / 2 + 1.35, cx + PAS / 2 - 1.35, 31, sus(2.7))
    # pragul cu friză și panourile de dedesubt
    a, b = lat(1.0, 53)
    cutie(a, b, YP - 3.7, YP - 0.02, -3.0, 0.9, LEMN, 0.08, 'prag')
    matura([(a, YP - 0.28), (b, YP - 0.28)], [(q * 0.55, w * 0.7 + 1.35) for q, w in profil_mare(0.8, 0.8)], AUR, nume='cornișă')
    matura([(a, YP - 3.45), (b, YP - 3.45)], [(q * 0.55, 1.35 - abs(w) * 0.4) for q, w in profil_mare(0.8, 0.8)], AUR, nume='cornișă')
    n = int((b - a) / 1.52); fr = [lobi(a + (q + 0.5) * (b - a) / n, YP - 1.85, 4, 0.30, 0.29, math.pi / 4, 7) for q in range(n)]
    placa([[(a, YP - 2.9), (b, YP - 2.9), (b, YP - 0.85), (a, YP - 0.85)]] + fr, AURVECHI, 0.22, 0.05, 1.28, 'friză')
    cutie(a, b, YP - 2.95, YP - 0.8, 0.9, 1.05, ROSU, 0, 'fund de friză')
    cutie(a, b, -31, YP - 3.6, -1.6, 0.25, LEMN, 0.05, 'panou de jos')
    yj, ys = sus(55.2), YP - 4.9
    for i in range(4):
        cx = X(X0 + (i + 0.5) * PAS); q = PAS / 2 - 0.85
        cutie(cx - q, cx + q, yj, ys, 0.22, 0.32, CERNEALA, 0, 'câmp')
        matura([(cx - q, yj), (cx - q, ys), (cx + q, ys), (cx + q, yj)], [(u * 0.5, w * 0.5 + 0.8) for u, w in profil_mare(0.8, 0.8)], AUR, True, 'ramă')
        yc = (yj + ys) / 2; g = []
        for j in (-1, 0, 1):
            c4 = lobi(cx + j * 3.15, yc, 4, 0.86, 0.80, math.pi / 4 if j else 0, 14)
            matura(c4, [(u, w + 0.42) for u, w in profil_mic(0.14, 0.3)], AUR, True, 'lobi'); fl = frunza(0.86, 0.34, 1.0, 10, 7, 1.0, 0.45)
            aduna([asaza(fl, cx + j * 3.15, yc, 0.36, r * math.pi / 2 + (0 if j else math.pi / 4), 0, 1.0) for r in range(4)] + [bila(cx + j * 3.15, yc, 0.42, 0.20, 8)], AURVECHI, 'floare', 60, 0.05)

# ——— coama: deasupra planșei ———
if BUCATA in ('coama', 'tot'):
    Y = lambda q: B + q
    L_ = 52 if BUCATA == 'coama' else 49.9
    cutie(-52, 52, Y(-1), Y(22), -4.6, -4.2, FUM, 0, 'fund'); stele(-51, 51, Y(4.6), Y(20), -4.1, 3.1, 0.30, STINSE)
    cutie(-L_, L_, Y(0.0), Y(1.0), -4.0, 0.4, LEMN, 0.05, 'grindă')
    matura([(-L_, Y(0.62)), (L_, Y(0.62))], [(a * 0.62, b * 0.8 + 1.2) for a, b in profil_mare(1.0, 1.0)], AUR, nume='cornișă')
    # parapetul cu lobi
    n = 52; fr = [lobi((q + 0.5) * 2 * 52 / n - 52, Y(1.98), 4, 0.42, 0.40, math.pi / 4, 10) for q in range(n)]
    placa([[(-52, Y(1.0)), (52, Y(1.0)), (52, Y(2.85)), (-52, Y(2.85))]] + fr, AURVECHI, 0.40, 0.06, -0.5, 'parapet')
    for g in fr: matura(g, [(a, b - 0.20) for a, b in profil_mic(0.13, 0.25)], AUR, True, 'lob')
    cutie(-52, 52, Y(0.9), Y(2.9), -1.6, -1.3, ROSU, 0, 'fund roșu')
    matura([(-L_, Y(2.92)), (L_, Y(2.92))], [(a * 0.36, b * 0.6 + 0.3) for a, b in profil_mare(1.0, 1.0)], AUR, nume='cornișă')
    # frontoane mici, cu frunze și fleuron, între pinacluri
    m = 8; pas = 104 / m
    for q in range(m + 1): pinaclu(-52 + q * pas, Y(3.1), -0.3, 11.5, 0.72)
    for q in range(m):
        cx = -52 + (q + 0.5) * pas; w_, h_ = pas / 2 - 1.25, 7.4
        tri = [(cx - w_, Y(3.35)), (cx, Y(3.35) + h_), (cx + w_, Y(3.35))]
        gauri = [lobi(cx, Y(3.35) + h_ * 0.33, 3, 0.98, 0.92, math.pi / 2, 14)]
        placa([[(cx - w_, Y(3.25)), (cx + w_, Y(3.25)), (cx, Y(3.25) + h_)]] + gauri, AURVECHI, 0.40, 0.06, -1.3, 'fronton')
        for g in gauri: matura(g, [(a, b - 1.0) for a, b in profil_mic(0.15, 0.28)], AUR, True, 'lob')
        matura(tri, [(a * 0.55, b * 0.7 - 0.7) for a, b in profil_mare(0.9, 1.0)], AUR, nume='muchie')
        p, f = [], frunza(1.15, 0.50, 3.5, 16, 9, 2.5, 0.30)
        for j in range(5):
            for sg in (-1, 1):
                u = (j + 0.6) / 5.6; x_, y_ = cx + sg * w_ * (1 - u) + sg * 0.35, Y(3.35) + h_ * u + 0.35
                p.append(asaza(f, x_, y_, -0.6, sg * -0.75, sg * 0.95, 1.0))
        aduna(p, AUR, 'creastă', 60, 0.12); fleuron(cx, Y(3.35) + h_ + 0.35, -0.6, 1.05)

# ——— poala: sub planșă ———
if BUCATA in ('poala', 'tot'):
    Y = lambda q: -B - q
    L_ = 52 if BUCATA == 'poala' else 49.9
    cutie(-L_, L_, Y(22), Y(0.0), -4.0, 0.2, LEMNSIMPLU, 0.05, 'perete')
    matura([(-L_, Y(0.55)), (L_, Y(0.55))], [(a * 0.55, b * 0.8 + 1.2) for a, b in profil_mare(1.0, 1.0)], AUR, nume='cornișă')
    cutie(-L_, L_, Y(2.95), Y(1.0), 0.2, 0.34, ROSU, 0.03, 'fâșie')
    matura([(-L_, Y(3.02)), (L_, Y(3.02))], [(a, b + 0.55) for a, b in profil_mic(0.20, 0.5)], AUR, nume='fir')
    fl = frunza(0.62, 0.26, 0.9, 8, 5, 1.2, 0.4)
    for q in range(25): aduna([asaza(fl, (q - 12) * 4.1, Y(2.35), 0.40, r, 0, 0.9) for r in (0, 0.95, -0.95)] + [bila((q - 12) * 4.1, Y(2.40), 0.43, 0.13, 6)], AUR, 'floricică', 60, 0.05)
    m = 16; pas = 104 / m; yj, ys = Y(11.0), Y(3.35)
    for q in range(m):                       # arcade oarbe, ca la stranele vechi
        cx = -52 + (q + 0.5) * pas; w_ = pas / 2 - 0.62
        c = ogiva(cx, ys - 3.6, w_, 3.0, 20, yj + 0.45)
        pune('nișă', [V(x, y, 0.32) for x, y in c], [tuple(range(len(c)))], CERNEALA, 0)
        matura(c, [(a * 0.42, b * 0.5 + 0.75) for a, b in profil_mare(0.8, 0.9)], AUR, nume='arc')
        g = lobi(cx, ys - 2.75, 4, 0.52, 0.48, 0, 12); matura(g, [(a, b + 0.55) for a, b in profil_mic(0.11, 0.25)], AUR, True, 'lob')
        fl = frunza(1.7, 0.52, 1.0, 14, 7, 2.4, 0.4)
        aduna([asaza(fl, cx, yj + 1.5, 0.42, r, 0, 1.0 if r == 0 else 0.82) for r in (0, 0.62, -0.62)] + [bila(cx, yj + 1.35, 0.55, 0.24, 8)], AURVECHI, 'crin', 60, 0.05)
    for q in range(m + 1):
        x = -52 + q * pas; strung([(0.30, 0), (0.30, 5.0), (0.44, 5.2), (0.30, 5.4), (0.30, 7.4)], AUR, 20, x, yj, 0.55, 'colonetă')
    matura([(-L_, Y(11.3)), (L_, Y(11.3))], [(a * 0.55, b * 0.7 + 1.3) for a, b in profil_mare(0.9, 0.9)], AUR, nume='soclu')
    for q in range(4):                       # treptele
        cutie(-52, 52, Y(12.0 + (q + 1) * 2.6), Y(12.0 + q * 2.6) - 0.04, -4, 1.2 + q * 1.7, LEMN, 0.12, 'treaptă')

# lumina vine de sus din stânga, ca pe altar, dar de departe, ca să fie aceeași pe toată lungimea
def soare(dir_, put, cul, unghi):
    from mathutils import Vector
    l = bpy.data.lights.new('s', 'SUN'); l.energy = put; l.color = cul; l.angle = unghi; o = bpy.data.objects.new('s', l); COL.objects.link(o)
    o.rotation_euler = (-Vector(V(*dir_))).to_track_quat('-Z', 'Y').to_euler()
soare((-0.50, 0.62, 0.78), 4.4, (1.0, 0.77, 0.46), 0.10); soare((0.75, 0.10, 0.70), 1.0, (1.0, 0.68, 0.40), 0.5); soare((-0.1, -0.6, 0.8), 0.8, (0.60, 0.72, 1.0), 0.6)
T = {'stanga': (0, 0.25, 20 / 96.25, 76.25 / 96.25), 'dreapta': (0.75, 1, 20 / 96.25, 76.25 / 96.25), 'coama': (0.25, 0.75, 76.25 / 96.25, 1), 'poala': (0.25, 0.75, 0, 20 / 96.25)}.get(BUCATA)
if T: r = SC.render; r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = T
randeaza(IESIRE, round(200 * PPR), round(96.25 * PPR), ESANT, 200, 0.32, oglinda=[(-1, (0.03, 0.018, 0.010)), (-0.12, (0.30, 0.19, 0.10)), (0.12, (0.60, 0.40, 0.21)), (0.6, (0.98, 0.72, 0.41)), (1, (1.0, 0.84, 0.58))])

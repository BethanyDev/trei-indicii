# Sala: fundalul ecranului mare cât nu e altarul. Două coloane răsucite, un arc turtit cu trafor în colțuri și un panou de
# cerneală pe care stau textele. E făcută din aceleași bucăți ca altarul.
# blender -b --factory-startup -P atelier/sala.py -- atelier/lucru/sala.png <latime> <esantioane>
# Cu „rama” la sfârșit, peretele din spate rămâne gol: ecranul pune arcul și coloanele peste lumina colorată de pe perete.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from unelte import *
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
YP = sus(52.3)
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

# pragul de jos, cu friza lui
cutie(-52, 52, -31, YP, -3.0, 0.9, LEMN, 0.08, 'prag')
matura([(-52, YP - 0.26), (52, YP - 0.26)], [(a * 0.55, b * 0.7 + 1.35) for a, b in profil_mare(0.8, 0.8)], AUR, nume='cornișă')
n = int(104 / 1.52); fr = [lobi(-52 + (k + 0.5) * 104 / n, YP - 1.95, 4, 0.30, 0.29, math.pi / 4, 7) for k in range(n)]
placa([[(-52, YP - 3.0), (52, YP - 3.0), (52, YP - 0.9), (-52, YP - 0.9)]] + fr, AURVECHI, 0.22, 0.05, 1.28, 'friză')
cutie(-52, 52, YP - 3.05, YP - 0.85, 0.9, 1.05, ROSU, 0, 'fund de friză')
matura([(-52, YP - 3.55), (52, YP - 3.55)], [(a * 0.55, 1.35 - abs(b) * 0.4) for a, b in profil_mare(0.8, 0.8)], AUR, nume='cornișă')

lumina('SPOT', (-60, 62, 80), (-17, 6, 0), 620000, (1.0, 0.77, 0.46), 6, con=0.95)
lumina('AREA', (46, 16, 58), (16, 4, 0), 11500, (1.0, 0.68, 0.40), 26)
lumina('AREA', (-6, -30, 54), (0, -8, 0), 6200, (0.70, 0.78, 1.0), 40)
lumina('AREA', (0, 46, 12), (0, 18, -2), 7500, (1.0, 0.84, 0.58), 30)
RAMA = 'rama' in arg
if RAMA:
    for o in COL.objects:
        if o.name.split('.')[0] in ('fund', 'panou', 'stele stinse', 'stele'): o.visible_camera = False
randeaza(IESIRE, LAT, round(LAT * 9 / 16), ESANT, 100, transparent=RAMA)

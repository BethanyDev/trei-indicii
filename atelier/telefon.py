# Rama telefonului: două coloane răsucite, un arc turtit cu trafor și panoul de cerneală pe care stă tot ce se atinge.
# blender -b --factory-startup -P atelier/telefon.py -- atelier/lucru/telefon.png <latime> <esantioane>      (1 = 10 px din ecranul de 390 px)
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from unelte import *
arg = sys.argv[sys.argv.index('--') + 1:]
IESIRE, LAT, ESANT = os.path.abspath(arg[0]), int(arg[1]), int(arg[2])
L, H = 39.0, 84.4
sus = lambda y: H / 2 - y
XK = 18.35
EMAIL = fa_vopsea('email', (0.004, 0.010, 0.034), (0.010, 0.026, 0.080), 0.30)

cutie(-21, 21, -H / 2 - 2, H / 2 + 2, -4.2, -3.8, ALBASTRU, 0, 'fund')
cutie(-XK + 0.3, XK - 0.3, -H / 2 - 2, sus(4.2), -3.6, -2.4, CERNEALA, 0, 'panou')
# arcul turtit: săgeata de 5.4 pe toată lățimea
w, sg = XK - 1.0, 5.6; R = (w * w + sg * sg) / (2 * sg); yn = sus(11.2)
t = math.asin(w / R); A = [(R * math.sin(-t + 2 * t * k / 60), yn + sg - R + R * math.cos(-t + 2 * t * k / 60)) for k in range(61)]
A = [(-w, yn - 1.0)] + A + [(w, yn - 1.0)]
matura(A, profil_mare(0.62, 1.2), LEMN, nume='arc')
off = lambda q: [(x * (1 + q / R), yn + sg - R + (y - (yn + sg - R)) * (1 + q / R)) for x, y in A[1:-1]]
matura(off(0.72), [(a, b + 0.55) for a, b in profil_mic(0.17, 0.4)], AUR, nume='fir')
matura(off(-0.55), [(a, b - 0.95) for a, b in profil_mic(0.12, 0.3)], AUR, nume='fir')
# stele
st = []
for r in range(9):
    for c in range(-11, 12):
        a = []
        x, y, q = (c + (0.5 if r % 2 else 0)) * 1.85, sus(0.4 + r * 1.55), 0.34
        for k in range(12): u = math.pi / 2 + k * math.pi / 6; z = q if k % 2 == 0 else q * 0.42; a.append(V(x + z * math.cos(u), y + z * math.sin(u), -3.76))
        st.append((a + [V(x, y, -3.64)], [(k, (k + 1) % 12, 12) for k in range(12)]))
aduna(st, STELE, 'stele', 5)
# traforul din colțuri: placă plină cu goluri în lobi, din ce în ce mai mici spre mijloc
sus_arc = lambda x: yn + sg - R + math.sqrt(R * R - x * x) + 0.55
cont = [(-w - 0.6, sus(-1)), (w + 0.6, sus(-1))] + [(x, sus_arc(x)) for x in np.linspace(w + 0.35, -w - 0.35, 60)]
gauri = []
for sx in (-1, 1):
    for x, n, m in ((14.6, 4, 2.15), (10.55, 3, 1.35), (7.75, 3, 0.95)):
        yy = (sus_arc(x) + sus(-0.1)) / 2 - (0.12 if n == 3 else 0.35)
        gauri.append(lobi(sx * x, yy, n, m * 0.50, m * 0.50, math.pi / 4 if n == 4 else math.pi / 2, 12))
placa([cont[::-1]] + gauri, AURVECHI, 0.4, 0.06, -1.5, 'trafor')
for g in gauri: matura(g, [(a, b - 1.22) for a, b in profil_mic(0.13, 0.25)], AUR, True, 'lob')
matura([(-21, sus(0.35)), (21, sus(0.35))], [(a, b + 0.2) for a, b in profil_mare(0.5, 0.6)], AUR, nume='cornișă')
# coloanele
for sx in (-1, 1):
    x = sx * XK
    cutie(x - 1.4, x + 1.4, -H / 2 - 2, H / 2 + 2, -3.6, -0.8, LEMN, 0.1, 'stâlp')
    coloana(x, -H / 2 + 5.4, yn - 2.4, 0.1, 0.62, 2.7, 3, sx)
    capitel(x, yn - 2.5, 0.1, 0.70, 1.55)
    soclu(x, -H / 2 + 3.6, 0.1, 0.70)
    pinaclu(x, yn - 0.45, 0.1, 9.6, 0.58)
# pragul de jos
cutie(-21, 21, -H / 2 - 2, -H / 2 + 3.4, -3.0, 0.4, LEMN, 0.08, 'prag')
matura([(-21, -H / 2 + 3.2), (21, -H / 2 + 3.2)], [(a * 0.55, b * 0.7 + 0.9) for a, b in profil_mare(0.8, 0.8)], AUR, nume='cornișă')
n = 26; fr = [lobi(-21 + (k + 0.5) * 42 / n, -H / 2 + 1.45, 4, 0.31, 0.30, math.pi / 4, 7) for k in range(n)]
placa([[(-21, -H / 2 + 0.55), (21, -H / 2 + 0.55), (21, -H / 2 + 2.35), (-21, -H / 2 + 2.35)]] + fr, AURVECHI, 0.22, 0.05, 0.78, 'friză')
cutie(-21, 21, -H / 2 + 0.5, -H / 2 + 2.4, 0.4, 0.55, ROSU, 0, 'fund de friză')
matura([(-21, -H / 2 + 0.15), (21, -H / 2 + 0.15)], [(a, b + 0.95) for a, b in profil_mic(0.25, 0.5)], AUR, nume='cornișă')

lumina('SPOT', (-46, 70, 78), (-4, 16, 0), 620000, (1.0, 0.77, 0.46), 6, con=1.0)
lumina('AREA', (34, 0, 60), (4, -6, 0), 9000, (1.0, 0.68, 0.40), 30)
lumina('AREA', (-4, -50, 54), (0, -20, 0), 11000, (0.50, 0.66, 1.0), 40)
randeaza(IESIRE, LAT, round(LAT * H / L), ESANT, L)

# Rama telefonului, din trei bucăți cu fondul gol, ca să se potrivească pe orice înălțime de ecran:
#   sus     arcul turtit cu trafor, capitelurile și pinaclurile
#   mijloc  coloanele răsucite; bucata se repetă în jos (are exact patru răsuciri)
#   jos     soclurile și pragul cu friză
# Coloanele intră sub inelul capitelului și sub cel al soclului, așa că locul în care se lipesc bucățile nu se vede.
# blender -b --factory-startup -P atelier/telefon.py -- <sus|mijloc|jos> atelier/lucru/tel-<bucata>.png <latime> <esantioane>      (toată lățimea e de 39)
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from unelte import *
arg = sys.argv[sys.argv.index('--') + 1:]
BUCATA, IESIRE, LAT, ESANT = arg[0], os.path.abspath(arg[1]), int(arg[2]), int(arg[3])
L = 39.0
RAS = 2.7                                  # înălțimea unei răsuciri a coloanei
H = {'sus': 15.2, 'mijloc': RAS * 4, 'jos': 6.4}[BUCATA]
XK = 18.35
# fiecare bucată e desenată în jurul lui 0; y0 e locul ei în telefonul întreg, măsurat de sus (sus) ori de jos (jos)
sus = lambda y: H / 2 - y
jos = lambda y: -H / 2 + y

def stalpi(ya, yb):
    for sx in (-1, 1): cutie(sx * XK - 1.4, sx * XK + 1.4, ya, yb, -3.6, -0.8, LEMN, 0.0, 'stâlp')
def coloane(ya, yb):
    for sx in (-1, 1): coloana(sx * XK, ya, yb, 0.1, 0.62, RAS, 3, sx)

if BUCATA == 'sus':
    w, sg = XK - 1.0, 5.6; R = (w * w + sg * sg) / (2 * sg); yn = sus(11.2)
    t = math.asin(w / R); A = [(R * math.sin(-t + 2 * t * k / 60), yn + sg - R + R * math.cos(-t + 2 * t * k / 60)) for k in range(61)]
    A = [(-w, yn - 1.0)] + A + [(w, yn - 1.0)]
    matura(A, profil_mare(0.62, 1.2), LEMN, nume='arc')
    off = lambda q: [(x * (1 + q / R), yn + sg - R + (y - (yn + sg - R)) * (1 + q / R)) for x, y in A[1:-1]]
    matura(off(0.72), [(a, b + 0.55) for a, b in profil_mic(0.17, 0.4)], AUR, nume='fir')
    matura(off(-0.55), [(a, b - 0.95) for a, b in profil_mic(0.12, 0.3)], AUR, nume='fir')
    # cerul cu stele din spatele traforului: marginea de jos merge după arc
    F = [(x * (1 + 0.3 / R), yn + sg - R + (y - (yn + sg - R)) * (1 + 0.3 / R)) for x, y in A[1:-1]]; F = F + [(F[-1][0], sus(-2)), (F[0][0], sus(-2))]
    pune('fund', [V(x, y, -4.0) for x, y in F], [tuple(range(len(F)))], ALBASTRU, 0)
    st = []
    for r in range(9):
        for c in range(-11, 12):
            x, y, q = (c + (0.5 if r % 2 else 0)) * 1.85, sus(0.4 + r * 1.55), 0.34
            if y < yn + sg - R + math.sqrt(max(0, R * R - x * x)) + 0.4: continue
            a = []
            for k in range(12): u = math.pi / 2 + k * math.pi / 6; z = q if k % 2 == 0 else q * 0.42; a.append(V(x + z * math.cos(u), y + z * math.sin(u), -3.76))
            st.append((a + [V(x, y, -3.64)], [(k, (k + 1) % 12, 12) for k in range(12)]))
    aduna(st, STELE, 'stele', 5)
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
    stalpi(jos(-3), sus(-2)); coloane(jos(-3), yn - 2.4)
    for sx in (-1, 1): capitel(sx * XK, yn - 2.5, 0.1, 0.70, 1.55); pinaclu(sx * XK, yn - 0.45, 0.1, 9.6, 0.58)
elif BUCATA == 'mijloc':
    stalpi(jos(-6), sus(-6)); coloane(jos(-RAS * 2), sus(-RAS * 2))
else:
    stalpi(jos(3.0), sus(-3)); coloane(jos(5.2), sus(-3))
    for sx in (-1, 1): soclu(sx * XK, jos(3.4), 0.1, 0.70)
    cutie(-21, 21, jos(-2), jos(3.4), -3.0, 0.4, LEMN, 0.08, 'prag')
    matura([(-21, jos(3.2)), (21, jos(3.2))], [(a * 0.55, b * 0.7 + 0.9) for a, b in profil_mare(0.8, 0.8)], AUR, nume='cornișă')
    n = 26; fr = [lobi(-21 + (k + 0.5) * 42 / n, jos(1.45), 4, 0.31, 0.30, math.pi / 4, 7) for k in range(n)]
    placa([[(-21, jos(0.55)), (21, jos(0.55)), (21, jos(2.35)), (-21, jos(2.35))]] + fr, AURVECHI, 0.22, 0.05, 0.78, 'friză')
    cutie(-21, 21, jos(0.5), jos(2.4), 0.4, 0.55, ROSU, 0, 'fund de friză')
    matura([(-21, jos(0.15)), (21, jos(0.15))], [(a, b + 0.95) for a, b in profil_mic(0.25, 0.5)], AUR, nume='cornișă')

# lumina vine de departe, la fel pe toată înălțimea, ca bucățile să se potrivească
def soare(dir_, put, cul, unghi):
    from mathutils import Vector
    l = bpy.data.lights.new('s', 'SUN'); l.energy = put; l.color = cul; l.angle = unghi; o = bpy.data.objects.new('s', l); COL.objects.link(o)
    o.rotation_euler = (-Vector(V(*dir_))).to_track_quat('-Z', 'Y').to_euler()
soare((-0.62, 0.66, 0.62), 3.7, (1.0, 0.76, 0.44), 0.10); soare((0.80, 0.0, 0.60), 0.8, (1.0, 0.66, 0.38), 0.5); soare((-0.1, -0.6, 0.8), 0.7, (0.50, 0.64, 1.0), 0.6)
randeaza(IESIRE, LAT, round(LAT * H / L), ESANT, L, 0.34, True, [(-1, (0.03, 0.018, 0.010)), (-0.15, (0.36, 0.23, 0.12)), (0.12, (0.62, 0.41, 0.22)), (0.6, (0.95, 0.70, 0.40)), (1, (1.0, 0.84, 0.58))])

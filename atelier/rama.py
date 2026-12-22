# Rama aurită a unei cărți: ciubuc rotund, flori gotice în jgheab, șnur răsucit și plăcuțe de smalț albastru la colțuri,
# cu umbra pe care o lasă pe desen. Restul e gol, ca să se vadă cartea.
# blender -b --factory-startup -P atelier/rama.py -- atelier/lucru/rama.png <latime> <esantioane>      (toată rama e de 20 × 30)
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from unelte import *
arg = sys.argv[sys.argv.index('--') + 1:]
IESIRE, LAT, ESANT = os.path.abspath(arg[0]), int(arg[1]), int(arg[2])

AURIU = fa_aur('aur de ramă', (0.93, 0.57, 0.165), (0.30, 0.05, 0.02), (0.050, 0.020, 0.007), 0.60, (0.17, 0.36))
SMALT, nt, b = material('smalț'); L = nt.links; poz, _ = baza(nt)
r = rampa(nt, [(0.35, (0.004, 0.020, 0.115)), (0.70, (0.010, 0.055, 0.270))]); L.new(zgomot(nt, poz, 2.0, 5, 0.6), r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color'])
b.inputs['Roughness'].default_value = 0.34; b.inputs['Specular IOR Level'].default_value = 0.22

HX, HY = 9.62, 14.62          # marginea din afară a stinghiilor; colțurile ies puțin peste ea
B = 1.10                      # lățimea stinghiei; restul e desen
CX_, CY_ = HX - B / 2, HY - B / 2
drept = lambda q: [(-CX_ - q, -CY_ - q), (-CX_ - q, CY_ + q), (CX_ + q, CY_ + q), (CX_ + q, -CY_ - q)]

# stinghia: spre desen o margine subțire, apoi locul șnurului, jgheabul adânc pentru flori și un ciubuc rotund în afară
prof = [(-0.55, -0.60), (-0.55, -0.04), (-0.52, 0.0), (-0.47, 0.0), (-0.20, 0.0), (-0.17, 0.0)] + [(-0.15 + 0.17 * (1 - math.cos(t)), -0.30 * math.sin(t)) for t in np.linspace(0.25, math.pi - 0.25, 9)]
prof += [(0.20, 0.02)] + rol(0.37, 0.10, 0.17, 185, -20, 12) + [(0.55, 0.0), (0.55, -0.60)]
matura(drept(0), prof, AURIU, True, 'stinghie', 50)

# șnurul răsucit de lângă desen, ca niște coloane culcate
def snur(x0, y0, x1, y1, r=0.185, pas=0.60, fire=2):
    l = math.dist((x0, y0), (x1, y1)); ux, uy = (x1 - x0) / l, (y1 - y0) / l; nl, na = int(l * 16), 20
    vs, fs = [], []
    for i in range(nl + 1):
        s = l * i / nl
        for j in range(na):
            a = math.tau * j / na; f = fire * a + math.tau * s / pas
            rr = r * (0.66 + 0.40 * abs(math.cos(f / 2)) ** 0.75)
            q, d = rr * math.cos(a), rr * math.sin(a)
            vs.append(V(x0 + ux * s - uy * q, y0 + uy * s + ux * q, 0.07 + d))
    for i in range(nl):
        for j in range(na): fs.append((i * na + j, i * na + (j + 1) % na, (i + 1) * na + (j + 1) % na, (i + 1) * na + j))
    return vs, fs
q = -0.345; X, Y = CX_ + q, CY_ + q
aduna([snur(-X, -Y, -X, Y), snur(-X, Y, X, Y), snur(X, Y, X, -Y), snur(X, -Y, -X, -Y)], AURIU, 'șnur', 70)

# florile din jgheab: patru frunze și un bob, la distanțe egale, ca în ciubucurile gotice
f4 = frunza(0.285, 0.150, 1.5, 9, 7, 1.0, 0.5); parti = []
def flori(x0, y0, x1, y1, pas=0.80):
    n = max(1, round(math.dist((x0, y0), (x1, y1)) / pas))
    for i in range(n):
        x, y = x0 + (x1 - x0) * (i + 0.5) / n, y0 + (y1 - y0) * (i + 0.5) / n
        for k in range(4): parti.append(asaza(f4, x, y, -0.10, k * math.pi / 2 + math.pi / 4, 0, 1.0))
        parti.append(bila(x, y, -0.04, 0.085, 7))
J, COLT, MIJ = 0.02, 1.08, 0.72        # unde e jgheabul; cât loc țin colțurile și plăcuțele din mijloc
for sx in (-1, 1):
    for sy in (-1, 1):
        flori(sx * (CX_ + J), sy * (CY_ - COLT), sx * (CX_ + J), sy * MIJ)
        flori(sx * (CX_ - COLT), sy * (CY_ + J), sx * MIJ, sy * (CY_ + J))
aduna(parti, AURIU, 'flori', 60, 0.03)

# plăcuțele: patru lobi de smalț albastru într-un chenar de aur, cu o floare în mijloc
def placuta(x, y, r):
    placa([lobi(x, y, 4, r * 0.52, r * 0.50, 0, 18)], AURIU, 0.40, 0.09, 0.30, 'plăcuță')
    placa([lobi(x, y, 4, r * 0.50, r * 0.36, 0, 18)], SMALT, 0.06, 0.01, 0.585, 'smalț')
    matura(lobi(x, y, 4, r * 0.51, r * 0.42, 0, 18), [(a, d + 0.60) for a, d in profil_mic(0.075 * (0.6 + 0.4 * r), 0.2)], AURIU, True, 'chenar')
    f = frunza(0.50, 0.21, 1.0, 9, 7, 1.0, 0.45)
    aduna([asaza(f, x, y, 0.62, k * math.pi / 2 + math.pi / 4, 0, r) for k in range(4)] + [bila(x, y, 0.68, 0.135 * r, 8)], AURIU, 'floare', 60, 0.03)
for sx in (-1, 1):
    for sy in (-1, 1):
        placuta(sx * CX_, sy * CY_, 0.92)
for x, y in ((0, CY_), (0, -CY_), (-CX_, 0), (CX_, 0)): placuta(x, y, 0.66)

# desenul nu se vede, dar primește umbra ramei
m, nt, b = material('umbră'); b.inputs['Base Color'].default_value = (0.8, 0.8, 0.8, 1)
xs, ys = HX - B + 0.03, HY - B + 0.03
u = pune('umbră', [V(-xs, -ys, -0.42), V(xs, -ys, -0.42), V(xs, ys, -0.42), V(-xs, ys, -0.42)], [(0, 1, 2, 3)], m, 0); u.is_shadow_catcher = True

lumina('SPOT', (-46, 58, 70), (0, 2, 0), 640000, (1.0, 0.80, 0.50), 9, con=1.0)
lumina('AREA', (-12, 40, 26), (0, 2, 0), 5200, (1.0, 0.86, 0.60), 9)
lumina('AREA', (40, 6, 46), (4, 0, 0), 4200, (1.0, 0.72, 0.44), 12)
lumina('AREA', (-4, -46, 44), (0, -8, 0), 5200, (0.58, 0.70, 1.0), 26)
randeaza(IESIRE, LAT, round(LAT * 1.5), ESANT, 20, 0.26, True, [(-1, (0.02, 0.012, 0.008)), (-0.1, (0.09, 0.05, 0.03)), (0.25, (0.45, 0.28, 0.14)), (0.7, (1.0, 0.76, 0.42)), (1, (1.0, 0.86, 0.60))])

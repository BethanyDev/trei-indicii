# Marginea de aur a scuturilor echipelor, cu umbra pe care o lasă pe câmpul pictat. Mijlocul e gol: acolo intră semnul echipei.
# blender -b --factory-startup -P atelier/blazon.py -- atelier/lucru/scut.png <latime> <esantioane>      (tot scutul e de 20 × 23)
# Scrie și lucru/scut-masca.png: albul arată unde se vede pictura.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from unelte import *
arg = sys.argv[sys.argv.index('--') + 1:]
IESIRE, LAT, ESANT = os.path.abspath(arg[0]), int(arg[1]), int(arg[2])
L, H = 20.0, 23.0
AURIU = fa_aur('aur de scut', (0.93, 0.57, 0.165), (0.30, 0.05, 0.02), (0.050, 0.020, 0.007), 0.60, (0.17, 0.36))

# conturul: umeri drepți cu colțurile puțin scobite, laturi pline până aproape de jos, apoi vârful
def contur(m):                       # m = cât e tras înăuntru
    w, sus_, jos = 9.35 - m, 10.75 - m, -10.75 + m * 1.35
    p = [(-w + 1.25, sus_)] + [(0, sus_ + 0.0)] + [(w - 1.25, sus_)]
    p = [(x, y) for x, y in p]
    r = 1.25                         # scobitura din colțuri
    dr = [(w - r * math.sin(t), sus_ - r + r * (1 - math.cos(t)) - 0 + 0) for t in np.linspace(math.pi / 2, 0, 8)]
    dr = [(w - 1.25 * math.cos(t), sus_ - 1.25 * math.sin(t)) for t in np.linspace(0, math.pi / 2, 8)][1:]
    lat = [(w, y) for y in np.linspace(sus_ - 1.25, 0.6, 10)][1:]
    # de la umărul de jos la vârf: o curbă plină
    c = []
    for t in np.linspace(0, 1, 30)[1:]:
        a = (1 - t) ** 3; b_ = 3 * (1 - t) ** 2 * t; c_ = 3 * (1 - t) * t * t; d = t ** 3
        c.append((a * w + b_ * w + c_ * (w * 0.62) + d * 0, a * 0.6 + b_ * (-5.2) + c_ * (jos + 2.5) + d * jos))
    dreapta = [(0, sus_), (w - 1.25, sus_)] + dr[:-1] + [(w, sus_ - 1.25)] + lat + c
    st = [(-x, y) for x, y in dreapta[::-1]][1:-1]
    out = []
    for q in dreapta + st:
        if not out or math.dist(q, out[-1]) > 0.02: out.append(q)
    return out[::-1]                 # în sensul în care „în afară” e spre margine

C = contur(0.62)
if (lambda p: sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))))(C) > 0: C = C[::-1]
prof = [(-0.62, -0.50), (-0.62, -0.02), (-0.55, 0.06), (-0.44, 0.06), (-0.40, -0.02)] + rol(0.10, 0.02, 0.46, 176, -8, 16) + [(0.60, -0.10), (0.60, -0.60)]
matura(C, prof, AURIU, True, 'margine', 50)

# nituri de aur pe margine, la distanțe egale
P = np.array(C + [C[0]], float); s = np.concatenate([[0], np.cumsum(np.linalg.norm(P[1:] - P[:-1], axis=1))]); n = 26
parti = []
for k in range(n):
    q = (k + 0.5) / n * s[-1]; x, y = np.interp(q, s, P[:, 0]), np.interp(q, s, P[:, 1])
    parti.append(bila(x, y, 0.46, 0.21, 9))
aduna(parti, AURIU, 'nituri', 70)

m, nt, b = material('umbră'); b.inputs['Base Color'].default_value = (0.8, 0.8, 0.8, 1)
I = contur(1.10)
u = pune('umbră', [V(x, y, -0.36) for x, y in I], [tuple(range(len(I)))], m, 0); u.is_shadow_catcher = True

lumina('SPOT', (-46, 58, 70), (0, 2, 0), 640000, (1.0, 0.80, 0.50), 7, con=1.0)
lumina('AREA', (-12, 40, 26), (0, 2, 0), 5200, (1.0, 0.86, 0.60), 9)
lumina('AREA', (40, 6, 46), (4, 0, 0), 4200, (1.0, 0.72, 0.44), 12)
lumina('AREA', (-4, -46, 44), (0, -8, 0), 5200, (0.58, 0.70, 1.0), 26)
randeaza(IESIRE, LAT, round(LAT * H / L), ESANT, L, 0.26, True, [(-1, (0.02, 0.012, 0.008)), (-0.1, (0.09, 0.05, 0.03)), (0.25, (0.45, 0.28, 0.14)), (0.7, (1.0, 0.76, 0.42)), (1, (1.0, 0.86, 0.60))])

# masca: conturul din mijlocul marginii, umplut
S = LAT / L; W_, H_ = LAT, round(LAT * H / L)
masca = np.zeros((H_, W_), np.float32); M = np.array(contur(0.75)); yy, xx = np.mgrid[0:H_, 0:W_]
X_, Y_ = (xx + 0.5) / S - L / 2, (yy + 0.5) / S - H / 2
inn = np.zeros((H_, W_), bool); j = len(M) - 1
for i in range(len(M)):
    (x1, y1), (x2, y2) = M[i], M[j]; tr = ((y1 > Y_) != (y2 > Y_))
    with np.errstate(divide='ignore', invalid='ignore'): inn ^= tr & (X_ < (x2 - x1) * (Y_ - y1) / ((y2 - y1) if y2 != y1 else 1e-9) + x1)
    j = i
masca[inn] = 1
im = bpy.data.images.new('m', W_, H_, alpha=False); im.colorspace_settings.name = 'Non-Color'
im.pixels.foreach_set(np.dstack([masca, masca, masca, np.ones_like(masca)]).astype(np.float32).ravel()); im.filepath_raw = IESIRE.replace('.png', '-masca.png'); im.file_format = 'PNG'; im.save()

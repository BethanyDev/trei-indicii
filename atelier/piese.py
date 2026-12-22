# Piesele care se mișcă ori își schimbă culoarea pe ecran: vitraliul în culoarea aleasă, sfeșnicul, ceara și flacăra, chenarele.
# Toate au fondul gol. blender -b --factory-startup -P atelier/piese.py -- <piesa> <iesire.png> <latime> <esantioane>
#   piesa: fereastra-<culoarea ori stins> | sfesnic | ceara | flacara | chenar (butoanele: butoane.py)
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vitraliu import *
arg = sys.argv[sys.argv.index('--') + 1:]
PIESA, IESIRE, LAT, ESANT = arg[0], os.path.abspath(arg[1]), int(arg[2]), int(arg[3])
OGLINDA = [(-1, (0.02, 0.012, 0.008)), (-0.1, (0.09, 0.05, 0.03)), (0.25, (0.45, 0.28, 0.14)), (0.7, (1.0, 0.76, 0.42)), (1, (1.0, 0.86, 0.60))]


if PIESA.startswith('fereastra'):
    L, H = 24.0, 36.0
    vitraliu(PIESA.split('-', 1)[1])
    lumina('SPOT', (-46, 58, 70), (0, 2, 0), 560000, (1.0, 0.80, 0.50), 9, con=1.0)
    lumina('AREA', (-12, 46, 30), (0, 6, 0), 6200, (1.0, 0.86, 0.60), 10)
    lumina('AREA', (40, 6, 46), (4, 0, 0), 5200, (1.0, 0.72, 0.44), 12)
    lumina('AREA', (-4, -46, 44), (0, -8, 0), 5200, (0.58, 0.70, 1.0), 26)
    randeaza(IESIRE, LAT, round(LAT * H / L), ESANT, L, 0.30, True, [(-1, (0.03, 0.018, 0.010)), (-0.12, (0.30, 0.18, 0.09)), (0.10, (0.62, 0.40, 0.20)), (0.6, (1.0, 0.76, 0.42)), (1, (1.0, 0.86, 0.60))])

elif PIESA in ('sfesnic', 'ceara', 'flacara'):
    # aceeași scenă de 8 × 24 pentru toate trei, ca să se potrivească una peste alta
    L, H = 8.0, 24.0; y0 = -H / 2 + 0.4; hl = 17.0; yc = y0 + 2.75
    if PIESA == 'sfesnic':
        strung([(2.75, 0), (2.85, 0.22), (2.50, 0.44), (0.80, 0.80), (0.58, 1.30), (0.92, 1.55), (0.58, 1.80), (0.60, 2.10), (1.85, 2.50), (2.05, 2.78), (1.80, 2.95), (1.35, 2.80), (0.0, 2.75)], AURIU, 56, 0, y0, 0, 'sfeșnic')
        p, f = [], frunza(0.9, 0.42, 2.6, 12, 7, 2, 0.35)
        for k in range(10): u = k * math.tau / 10; p.append(asaza(f, 1.30 * math.sin(u), y0 + 2.05, 1.30 * math.cos(u), 0, u, 0.8))
        aduna(p, AURIU, 'frunze', 60, 0.04)
    if PIESA == 'ceara':
        CEARA, nt, b = material('ceară'); b.inputs['Base Color'].default_value = (0.80, 0.60, 0.32, 1); b.inputs['Roughness'].default_value = 0.42
        b.inputs['Subsurface Weight'].default_value = 0.55; b.inputs['Subsurface Radius'].default_value = (1.4, 0.6, 0.25); b.inputs['Subsurface Scale'].default_value = 0.7
        b.inputs['Emission Color'].default_value = (1.0, 0.50, 0.16, 1); b.inputs['Emission Strength'].default_value = 0.05
        vs, fs, na, nh = [], [], 72, 80
        cur = lambda a: 0.10 * max(0, math.sin(a * 2 + 0.4)) ** 6 + 0.13 * max(0, math.sin(a * 3 + 2.2)) ** 8
        lungi = lambda a: 0.22 + 0.20 * (0.5 + 0.5 * math.sin(a * 5 + 1.0)) + 0.16 * (0.5 + 0.5 * math.sin(a * 2 + 0.7))
        for i in range(nh + 1):
            for j in range(na):
                a = math.tau * j / na; dinsus = 1 - i / nh; g = max(0, 1 - (dinsus / lungi(a)) ** 6) if dinsus < lungi(a) else 0
                r = 1.02 + cur(a) * g; h = hl * i / nh + (0.13 * math.sin(a * 2 + 0.6) + 0.07 * math.sin(a * 5) if i == nh else 0)
                vs.append(V(r * math.sin(a), yc + h, r * math.cos(a)))
        for i in range(nh):
            for j in range(na): fs.append((i * na + j, i * na + (j + 1) % na, (i + 1) * na + (j + 1) % na, (i + 1) * na + j))
        vs.append(V(0, yc + hl - 0.30, 0)); fs += [(nh * na + j, nh * na + (j + 1) % na, len(vs) - 1) for j in range(na)]
        pune('ceară', vs, fs, CEARA, 60)
        FITIL = fa_vopsea('fitil', (0.01, 0.006, 0.004), (0.02, 0.012, 0.008)); strung([(0.09, 0), (0.08, 0.70), (0.0, 0.74)], FITIL, 10, 0, yc + hl - 0.28, 0, 'fitil')
    yf = yc + hl + 0.18
    if PIESA == 'flacara':
        FLA, nt, b = material('flacără'); b.inputs['Base Color'].default_value = (0, 0, 0, 1); g = nod(nt, 'ShaderNodeNewGeometry'); se = nod(nt, 'ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Position'], se.inputs[0])
        mr = nod(nt, 'ShaderNodeMapRange'); nt.links.new(se.outputs[2], mr.inputs[0]); mr.inputs[1].default_value = yf; mr.inputs[2].default_value = yf + 3.3
        rf = rampa(nt, [(0.0, (0.16, 0.10, 0.45)), (0.10, (1.0, 0.20, 0.01)), (0.30, (1.0, 0.58, 0.10)), (0.62, (1.0, 0.42, 0.03)), (1.0, (0.9, 0.12, 0.0))]); nt.links.new(mr.outputs[0], rf.inputs[0])
        nt.links.new(rf.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 2.6
        strung([(0.0, 0)] + [(0.62 * math.sin(math.pi * u ** 0.60) ** 0.9 * (1 - 0.25 * u), 3.3 * u) for u in [k / 24 for k in range(1, 24)]] + [(0.0, 3.3)], FLA, 32, 0, yf, 0, 'flacără')
    else:
        l = bpy.data.lights.new('lf', 'POINT'); l.energy = 620; l.color = (1.0, 0.56, 0.22); l.shadow_soft_size = 0.5; o = bpy.data.objects.new('lf', l); COL.objects.link(o); o.location = V(0, yf + 1.4, 0.9)
        lumina('SPOT', (-46, 58, 70), (0, 0, 0), 520000, (1.0, 0.80, 0.52), 8, con=1.0)
        lumina('AREA', (30, 6, 40), (0, 0, 0), 5200, (1.0, 0.70, 0.44), 14)
        lumina('AREA', (-20, -20, 40), (0, -6, 0), 3000, (0.58, 0.70, 1.0), 20)
    randeaza(IESIRE, LAT, round(LAT * H / L), ESANT, L, 0.24, True, OGLINDA)

elif PIESA == 'chenar':
    # chenar pentru border-image, 16 × 16, colțul de 4: colțurile rămân, laturile se întind. Lumina e aceeași pe toată lungimea lor.
    L = 16.0; q = L / 2; m = q - 0.62; c = [(-m, -m), (-m, m), (m, m), (m, -m)]
    matura(c, [(a * 0.56, b * 0.62 + 0.55) for a, b in profil_mare(1.0, 1.0)], AURIU, True, 'ramă', 50)
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * m, sy * m
            p, f = [], frunza(2.5, 0.50, 1.1, 18, 7, 3, 0.3)
            for r, s in ((math.pi / 2, 1.0), (math.pi / 4, 0.60), (0.0, 1.0)):
                p.append(asaza(f, 0, 0, 0, r - math.pi / 2, 0, s))
            p.append(bila(0.12, 0.12, 0.10, 0.27, 8))
            aduna([([(sx * -1 * a + x + sx * -0.10, b, sy * -1 * c_ + y + sy * -0.10) for a, b, c_ in v], k) for v, k in p], AURIU, 'colț', 60, 0.05).location = V(0, 0, 0.62)
    def soare(dir_, put, cul, unghi):
        l = bpy.data.lights.new('s', 'SUN'); l.energy = put; l.color = cul; l.angle = unghi; o = bpy.data.objects.new('s', l); COL.objects.link(o)
        from mathutils import Vector
        o.rotation_euler = (-Vector(V(*dir_))).to_track_quat('-Z', 'Y').to_euler()
    soare((-0.55, 0.75, 0.75), 5.2, (1.0, 0.80, 0.50), 0.18); soare((0.7, 0.1, 0.8), 1.3, (1.0, 0.72, 0.44), 0.5); soare((-0.1, -0.8, 0.8), 1.0, (0.58, 0.70, 1.0), 0.6)
    randeaza(IESIRE, LAT, LAT, ESANT, L, 0.30, True, OGLINDA)

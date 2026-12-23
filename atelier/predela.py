# Predela: treapta de jos a altarului, aceeași în sală și pe altarele de vot. În ea sunt săpate locurile butoanelor gazdei:
# câte trei firide rotunde de fiecare parte, pentru medalioane, iar la mijloc un pat lung pentru placa roșie. Cornișa se ridică
# peste fiecare, ca o ramă.
# Unde nu e niciun buton, se vede sculptura din firidă. Locurile trebuie să fie la fel cu cele din stil.css (.soclu).
from unelte import *

FIRIDE = (-26.4, -21.1, -15.8, 15.8, 21.1, 26.4)   # mijlocul firidelor, față de mijlocul ecranului
Y_FIRIDA, R_FIRIDA = 52.6, 1.86           # în rânduri de ecran; raza golului (medalionul are 1,8)
Y_PLACA, L_PLACA, H_PLACA = 52.95, 12.3, 2.12   # patul plăcii: jumătate din lungime și din înălțime
Y_SUS = 51.85                             # muchia de sus, unde e dreaptă


def contur_placa(l, h, cy, umar=1.05):
    # patul plăcii: un dreptunghi lung cu capetele în arc frânt, ca placa însăși
    v = 3.4; cy = sus(cy); q = l - v
    sus_dr = [(q + umar * math.sin(t * math.pi / 2), cy + h - (h * 0.16) * (1 - math.cos(t * math.pi / 2))) for t in [i / 6 for i in range(7)]]
    x1, y1 = sus_dr[-1]
    arc_dr = [(x1 + (l - x1) * t, cy + (y1 - cy) * (1 - t) ** 0.62) for t in [i / 16 for i in range(1, 17)]]
    dr = sus_dr + arc_dr                  # de la umăr până în vârf
    jos_dr = [(x, 2 * cy - y) for x, y in dr[::-1]][1:]
    d = dr + jos_dr
    return d + [(-x, y) for x, y in d[::-1]]


def creasta(ridica=0.0):
    # linia cornișei, de la stânga la dreapta: dreaptă, cu câte un arc peste fiecare firidă și o ridicătură lată peste placă
    yt, l = sus(Y_SUS) + ridica, []
    def peste_firida(x):
        cy, r = sus(Y_FIRIDA), R_FIRIDA + 0.42 + ridica; a = math.asin(max(-1, min(1, (yt - cy) / r)))
        return arc(x, cy, r, math.pi - a, a, 26)
    def peste_placa():
        y1, x0, x1 = yt + 0.98, L_PLACA - 0.55 + ridica, L_PLACA - 2.35 + ridica
        s = [(x0 + (x1 - x0) * t, yt + (y1 - yt) * (3 * t * t - 2 * t ** 3)) for t in [i / 14 for i in range(15)]]
        return [(-x, y) for x, y in s] + s[::-1]
    l.append((-52, yt))
    for x in FIRIDE[:3]: l += peste_firida(x)
    l += peste_placa()
    for x in FIRIDE[3:]: l += peste_firida(x)
    l.append((52, yt))
    bun = [l[0]]
    for p in l[1:]:
        if math.dist(p, bun[-1]) > 0.02: bun.append(p)
    return bun


def predela(email):
    yj = sus(56.25) - 3
    c = creasta(-0.10); goluri = [cerc(x, sus(Y_FIRIDA), R_FIRIDA, 56) for x in FIRIDE] + [contur_placa(L_PLACA, H_PLACA, Y_PLACA)]
    cutie(-52, 52, yj, sus(Y_SUS) - 0.4, -3.0, -0.35, LEMN, 0, 'miezul predelei')
    placa([[(-52, yj)] + [(52, yj)] + c[::-1]] + goluri, LEMN, 1.1, 0.05, 0.35, 'predelă')
    # cornișa de sus, care urcă peste firide
    matura(creasta(), [(a * 0.44, b * 0.62 + 1.30) for a, b in profil_mare(0.8, 0.8)], AUR, nume='cornișă')
    matura([(-52, sus(55.98)), (52, sus(55.98))], [(a * 0.5, 1.35 - abs(b) * 0.4) for a, b in profil_mare(0.8, 0.8)], AUR, nume='cornișă')
    # firidele: un fund de email, un inel cu bobițe și, în mijloc, o stea de frunze care se vede cât locul e gol
    f, f2 = frunza(1.15, 0.40, 1.0, 12, 7, 1.0, 0.45), frunza(0.78, 0.27, 1.0, 12, 7, 1.0, 0.45)
    for x in FIRIDE:
        y = sus(Y_FIRIDA)
        placa([cerc(x, y, R_FIRIDA + 0.2, 56)], email, 0.10, 0.0, 0.30, 'fund de firidă')
        matura(cerc(x, y, R_FIRIDA, 72)[::-1], [(-0.10, 0.10), (-0.10, 0.78)] + [(a + 0.06, b + 0.80) for a, b in rol(0, 0, 0.15, 180, 0, 8)] + [(0.24, 0.70)], AUR, True, 'inel')
        matura(lobi(x, y, 4, 0.82, 0.70, math.pi / 4, 16), [(a, b + 0.40) for a, b in profil_mic(0.09, 0.25)], AURVECHI, True, 'lobi')
        aduna([asaza(f, x, y, 0.40, k * math.pi / 2, 0, 1.0) for k in range(4)] + [asaza(f2, x, y, 0.40, k * math.pi / 2 + math.pi / 4, 0, 1.0) for k in range(4)] + [bila(x, y, 0.50, 0.22, 9)], AURVECHI, 'stea de frunze', 60, 0.04)
    # patul plăcii, cu un vrej de aur care se vede doar cât nu e placă pe el
    b = contur_placa(L_PLACA, H_PLACA, Y_PLACA)
    placa([contur_placa(L_PLACA + 0.2, H_PLACA + 0.2, Y_PLACA)], email, 0.10, 0.0, 0.30, 'fundul patului')
    matura(b[::-1], [(-0.10, 0.10), (-0.10, 0.78)] + [(a + 0.06, d + 0.80) for a, d in rol(0, 0, 0.15, 180, 0, 8)] + [(0.24, 0.70)], AUR, True, 'marginea patului')
    p, y = [], sus(Y_PLACA)
    for k in range(-4, 5):
        q = lobi(k * 2.1, y, 4, 0.52, 0.46, 0 if k % 2 else math.pi / 4, 12); matura(q, [(a, d + 0.40) for a, d in profil_mic(0.08, 0.22)], AURVECHI, True, 'lobi')
        p += [asaza(f2, k * 2.1, y, 0.40, r * math.pi / 2 + (math.pi / 4 if k % 2 else 0), 0, 0.72) for r in range(4)] + [bila(k * 2.1, y, 0.46, 0.13, 7)]
    aduna(p, AURVECHI, 'floricele', 60, 0.03)
    # friza cu patru lobi, cât ține locul liber dintre firide și până la margini
    yf, liber = sus(53.65), lambda x: abs(x) > FIRIDE[-1] + R_FIRIDA + 1.5
    locuri = [s * (k + 0.5) * 1.52 for k in range(34) for s in (-1, 1) if liber(s * (k + 0.5) * 1.52)]
    locuri.sort(); grupe = [[locuri[0]]]
    for x in locuri[1:]:
        if x - grupe[-1][-1] < 1.6: grupe[-1].append(x)
        else: grupe.append([x])
    for g in grupe:
        a, z = g[0] - 0.76, g[-1] + 0.76
        a, z = (-52 if a < -48 else a), (52 if z > 48 else z)
        placa([[(a, yf - 0.95), (z, yf - 0.95), (z, yf + 0.95), (a, yf + 0.95)]] + [lobi(x, yf, 4, 0.30, 0.29, math.pi / 4, 7) for x in g], AURVECHI, 0.22, 0.05, 1.28, 'friză')
        cutie(a + 0.05, z - 0.05, yf - 0.9, yf + 0.9, 0.80, 1.05, ROSU, 0, 'fund de friză')
    # între firide, câte o floare de aur
    f3 = frunza(0.72, 0.30, 0.9, 8, 5, 1.2, 0.4)
    for x in [(a + b) / 2 for a, b in zip(FIRIDE, FIRIDE[1:]) if b - a < 10]:
        aduna([asaza(f3, x, sus(53.1), 0.95, r, 0, 0.66) for r in (0, 0.95, -0.95)] + [bila(x, sus(53.14), 0.98, 0.10, 6)], AUR, 'floricică', 60, 0.05)
    lumina('AREA', (0, -13, 46), (0, -27, 0), 5200, (1.0, 0.78, 0.50), 44)

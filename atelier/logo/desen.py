# Logo-urile în desen simplu, fără umbre, și setul întreg de fișiere. Fără nimic de instalat în afară de magick și potrace.
#   python3 atelier/logo/desen.py <dosar>                  strânge în dosar, la fiecare logo: varianta aurită (din lucru/logo/),
#                                                          desenul simplu, cel pentru fundal deschis și cel într-o singură culoare
#   python3 atelier/logo/desen.py --icoane <dosar>         pătratul cu A, ca iconiță: icoana-fila.png și icoana-telefon.png
#   python3 atelier/logo/desen.py --cerneala <png> <lat> <inalt>    numele scris pe panglica de la „Trei lumini”
import os, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from forme import *
AUR, ALB, ROSU, GALBEN, CERN, CREM, INCHIS, NOAPTE = '#e2ac3f', '#2a5fc4', '#c22d27', '#ffd34d', '#2a1c10', '#f6e8c9', '#0c1430', '#101d42'
PERG, PERG2 = '#ecd9b0', '#cfae78'
AUR2 = '#b0781b'                          # aurul de pe fundal deschis: mai închis, ca să se vadă
PERGAMENT, ROSIE = (PERG, PERG2, '#8a5a2c', CERN, ROSU), (ROSU, '#931b17', '#5c0f0d', CREM, GALBEN)       # panglica: fața, cozile, îndoitura, literele, începuturile
U = muta

def roza(cx, cy, R, fund=INCHIS, n=8, aur=AUR):
    # roza: disc de aur, petale colorate, inima galbenă
    rp, des = 0.72 * R, math.pi / n * 0.80; s = [(aur, [cerc(cx, cy, R, 120)])]
    s.append((fund, [petala(cx, cy, R * 0.315, rp * 1.045, math.pi / 2 + k * math.tau / n, des * 1.075, 0.10, 18) for k in range(n)]))
    for c, r in ((ROSU, 0), (ALB, 1)): s.append((c, [petala(cx, cy, R * 0.345, rp, math.pi / 2 + k * math.tau / n, des, 0.10, 18) for k in range(r, n, 2)]))
    return s + [(fund, [cerc(cx, cy, R * 0.235, 60)]), (GALBEN, [lobi(cx, cy, 4, R * 0.095, R * 0.090, math.pi / 4)])]

def catedrala(x=0, y=0, s=1.0, fund=INCHIS):
    M = lambda *cc: [U(c, x, y, s) for c in cc]; YR, RR = 14.6, 4.9; o = []
    o.append((AUR, M([(-7.6, 0), (7.6, 0), (7.6, 17.6), (0, 27.6), (-7.6, 17.6)], drept(-8.0, -1.0, 8.0, 0.4))))
    for sx in (-1, 1):
        cx = 10.5 * sx; o.append((AUR, M(drept(cx - 2.75, 0, cx + 2.75, 18.6), drept(cx - 3.4, -0.0, cx + 3.4, 1.1), drept(cx - 3.4, 17.9, cx + 3.4, 19.1), [(cx - 2.7, 19.0), (cx + 2.7, 19.0), (cx + 0.12, 29.4), (cx - 0.12, 29.4)], cerc(cx, 29.7, 0.72, 40))))
        o.append((fund, M(drept(cx - 2.75, 8.75, cx + 2.75, 9.25)))); o.append((fund, M(drept(sx * 7.6 - 0.16, 0, sx * 7.6 + 0.16, 17.4))))
        o.append((ALB, M(ogiva(cx, 15.0, 1.02, 1.8, 20, 11.0)))); o.append((GALBEN, M(ogiva(cx, 5.9, 1.02, 1.8, 20, 2.2))))
    # frontonul: o linie care merge pe sub coamă
    o.append((fund, M([(-7.6, 16.3), (0, 26.3), (7.6, 16.3), (7.6, 15.6), (0, 25.6), (-7.6, 15.6)])))
    u = 0.75; af = math.asin(2.85 / (RR + u)); o.append((fund, M(arc(0, YR, RR + u, -math.pi / 2 + af, 1.5 * math.pi - af, 80) + [(-4.75, 1.2), (4.75, 1.2)])))
    o.append((GALBEN, M([(-2.25, YR - 4.2), (-3.95, 1.2), (3.95, 1.2), (2.25, YR - 4.2)])))
    o += [(c, [U(p, x, y, s) for p in cc]) for c, cc in roza(0, YR, RR, fund)]
    o.append((AUR, M(cruce(0, 31.6, 2.2, 0.20, 0.36), drept(-0.32, 27.0, 0.32, 30.2), cerc(0, 28.3, 0.72, 36))))
    return o

def cuvinte(em, x, y, cul=AUR, sp=0.24, font='cook'):
    return [(cul, scris(font, 'Arcana', em, x, y)), (cul, scris(font, 'Ecclesiae', em, x + lat(font, 'Arcana', em) + sp * em, y))]
LAT = lambda em, sp=0.24: lat('cook', 'Arcana', em) + sp * em + lat('cook', 'Ecclesiae', em)

def taina(cul=PERGAMENT, fund=INCHIS): return catedrala(0, -3.2, 1.42, fund) + panglica(-5.4, fund, cul)
def taina_litere(cul=AUR, fund=INCHIS): return catedrala(0, 11.5, 1.02, fund) + cuvinte(11, -LAT(11) / 2 + 0.6, 0, cul)

def bisericuta(x, y, s, fund=INCHIS):
    M = lambda *cc: [U(c, x, y, s) for c in cc]; o = [(AUR, M([(-2.8, 0), (2.8, 0), (2.8, 5.2), (0, 9.6), (-2.8, 5.2)], cruce(0, 11.5, 1.25, 0.22, 0.38), drept(-0.2, 9, 0.2, 10.8), drept(-5.5, -0.4, 5.5, 0.35)))]
    for sx in (-1, 1):
        cx = 3.75 * sx; o.append((AUR, M(drept(cx - 1.28, 0, cx + 1.28, 6.9), drept(cx - 1.6, 6.6, cx + 1.6, 7.15), [(cx - 1.2, 7.0), (cx + 1.2, 7.0), (cx, 11.7)], cerc(cx, 11.7, 0.32, 24)))); o.append((fund, M(drept(sx * 2.62 - 0.09, 0.3, sx * 2.62 + 0.09, 5.6))))
        o.append((GALBEN, M(ogiva(cx, 5.1, 0.46, 0.8, 12, 3.4), ogiva(cx, 2.0, 0.46, 0.8, 12, 0.8))))
    return o + [(fund, M(cerc(0, 5.2, 1.18, 40), ogiva(0, 1.7, 1.2, 1.85, 16, 0.35))), (ALB, M(cerc(0, 5.2, 0.85, 40))), (GALBEN, M(ogiva(0, 1.7, 0.88, 1.45, 16, 0.35)))]

def cheie(cul=AUR, fund=INCHIS):
    em = 11; W = LAT(em); R = 9.4; o = roza(0, 1.2, R, fund); xs = R; xe = xs + 3.5 + W + 3.2
    o.append((AUR, [drept(xs - 0.6, -0.95, xe + 14.2, 0.95), drept(xs + 0.9, -1.85, xs + 2.0, 1.85), drept(xs + 2.7, -1.45, xs + 3.5, 1.45), drept(xe + 0.0, -1.5, xe + 0.7, 1.5), drept(xe + 1.3, -1.95, xe + 2.3, 1.95), drept(xe + 13.5, -1.6, xe + 14.3, 1.6), cerc(xe + 15.7, 0, 1.25, 50)]))
    # tija răsucită: liniuțe oblice
    o.append((fund, [[(xs + 4.6 + 2.6 * k, -0.95), (xs + 5.0 + 2.6 * k, -0.95), (xs + 6.4 + 2.6 * k, 0.95), (xs + 6.0 + 2.6 * k, 0.95)] for k in range(int((xe - xs - 6.4) / 2.6) + 1)]))
    o += bisericuta(xe + 7.95, 0.95, 1.06, fund); return o + cuvinte(em, xs + 4.0, 3.35, cul)

def panglica(yb, fund=INCHIS, cul=PERGAMENT):
    # panglica cu numele: fața, cozile și îndoiturile
    o, L, h, em = [], 26.5, 7.1, 6.45; fata, coada, umbra, text, inceput = cul
    for s in (-1, 1): o += [(coada, [[(s * (L - 4), yb - 1.7), (s * (L + 5.6), yb - 1.7), (s * (L + 3.2), yb - 1.7 + h / 2), (s * (L + 5.6), yb - 1.7 + h), (s * (L - 4), yb - 1.7 + h)]], 1), (umbra, [[(s * L, yb), (s * (L - 4), yb), (s * (L - 4), yb - 1.7)]], 0)]
    ini, rest = inceputuri('cook', em, -LAT(em, 0.26) / 2 + 0.3, yb + 1.62, 0.26)
    return o + [('contur:0.32:' + fund, [drept(-L, yb, L, yb + h)]), (fata, [drept(-L, yb, L, yb + h)], 1), (text, rest, 0), (inceput, ini, 0)]

def trei(cul=PERGAMENT, fund=INCHIS):
    o = []; y0 = 0
    for x, c, h, w in ((-12.3, ROSU, 0, 4.4), (12.3, ALB, 0, 4.4), (0, GALBEN, 4.4, 4.7)):
        n = y0 + 18.2 + h; vf = 1.72 * w; o.append((AUR, [ogiva(x, n, w + 1.45, vf + 1.95, 30, y0)])); o.append((fund, [ogiva(x, n, w + 0.32, vf + 0.42, 30, y0 + 1.6)])); st = ogiva(x, n, w, vf, 30, y0 + 1.9); o.append((c, [st]))
        # plumbul: romburi, tăiate după fereastră
        o.append((fund, romburi(st, x, n, 3.1, 0.17), 1))
        my = n - 3.6; o += [(AUR, [cerc(x, my, 3.15, 60)]), (fund, [cerc(x, my, 2.6, 60)])]
        o.append((AUR, [cruce(x, my, 1.95, 0.22, 0.42)] if c == GALBEN else [U(FLACARA, x, my)] if c == ROSU else [U(PESTELE, x, my)]))
        if c == GALBEN: o.append((AUR, [cruce(x, n + vf + 5.0, 1.8, 0.20, 0.38), drept(x - 0.28, n + vf + 1.5, x + 0.28, n + vf + 4), cerc(x, n + vf + 2.45, 0.62, 30)]))
        else: o.append((AUR, [cerc(x, n + vf + 2.6, 0.75, 30), drept(x - 0.24, n + vf + 1.5, x + 0.24, n + vf + 2.4)]))
    return o + panglica(-4.6, fund, cul)
def romburi(st, cx, cy, pas, g):
    # linii oblice, tăiate de un contur convex
    out = []
    for sg in (1, -1):
        for k in range(-20, 21):
            c0 = k * pas; dx, dy = 1.0, 1.0 * sg / 0.68; l = math.hypot(dx, dy); dx, dy = dx / l, dy / l; ox, oy = cx + c0, cy
            ts = []
            for (x0, y0), (x1, y1) in zip(st, st[1:] + st[:1]):
                den = (x1 - x0) * dy - (y1 - y0) * dx
                if abs(den) < 1e-9: continue
                u = ((ox - x0) * dy - (oy - y0) * dx) / den
                if 0 <= u < 1: ts.append(((x0 + u * (x1 - x0) - ox) * dx + (y0 + u * (y1 - y0) - oy) * dy))
            if len(ts) >= 2: a, b = min(ts), max(ts); nx, ny = -dy * g / 2, dx * g / 2; out.append([(ox + a * dx + nx, oy + a * dy + ny), (ox + b * dx + nx, oy + b * dy + ny), (ox + b * dx - nx, oy + b * dy - ny), (ox + a * dx - nx, oy + a * dy - ny)])
    return out
def linie(p, g, g2=None):
    # o linie groasă prin puncte, care se poate subția
    st, dr = [], []; n = len(p)
    for i, (x, y) in enumerate(p):
        (xa, ya), (xb, yb) = p[max(0, i - 1)], p[min(n - 1, i + 1)]; l = math.dist((xa, ya), (xb, yb)); w = (g + ((g2 or g) - g) * i / (n - 1)) / 2; nx, ny = -(yb - ya) / l * w, (xb - xa) / l * w
        st.append((x + nx, y + ny)); dr.append((x - nx, y - ny))
    return st + dr[::-1]
LATURA = 12.6                            # jumătate din latura pătratului cu A
def litera_a(h):
    A = scris('uncial', 'A', 1, 0, 0); lo, hi = cadru(A); k = h / (hi[1] - lo[1]); A = [[((x - (lo[0] + hi[0]) / 2) * k, (y - (lo[1] + hi[1]) / 2) * k) for x, y in c] for c in A]
    plin = max(A, key=lambda c: abs(aria(c))); return A, [plin if aria(plin) > 0 else plin[::-1]]
def semnul(fund=INCHIS):
    # pătratul cu A: rama, emailurile, boabele și vrejurile
    S = LATURA; p = lambda q: [drept(-q, -q, q, q)]
    o = [(AUR, p(S)), (fund, p(S - 1.15)), (ROSU, p(S - 1.4), 1), (AUR, p(S - 3.0), 0), (ALB, p(S - 3.45), 1)]; q = S - 2.2
    o.append((GALBEN, [cerc(sx * q * a, sy * q * b, 0.34, 20) for k in range(-6, 7) for sx, sy, a, b in ((1, 1, k / 6, 1), (1, -1, k / 6, 1), (1, 1, 1, k / 6), (-1, 1, 1, k / 6))]))
    V = []
    for sx in (-1, 1):
        for sy, R, ox, oy in ((1, 3.35, 5.5, 5.3), (-1, 2.55, 6.3, 2.0)):
            c0 = (sx * ox, sy * oy); s = spirala(*c0, 0.55, R, -math.pi / 2 if sy > 0 else math.pi / 2, -sx * sy * 1.60, 110); V.append(linie(s, 0.26, 0.46)); V.append(cerc(*c0, 0.52, 24))
            for k, l in ((38, 1.05), (56, 1.25), (74, 1.45), (92, 1.60)):
                t = math.atan2(s[k + 1][1] - s[k - 1][1], s[k + 1][0] - s[k - 1][0]); af = math.atan2(s[k][1] - c0[1], s[k][0] - c0[0]); V.append(U(frunzulita(l * R / 3.35), *s[k], 1, af - (0.75 if math.sin(af - t) > 0 else -0.75)))
    o += [(GALBEN, [v]) for v in V]
    A, plin = litera_a(14.6); return o + [('contur:0.55:' + ALB, plin, 1), (CREM, A)]
def semnul_mic():
    # pentru fila browserului, unde e cât o unghie: doar rama, câmpul albastru și un A mare
    S = LATURA; p = lambda q: [drept(-q, -q, q, q)]; A, plin = litera_a(16.6)
    return [(AUR, p(S)), (ROSU, p(S - 1.9)), (ALB, p(S - 3.3)), ('contur:0.6:#1c4494', plin), (CREM, A)]
def initiala_rand(cul=AUR, fund=INCHIS):
    # numele pe un singur rând, cu literele pe linia lui A
    em, x0 = 22.0, LATURA + 1.9; return semnul(fund) + [(cul, rcana(em, x0, -7.3)), (cul, scris('cook', 'Ecclesiae', em, x0 + 2.27 * em, -7.3))]
def initiala(cul=AUR, fund=INCHIS):
    em, o = 13.2, semnul(fund); x0 = LATURA + 1.7; la = lat('cook', 'A', em) * 0.97; o.append((cul, rcana(em, x0, 1.35))); o.append((cul, scris('cook', 'Ecclesiae', em, x0 + 0.2, -10.9)))
    va, vb = x0 + lat('cook', 'Arcana', em) - la + 1.6, x0 + lat('cook', 'Ecclesiae', em) - 0.4; vy = 1.35 + 0.245 * em; n = 120; L_ = vb - va
    und = [(va + L_ * i / n, vy + 1.05 * math.sin(math.tau * 2 * i / n) * (1 - 0.35 * i / n)) for i in range(n + 1)]; F_ = [linie(und, 0.52, 0.28), cerc(*und[0], 0.5, 24)]
    for q in range(8):
        i = int((q + 0.55) / 8 * n); t = math.atan2(und[i + 1][1] - und[i - 1][1], und[i + 1][0] - und[i - 1][0]); F_.append(U(frunzulita(2.5 - 0.10 * q), *und[i], 1, t + (0.80 if q % 2 else -0.80)))
    F_ += [U(frunzulita(1.9), *und[-1], 1, q) for q in (-0.75, 0, 0.75)]
    return o + [(cul, [f]) for f in F_]

def pecete(rosu=ROSU, fund=CREM):
    W, H = 12.4, 17.4; o = [(rosu, [migdala(W + 0.9, H + 1.1)]), (fund, [migdala(W + 0.25, H + 0.3)]), (rosu, [migdala(W - 0.25, H - 0.3)]), (fund, [migdala(W - 3.75, H - 4.45)]), (rosu, [migdala(W - 4.15, H - 4.95)])]
    L = pe_margine((('ARCANA', (0, 2.9), (0.5, -2.7)), ('ECCLESIAE', (0.5, 2.0), (1, -2.3))), 3.28, W - 3.30, H - 3.92)
    o += [('contur:0.13:' + fund, L), (fund, L), (fund, [cruce(0, H - 2.35, 1.05, 0.22, 0.42)]), (fund, [[(0, -H + 3.15), (0.7, -H + 2.25), (0, -H + 1.35), (-0.7, -H + 2.25)]])]
    s, yb = 0.555, -4.7; X = lambda *cc: [U(c, 0, yb, s) for c in cc]; af = math.asin(2.6 / 4.9)
    o.append((fund, X([(-6.3, 0), (6.3, 0), (6.3, 15.6), (0, 24.0), (-6.3, 15.6)], cruce(0, 27.0, 2.3, 0.24, 0.44), drept(-0.4, 23, 0.4, 26), drept(-12.4, -1.9, 12.4, -0.6))))
    for sx in (-1, 1):
        cx = 9.1 * sx; o.append((fund, X(drept(cx - 2.2, 0, cx + 2.2, 15.4), [(cx - 2.75, 16.1), (cx + 2.75, 16.1), (cx, 24.6)]))); o.append((rosu, X(ogiva(cx, 11.6, 0.95, 1.7, 14, 9.0), ogiva(cx, 4.7, 0.95, 1.7, 14, 2.0))))
    o += [(rosu, X(arc(0, 11.6, 4.5, -math.pi / 2 + af, 1.5 * math.pi - af, 60) + [(-3.7, 0), (3.7, 0)])), (fund, X(lobi(0, 11.6, 6, 1.75, 0.95)))]
    cap, gaura, tija = cheita(0, yb - 3.2); o += [(fund, [cap, tija]), (rosu, [gaura]), (fund, [lobi(0, yb - 5.95, 4, 0.36, 0.42, 0)])]
    return o

def cale(cc): return ''.join('M' + 'L'.join(f'{x:.2f} {-y:.2f}' for x, y in c) + 'Z' for c in cc)
def svg(straturi, marg=2.0, plin=None, cadru_=None, fond=None):
    # straturi: (culoarea, contururile[, plin]). Cu „plin”, desenul iese alb-negru: ce rămâne când logo-ul are o singură culoare
    (ax, ay), (bx, by) = cadru_ or cadru([c for _, cc, *_ in straturi for c in cc]); ax, ay, bx, by = ax - marg, ay - marg, bx + marg, by + marg; l, h = bx - ax, by - ay
    t = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{ax:.2f} {-by:.2f} {l:.2f} {h:.2f}">'; fond = '#000' if plin else fond
    if fond: t += f'<rect x="{ax:.2f}" y="{-by:.2f}" width="{l:.2f}" height="{h:.2f}" fill="{fond}"/>'
    for cul, cc, *p in straturi:
        contur, cul = cul.split(':')[1:] if cul.startswith('contur:') else (None, cul)
        if plin: cul = '#fff' if (p[0] if p else plin.get(cul, 0)) else '#000'
        if contur: t += f'<path fill="none" stroke="{cul}" stroke-width="{float(contur) * 2:.2f}" stroke-linejoin="round" d="{cale(cc)}"/>'
        elif cc: t += f'<path fill="{cul}" fill-rule="{"evenodd" if len({aria(c) > 0 for c in cc}) == 2 else "nonzero"}" d="{cale(cc)}"/>'
    return t + '</svg>', l / h
def magick(*a, intra=None): subprocess.run(['magick', *map(str, a)], input=intra, check=True)
def png(desen, raport, lat_, iesire, *dupa): magick('-background', 'none', 'msvg:-', *dupa, iesire, intra=desen.replace('<svg ', f'<svg width="{lat_}" height="{round(lat_ / raport)}" ', 1).encode())

LUMINOS = ['-channel', 'RGB', '-evaluate', 'multiply', '1.28', '+channel', '-modulate', '100,96'] # logo-ul jocului are aurul ca pe ecran; la fel în duce.js
PLIN = {AUR: 1}                          # într-o singură culoare, aurul e plin, iar geamurile goale
LOGO = [                                 # dosarul, sculptura, desenul, varianta pentru fundal deschis, ce e plin, cât de lat iese PNG-ul
    ('1 Taina', 'taina', taina, lambda: taina(ROSIE), PLIN, 3600),
    ('1 Taina/doar emblema', 'catedrala', catedrala, catedrala, PLIN, 2000),
    ('1 Taina/cu litere de aur', 'catedrala-cuvinte', taina_litere, lambda: taina_litere(cul=CERN), PLIN, 3600),
    ('2 Cheia', 'cheie', cheie, lambda: cheie(cul=CERN), PLIN, 4000),
    ('3 Trei lumini', 'trei-lumini', trei, lambda: trei(ROSIE), PLIN, 3600),
    ('4 Initiala', 'initiala', initiala, lambda: initiala(cul=CERN), PLIN, 4000),
    ('4 Initiala/pe un rand', 'initiala-rand', initiala_rand, lambda: initiala_rand(cul=CERN), PLIN, 4000),
    ('4 Initiala/doar semnul', 'semn', semnul, semnul, PLIN, 2000),
    ('5 Pecetea', 'pecete', pecete, None, {ROSU: 1}, 2000),
]
def scrie(t, f): open(f, 'w').write(t)
def un_logo(D, nume, sculptura, desen, deschis, plin, lat_):
    d = os.path.join(D, nume); os.makedirs(d, exist_ok=True); f = lambda x: os.path.join(d, x)
    magick(os.path.join(AICI, '..', 'lucru', 'logo', sculptura + '.png'), '-trim', '+repage', *(LUMINOS if nume[0] == '4' else []), '-strip', '-define', 'png:compression-level=9', f('aurit.png' if nume[0] != '5' else 'ceara.png'))
    t, r = svg(desen()); scrie(t, f('simplu.svg')); png(t, r, lat_, f('simplu.png'), '-depth', 8)
    if deschis: t, r = svg([(c.replace(AUR, AUR2), *rest) for c, *rest in deschis()]); scrie(t, f('simplu, pentru fundal deschis.svg')); png(t, r, lat_, f('simplu, pentru fundal deschis.png'), '-depth', 8)
    # o singură culoare: din desenul alb-negru se scoate un singur contur, cu goluri adevărate
    with tempfile.TemporaryDirectory() as tmp:
        t, r = svg(desen(), plin=plin); b = os.path.join(tmp, 'm.bmp'); png(t, r, 4000, b, '-background', 'black', '-flatten', '-colorspace', 'Gray', '-threshold', '50%', '-negate')
        subprocess.run(['potrace', '-s', '-t', '12', '-a', '1.1', '-O', '0.3', '-C', CERN, '-o', f('o singura culoare.svg'), b], check=True)
        magick('-size', '%dx%d' % (lat_, round(lat_ / r)), 'xc:' + CERN, '(', b, '-colorspace', 'Gray', '-negate', '-resize', '%dx%d!' % (lat_, round(lat_ / r)), ')', '-alpha', 'off', '-compose', 'copy_opacity', '-composite', '-depth', 8, f('o singura culoare.png'))
    return nume

if __name__ == '__main__':
    if sys.argv[1] == '--icoane':
        # telefonul taie rotund colțurile iconiței: în jurul ramei rămâne loc
        for f, s, l, fond in (('fila', semnul_mic(), LATURA, None), ('telefon', semnul(NOAPTE), LATURA * 1.18, NOAPTE)):
            t, r = svg(s, 0, cadru_=((-l, -l), (l, l)), fond=fond); png(t, r, 720, os.path.join(sys.argv[2], f'icoana-{f}.png'))
    elif sys.argv[1] == '--cerneala':
        lat_, inalt = map(int, sys.argv[3:5]); L, em = 29.8, 2.95; h = L * inalt / lat_; W = LAT(em, 0.26); ini, rest = inceputuri('cook', em, -W / 2 + 0.12, -0.63, 0.26)
        t, r = svg([('#21130a', rest), ('#a81410', ini)], 0, cadru_=((-L / 2, -h / 2), (L / 2, h / 2)), fond='#fff'); png(t, lat_ / inalt, lat_, sys.argv[2])
    else:
        with ThreadPoolExecutor(3) as p:
            for n in p.map(lambda q: un_logo(sys.argv[1], *q), LOGO): print(n, '✓')

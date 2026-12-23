# Formele logo-urilor, în 2D: contururi, cu y în sus. Le folosesc și desenul simplu (desen.py), și sculptura (sigla.py).
# litere.json ține contururile literelor de care e nevoie, scoase din două fonturi libere (licența SIL Open Font License 1.1):
#   „cook” = UnifrakturCook (numele jocului), „uncial” = Uncial Antiqua (inițiala și marginea peceții). 1 = un em, linia de bază la 0.
import json, math, os
AICI = os.path.dirname(os.path.abspath(__file__))
LIT = json.load(open(os.path.join(AICI, 'litere.json')))

def arc(cx, cy, r, a0, a1, n=24): return [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cy + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
def cerc(cx, cy, r, n=72): return arc(cx, cy, r, 0, math.tau, n)[:-1]
def ogiva(cx, y0, w, inalt, n=26, picior=None):
    e = (inalt ** 2 - w ** 2) / (2 * w); R = w + e
    if e < 0: e, R = 0, w
    st = math.atan2(inalt, e) if e else math.pi / 2
    c = arc(cx + e, y0, R, math.pi, math.pi - st, n) + arc(cx - e, y0, R, st, 0, n)[1:]
    return [(cx - w, picior)] + c + [(cx + w, picior)] if picior is not None else c
def lobi(cx, cy, n, c, r, a0=math.pi / 2, pas=14):
    b = math.pi / n; ro = c * math.cos(b) + math.sqrt(max(0, r * r - (c * math.sin(b)) ** 2)); fi = math.atan2(ro * math.sin(b), ro * math.cos(b) - c); out = []
    for i in range(n):
        a = a0 + i * math.tau / n; out += arc(cx + c * math.cos(a), cy + c * math.sin(a), r, a - fi, a + fi, pas)[:-1]
    return out
def drept(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def muta(c, dx=0, dy=0, s=1, rot=0, sx=1):
    co, si = math.cos(rot), math.sin(rot); return [(dx + s * (sx * x * co - y * si), dy + s * (sx * x * si + y * co)) for x, y in c]
def mutate(cc, *a, **k): return [muta(c, *a, **k) for c in cc]
def petala(cx, cy, r0, r1, a, desch, varf=0.0, n=14):
    # o petală de rozetă: pornește îngustă de la r0 și se închide rotund ori ascuțit la r1; desch = jumătate din deschidere, în radiani
    out = [(cx + r0 * math.cos(a - desch * 0.55), cy + r0 * math.sin(a - desch * 0.55))]
    w = r1 * math.sin(desch); rc = r1 * math.cos(desch) - w * 0.15
    ax, ay = math.cos(a), math.sin(a); px, py = -ay, ax
    for i in range(n + 1):
        t = math.pi * (i / n - 0.5); u, v = w * math.sin(t), w * math.cos(t) * (1 + varf * math.cos(t) ** 6)
        out.append((cx + ax * (rc + v) + px * u, cy + ay * (rc + v) + py * u))
    out.append((cx + r0 * math.cos(a + desch * 0.55), cy + r0 * math.sin(a + desch * 0.55)))
    return out
def cruce(cx, cy, r, g=0.24, evaz=0.42):
    # cruce cu brațele evazate
    out = []
    for k in range(4):
        a = k * math.pi / 2; c, s = math.cos(a), math.sin(a)
        for x, y in ((r * g, r * g), (r * evaz, r), (-r * evaz, r), (-r * g, r * g)): out.append((cx + x * c - y * s, cy + x * s + y * c))
    return out[::1]
def cheita(x, y):
    # cheia culcată de pe pecete: capul (cu gaura lui) și tija cu floarea
    M = lambda c: [(x + a, y + b) for a, b in c]
    return M(lobi(-2.84, 0, 4, 0.72, 0.80, 0)), M(cerc(-2.84, 0, 0.60, 36)), M([(-1.6, -0.27), (2.05, -0.27), (2.05, -1.65), (2.78, -1.65), (2.78, -1.08), (3.12, -1.08), (3.12, -1.65), (3.85, -1.65), (3.85, -0.27), (4.36, -0.27), (4.36, 0.27), (-1.6, 0.27)])
def scris(font, text, em, x, y, unde='stanga', spatiu=0.0):
    q = LIT[font][text]; lat = q['lat'] * em; x0 = x - (lat / 2 if unde == 'mijloc' else lat if unde == 'dreapta' else 0)
    return [[(x0 + a * em, y + b * em) for a, b in c] for c in q['poli']]
def lat(font, text, em): return LIT[font][text]['lat'] * em
def cadru(cc):
    X, Y = [p[0] for c in cc for p in c], [p[1] for c in cc for p in c]; return (min(X), min(Y)), (max(X), max(Y))
def aria(c): return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(c, c[1:] + c[:1])) / 2
def neteda(p, n=6):
    # curbă netedă, închisă, prin puncte (Catmull–Rom)
    out = []; m = len(p)
    for i in range(m):
        p0, p1, p2, p3 = (p[(i + k) % m] for k in (-1, 0, 1, 2))
        for j in range(n): t = j / n; out.append(tuple(0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3) for k in (0, 1)))
    return out
def spirala(cx, cy, r0, r1, a1, tururi, n=70):
    # se termină la unghiul a1, cu raza r1
    return [(cx + (r0 + (r1 - r0) * i / n) * math.cos(a1 - math.tau * tururi * (1 - i / n)), cy + (r0 + (r1 - r0) * i / n) * math.sin(a1 - math.tau * tururi * (1 - i / n))) for i in range(n + 1)]
def burta(p, q, s, n=12):
    # arcul dintre două puncte, umflat cu s spre stânga drumului
    (x0, y0), (x1, y1) = p, q; l = math.dist(p, q); ux, uy = (x1 - x0) / l, (y1 - y0) / l; r = (l * l / 4 + s * s) / (2 * s); cx, cy = (x0 + x1) / 2 - uy * (s - r), (y0 + y1) / 2 + ux * (s - r)
    a0, a1 = math.atan2(y0 - cy, x0 - cx), math.atan2(y1 - cy, x1 - cx)
    while (a1 > a0) if s > 0 else (a1 < a0): a1 += -math.tau if s > 0 else math.tau
    return [(cx + abs(r) * math.cos(a0 + (a1 - a0) * i / n), cy + abs(r) * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
def frunzulita(l, g=0.30):
    # frunză ascuțită, culcată spre dreapta, cu rădăcina în origine
    c = burta((0, 0), (l, 0), g * l, 12) + burta((l, 0), (0, 0), g * l, 12)[1:-1]; return c if aria(c) > 0 else c[::-1]
def migdala(w, h, n=90):
    # oval cu două vârfuri, ca pecețile bisericești
    R = (w * w + h * h) / (2 * w); a = math.asin(h / R); e = R - w
    return [(-e + R * math.cos(-a + 2 * a * i / n), R * math.sin(-a + 2 * a * i / n)) for i in range(n)] + [(e - R * math.cos(-a + 2 * a * i / n), -R * math.sin(-a + 2 * a * i / n)) for i in range(n)]
def pe_margine(texte, em, w, h, font='uncial'):
    # litere așezate pe o migdală, cu capul în afară, de sus spre dreapta; texte: (cuvântul, de unde, până unde), ca lungimi pe drum
    # (cele negative se numără de la capăt, iar None înseamnă jumătatea)
    d = migdala(w, h, 400); d = d[400:] + d[:400]; d = d[::-1]; d = d[-1:] + d[:-1]; cum = [0]
    for a, b in zip(d, d[1:] + d[:1]): cum.append(cum[-1] + math.dist(a, b))
    tot = cum[-1]; out = []
    def pe(u):
        u %= tot; i = max(0, next(k for k, x in enumerate(cum) if x > u) - 1); a, b = d[i], d[(i + 1) % len(d)]; l = max(1e-9, math.dist(a, b)); t = (u - cum[i]) / l
        return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), ((b[0] - a[0]) / l, (b[1] - a[1]) / l)
    for text, (f0, u0), (f1, u1) in texte:
        a0, a1 = f0 * tot + u0, f1 * tot + u1; la = [lat(font, c, em) for c in text]; sp = (a1 - a0 - sum(la)) / (len(text) - 1); u = a0
        for c, l in zip(text, la):
            (px, py), (tx, ty) = pe(u + l / 2); nx, ny = -ty, tx
            if nx * px + ny * py < 0: nx, ny = -nx, -ny
            out += [[(px + tx * a + nx * b, py + ty * a + ny * b) for a, b in q] for q in scris(font, c, em, -l / 2, 0)]; u += l + sp
    return out
FLACARA = neteda([(0, 2.15), (0.42, 1.35), (1.10, 0.62), (1.42, -0.30), (1.18, -1.22), (0.50, -1.82), (-0.42, -1.85), (-1.15, -1.32), (-1.42, -0.42), (-1.12, 0.38), (-0.72, 0.82), (-0.62, 0.20), (-0.28, 0.75), (-0.22, 1.45)])
PESTELE = burta((-1.86, 0.0), (1.12, 0.06), 0.80, 16) + [(1.98, 0.80), (1.67, 0.0), (1.98, -0.80)] + burta((1.12, -0.06), (-1.86, 0.0), 0.80, 16)[:-1]
def inceputuri(font, em, x, y, sp):
    # „Arcana Ecclesiae” pe un rând: întâi A și E, apoi restul literelor
    x2 = x + lat(font, 'Arcana', em) + sp * em; mj = lambda c: sum(p[0] for p in c) / len(c); a, e = x + lat(font, 'A', em) * 0.95, x2 + lat(font, 'E', em) * 0.95
    A, E = scris(font, 'Arcana', em, x, y), scris(font, 'Ecclesiae', em, x2, y)
    return [c for c in A if mj(c) <= a] + [c for c in E if mj(c) <= e], [c for c in A if mj(c) > a] + [c for c in E if mj(c) > e]
def rcana(em, x, y):
    # „Arcana” fără prima literă, care e inițiala
    la = lat('cook', 'A', em) * 0.97; r = [c for c in scris('cook', 'Arcana', em, 0, 0) if sum(p[0] for p in c) / len(c) > la]; m = min(p[0] for c in r for p in c)
    return [[(a - m + x, b + y) for a, b in c] for c in r]

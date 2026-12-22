# Atelierul

De aici ies imaginile jocului. Tot ce e aici e desenat din cod; nu se folosește nicio imagine din afară. Deocamdată e doar **mostra** stilului; în joc nu intră nimic de aici până nu e aprobat.

Se lucrează în `atelier/lucru/`, care nu intră în GitHub. Trebuie Blender 5 și Google Chrome.

| Fișier | Ce face |
|---|---|
| `cerneala.js`, `cerneala.py` | trec desenele din `carti.js` în cerneală și acuarelă pe pergament |
| `unelte.py` | materiale, muluri, arce gotice, frunze, lumină, randare |
| `altar.py` | altarul aurit de pe ecranul mare; numărul de nișe se alege |
| `telefon.py` | rama aurită a telefonului |
| `mostra.js` | pune textele peste cadre, ca să se vadă un ecran întreg |
| `mostra-ecran.webp`, `mostra-telefon.webp` | cum arată mostra acum; după ele se potrivește tot ce urmează |

```bash
node atelier/cerneala.js corabie peste cetatemunte leu copacmare
```

```bash
blender -b --factory-startup -P atelier/altar.py -- atelier/lucru/altar.png 1920 96 5
```

```bash
blender -b --factory-startup -P atelier/telefon.py -- atelier/lucru/telefon.png 780 96
```

```bash
node atelier/mostra.js
```

De potrivit când intră în joc: la 4 cărți, cartea acoperă traforul; la 6 și 7, rămâne loc gol deasupra cărților.

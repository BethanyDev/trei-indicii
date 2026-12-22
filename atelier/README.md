# Atelierul

De aici ies imaginile jocului. Altarul și rama telefonului sunt sculptate din cod, în Blender. Cărțile le desenează un model plătit (GPT Image 2.6, prin fal.ai), după scenele scrise în `carti/`. Deocamdată e doar **mostra** stilului: în joc nu intră nimic de aici până nu e aprobat.

Trebuie Blender 5 și Google Chrome. Se lucrează în `atelier/lucru/`, care nu intră în GitHub.

| Fișier | Ce face |
|---|---|
| `carti/*.txt` | ideile: scenele celor 114 cărți din joc (`0-…`) și 322 de cărți noi, cu titlu, loc, culori, mimă, motive și poveste |
| `carti.js` | citește ideile |
| `mime-noi.js` | ce e de mimat la cărțile noi și nu există încă în joc |
| `verifica.js` | caută greșeli în idei: titluri folosite de două ori, culori care nu sunt în scenă, texte prea lungi |
| `stil.js` | rețeta de desen: stilul și compoziția, aceleași pentru toate cărțile |
| `deseneaza.js` | desenează cărțile; **fiecare desen costă bani** |
| `neted.py` | ultimul pas al unei cărți: scoate boabele și petele, păstrează tușul; îl pornește `deseneaza.js` |
| `unelte.py` | materiale, muluri, arce gotice, frunze, lumină, randare |
| `altar.py` | altarul aurit de pe ecranul mare; numărul de nișe se alege |
| `telefon.py` | rama aurită a telefonului |
| `mostra.js` | pune cărțile și textele peste cadre, ca să se vadă un ecran întreg |
| `mostra-ecran.webp`, `mostra-telefon.webp` | cum arată mostra acum; după ele se potrivește tot ce urmează |

## Cărțile

Ce mai e de desenat și cam cât costă. Nu cheltuie nimic:

```bash
node atelier/deseneaza.js
```

Desenează două cărți anume. Cheia fal.ai se ia din `FAL_KEY` ori din fișierul numit în `CHEIE_FAL`; nu se scrie nicăieri în proiect:

```bash
node atelier/deseneaza.js --da leu gaina
```

`--da --toate` desenează tot ce lipsește, `--plafon 50` spune la câți dolari se oprește, iar `--odata 6` câte desenează deodată. Un desen costă cam 0,105 $ și ține cam un minut. Dacă se oprește, pornit din nou reia de unde a rămas. Ca să refaci o carte, șterge-i desenul din `lucru/carti/`.

Ca să nu se repete nicio carte într-un meci de 20 de oameni (5 echipe) trebuie 115 cărți pentru o rundă, 230 pentru două și 345 pentru trei. Cel mai mult cere jocul fără echipe, în 7: 462 pentru două runde.

Când o carte are desen și intră în joc, îi trebuie: imaginea (webp, cam 720×1080, plus una mică pentru telefon), locul ei în `carti.js`, cărțile care îi seamănă în `surori.js` și, dacă e nou, felul de mimat în `MIME` din `continut.js`.

## Cadrele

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

## Ce rămâne în `lucru/`

- `carti/`: desenele așa cum au venit de la fal.ai. Sunt plătite, deci nu se șterg.
- `gata/`: aceleași desene, netezite. Se refac din `carti/` cu `neted.py`.
- `incercari/`: aceleași scene desenate cu alte modele, ca să alegem rețeta. Nu le citește nimic, dar sunt plătite, deci se întreabă înainte să fie șterse.
- `model/` și `poze/`: decupajele după care se ia stilul și imaginile întregi din care sunt tăiate. Nu sunt ale noastre: nu ajung în GitHub, pe site sau pe vreo pagină.
- restul (`altar.png`, `telefon.png`, `ecran.html`, `telefon.html`) se reface cu comenzile de mai sus.

# Atelierul

De aici ies imaginile jocului. Altarul, sala, vitraliile, rama cărților, rama telefonului și scuturile de aur sunt sculptate din cod, în Blender. Cărțile, animalele, semnele și pictura de pe blazoane le desenează un model plătit (GPT Image 2.6, prin fal.ai), după scenele scrise aici.

Trebuie Blender 5, ImageMagick 7 și Node.js. Se lucrează în `atelier/lucru/`, care nu intră în GitHub. În joc ajung doar imaginile mici din `public/arta/`.

## Drumul unei cărți

1. **Ideea** se scrie în `carti/*.txt`: titlul, locul, culorile, mima, motivele, povestea, ce se vede și scena, în engleză.
2. `node atelier/verifica.js` caută greșeli: titluri folosite de două ori, culori care nu sunt în scenă, texte prea lungi.
3. `node atelier/deseneaza.js` spune ce mai e de desenat și cam cât costă. Cu `--da leu gaina` desenează cărțile numite.
4. **Te uiți la desen, mare.** Modelul greșește cam la o carte din cincisprezece: o mână în plus, un om fără picioare, un loc care nu se potrivește cu povestea.
5. Ce se poate scoate, se scoate gratuit cu `retus.py`. Ce trebuie desenat din nou, doar în locul acela, se cere cu `repara.js`.
6. `node atelier/duce.js` duce totul în joc, apoi `npm test`.

Cheia fal.ai se ia din `FAL_KEY` ori din fișierul numit în `CHEIE_FAL`; nu se scrie nicăieri în proiect. Un desen costă cam 0,105 $ și ține cam un minut. `--plafon 50` spune la câți dolari, adunați de la început, se oprește. Pornit din nou, reia de unde a rămas. Ca să refaci o carte de la zero, mută-i desenul din `lucru/carti/`.

```bash
node atelier/deseneaza.js
```

```bash
blender -b --factory-startup -P atelier/retus.py -- soareapune
```

```bash
node atelier/repara.js
```

```bash
node atelier/duce.js
```

O carte cu `"afara": true` în `reparatii.json` nu intră în joc cât așteaptă reparația. Acum sunt scrise 436 de idei. În joc sunt 432 de cărți; `lacrimi` și `oglinda` așteaptă reparația, iar `pietrepovesti` și `ostirea` așteaptă desenul.

Ca să nu se repete nicio carte într-un meci de 20 de oameni (5 echipe) trebuie 115 cărți pentru o rundă, 230 pentru două și 345 pentru trei. Cel mai mult cere jocul fără echipe, în 7: 462 pentru două runde.

## Sculpturile

`cadre.sh` randează tot ce lipsește, în mărimea finală. Ca să refaci una, șterge-i PNG-ul din `lucru/` și pornește-l din nou.

```bash
zsh atelier/cadre.sh
```

## Fișierele

| Fișier | Ce face |
|---|---|
| `carti/*.txt`, `carti.js` | ideile și cititorul lor |
| `verifica.js` | caută greșeli în idei |
| `stil.js` | rețeta de desen: stilul și compoziția, aceleași pentru toate cărțile |
| `deseneaza.js` | desenează cărțile; **costă bani** |
| `retus.py`, `retusuri.json` | scoate un detaliu greșit: umple locul cu restul aceleiași cărți; gratuit |
| `repara.js`, `reparatii.json` | cere modelului să schimbe doar locul arătat; **costă bani** |
| `blazoane.js`, `blazon.py`, `blazon.sh` | semnul fiecărei echipe (**costă bani**), scutul de aur și cele două puse împreună |
| `semne.js`, `semne.py` | animalele, sunetele, semnele mici, sala din culise și dosul cărților (**costă bani**); planșele se taie apoi în bucăți |
| `fal.js` | un desen prin fal.ai, cu socoteala banilor; îl folosesc celelalte |
| `neted.py`, `neted.js` | scot boabele și petele, păstrează tușul; le pornește `duce.js` |
| `duce.js` | face imaginile mici din `public/arta/` și scrie `carti.js` și `surori.js` din joc |
| `culori.js` | măsoară ce culori se văd cu adevărat în desen; după ele se dă indiciul de culoare |
| `surori.js` | caută pentru fiecare carte altele care îi seamănă, bune de pus lângă ea |
| `cadre.sh` | randează sculpturile |
| `unelte.py` | materiale, muluri, arce gotice, frunze, lumină, randare |
| `altar.py`, `sala.py`, `rama.py`, `telefon.py`, `piese.py` | altarul cu 5, 6 sau 7 nișe; sala; rama cărții; rama telefonului; vitraliile, sfeșnicul, chenarul și butonul |

## Ce rămâne în `lucru/`

- `carti/`, `blazoane/`, `semne/`: desenele așa cum au venit de la fal.ai. Sunt plătite, deci nu se șterg.
- `incercari/`: desene plătite care n-au fost alese și originalele de dinainte de retuș (`-neretusat`) ori de reparație (`-nereparat`, `-raspuns`). Uneltele le citesc; se întreabă înainte să fie șterse.
- `model/` și `poze/`: decupajele după care se ia stilul și imaginile întregi din care sunt tăiate. Nu sunt ale noastre: nu ajung în GitHub, pe site sau pe vreo pagină.
- `cheltuieli.csv`: cât s-a cheltuit, desen cu desen.
- sculpturile (`altar-5.png`, `sala.png` …): se refac cu `cadre.sh`.
- `gata/` și `semne/gata/`: copiile netezite. `duce.js` le face singur când are nevoie, deci se pot șterge oricând.

# Atelierul

De aici ies imaginile și sunetele jocului. Altarul, sala, vitraliile, butoanele, sulurile, rama cărților, rama telefonului, scuturile de aur și logo-ul sunt sculptate din cod, în Blender. Cărțile, animalele, semnele și pictura de pe blazoane le desenează un model plătit (GPT Image 2.6, prin fal.ai), după scenele scrise aici. Muzica și sunetele le fac modelele ElevenLabs, tot prin fal.ai.

Trebuie Blender 5, ImageMagick 7, ffmpeg și Node.js. Se lucrează în `atelier/lucru/`, care nu intră în GitHub. În joc ajung doar imaginile mici din `public/arta/`.

## Drumul unei cărți

1. **Ideea** se scrie în `carti/*.txt`: titlul, locul, culorile, mima, motivele, povestea, ce se vede și scena, în engleză. Titlul, locul, povestea și ce se vede, în engleză, se scriu în `carti/en/`, în fișierul cu același nume.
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

O carte cu `"afara": true` în `reparatii.json` nu intră în joc cât așteaptă reparația. Acum sunt scrise 436 de idei și toate sunt în joc.

Ca să nu se repete nicio carte într-un meci de 20 de oameni (5 echipe) trebuie 115 cărți pentru o rundă, 230 pentru două și 345 pentru trei. Cel mai mult cere jocul fără echipe, în 7: 462 pentru două runde.

## Sculpturile

`cadre.sh` randează tot ce lipsește, în mărimea finală. Ca să refaci una, șterge-i PNG-ul din `lucru/` și pornește-l din nou. O imagine schimbată după ce a ajuns pe site primește și alt nume în `duce.js` (de aici „-b”), fiindcă browserele o țin minte pe cea veche.

```bash
zsh atelier/cadre.sh
```

## Logo-ul

Logo-ul jocului e „Inițiala”: un A de aur, ca în Bibliile scrise de mână, și restul numelui pe două rânduri. Are și o variantă pe un singur rând, iar pătratul cu A merge și singur, ca semn; desenat simplu, e iconița. Celelalte patru au rămas pe dinafară: „Taina”, „Cheia”, „Trei lumini” și „Pecetea”. Fiecare are sculptura aurită, desenul simplu, unul pentru fundal deschis și unul într-o singură culoare. Literele vin din două fonturi libere (licența SIL Open Font License 1.1): UnifrakturCook și Uncial Antiqua. În `logo/litere.json` stau doar contururile literelor de care e nevoie.

```bash
zsh atelier/logo/sculpteaza.sh
```

```bash
python3 atelier/logo/desen.py "un dosar"
```

Prima comandă sculptează ce lipsește din `lucru/logo/`, a doua strânge tot setul în dosarul numit. Alt logo în joc se alege în `duce.js`, la „numele jocului”.

## Sunetele

1. **Cererea** se scrie în `sunete.js`, în engleză: ce se aude, câte secunde, câte încercări. Muzica are un plan pe bucăți, cu aceleași instrumente peste tot, ca piesele să țină una de alta.
2. `node atelier/sunete.js` spune ce lipsește și cât costă. Cu `--da cocos leu` face sunetele numite. Un sunet costă sub un cent, o piesă de două minute cam 1,20 $.
3. **Se ascultă încercările** din `lucru/sunete/`. `node atelier/asculta.js` le pune pe toate în fața unui model care aude și scrie ce a recunoscut; de ales, alege tot omul.
4. Ce s-a ales se scrie în `alese.json`, împreună cu locul din care muzica se întoarce la început.
5. `node atelier/duce-sunete.js` le taie, le aduce la aceeași tărie și le pune în `public/sunete/`.

## Fișierele

| Fișier | Ce face |
|---|---|
| `carti/*.txt`, `carti/en/*.txt`, `carti.js` | ideile, textele lor în engleză și cititorul lor |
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
| `altar.py`, `sala.py`, `rama.py`, `telefon.py` | altarul cu 5, 6 sau 7 nișe; sala, și cu soarele care intră printr-un vitraliu, pentru câștigători („slava”); rama cărții; rama telefonului |
| `foc.py` | flacăra lumânărilor: 96 de cadre calculate (miezul, funinginea care luminează, albastrul de la bază, legănatul), fără randare |
| `predela.py` | soclul sălii și al altarului, cu locurile săpate pentru butoanele gazdei: câte trei în fiecare parte |
| `sul.py` | sulul de pergament al mesajelor, panglica, pecetea regelui și pana care scrie |
| `logo/` | logo-urile: `forme.py` (contururile), `sigla.py` (sculptura), `desen.py` (desenele simple și setul întreg), `sculpteaza.sh` |
| `imprejur.py` | ce se vede în jurul altarului pe monitoarele late ori înalte: aripile cu vitralii, coama și poala |
| `butoane.py` | plăcile, dalele, medalioanele pe care se apasă și florile cu numere, câte una de fiecare carte |
| `cifre.json` | contururile cifrelor 1–7 din fontul Grenze (licența SIL Open Font License 1.1), pentru florile cu numere |
| `piese.py`, `vitraliu.py` | vitraliile, sfeșnicul, ceara și chenarul |
| `sunete.js`, `alese.json` | cererile pentru sunete și muzică (**costă bani**); ce încercare a rămas la fiecare |
| `asculta.js` | un model care aude spune ce se recunoaște în fiecare încercare (**costă bani**, sub un cent) |
| `duce-sunete.js` | taie, potrivește și duce în joc sunetele și muzica |

## Ce rămâne în `lucru/`

- `carti/`, `blazoane/`, `semne/`: desenele așa cum au venit de la fal.ai. Sunt plătite, deci nu se șterg.
- `sunete/`: toate încercările de sunete și muzică, plătite, și ce a auzit modelul în ele (`asculta.json`).
- `incercari/`: desene plătite care n-au fost alese și originalele de dinainte de retuș (`-neretusat`) ori de reparație (`-nereparat`, `-raspuns`). Uneltele le citesc; se întreabă înainte să fie șterse.
- `model/` și `poze/`: decupajele după care se ia stilul și imaginile întregi din care sunt tăiate. Nu sunt ale noastre: nu ajung în GitHub, pe site sau pe vreo pagină.
- `cheltuieli.csv`: cât s-a cheltuit, desen cu desen.
- sculpturile (`altar-5.png`, `sala.png` …): se refac cu `cadre.sh`, iar cele din `logo/` cu `logo/sculpteaza.sh`.
- `gata/` și `semne/gata/`: copiile netezite. `duce.js` le face singur când are nevoie, deci se pot șterge oricând.

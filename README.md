# Arcana Ecclesiae

<img src="public/arta/sigla/logo.webp" width="560" alt="Logo-ul Arcana Ecclesiae: un A de aur într-un pătrat roșu cu albastru, ca literele împodobite din Bibliile scrise de mână, iar lângă el restul numelui, cu litere gotice de aur.">

Un joc de grup pentru 3–36 de oameni din aceeași cameră: un ecran mare (televizor, videoproiector ori laptop), boxe bune și câte un telefon de fiecare. Echipele vin pe rând. Cea de pe scenă vede o carte cu un desen și dă trei indicii: o culoare, un cuvânt și o mimă pe viu. Celelalte echipe pun lângă ea cărți false, apoi o caută pe cea adevărată.

**Se joacă aici: https://bethanydev.github.io/trei-indicii/**

E în română și în engleză. Limba se alege la intrare, iar fiecare om și-o poate alege pe a lui, pe telefon.

Regulile și calculele din spatele lor sunt în [REGULI.md](REGULI.md).

## Cum se joacă

1. Deschide linkul pe calculatorul legat la televizor ori la videoproiector și alege limba. Apoi fă pagina cât tot ecranul (tasta F).
2. Fiecare scanează codul QR cu telefonul, își scrie numele și își alege animalul.
3. Cine stă la calculator e gazda. Doar gazda pornește jocul și dă mai departe; de pe telefoane nu se poate.
4. Urmează regulile, în puțin peste un minut, cu un vot de probă. Dacă le știe toată lumea, gazda apasă Spațiu și sare peste ele.

De la tastatură: **Spațiu** trece mai departe, **P** oprește și pornește, **+** mai dă 15 secunde, **M** oprește sunetul, **H** încheie jocul și se întoarce la început („Acasă”, după ce întreabă o dată). Butoanele stau și pe ecran, jos, în soclul altarului. La sfârșit, **Jucăm iar** pornește îndată alt meci, cu aceiași oameni.

Cât se adună lumea, fiecare poate saluta sala de pe telefon: animalul lui sare pe ecran și își face glasul.

## Cum îl probezi singur

Deschide linkul pe calculator, apasă medalionul **Probă**, apoi **15 jucători și un telefon**. Lângă ecranul mare (ori sub el, dacă fereastra e îngustă) apare un telefon de probă, iar jocul se umple cu jucători care joacă singuri. Când îi vine rândul la mimă unei echipe de probă, ecranul scrie ce ar face una adevărată; oamenii mimează mereu pe viu, toată echipa, în fața tuturor. „Încă un telefon” mai adaugă unul, dacă vrei să fii în două locuri deodată. Merge, desigur, și cu telefonul tău adevărat, scanând codul.

## Cum funcționează

Nu există un server al jocului. Ecranul mare ține jocul în browserul lui, iar telefoanele vorbesc cu el prin servere publice de mesaje (MQTT: HiveMQ, EMQX, Mosquitto). Mesajele sunt criptate cu o cheie făcută din codul camerei, care se vede doar pe ecranul mare.

- Trebuie internet pe calculator și pe telefoane. Nu trebuie să fie pe același Wi-Fi.
- Jocul stă pe HiveMQ. Dacă nu răspunde, ecranul trece singur pe EMQX, iar telefoanele îl găsesc.
- Ce au de aflat telefoanele pleacă într-un singur mesaj strâns, cam cât pentru unul singur. Așa merge și pe internet slab, și pe EMQX, care lasă doar 10 mesaje pe secundă.
- Jocul se salvează în browserul ecranului mare: dacă pagina se reîncarcă, continuă de unde era, iar telefoanele se leagă singure. După 12 ore se face o cameră nouă.
- Ce ține minte browserul are limită: ultimul joc și ce cărți s-au folosit de curând, ca să nu se repete.
- Într-un meci, o carte văzută nu se mai întoarce: nici pe ecranul mare, nici în mâna unei echipe. Dacă pachetul e prea mic pentru câți joacă, se întorc întâi cele care n-au ajuns pe ecran, la echipe care nu le-au văzut.

## Cum se scrie în două limbi

În cod, orice text se scrie o dată în română și o dată în engleză, unul lângă altul: `L('Votați!', 'Vote!')`. Cărțile au textul românesc în `atelier/carti/*.txt`, iar pe cel englezesc în `atelier/carti/en/`. Testele caută texte fără pereche.

## Fără internet

Pe un calculator cu [Node.js](https://nodejs.org), cu telefoanele pe același Wi-Fi:

```bash
npm install
```

```bash
npm start
```

Ecranul mare e la http://localhost:3000/ecran, iar codul QR de pe el duce telefoanele la calculator.

## Cum se schimbă ceva

Orice schimbare urcată pe ramura `main` se publică singură, dacă trec testele (`.github/workflows/site.yml`). O pagină deschisă de curând poate rămâne la versiunea veche cel mult zece minute. Testele joacă sute de jocuri întregi și probează legătura cu servere inventate, care fac ce am văzut la cele adevărate: tac, mor fără să închidă, cad, pierd mesaje. Merg fără internet:

```bash
npm test
```

Legătura prin internet se probează separat, cu 20 de telefoane simulate și serverele adevărate. Pe parcurs, unele telefoane rămân fără legătură, iar ecranul mare se reîncarcă. Măsoară și cât face un sunet de la deget până la ecran. Ține cam un minut:

```bash
npm run retea
```

| Fișier | Ce e |
|---|---|
| `joc.js` | motorul: echipe, roluri, faze, cărți false („momeli” în cod), voturi, puncte |
| `continut.js` | limbile și ce scrie în ele: echipele, animalele, culorile, sunetele, poruncile regelui („toane” în cod) și textele tutorialului |
| `carti.js` | cele 436 de cărți, în ambele limbi: titlul, povestea, locul din Biblie și culorile din desen; scris de `atelier/duce.js` |
| `surori.js` | ce cărți seamănă între ele, pentru cărțile false; scris tot de `atelier/duce.js` |
| `istoric.js` | ce cărți au mai fost, ca să nu se repete |
| `public/ecran.js`, `public/jucator.js` | ecranul mare și telefonul |
| `public/comun.js` | ce folosesc amândouă: imaginile, butoanele, numele scrise frumos, mesajele |
| `public/pana.js` | sulul de pergament pe care stă orice mesaj și pana care îl scrie |
| `public/scena.js` | ce stă în jurul cărților: vitraliul, sala cu omul din fața ecranului și mâna care arată spre el |
| `public/arta/` | imaginile: cărțile, altarul, ramele, butoanele, sulurile, blazoanele, animalele, semnele și logo-ul (`sigla/`); făcute de `atelier/duce.js`. În `mari/` stau altarul și sala pentru monitoarele de peste 3000 de puncte, iar în `foc.webp`, cele 96 de cadre ale flăcării |
| `public/legatura-online.js`, `public/legatura-locala.js` | legătura dintre ele, prin internet ori prin Wi-Fi |
| `public/sunet.js` | pornește muzica fiecărei faze și sunetele, le potrivește între ele și ține în memorie doar ce s-a auzit de curând |
| `public/sunete/`, `public/lista-sunete.js` | muzica, glasurile animalelor și sunetele, făcute cu ElevenLabs; scrise de `atelier/duce-sunete.js` |
| `public/litere/` | fonturile: Grenze la titluri și cuvinte, Alegreya Sans în rest; libere, cu licența lângă ele |
| `server.js` | jocul fără internet |
| `unelte/site.js` | face site-ul în `_site/` |
| `unelte/ceas.js` | ceasul inventat cu care se joacă un joc întreg într-o clipă, la probe |
| `unelte/browser.js` | un browser cât îi trebuie legăturii, ca probele să ruleze chiar fișierele site-ului |
| `test/` | jocuri întregi, simulate; legătura cu servere inventate; legătura prin internet |
| `simulare.js` | calculele din spatele punctelor |
| `atelier/` | de unde ies imaginile și sunetele: ideile de cărți, desenele, reparațiile, sculpturile din Blender, logo-urile și cererile pentru ElevenLabs ([cum se lucrează](atelier/README.md)) |

# Trei indicii

*Titlu de lucru.* Un joc de grup pentru 3–36 de oameni din aceeași cameră: un ecran mare (televizor, videoproiector ori laptop), boxe bune și câte un telefon de fiecare. Un om mimează o carte pe viu, în fața tuturor. Colegii lui, care n-au văzut-o, îi dau de pe telefon lumini, sunete și un cuvânt. Apoi sala caută cartea adevărată printre momeli.

**Se joacă aici: https://bethanydev.github.io/trei-indicii/**

Regulile și calculele din spatele lor sunt în [REGULI.md](REGULI.md).

## Cum se joacă

1. Deschide linkul pe calculatorul legat la televizor ori la videoproiector. Dă un clic pe pagină, ca să pornească sunetul, și fă-o cât tot ecranul (tasta F).
2. Fiecare scanează codul QR cu telefonul, își scrie numele și își alege animalul.
3. Primul om intrat ține jocul: apasă „Pornește jocul” pe telefon ori pe ecranul mare.
4. Urmează regulile, în mai puțin de un minut, cu un vot de probă. Cine le știe apasă „Sari peste”.

De la tastatură: **Spațiu** trece mai departe, **P** oprește și pornește, **+** mai dă 15 secunde. Aceleași butoane sunt și pe telefonul celui care ține jocul.

## Cum îl probezi singur

Deschide linkul pe calculator și apasă **Probă rapidă**. Lângă ecranul mare (ori sub el, dacă fereastra e îngustă) apare un telefon de probă, iar jocul se umple cu jucători care joacă singuri. Când mimează un jucător de probă, îi ține locul un actor desenat; oamenii mimează mereu pe viu. Butonul „un telefon” mai adaugă unul, dacă vrei să fii în două locuri deodată. Merge, desigur, și cu telefonul tău adevărat, scanând codul.

## Cum funcționează

Nu există un server al jocului. Ecranul mare ține jocul în browserul lui, iar telefoanele vorbesc cu el prin servere publice de mesaje (MQTT: HiveMQ, EMQX, Mosquitto). Mesajele sunt criptate cu o cheie făcută din codul camerei, care se vede doar pe ecranul mare.

- Trebuie internet pe calculator și pe telefoane. Nu trebuie să fie pe același Wi-Fi.
- Jocul se salvează în browserul ecranului mare: dacă pagina se reîncarcă, continuă de unde era, iar telefoanele se leagă singure. După 12 ore se face o cameră nouă.
- Ce ține minte browserul are limită: ultimul joc și ce cărți s-au folosit de curând, ca să nu se repete.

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

Orice schimbare urcată pe ramura `main` se publică singură, dacă trec testele (`.github/workflows/site.yml`). O pagină deschisă de curând poate rămâne la versiunea veche cel mult zece minute. Testele se pornesc cu:

```bash
npm test
```

Legătura prin internet se probează separat, cu 20 de telefoane simulate și serverele adevărate. Pe parcurs, unele telefoane rămân fără legătură, iar ecranul mare se reîncarcă. Măsoară și cât face o lumină de la deget până pe ecran. Ține cam un minut și jumătate:

```bash
npm run retea
```

| Fișier | Ce e |
|---|---|
| `joc.js` | motorul: echipe, roluri, faze, momeli, voturi, puncte |
| `continut.js` | echipele, animalele, culorile, sunetele, toanele regelui și textele tutorialului |
| `carti.js` | cele 114 cărți: desenul provizoriu, titlul, povestea și locul din Biblie |
| `surori.js` | ce cărți seamănă între ele, pentru momeli |
| `actor.js` | actorul desenat din tutorial, care ține locul jucătorilor de probă |
| `istoric.js` | ce cărți au mai fost, ca să nu se repete |
| `public/ecran.js`, `public/jucator.js` | ecranul mare și telefonul |
| `public/scena.js` | căruța și rozeta |
| `public/legatura-online.js`, `public/legatura-locala.js` | legătura dintre ele, prin internet ori prin Wi-Fi |
| `public/sunet.js` | muzica și sunetele, făcute pe loc de browser |
| `server.js` | jocul fără internet |
| `unelte/site.js` | face site-ul în `_site/` |
| `unelte/ceas.js` | ceasul inventat cu care se joacă un joc întreg într-o clipă, la probe |
| `unelte/sapte-feluri.json` | voturile din proba celor șapte feluri de joc, ca să se poată verifica tabelul din reguli |
| `test/` | jocuri întregi, simulate, și legătura prin internet |
| `simulare.js` | calculele din spatele punctelor |

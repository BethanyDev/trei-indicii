# Trei indicii

*Titlu de lucru.* Un joc de grup pentru 3–30 de oameni din aceeași cameră: un ecran mare (televizor, videoproiector ori laptop) și câte un telefon de fiecare. Seamănă cu Dixit, dar se joacă pe echipe, cu trei indicii: un cuvânt, o culoare și o mimă făcută cu o marionetă.

**Se joacă aici: https://bethanydev.github.io/trei-indicii/**

Regulile și calculele din spatele lor sunt în [REGULI.md](REGULI.md).

## Cum se joacă

1. Deschide linkul pe calculatorul legat la televizor ori la videoproiector. Dă un clic pe pagină, ca să pornească sunetul, și fă-o cât tot ecranul (tasta F).
2. Fiecare scanează codul QR cu telefonul, își scrie numele și își alege animalul.
3. Primul om intrat ține jocul: apasă „Pornește jocul” pe telefon ori pe ecranul mare.

De la tastatură: **Spațiu** trece mai departe, **P** oprește și pornește, **+** mai dă 15 secunde. Aceleași butoane sunt și pe telefonul celui care ține jocul.

## Cum îl probezi singur

Deschide linkul pe calculator și apasă **Probă rapidă**. Lângă ecranul mare (ori sub el, dacă fereastra e îngustă) apare un telefon de probă, iar jocul se umple cu jucători care joacă singuri. Butonul „un telefon” mai adaugă unul, dacă vrei să fii în două locuri deodată. Merge, desigur, și cu telefonul tău adevărat, scanând codul.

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

Legătura prin internet se probează separat, cu 20 de telefoane simulate și serverele adevărate. Pe parcurs, unele telefoane rămân fără legătură, iar ecranul mare se reîncarcă. Ține cam un minut:

```bash
npm run retea
```

| Fișier | Ce e |
|---|---|
| `joc.js` | motorul: bresle, roluri, faze, voturi, puncte |
| `continut.js` | breslele, animalele, culorile, cuvintele de ajutor și toanele regelui |
| `carti.js` | cele 114 cărți: desenul provizoriu, titlul, povestea și locul din Biblie |
| `marioneta.js` | cum se mișcă, se înregistrează și se desenează marioneta |
| `istoric.js` | ce cărți și roluri au mai fost, ca să nu se repete |
| `public/ecran.js`, `public/jucator.js` | ecranul mare și telefonul |
| `public/fereastra.js` | fereastra luminată în care joacă marioneta |
| `public/legatura-online.js`, `public/legatura-locala.js` | legătura dintre ele, prin internet ori prin Wi-Fi |
| `public/sunet.js` | muzica și sunetele, făcute pe loc de browser |
| `server.js` | jocul fără internet |
| `unelte/site.js` | face site-ul în `_site/` |
| `test/` | jocuri întregi, simulate; marioneta trasă la întâmplare; legătura prin internet |
| `simulare.js` | calculele din spatele regulilor |

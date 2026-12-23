#!/bin/zsh
# Randează în mărimea finală toate sculpturile care lipsesc din atelier/lucru/. Nu costă nimic.
# Ca să refaci una, șterge-i PNG-ul din lucru/ și pornește din nou. Apoi: node atelier/duce.js
cd "$(dirname "$0")"
fa() {  # fa <iesire> <scriptul> <argumente…>, unde @ ține locul ieșirii
  local f=lucru/$1.png s=$2; shift 2
  [ -f $f ] && return
  blender -b --factory-startup -P $s -- ${@/@/$f} 2>&1 | grep -E 'Error|error:|Traceback'
  [ -f $f ] && echo "$f ✓" || echo "$f ✗"
}
# Ce umple ecranul se face cât un monitor 5K; duce.js scoate din el și mărimea obișnuită.
fa sala sala.py @ 5120 72
fa sala-rama sala.py @ 5120 72 rama
fa sala-slava sala.py @ 5120 72 slava
for n in 5 6 7; do fa altar-$n altar.py @ 5120 72 $n; done
for b in stanga dreapta coama poala; do fa imprejur-$b imprejur.py $b @ 51.2 72; done
for c in alb negru stins rosu verde albastru violet; do fa fereastra-$c piese.py fereastra-$c @ 880 110; done
# Blender stinge culorile foarte vii, așa că galbenul, portocaliul și flacăra se aprind după randare. La ferestre, doar sticla:
# fereastra albă și cea neagră au aceeași formă, deci ce diferă între ele e sticlă.
sticla() { magick \( lucru/fereastra-alb.png -background black -alpha remove -alpha off \) \( lucru/fereastra-negru.png -background black -alpha remove -alpha off \) -compose difference -composite -colorspace Gray -level 25%,45% $1 }
aprinde() { magick lucru/$1.png \( +clone -channel R -evaluate multiply $2 -channel G -evaluate multiply $3 -channel B -evaluate multiply $4 +channel \) ${5:+$5} -compose over -composite lucru/$1.png }
for c in 'portocaliu 1.13 1.22 0.55' 'galben 1.16 1.17 0.42'; do
  set -- ${=c}
  [ -f lucru/fereastra-$1.png ] && continue
  fa fereastra-$1 piese.py fereastra-$1 @ 880 110; sticla lucru/masca.png; aprinde fereastra-$1 $2 $3 $4 lucru/masca.png; rm lucru/masca.png
done
for p in sfesnic ceara; do fa $p piese.py $p @ 480 128; done
fa foc foc.py @ 128  # flacăra: 96 de cadre calculate, nu randate
fa chenar piese.py chenar @ 480 128
# sulul de pergament (foaia, capetele), panglica de nume, pecetea regelui și pana
for p in foaie capat-stanga capat-dreapta panglica; do fa sul-$p sul.py $p @ 52 96; done
for p in pecete pana; do fa sul-$p sul.py $p @ 60 96; done
for b in sus mijloc jos; do fa tel-$b telefon.py $b @ 1170 128; done
fa rama-mare rama.py @ 960 160
fa scut blazon.py @ 1000 128
# butoanele: plăcile, dalele și medalioanele
for p in placa-rosu placa-albastru; do fa $p butoane.py $p @ 36 128; done
for p in dala dala-aleasa camp; do fa $p butoane.py $p @ 32 128; done
for s in sunet fara-sunet ecran ecran-mic pauza reia timp inchide stanga dreapta proba acasa; do fa nastur-$s butoane.py nastur-$s @ 26 128; done
for s in rosu albastru; do fa nastur-gol-$s butoane.py nastur-gol-$s @ 52 128; done
# florile cu numere, câte una de fiecare carte de pe masă
for n in 1 2 3 4 5 6 7; do fa numar-$n butoane.py numar-$n @ 52 128; done

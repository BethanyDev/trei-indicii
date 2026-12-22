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
for n in 5 6 7; do fa altar-$n altar.py @ 2560 110 $n; done
fa sala sala.py @ 2560 110
fa sala-rama sala.py @ 2560 110 rama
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
for p in sfesnic ceara; do fa $p piese.py $p @ 320 128; done
[ -f lucru/flacara.png ] || { fa flacara piese.py flacara @ 320 128; aprinde flacara 1.1 1.04 0.5 }
fa chenar piese.py chenar @ 480 128
fa buton piese.py buton @ 300 128
for b in sus mijloc jos; do fa tel-$b telefon.py $b @ 1170 128; done
fa rama-mare rama.py @ 960 160
fa scut blazon.py @ 1000 128

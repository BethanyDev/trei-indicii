#!/bin/zsh
# Sculptează logo-urile care lipsesc din atelier/lucru/logo/ (ca să refaci unul, șterge-i PNG-ul). Vreo 6 minute; nu costă nimic.
# Apoi:  python3 atelier/logo/desen.py <dosar>    desenele simple și tot setul de logo-uri, strâns în dosarul dat
#        node atelier/duce.js                     logo-ul care se vede în joc
cd ${0:a:h}; L=../lucru/logo; mkdir -p $L
sculpta() { blender -b --factory-startup -P sigla.py -- $1 $2 $3 $4 2>&1 | grep -E 'Error|error:|Traceback' }
fa() {  # fa <piesa> <puncte pe unitate> <esantioane>
  local f=$L/$1.png m=$L/$1-masca.png; [ -f $f ] && return
  sculpta $1 $f $2 $3; MASCA=1 sculpta $1 $m $2 16
  # Blender stinge culorile foarte vii: după randare, fiecare geam se înmulțește cu ce i-a lipsit
  aprinde $f $m R 1.12 1.06 0.45; aprinde $f $m G 1.02 0.72 0.66; aprinde $f $m B 0.60 0.86 1.06
  [ $1 = pecete ] && magick $f -channel RGB -level 0%,72% -gamma 1.12 +channel $f       # ceara, mai luminoasă
  rm -f $m; [ -f $f ] && echo "$f ✓" || echo "$f ✗"
}
aprinde() { magick $1 \( $1 -channel R -evaluate multiply $4 -channel G -evaluate multiply $5 -channel B -evaluate multiply $6 +channel \) \( $2 -alpha off -channel $3 -separate +channel -level 20%,80% \) -compose over -composite $1 }
fa catedrala-cuvinte 48 96
fa catedrala 64 96
fa cheie 34 96
fa trei 64 96
fa initiala 48 96
fa initiala-rand 24 96
fa pecete 64 96
# Panglica de pergament din sul.py, cu numele scris cu cerneală și începuturile roșii, ca în manuscrise
if [ ! -f $L/nume-panglica.png ]; then
  FATA=11.6 blender -b --factory-startup -P ../sul.py -- panglica $L/p.png 133 64 2>&1 | grep -E 'Error|Traceback'
  python3 desen.py --cerneala $L/c.png 3963 665
  magick $L/p.png $L/c.png -compose multiply -composite \( $L/p.png -alpha extract \) -compose copy_opacity -composite \
    \( +clone -background '#0a0402' -shadow 65x16+0+14 \) +swap -background none -compose over -layers merge +repage -depth 8 $L/nume-panglica.png
  rm -f $L/p.png $L/c.png; echo "$L/nume-panglica.png ✓"
fi
# Panglica peste poalele bisericii („Taina”) și peste ale ferestrelor („Trei lumini”)
peste() {  # peste <iesire> <sculptura> <cât de lată> <cât de înalt iese>
  [ -f $L/$1.png ] && return
  magick -size 4080x$4 xc:none \( $L/$2.png -trim +repage -resize $3x \) -gravity North -composite $L/nume-panglica.png -gravity South -geometry +0+8 -composite -trim +repage -depth 8 $L/$1.png; echo "$L/$1.png ✓"
}
peste taina catedrala 2300 3150
peste trei-lumini trei 2570 2850
# Logo-ul jocului e „Inițiala”: pătratul cu A merge și singur, ca semn, iar desenat simplu e iconița
[ -f $L/semn.png ] || magick $L/initiala.png -crop 1290x+0+0 +repage -trim +repage $L/semn.png
python3 desen.py --icoane $L

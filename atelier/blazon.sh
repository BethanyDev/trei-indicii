#!/bin/zsh
# Pune semnul pictat al fiecărei echipe în scutul de aur: atelier/lucru/blazoane/<nume>.png → atelier/lucru/blazoane/gata/<nume>.png
set -e
cd "$(dirname "$0")/lucru"; mkdir -p blazoane/gata
W=$(magick identify -format %w scut.png); H=$(magick identify -format %h scut.png)
magick -size 100x115 radial-gradient:'#8f8f8f-#5c5c5c' -distort SRT '50,57 1.35 0 38,36' -resize ${W}x${H}! blazoane/_lumina.png
# nume, cât din lățimea scutului ține pictura, cât e mutată în sus (în miimi din lățime)
for r in "pescarii 845 62" "pastorii 790 72" "zidarii 800 62" "corabierii 830 66" "semanatorii 880 48" "olarii 880 52"; do
  set -- ${=r}; f=blazoane/$1.png; q=$((W*$2/1000)); d=$((W*$3/1000))
  # câmpul: culoarea de pe marginea de sus a picturii, întinsă pe tot scutul; peste ea, pictura cu marginile topite
  CUL=$(magick $f -crop 1024x26+0+0 +repage -resize 1x1! -format '%[pixel:p{0,0}]' info:)
  magick -size ${W}x${H} "xc:$CUL" \( $f -resize ${q}x${q} \( -size ${q}x${q} xc:black -fill white -draw "rectangle $((q*3/100)),$((q*3/100)) $((q*97/100)),$((q*97/100))" -blur 0x$((q*12/1000)) \) -alpha off -compose copy_opacity -composite \) -gravity center -geometry +0-$d -compose over -composite blazoane/_pictura.png
  # lumina: scutul e puțin bombat, mai luminos în stânga sus; gri de mijloc = culoarea rămâne cum a fost pictată
  magick blazoane/_pictura.png blazoane/_lumina.png -compose overlay -composite \( scut-masca.png -blur 0x1 \) -alpha off -compose copy_opacity -composite scut.png -compose over -composite blazoane/gata/$1.png
done
rm -f blazoane/_*.png

# Every picture: bash every.sh <work folder>. <work>/r has node_modules, PNGs go to <work>/p. One to two hours on a laptop RTX 4050.
cd "$(dirname "$0")"; W=$1; N=${N:-100}
a=(); for x in slope yard roofs back barn flat saw slim; do a+=($W/p/plan-$x.png "shot=plan-$x&pass=plan"); done
node run.mjs $W/r "${a[@]}" $W/p/hero-lines.png "shot=hero&pass=lines&w=1900&h=1240"; python sheets.py $W/p
node all.mjs $W/r $N "hero=shot=hero&w=1900&h=1240"
for s in 0 1 2 3 4; do node all.mjs $W/r $N "stage$s=shot=stage&s=$s&w=1300&h=1180"; done
for s in 1 2 3 4; do node all.mjs $W/r $N "layer$s=shot=layer&s=$s&w=1300&h=1180"; done
node all.mjs $W/r $N "section=shot=section&w=1900&h=1006"
for x in slope yard roofs back barn flat saw slim; do node all.mjs $W/r $N "$x=shot=$x&w=1200&h=900"; [ $x = flat ] || [ $x = slim ] || node all.mjs $W/r $N "$x-open=shot=$x&open=1&w=1200&h=900"; done
node all.mjs $W/r $N "people=shot=people&w=1500&h=800" "ideas=shot=ideas&w=1700&h=760" "map=shot=map&w=1500&h=1220" "desk=shot=desk&w=1700&h=1130"
for h in 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do node all.mjs $W/r 60 "sun$h=shot=sun&hour=$h&w=900&h=780"; done
echo ALL DONE

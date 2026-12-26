# Every picture of the template: bash all.sh <folder for the PNGs>. About an hour on a laptop RTX 4050.
cd "$(dirname "$0")"; P=$1; export T=3600
H="w=2000&h=1250&n=120&t=600"; M="w=900&h=1700&n=110&t=600&from=-17,52,34&to=-4,18.4,0&fov=35"
node run.mjs $P/hero-lit.png "shot=hero&$H" $P/hero-turn.png "shot=hero&$H&l=-150&lights=13,9,3,0.4" $P/hero-dim.png "shot=hero&$H&lights=0,1.5,7,0.12" $P/heroTall-lit.png "shot=hero&$M" $P/heroTall-dim.png "shot=hero&$M&lights=0,1.5,7,0.12" \
 $P/wax.png "shot=wax&w=1300&h=1300&n=220&t=600" $P/cast.png "shot=cast&w=1300&h=1300&n=220&t=600" $P/polished.png "shot=polished&w=1300&h=1300&n=220&t=600" $P/set.png "shot=set&w=1300&h=1300&n=220&t=600"
a=(); for x in collet court signet row hoops drops pendant links bracelet cuff; do a+=($P/$x.png "shot=$x&w=880&h=1100&n=220&t=400"); done
for x in stick stones grain; do a+=($P/$x.png "shot=$x&w=1600&h=1100&n=200&t=500"); done
a+=($P/studs.png "shot=studs&w=1000&h=1250&n=220&t=500")
a+=($P/stamp.png "shot=stamp&w=1600&h=1100&n=220&t=500")
a+=($P/stones-wide.png "shot=stones&w=2000&h=1100&n=110&t=600&from=-15,30,32&to=-9,0,0.6&fov=34" $P/empty.png "shot=hero&w=1500&h=940&n=90&t=400&empty=1&from=-26,32,35&to=-6,2,0&fov=26")
node run.mjs "${a[@]}"

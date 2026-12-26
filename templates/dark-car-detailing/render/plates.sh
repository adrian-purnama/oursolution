# Renders the pictures behind the live paint. Usage: bash plates.sh
export PAGE=trace.html MAX=1500000
D="eye=.55,1.44,-.42&look=-.36,1.02,.75&fov=47"; M="eye=.42,1.62,-.62&look=-.16,1.30,.70&fov=62"; C="eye=0,1.72,-.10&look=0,.94,.47&fov=36"
W="eye=-1.02,1.17,-.55&look=.12,.96,.80&fov=40"
if [ "$1" != late ]; then
node run.mjs raw/n.png "n=${S:-300}&w=1600&h=1000&mode=1&tile=250&$C" raw/n-mask.png "scene=mask&n=16&w=1600&h=1000&$C" raw/d.png "n=${S:-300}&w=2000&h=1250&mode=1&tile=250&$D" raw/d-mask.png "scene=mask&n=16&w=2000&h=1250&$D" raw/m.png "n=${S:-300}&w=900&h=1600&mode=1&tile=250&$M" raw/m-mask.png "scene=mask&n=16&w=900&h=1600&$M"
node run.mjs raw/w.png "n=200&w=1200&h=900&mode=1&tile=300&$W" raw/w-mask.png "scene=mask&n=16&w=1200&h=900&$W"
node run.mjs raw/lamp.png "scene=lamp&mode=2&n=200&w=512&h=512&eye=0,-.55,-2.4&look=0,0,0&fov=8.1"
else
node run.mjs raw/beads.png "scene=beads&n=1300&w=1800&h=1100&eye=0,8.5,-13&look=0,0,2.6&fov=27&lens=.30&focus=14.5&tile=100"
node run.mjs raw/leather.png "scene=leather&n=400&w=1200&h=800&eye=0,7,-9&look=0,0,.6&fov=30&lens=.12&focus=11.3&ex=1.4&tile=100"
node run.mjs raw/suds.png "scene=suds&n=600&w=1200&h=800&eye=0,8.5,-12&look=0,0,.5&fov=26&lens=.2&focus=14&tile=100"
fi

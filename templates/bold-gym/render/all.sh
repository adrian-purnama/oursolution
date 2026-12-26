# Renders every picture into $1 (PNG, transparent), skipping what is there.
# About 15 minutes on a laptop. Then: python cut.py $1 ../media
O=$1; export MAX=560
L="scene=load&span=5.2&w=1560&h=1410&mid=1.175&n=260&wear=1.6"
F="scene=face&tex=1400&tiles=6&w=1500&h=1500&n=170&wear=2.4&dist=11"
# A busy graphics card loses textures and leaves a black or empty picture:
# such a file is small, so it is thrown away and made again.
r() { for try in $(seq 1 25); do [ -s "$O/$1.png" ] && return; MIN=${3:-1100} node run.mjs "$O/$1.png" "$2" || sleep 3; done; }
r l25 "$L&part=25"; r l20 "$L&part=20"; r l15 "$L&part=15"; r l10 "$L&part=10"; r l5 "$L&part=5"
r bar "scene=load&part=bar&span=14&w=3640&h=234&mid=-4.569&n=300" 150
r f25 "$F&kg=25&rx=-10&ry=-30&rz=8"; r f20 "$F&kg=20&rx=8&ry=26&rz=-16&ku=0.6&ru=0.12"
r f15 "$F&kg=15&rx=-22&ry=-16&rz=20"; r f10 "$F&kg=10&rx=-6&ry=-36&rz=-10"
r row "scene=row&bare=1&plain=1&seg=110&w=2400&h=560&n=200&cx=14&cy=4.4&cz=26&fov=7&tx=1.05&ty=2.5&start=7.4&seq=25,25,25,25,25,20,20,20,20,20,15,15,15,15,10,10,10,10,10,5,5,5,5"
r pile "scene=pile&seg=150&w=2100&h=1180&n=200&exp=0.75&cy=19&lay=[[25,-3.2,0.8,0,0.3],[20,1.5,-1.7,0,2],[25,1.9,3.1,0,5],[10,-0.9,-0.6,0.63,1],[15,4.1,0.6,0.63,2.6],[5,6.4,-3.2,0,0.4],[20,-7.2,-2.4,0,1],[20,6.9,3.6,0,3.9],[15,-6.6,2.9,0.63,0.2],[5,-2.6,-4.4,0,4]]"
echo finished

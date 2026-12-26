# Every picture of the window: bash all.sh <folder with view-*.png, also for the output>. About an hour on a laptop RTX 4050.
cd "$(dirname "$0")"; P=$1; export T=14000; a=()
for f in wide tall; do
  [ $f = wide ] && s="px=1800&n=64&t=600" || s="px=1000&n=72&t=600&frame=tall"
  for h in dawn morning noon afternoon sunset night; do a+=($P/$f-$h.png "hour=$h&$s&view=file:///$P/view-$h.png" $P/$f-$h-mask.png "hour=$h&$s&pass=mask"); done
  for h in dawn night; do a+=($P/$f-$h-bare.png "hour=$h&shutters=none&$s&view=file:///$P/view-$h.png" $P/$f-$h-bare-mask.png "hour=$h&shutters=none&$s&pass=mask" $P/$f-$h-closed.png "hour=$h&shutters=closed&props=0&$s&view=file:///$P/view-$h.png"); done
done
node run.mjs "${a[@]}"

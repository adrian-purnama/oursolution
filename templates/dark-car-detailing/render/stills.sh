# Stills of the live paint: the fallback pictures, the four marks, the package picture.
export PAGE=live.html
D="plate=dark-plate-wide&eye=.55,1.44,-.42&look=-.36,1.02,.75&fov=47"; M="plate=dark-plate-tall&eye=.42,1.62,-.62&look=-.16,1.30,.70&fov=62"; C="plate=dark-plate-close&eye=0,1.72,-.10&look=0,.94,.47&fov=36"
node run.mjs raw/still-wide.png "w=2000&h=1250&$D&lamp=0,1.345,.66&power=.85" raw/still-tall.png "w=900&h=1600&$M&lamp=-.03,1.32,.55&power=.85" raw/still-close.png "w=1600&h=1000&$C&lamp=0,1.5,.66&power=.75&worn=1&wear=1.15&soft=.012" \
 raw/mark-swirls.png "w=720&h=900&zoom=1.6&$C&lamp=0,1.45,.62&power=.7&wear=1.2" raw/mark-haze.png "w=720&h=900&zoom=1.6&$C&lamp=0,1.45,.62&power=.7&wear=0&mark=haze" raw/mark-spots.png "w=720&h=900&zoom=2.4&$C&lamp=-.04,1.45,.50&power=.7&wear=0&mark=spots" raw/mark-scratch.png "w=720&h=900&zoom=2.2&$C&lamp=-.05,1.45,.43&power=.7&wear=.15&mark=scratch" \
 raw/pack-correct.png "w=800&h=500&zoom=1.5&$C&lamp=0,1.5,.66&power=.75&worn=1&wear=1.15&soft=.01"
V="eye=-1.02,1.17,-.55&look=.12,.96,.80&fov=40"
node run.mjs raw/still-side.png "w=1200&h=900&zoom=1.2&oy=1&plate=dark-plate-side&$V&lamp=.1,1.27,.80&power=.8"

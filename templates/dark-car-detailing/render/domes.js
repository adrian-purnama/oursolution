// Where every drop or bubble sits: three grids, one dome to a cell, stacked in one texture.
export const N=128;
export function domes(scene){
  let s=scene=='beads'?7:21;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
  const out=new Float32Array(N*N*3*4).fill(-1),all=[];
  const G=scene=='beads'?[1.3,.46,.19]:[1.5,.78,.38],keep=scene=='beads'?[.74,.74,.55]:[1,1,1];
  const near=(x,z,r,gap)=>all.some(([a,b,q])=>Math.abs(a-x)<q+r+gap&&Math.hypot(a-x,b-z)<q+r+gap);
  const patch=(x,z)=>.5+.5*Math.sin(x*.55+1.3*Math.sin(z*.42+.6))*Math.cos(z*.5+.9*Math.sin(x*.31));
  for(let l=0;l<3;l++){const g=G[l],layer=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=rnd(),b=rnd(),r=rnd(),k=rnd(),m=rnd();
    const cx=i-N/2,cz=j-N/2;let R,x,z,y;
    if(scene=='beads'){if(k>keep[l])continue;R=g*(.19+.29*r*r);x=(cx+.5)*g+(a-.5)*(g-2.04*R);z=(cz+.5)*g+(b-.5)*(g-2.04*R);
      if(Math.abs(x)>22||z<-9||z>40)continue;if(near(x,z,R,l==1?.02:.012))continue;y=R*.24;}
    else{x=(cx+.1+.8*a)*g;z=(cz+.1+.8*b)*g;R=g*(.34+.40*r*r);if(k>Math.min(1,Math.max(0,(patch(x,z)-.34)/.26)))continue;y=R*(.1+.3*m);}
    out.set([x,z,R,y],((l*N+j)*N+i)*4);if(scene=='beads')layer.push([x,z,R]);}
    all.push(...layer);}
  return {data:out,G};}

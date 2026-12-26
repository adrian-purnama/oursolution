// The bonnet and wings as one height above the ground, in metres.
// x across the car, z from the nose (0) to the windscreen (1.2).
float shut(float zz){return .665+.06*zz;}
float body(vec2 p){
  float x=abs(p.x),z=p.y-.26*x*x,q=z/1.2;
  float h=.86+.185*q-.075*q*q-.085*x*x-.05*x*x*x*x;
  float c=mix(.25,.47,clamp(q,-.2,1.2)),e=(x-c)/.075;
  h+=.010*(1./(1.+exp(clamp(e*3.4,-30.,30.))));
  float n=max(0.,.30-z);h-=n*n*(.75+1.6*n);
  float a=x-shut(q);
  h+=.030*smoothstep(-.03,.11,a);
  float s=max(0.,x-.785);h-=s*s*(7.+30.*s);
  return h;}

// The whole front of the car as a height field, plus two door mirrors.
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float glassY(vec2 p){float x=abs(p.x);float z=p.y+.20*x*x;
  float f=.955+(z-1.24)*.60;                       // windscreen
  float roof=1.40-.10*x*x-.05*(z-2.1)*(z-2.1);
  float h=smin(f,roof,.10);
  float side=1.02-(x-.70)*2.1; return smin(h,side,.05);}
// 1 paint, 2 glass, 3 black trim
float car(vec2 p,out int m){float x=abs(p.x),z=p.y+.20*x*x;
  float b=body(p);float q=(p.y-.26*x*x)/1.2;m=1;
  float a=x-shut(q);
  if(p.y<1.32)b-=.016*exp(-a*a/(.0021*.0021));        // shut line
  float rear=1.205-.20*x*x;                        // rear edge of the bonnet
  if(p.y>rear&&x<shut(1.)+.012){float d=p.y-rear;b-=.055*smoothstep(0.,.012,d);m=3;}
  float gl=glassY(p);
  if(gl>b){b=gl;m=2;
    float sd=1.02-(x-.70)*2.1;float f=.955+(z-1.24)*.60;float roof=1.40-.10*x*x-.05*(z-2.1)*(z-2.1);
    if(abs(sd-min(f,roof))<.075)m=4;               // pillar, body colour
    if(roof<f+.015)m=4;
  }
  if(p.y-.26*x*x<-.01){m=3;b-=.02;}
  return b;}
float mirror(vec3 p){p.x=abs(p.x);vec3 c=p-vec3(.985,1.035,1.42);c.y-=.1*c.x;float e=length(c/vec3(.115,.075,.085));float d=(e-1.)*.07;
  vec3 s=p-vec3(.86,.985,1.44);float k=length(vec2(s.y-.25*s.x,s.z))-.02;k=max(k,abs(s.x)-.07);return smin(d,k,.03);}
float wiper(vec3 p){float d=1e9;for(int i=0;i<2;i++){float o=i==0?-.42:.10;vec3 a=vec3(o,0.,1.205-.2*o*o+.045),b=vec3(o+.50,0.,1.235+.05);
   a.y=.935;b.y=glassY(b.xz)+.014;b.y=max(b.y,.95);vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);d=min(d,length(pa-ba*h)-mix(.011,.006,h));}return d;}
float map(vec3 p,out int m){float h=car(p.xz,m);float d=(p.y-h)*.42;
  float r=mirror(p);if(r<d){d=r;m=1;}
  float w=wiper(p);if(w<d){d=w;m=3;}return d;}
bool march(vec3 o,vec3 d,out float t,out int m){t=.002;
  if(d.y<0.&&o.y>1.45)t=(1.45-o.y)/d.y;
  for(int i=0;i<230;i++){vec3 p=o+d*t;if(p.y<.45||t>9.||(d.y>0.&&p.y>1.46)||abs(p.x)>1.6||p.z>4.2)return false;
    float s=map(p,m);if(s<.00012*(1.+t))return p.z>-.6;t+=s;}
  return true;}
vec3 nrm(vec3 p){int m;float e=.0007;vec2 k=vec2(1,-1);return normalize(k.xyy*map(p+k.xyy*e,m)+k.yyx*map(p+k.yyx*e,m)+k.yxy*map(p+k.yxy*e,m)+k.xxx*map(p+k.xxx*e,m));}
float box(float v,float a,float s){return smoothstep(-s,s,a-abs(v));}
// A dim workshop at night: two long tubes on the ceiling, a door with a row of panes.
vec3 env(vec3 o,vec3 d){vec3 L=vec3(.0035,.0045,.006)*(1.+.6*d.y);
  if(d.y>.02){float t=(2.9-o.y)/d.y;vec2 p=o.xz+d.xz*t;
    L+=vec3(.60,.80,1.05)*1.55*box(p.x+1.15,.10,.03)*box(p.y-1.8,2.6,.2);
    L+=vec3(.60,.80,1.05)*1.05*box(p.x-1.35,.10,.03)*box(p.y-1.8,2.6,.2);
    L+=vec3(.30,.42,.60)*.030*exp(-dot(p-vec2(0,2.),p-vec2(0,2.))*.08);}
  if(d.z>.02){float t=(6.-o.z)/d.z;vec2 p=o.xy+d.xy*t;float k=box(p.y-2.05,.28,.02)*box(p.x-.3,2.9,.05);k*=smoothstep(.0,.03,abs(fract(p.x/.72)-.5)*.72-.0-.02+.0);L+=vec3(.34,.46,.62)*.20*k;}
  return L;}
vec3 ggx(vec3 n,float a){float u=rnd(),v=rnd()*2.*PI;float c=sqrt((1.-u)/(1.+(a*a-1.)*u)),s=sqrt(1.-c*c);
  vec3 t=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))),b=cross(n,t);return normalize(t*s*cos(v)+b*s*sin(v)+n*c);}
vec3 radiance(vec3 o,vec3 d){float t;int m;if(!march(o,d,t,m))return vec3(0);vec3 p=o+d*t;
  return vec3(m==1&&abs(p.y-body(p.xz))<.004?1.:0.);}

// A seat edge: grained leather, a felled seam, two rows of waxed thread. Units: 1 cm.
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i).x,h2(i+vec2(1,0)).x,f.x),mix(h2(i+vec2(0,1)).x,h2(i+vec2(1,1)).x,f.x),f.y);}
float grain(vec2 p){p+=.05*vec2(no(p*4.),no(p*4.+9.));float s=9.;p*=s;vec2 i=floor(p),f=fract(p);float a=9.,b=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=h2(i+g)*.85;float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}
  return smoothstep(.0,.42,b-a);}
float curve(float x){return .35*sin(x*.16);}
float top(vec2 p){float z=p.y-curve(p.x);float h=-.012*z*z*smoothstep(0.,3.,abs(z));
  h-=.30*exp(-abs(z)*7.)*(1.+.12*no(p*3.));            // the seam pulls the skin down
  float r=abs(abs(z)-.42);float u=fract(p.x/.46+(z>0.?.0:.5));float ho=length(vec2((min(u,1.-u))*.46,r));h-=.060*exp(-ho*ho/.010)+.018*exp(-r*r/.012);
  h+=.030*sin(p.x*13.66)*exp(-abs(z)*3.)*.35;
  return h+.012*grain(p)+.05*no(p*.8);}
float thread(vec3 p){float d=1e9;for(int s=0;s<2;s++){float z=p.z-curve(p.x)-(s==0?-.42:.42);float u=(p.x/.46+(s==0?.5:0.));float f=fract(u)-.5;float x=f*.46;
    float y=p.y-(.055-.62*x*x*4.*.46-.012-.035);y-=.05*no(vec2(floor(u)*.46*.8,3.))*0.;vec3 q=vec3(max(abs(x)-.19,0.),y,z+x*.10);float an=atan(q.y,q.z);
    float r=.040+.0035*sin(an*3.+x*95.);d=min(d,length(q)-r);}return d;}
float map(vec3 p,out int m){float d=(p.y-top(p.xz))*.55;m=1;float t=thread(p)*.7;if(t<d){d=t;m=2;}return d;}
vec3 nrm(vec3 p){int m;float e=.0015;vec2 k=vec2(1,-1);return normalize(k.xyy*map(p+k.xyy*e,m)+k.yyx*map(p+k.yyx*e,m)+k.yxy*map(p+k.yxy*e,m)+k.xxx*map(p+k.xxx*e,m));}
bool march(vec3 o,vec3 d,out float t,out int m){t=d.y<0.&&o.y>.2?(.2-o.y)/d.y:.002;for(int i=0;i<200;i++){vec3 p=o+d*t;if((d.y>0.&&p.y>.21)||t>80.)return false;float s=map(p,m);if(s<.0005)return true;t+=s;}return true;}
const vec3 LP=vec3(-7.,7.,9.);const float LR=2.6;
vec3 env(vec3 o,vec3 d){vec3 L=vec3(.020,.030,.046)*(1.+.8*d.y);
  if(d.y>.02){vec2 s=o.xz+d.xz*(26.-o.y)/d.y;L+=vec3(.55,.75,1.05)*1.2*smoothstep(3.,2.,abs(s.x-16.));}return L;}
vec3 ggx(vec3 n,float a){float u=rnd(),v=rnd()*2.*PI;float c=sqrt((1.-u)/(1.+(a*a-1.)*u)),s=sqrt(1.-c*c);
  vec3 t=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))),b=cross(n,t);return normalize(t*s*cos(v)+b*s*sin(v)+n*c);}
vec3 radiance(vec3 o,vec3 d){vec3 T=vec3(1),L=vec3(0);
  for(int b=0;b<4;b++){float t;int m;if(!march(o,d,t,m)){L+=T*env(o,d);break;}vec3 p=o+d*t,n=nrm(p);
    vec3 al=m==1?mix(vec3(.300,.115,.040),vec3(.36,.15,.056),grain(p.xz))*(.85+.3*no(p.xz*1.3)):vec3(.62,.52,.40);float a=m==1?.34:.55;
    float r=LR*sqrt(rnd()),q=rnd()*2.*PI;vec3 lp=LP+vec3(r*cos(q),0,r*sin(q)),w=lp-p;float d2=dot(w,w);w/=sqrt(d2);float nl=dot(n,w);
    vec3 v=-d;float nv=max(dot(n,v),.02);
    if(nl>0.){float ts;int ms;vec3 so=p+n*.004;if(!march(so,w,ts,ms)){vec3 h=normalize(v+w);float nh=dot(n,h),a2=a*a*a*a;float D=a2/(PI*pow(nh*nh*(a2-1.)+1.,2.));float F=.04+.96*pow(1.-dot(v,h),5.);
      vec3 f=al/PI*(1.-F)+D*F*.25/max(nl,nv);L+=T*f*nl*w.y*LR*LR*PI/d2*vec3(1.,.78,.52)*22.;}}
    if(rnd()<.3){T*=(.04+.96*pow(1.-nv,5.))/.3;d=reflect(d,ggx(n,a*a));if(dot(d,n)<=0.)break;}else{T*=al/.7;d=normalize(n+normalize(vec3(rnd(),rnd(),rnd())-.5));}
    o=p+n*.003;}
  return L;}

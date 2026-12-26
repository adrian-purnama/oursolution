// Soap suds on the paint: hollow domes, two films of soap each. Units: 1 cm.
#define WIDE 1
uniform sampler2D dome;
#ifndef WIDE
#define WIDE 0
#endif
// The nearest dome along the ray, exactly: walk each grid cell by cell.
bool hitDome(vec3 o,vec3 d,float tmin,float top,float sq,out float t,out vec3 n,out float id){t=1e9;
  float t0=tmin,t1=60.;if(o.y>top){if(d.y>=0.)return false;t0=(top-o.y)/d.y;}else if(d.y>0.)t1=(top-o.y)/d.y;if(d.y<0.)t1=min(t1,-o.y/d.y+.4);
  vec3 S=vec3(1,sq,1);
  for(int l=0;l<3;l++){float g=G[l];vec2 p=(o.xz+d.xz*t0)/g,v=d.xz/g;vec2 c=floor(p),st=sign(v),iv=1./max(abs(v),1e-6),side=(st*(c-p)+.5*st+.5)*iv;if(st.x==0.)side.x=1e9;if(st.y==0.)side.y=1e9;float at=t0;
    for(int k=0;k<110;k++){if(at>min(t1,t))break;
      for(int i=-WIDE;i<=WIDE;i++)for(int j=-WIDE;j<=WIDE;j++){ivec2 q=ivec2(c)+ivec2(i,j)+64;if(q.x<0||q.y<0||q.x>127||q.y>127)continue;vec4 b=texelFetch(dome,ivec2(q.x,q.y+128*l),0);if(b.z<0.)continue;
        vec3 m=(o-vec3(b.x,b.w,b.y))*S,e=d*S;float A=dot(e,e),B=dot(m,e),D=B*B-A*(dot(m,m)-b.z*b.z);if(D<0.)continue;D=sqrt(D);
        for(int s=0;s<2;s++){float h=(s==0?-B-D:-B+D)/A;if(h>tmin&&h<t&&o.y+d.y*h>0.){t=h;n=normalize((m+e*h)*S);id=fract(b.x*7.31+b.y*3.17);}}}
      if(side.x<side.y){at=t0+side.x;side.x+=iv.x;c.x+=st.x;}else{at=t0+side.y;side.y+=iv.y;c.y+=st.y;}}}
  return t<1e8;}
const vec3 LP=vec3(2.5,10.,9.);
vec3 env(vec3 o,vec3 d){vec3 L=vec3(.010,.017,.028)*(1.+.8*d.y);
  if(d.y>.01){vec2 q=o.xz+d.xz*(LP.y-o.y)/d.y-LP.xz;float r=length(q);L+=vec3(1.,.78,.50)*(20.*smoothstep(3.2,3.0,r)+.12*exp(-r*r*.006));
    float t=(26.-o.y)/d.y;vec2 s=o.xz+d.xz*t;L+=vec3(.55,.75,1.05)*1.7*smoothstep(2.2,1.7,abs(s.x+16.))*smoothstep(60.,40.,abs(s.y-10.));}
  return L;}
vec3 ggx(float a){float u=rnd(),v=rnd()*2.*PI;float c=sqrt((1.-u)/(1.+(a*a-1.)*u)),s=sqrt(1.-c*c);return normalize(vec3(s*cos(v),c,s*sin(v)));}
vec3 radiance(vec3 o,vec3 d){vec3 T=vec3(1),L=vec3(0);
  for(int b=0;b<26;b++){float tp=d.y<0.?-o.y/d.y:1e9,t,id;vec3 n;bool h=hitDome(o,d,.0006,1.15,1.,t,n,id);
    if(!h&&tp>1e8){L+=T*env(o,d);break;}
    if(h&&t<tp){if(dot(n,d)>0.)n=-n;float c=-dot(n,d);float F=min(.10+.9*pow(1.-c,3.),1.);
      vec3 film=1.+.16*cos(6.283*(vec3(.0,.33,.67)+id*2.+c*1.6));
      vec3 p=o+d*t;float pr=clamp(F,.08,.9);if(rnd()<pr){T*=film*F/pr;d=reflect(d,n);}else T*=(1.-F)/(1.-pr)*.985;
      o=p;continue;}
    vec3 p=o+d*tp;p.y=0.;float c=-d.y,F=.043+.957*pow(1.-c,5.),pr=clamp(F+.2,0.,.9);
    if(rnd()<pr){T*=F/pr;d.y=-d.y;}else{T*=(1.-F)/(1.-pr)*vec3(.060,.150,.330);d=reflect(d,ggx(.40));if(d.y<=0.)break;}
    o=p+vec3(0,.0005,0);}
  return L;}

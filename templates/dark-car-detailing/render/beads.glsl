// Rain on coated paint: drops that stand up instead of lying flat. Units: 1 cm.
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
const vec3 LP=vec3(3.5,9.5,9.);
vec3 env(vec3 o,vec3 d){vec3 L=vec3(.008,.014,.024)*(1.+.8*d.y);
  if(d.y>.01){vec2 q=o.xz+d.xz*(LP.y-o.y)/d.y-LP.xz;float r=length(q);L+=vec3(1.,.78,.50)*(24.*smoothstep(3.0,2.8,r)+.10*exp(-r*r*.006));
    float t=(26.-o.y)/d.y;vec2 s=o.xz+d.xz*t;L+=vec3(.55,.75,1.05)*1.5*smoothstep(1.9,1.4,abs(s.x+16.))*smoothstep(60.,40.,abs(s.y-10.));}
  return L;}
vec3 ggx(vec3 n,float a){float u=rnd(),v=rnd()*2.*PI;float c=sqrt((1.-u)/(1.+(a*a-1.)*u)),s=sqrt(1.-c*c);return normalize(vec3(s*cos(v),c,s*sin(v)));}
vec3 radiance(vec3 o,vec3 d){vec3 T=vec3(1),L=vec3(0);bool in_=false;
  for(int b=0;b<9;b++){
    float tp=d.y<0.?-o.y/d.y:1e9,t,id;vec3 nn;int hit=0;if(hitDome(o,d,.0006,.85,1.12,t,nn,id)&&t<tp)hit=1;else if(tp<200.){hit=2;t=tp;}
    if(hit==0){L+=T*env(o,d);break;}
    vec3 p=o+d*t;
    if(hit==1){vec3 n=nn;in_=dot(n,d)>0.;if(in_)n=-n;float c=max(0.,-dot(n,d));float e=in_?1.33:1./1.33;float k=1.-e*e*(1.-c*c);
      float F=1.;if(k>0.){float ct=sqrt(k),n1=in_?1.33:1.,n2=in_?1.:1.33;float rs=(n1*c-n2*ct)/(n1*c+n2*ct),rp=(n1*ct-n2*c)/(n1*ct+n2*c);F=.5*(rs*rs+rp*rp);}
      if(rnd()<F){d=reflect(d,n);o=p;}else{d=normalize(refract(d,n,e));o=p;}
      continue;}
    vec3 n=vec3(0,1,0);p.y=0.;float c=-d.y;in_=false;float F=(in_?.006:.043)+.957*pow(1.-c,5.);
    if(rnd()<clamp(F+.2,0.,.9)){T*=F/clamp(F+.2,0.,.9);d=reflect(d,n);}
    else{T*=(1.-F)/(1.-clamp(F+.2,0.,.9))*vec3(.060,.150,.330);d=reflect(d,ggx(n,.40));if(d.y<=0.)break;}
    o=p+vec3(0,1e-4,0);}
  return L;}

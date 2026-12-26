// The inspection lamp: a shallow round head, open side down, on a cable.
float cyl(vec3 p,float r,float h,float k){vec2 d=vec2(length(p.xz)-r+k,abs(p.y)-h+k);return min(max(d.x,d.y),0.)+length(max(d,0.))-k;}
float map(vec3 p,out int m){m=1;
  float d=cyl(p,.125,.021,.006);
  float inner=cyl(p-vec3(0,-.021,0),.108,.005,.001);d=max(d,-inner);
  float lens=cyl(p-vec3(0,-.0195,0),.1078,.002,.0008);if(lens<d){d=lens;m=2;}
  // cooling fins
  float a=atan(p.z,p.x),n=36.,s=(fract(a/6.2831853*n)-.5)*6.2831853/n*length(p.xz);
  float fin=max(max(abs(s)*.7-.0016,abs(p.y-.031)-.011),max(length(p.xz)-.100,.042-length(p.xz)));if(fin<d){d=fin;m=1;}
  float hub=cyl(p-vec3(0,.040,0),.040,.020,.006);if(hub<d){d=hub;m=1;}
  float nut=cyl(p-vec3(0,.068,0),.013,.012,.003);if(nut<d){d=nut;m=3;}
  float cab=length(p.xz)-.0032;cab=max(cab,-p.y);if(cab<d){d=cab;m=1;}
  return d*.8;}
bool march(vec3 o,vec3 d,out float t,out int m){t=0.;for(int i=0;i<220;i++){vec3 p=o+d*t;float s=map(p,m);if(s<.00006)return true;t+=s;if(t>4.)return false;}return false;}
vec3 nrm(vec3 p){int m;float e=.0004;vec2 k=vec2(1,-1);return normalize(k.xyy*map(p+k.xyy*e,m)+k.yyx*map(p+k.yyx*e,m)+k.yxy*map(p+k.yxy*e,m)+k.xxx*map(p+k.xxx*e,m));}
vec3 ggx(vec3 n,float a){float u=rnd(),v=rnd()*2.*PI;float c=sqrt((1.-u)/(1.+(a*a-1.)*u)),s=sqrt(1.-c*c);
  vec3 t=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))),b=cross(n,t);return normalize(t*s*cos(v)+b*s*sin(v)+n*c);}
vec3 env(vec3 d){vec3 L=vec3(.010,.013,.018);
  L+=vec3(.60,.80,1.05)*1.6*smoothstep(.16,.10,abs(d.x+.62))*step(.1,d.y);
  L+=vec3(.60,.80,1.05)*.9*smoothstep(.14,.08,abs(d.x-.55))*step(.2,d.y);
  L+=vec3(1.,.74,.46)*.55*smoothstep(-.25,-1.,d.y);return L;}
vec3 radiance(vec3 o,vec3 d){vec3 T=vec3(1),L=vec3(0);
  for(int b=0;b<5;b++){float t;int m;if(!march(o,d,t,m)){if(b==0)return vec3(-1);L+=T*env(d);break;}
    vec3 p=o+d*t,n=nrm(p);
    if(m==2){float r=length(p.xz)/.108;L+=T*vec3(1.,.80,.55)*(3.2-.7*r*r);break;}
    float c=max(0.,-dot(n,d));float F=(m==3?.75:.05)+(m==3?.2:.95)*pow(1.-c,5.);
    vec3 h=ggx(n,m==3?.18:.30);float pr=.5;
    if(rnd()<pr){T*=(m==3?vec3(.85,.83,.80):vec3(1))*F/pr;d=reflect(d,h);if(dot(d,n)<=0.)break;}
    else{T*=(m==3?vec3(.05):vec3(.035,.038,.043))*(1.-F)/(1.-pr);d=ggx(n,1.);d=normalize(n+normalize(vec3(rnd(),rnd(),rnd())-.5));}
    o=p+n*.0008;}
  return L;}

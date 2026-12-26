// What the lamp adds to the paint: its reflection, the glow in the metallic
// base coat, and every fine scratch that happens to lie across the light.
uniform vec2 R;            // canvas, px
uniform vec4 fit;          // plate uv = a + b * canvas uv
uniform vec2 plateSize;
uniform vec3 eye, look;
uniform float fov, power, wear, line, soft, worn, sharp, reach;
uniform vec3 lamp;
uniform vec4 head;         // lamp picture: centre x, y and half size, px; w = cable lean
uniform sampler2D plate, lampPic; // plate: the picture above, the outline of the paint below
out vec4 o;
const float PI=3.14159265,BINS=22.;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// Fine lines that all run along +u, in rows. Returns how much of this pixel they cover.
float lines(vec2 p,float ang,float row,float len,float seed,vec2 dx,vec2 dy,float keep){
  float c=cos(ang),s=sin(ang);vec2 U=vec2(c,s),V=vec2(-s,c);
  float u=dot(p,U),v=dot(p,V),px=max(1e-6,length(vec2(dot(dx,V),dot(dy,V))));
  float sum=0.,r0=floor(v/row);
  for(int i=-1;i<=1;i++){float r=r0+float(i),a=h1(vec2(r,seed));
    float uu=u/len+a*17.,cell=floor(uu),f=fract(uu)-.5;
    float b=h1(vec2(cell+r*3.1,seed+7.3)),k=h1(vec2(cell-r*1.7,seed+3.9)),e=h1(vec2(cell+r,seed+11.7));
    if(b>keep)continue;
    float at=(r+.15+.7*k)*row+(e-.5)*3.4*f*f*len*len;
    float d=abs(v-at)/px;
    float half_=mix(.22,.5,e);
    sum+=clamp(1.05-d,0.,1.)*smoothstep(half_,half_*.55,abs(f))*(.12+.88*k*k*k);}
  return sum*min(1.,.0007/px+.12);}
vec3 toneIt(vec3 L){L=L*(1.+L/9.)/(1.+L);return pow(clamp(L,0.,1.),vec3(1./2.2));}
void main(){
  vec2 frag=gl_FragCoord.xy,uv=fit.xy+fit.zw*frag/R;
  vec3 L=texture(plate,vec2(uv.x,.5+.5*clamp(uv.y,.001,.999))).rgb;L*=L*.5;
  float paint=texture(plate,vec2(uv.x,.5*clamp(uv.y,.001,.999))).r;
  vec2 q=(uv-.5)*vec2(plateSize.x/plateSize.y,1.)*2.*tan(fov*PI/360.);
  vec3 f=normalize(look-eye),r=normalize(cross(vec3(0,1,0),f)),k=cross(f,r),D=normalize(f+q.x*r+q.y*k);
  float t=(1.03-eye.y)/min(D.y,-.02);vec3 P=eye+D*t;
  for(int i=0;i<44;i++){float g=P.y-body(P.xz);if(g<.00004)break;t+=g*.62;P=eye+D*t;}
  vec2 dx=dFdx(P.xz),dy=dFdy(P.xz);
  if(paint>.004&&t<6.){
    float e=.0012;vec2 g=vec2(body(P.xz+vec2(e,0))-body(P.xz-vec2(e,0)),body(P.xz+vec2(0,e))-body(P.xz-vec2(0,e)))/(2.*e);
    vec3 N=normalize(vec3(-g.x,1.,-g.y)),W=lamp-P;float d2=dot(W,W);vec3 I=W/sqrt(d2),H=normalize(I-D);
    float c=max(0.,-dot(N,D)),F=.043+.957*pow(1.-c,5.);
    float fall=power*max(0.,dot(N,I))*max(0.,I.y)/(d2+.03);
    float nh=clamp(dot(N,H),0.,1.),th=acos(nh);
    // which side of the line the polisher has been over
    float edge=line+.008*sin(P.z*9.+1.)+.003*sin(P.z*31.);
    float bad=wear*mix(1.,smoothstep(-soft,soft,P.x-edge),worn);
    // metallic base coat under the clear coat
    vec3 tint=vec3(.040,.108,.245),warm=vec3(1.,.80,.56);
    vec3 add=tint*warm*fall*(1.9*pow(nh,70.)+.62*pow(nh,14.)+.10);
    // milky haze of worn clear coat
    add+=warm*fall*bad*(.030/(1.+pow(th/.13,2.))+.0035);
    // the lamp itself, mirrored
    vec3 M=reflect(D,N);float u=(lamp.y-P.y)/max(M.y,.02);vec2 at=(P+M*u-lamp).xz;float rho=length(at),aa=max(.0012,.75*length(vec2(dFdx(rho),dFdy(rho))));aa=min(aa,.02);
    float disc=smoothstep(.105+aa,.105-aa,rho);
    float glow=.012/(1.+pow(max(0.,rho-.09)/.035,2.))+.0035/(1.+pow(rho/.32,2.));
    add+=vec3(1.,.80,.52)*power*(F/.05)*(disc*(4.6+3.4*smoothstep(.11,.0,rho))*mix(1.,.72,bad)+glow*mix(1.,2.2,bad)*step(.0,M.y));
    // scratches: only those lying square to the light show
    if(bad>.003){
      float gx=H.x+H.y*g.x,gz=H.z+H.y*g.y;
      float a=atan(-gx,gz);a=fract(a/PI)*BINS;float i0=floor(a),m=a-i0;
      float away=pow(th/reach,2.);float lum=fall/(1.+away*away*.35+away);
      vec2 pp=P.xz;float w0=smoothstep(1.,0.,m),w1=1.-w0,s=0.;
      for(int j=0;j<2;j++){float n=mod(i0+float(j),BINS),ang=(n+.5)*PI/BINS,w=j==0?w0:w1;
        s+=w*lines(pp,ang,.0042,.15,n*5.+1.,dx,dy,.55);
        s+=w*lines(pp+.37,ang,.0125,.26,n*5.+2.,dx,dy,.5)*1.7;
        s+=w*lines(pp+.71,ang,.0023,.085,n*5.+3.,dx,dy,.5)*.5;}
      add+=(1.-disc)*vec3(1.,.87,.70)*lum*s*bad*sharp;}
    //#marks
    L+=add*paint;}
  // the lamp head and its cable, in front of everything
  vec2 z=(frag-head.xy)/head.z;
  if(max(abs(z.x),abs(z.y))<1.){vec4 s=texture(lampPic,z*.5+.5);vec3 c=s.rgb/max(s.a,.001);c*=c;vec3 lit=c*3.;float hot=smoothstep(1.6,2.6,lit.r);lit*=mix(1.,min(1.15,power*1.3),hot);L=mix(L,lit,s.a);}
  if(z.y>.44){float x=abs(z.x),pxl=1./head.z;L=mix(L,vec3(.0035,.004,.005)+vec3(.030,.034,.040)*exp(-(z.y-.44)*1.5),smoothstep(.014+pxl,.014-pxl,x));}
  float gl=length(z*vec2(.55,1.)-vec2(0,-.45));L+=vec3(1.,.78,.52)*power*.017/(1.+pow(gl*1.5,3.));
  vec3 C=toneIt(L);
  float n=fract(52.9829189*fract(dot(frag,vec2(.06711056,.00583715))));
  o=vec4(C+(n-.5)/200.,1);}

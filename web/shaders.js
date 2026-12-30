export const vert = `
layout(location=0) in vec3 a;
layout(location=1) in vec3 n;
layout(location=2) in vec3 color;
layout(location=3) in vec2 uv;
layout(location=4) in float kind;
uniform mat4 vp;
uniform vec4 offered;
uniform float t,aspect,mag;
out vec3 pos,norm,base;
out vec2 st;
flat out int tag;
void main(){
 pos=a;norm=n;base=color;st=uv;tag=int(kind+.1);
 if(tag==10){
   float tick=t*.48+a.y*.3;pos.x+=1.45*sin(tick)*sign(a.x);
   pos.z+=.22*cos(tick)+.05*sin(3.0*t+a.x*12.0);
 }
 if(tag==6){pos.x+=.065*cos(t*1.15+a.y+.5*a.z)*uv.y;}
 if(tag>=17&&tag<=21){
    float fill=tag==19?(pos.x<0.?mod(floor(offered.y+.1),2.):floor(offered.y*.5)):
       tag==20?offered.z:tag==21?offered.w:offered.x;
    if(fill<.001){gl_Position=vec4(0.,0.,2.,1.);return;}
    if(tag==17||tag==18)pos.y+=.33*(1.-fill);
    if(tag==20)pos.y+=.17*(1.-fill);
    if(tag==21)pos.x+=.056*sin(t*2.45)*max(0.,2.46-pos.y);
    if(tag==19){
      float k=max(0.,pos.y-2.957);
      pos.x+=k*.119*sin(6.*t+pos.x*7.);
      pos.y+=k*.085*sin(t*5.1);
    }
 }
 gl_Position=vp*vec4(pos,1.);
 if(tag==12)gl_Position.xy+=(uv-.5)*n.x*mag*vec2(1./aspect,1.);
}
`;
export const depth = `
in vec2 st;
uniform sampler2D decal;
uniform int painted;
out vec4 frag;
void main(){if(painted>0 && texture(decal,vec2(st.x,1.-st.y)).a<.34)discard;frag=vec4(1.);}
`;
export const skyvert = `
uniform mat4 inv;
uniform vec3 eye;
out vec3 ray;
void main(){
 vec2 a=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;
 gl_Position=vec4(a,.99999,1.);
 vec4 p=inv*vec4(a,.5,1.);
 ray=p.xyz-eye*p.w;
}
`;
const noise = `
float hash(vec2 p){
 vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise2(vec2 p){
 vec2 f=fract(p);vec2 i=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){
 return .54*noise2(p)+.255*noise2(2.13*p)+.132*noise2(4.18*p)+.067*noise2(8.08*p);
}
`;
export const skyfrag =
  noise +
  `
in vec3 ray;
out vec4 frag;
uniform float night,t;
void main(){
 vec3 r=normalize(ray);
 float h=max(0.,r.y),d=distance(r,normalize(vec3(.249,.531,-.94)));
 vec2 at=r.xz/(h+.09);float cloud=fbm(at*vec2(2.2,3.1)+vec2(t*.003,0.));
 float clouds=smoothstep(.34,.76,cloud)*(1.-smoothstep(.025,1.,h));
 vec3 day=mix(vec3(1.,.817,.604),vec3(.217,.465,.559),smoothstep(.08,.71,h));
 day=mix(day,vec3(.97,.898,.766),clouds*.72);
 day+=vec3(.55,.237,.059)*exp(-d*4.2)+vec3(.44,.31,.17)*exp(-d*12.);
 vec3 dusk=mix(vec3(.23,.31,.47),vec3(.014,.042,.116),smoothstep(.02,.62,h));
 dusk+=vec3(.37,.478,.56)*exp(-d*7.7)+vec3(.164,.255,.35)*clouds*.27;
 vec2 star=at*103.;float field=smoothstep(.988,1.,hash(floor(star)))*max(0.,1.-length(fract(star)-.5)*4.);
 dusk+=field*.94;
 vec3 c=mix(day,dusk,night);
 c=mix(c,vec3(1.,.985,.861),1.-smoothstep(.027,.031,d));
 for(int j=0;j<4;j++){
   float i=float(j);vec2 p=normalize(r.xz)*(3.2+i*1.23)+i*13.437;
   float y=.04+(.59-.072*i)*pow(fbm(p),1.2)-i*.048+.043*sin(14.*r.x+2.*i)+.061*noise2(p*9.);
   y+=.03*noise2(33.*p)+.012*hash(floor(p*113.));
   float a=smoothstep(-.004,.004,y-r.y);
   vec3 hue=mix(vec3(.604,.648,.628),vec3(.091,.275,.285),i/3.);
   float k=fbm(p*vec2(3.,5.)+r.y*6.);
   hue+=.171*(k-.46)+vec3(.126,.084,.03)*exp(-d*4.);
   hue=mix(hue,vec3(.89,.842,.746),.63*smoothstep(.0,.32,mix(.045+.1*(1.-i*.25),y,.25)-r.y));
   hue=mix(hue,hue*vec3(.21,.275,.42),night);
   c=mix(c,hue,a);
 }
 frag=vec4(c,1.);
}
`;
export const frag =
  noise +
  `
in vec3 pos,norm,base;
in vec2 st;
flat in int tag;
uniform vec3 eye;
uniform float t,night,px;
uniform vec4 offered;
uniform sampler2D decal;
uniform sampler2D shadowtex;
uniform sampler2D mirror;
uniform vec2 res;
uniform mat4 light;
uniform int painted,flip;
out vec4 frag;
float sat(float x){return clamp(x,0.,1.);}
float visibility(vec3 p,vec3 n){
 vec3 a=(light*vec4(p+n*.023,1.)).xyz*.5+.5;
 if(max(abs(a.x-.5),abs(a.y-.5))>.497)return 1.;
 float f=0.;
 for(int i=0;i<4;i++){
    vec2 o=vec2(float(i%2),float(i/2))-.5;
    f+=step(a.z-.00056,texture(shadowtex,a.xy+o*px*1.54).r);
 }
 return f*.25;
}
void main(){
 if(flip==1&&pos.y<-.338)discard;
 vec3 b=base;
 if(painted==1){
   vec4 sm=texture(decal,vec2(st.x,1.-st.y));
   if(sm.a<.355)discard;
   b*=sm.rgb*sm.rgb;
 }
 vec3 V=normalize(eye-pos);
 float r=distance(eye,pos);
 if(tag==12){
   float d=length(st-.5);
   float strength=max(0.,exp(-d*8.)-.019)*(.79+night*.96);
   frag=vec4(vec3(1.,.42,.06)*strength,1.);return;
 }
 vec3 N=norm;
 if(dot(N,N)<.001)N=cross(dFdx(pos),dFdy(pos));
 N=normalize(N);
 if(dot(V,N)<0.)N=-N;
 vec3 L=normalize(vec3(.82,.91,.53));
 float vis=visibility(pos,N),direct=sat(dot(L,N)),h=N.y*.5+.5;
 if(tag==7){
   vec2 q=pos.xz*vec2(1.,2.14);
   float w=fbm(q*1.06+t*.24)+.25*noise2(q*6.-t*.56);
   vec2 rip=.018*vec2(w-.58,noise2(q*1.9+t*.39)-.5);
   vec3 refl=texture(mirror,clamp(gl_FragCoord.xy/res+rip,.001,.999)).rgb;
   vec3 c=mix(vec3(.05,.35,.335),vec3(.033,.118,.185),night)*(.54+.37*vis+.25*w);
   c=mix(c,refl,.28+.47*pow(1.-sat(V.y),2.))+.18*smoothstep(.915,1.08,w)*vis;
   frag=vec4(c,.73+.152*(1.-sat(V.y)));return;
 }
 vec2 p=pos.xz+vec2(.161,1.457)*pos.y;
 float grit=hash(floor(p*110.));
 if(tag==11||tag==2){
   b*=.78+.35*fbm(p*2.8)+.105*(grit-.5)+.12*noise2(p*20.);
   if(tag==11){
     vec2 uv=pos.xz*vec2(.63,1.21);
     uv.x+=mod(floor(uv.y),2.)*.5;
     vec2 line=abs(fract(uv)-.5);
     b*=.84+.183*hash(floor(uv));
     b*=1.-.46*smoothstep(.479,.5,max(line.x,line.y));
   }
 }
 if(tag==1){
    b*=.83+.23*noise2(vec2((pos.x+pos.z)*23.,pos.y*.96))+.083*grit;
 }
 if(tag==9){
   float u=st.x,v=st.y;
   float tiles=cos(u*6.28318*1.);
   float rows=smoothstep(.88,1.,fract(v*32.));
   b*=.97+tiles*.30-rows*.22+.146*grit;
 }
 vec3 ambient=mix(vec3(.172,.137,.129),vec3(.38,.466,.587),h);
 vec3 sun=vec3(1.28,1.031,.723);
 ambient=mix(ambient,vec3(.034,.059,.112)*(.59+.86*h),night);
 sun=mix(sun,vec3(.102,.183,.32),night);
 if(tag==6){
    b=mix(b,vec3(.99,.82,.68),.033*smoothstep(.24,.56,b.r));
    direct=.48+.46*abs(dot(L,N));ambient+=vec3(.27,.199,.203)*(1.-night*.82);
    vis=.29+.71*vis;
 }
 float inside=(1.-smoothstep(8.,11.,abs(pos.x)))*(1.-smoothstep(-5.,-1.2,pos.z))*step(-14.,pos.z)*step(pos.y,8.5);
 vec3 lightcol=ambient+sun*direct*vis;
 lightcol=mix(lightcol,lightcol*vec3(.69,.565,.44)+vec3(.276,.102,.044)*(.3+.7*sat(N.z)),inside);
 float temple=exp(-.064*max(abs(pos.x)-5.,0.)*max(abs(pos.x)-5.,0.)-.35*abs(pos.z+1.8)-.43*abs(pos.y-5.6));
 lightcol+=vec3(.52,.17,.039)*temple;
 vec3 lamp=vec3(abs(pos.x)-3.19,pos.y-1.53,min(abs(pos.z-20.75),abs(pos.z-7.4)));
 lightcol+=vec3(2.22,1.01,.19)*exp(-length(lamp)*1.09)*(.33+night);
 // Indirect bounce and grazing reflections from both rows of votive lights.
 if(inside>0.){
   float fire=1.+.039*sin(t*3.+pos.z)+.032*sin(t*5.+pos.x*2.);
   vec3 delta=vec3(sign(pos.x)*4.5,3.54,-8.2)-pos;
   float candles=fire*(.17+.83*sat(dot(N,normalize(delta))))/(.5+.052*dot(delta,delta));
   lightcol+=inside*(vec3(.64,.264,.055)*candles+vec3(.06,.015,.006));
 }
 if(tag>=13&&tag<=21){
   vec3 glare=vec3(0.);
   for(int i=0;i<2;i++){
     float k=i==0?-1.:1.;
     bool lit=i==0?mod(floor(offered.y+.1),2.)>.5:offered.y>1.5;
     vec3 delta=vec3(k*.65,3.03,-5.76)-pos;
     float f=lit?(1.+.055*sin(t*6.+pos.x)+.037*cos(t*4.1)):0.;
     glare+=vec3(.92,.347,.056)*f*(.24+.76*sat(dot(normalize(delta),N)))/(.38+12.*dot(delta,delta));
   }
   lightcol+=glare+vec3(.57,.39,.29)*(.3+.7*sat(dot(N,normalize(vec3(-.6,.8,.7)))));
 }
 float wet=0.;
 if(tag==11||tag==2){
   vec2 planeUV=abs(N.y)>.8?pos.xz:(abs(N.x)>.8?pos.zy:pos.xy);
   vec2 pp=planeUV*vec2(1.07,1.61);
   float surface=fbm(pp*5.),grain=fbm(pp*24.);
   wet=smoothstep(.32,.74,fbm(pp*.94)+.11*grain);
   b*=.76+.34*surface+.118*grain;
   b*=mix(vec3(1.),vec3(.70,.727,.742),wet);
   if(abs(N.y)>.91){
     if(tag==2&&abs(pos.x)<2.1&&abs(pos.z-14.)<6.04){
       b*=mix(.28,1.,smoothstep(.0,.48,2.11-abs(pos.x)));
       vec2 tile=vec2(pos.x/1.44+.5,pos.z*2.);
       b*=mix(.68,1.,smoothstep(.45,.498,1.-max(abs(fract(tile.x)-.5),abs(fract(tile.y)-.5))-.051));
     }
     vec2 baseLP=abs(vec2(abs(pos.x)-3.19,min(abs(pos.z-7.4),abs(pos.z-20.75))));
     b*=.53+.47*smoothstep(.26,1.08,length(baseLP));
     if(pos.z<4.6 && abs(pos.x)<4.3){
       b*=.54+.46*smoothstep(.0,.10,fract((pos.z-.045)/.35));
     }
   }
 }
 if(tag==16||tag==1){
   vec2 timber=vec2((pos.x+pos.z)*14.,pos.y*1.25);
   if(abs(N.y)>.89)timber=pos.xz*vec2(.72,16.);
   if(abs(N.z)>.95)timber=pos.xy*vec2(.93,15.);
   float flow=fbm(timber*.365);
   float pores=noise2(timber*vec2(2.7+flow*.23,1.8));
   float whorl=.5+.5*sin(timber.x*3.+4.*flow+pores);
   b*=.69+.26*pores+.19*flow+.12*whorl;
   if(abs(N.y)>.94&&pos.y>1.564&&pos.y<1.595&&pos.z<0.){
     vec2 seam=abs(fract(pos.xz*vec2(.32,2.59))-.5);
     b*=1.-.76*smoothstep(.477,.498,max(seam.x,seam.y));
     vec2 rug=vec2(pos.x,pos.z+3.53);
     b*=.25+.75*smoothstep(.52,.79,length(rug));
     b*=.32+.68*smoothstep(.33,1.08,max(abs(pos.x)-1.5,abs(pos.z+5.92)));
     b*=.38+.62*smoothstep(1.7,2.97,length(vec2(pos.x,pos.z+9.5)));
   }
 }
 if(tag==15){
   b*=.85+.10*sin(pos.y*870.)+.10*sin(pos.z*416.+pos.x*571.)+.06*grit;
   float radius=length(vec2(pos.x,pos.z+5.69));
   if(pos.y>2.51)b*=.55+.45*smoothstep(.14,.36,radius);
 }
 vec3 c=b*lightcol;
 if(tag==13||tag==14||tag==3){
   bool sacred=tag==3&&pos.z< -7.3&&abs(pos.x)<3.2&&pos.y<8.;
   float grain=.012*grit+.022*noise2(p*54.);
   vec3 key=normalize(vec3(-.59,.82,.73));
   vec3 H=normalize(V+key);
   float sp=pow(sat(dot(N,H)),tag==14?78.:36.);
   vec3 rf=reflect(-V,N);
   float glint=pow(sat(dot(rf,normalize(vec3(.78,.18,.36)))),14.);
   float rim=pow(1.-sat(dot(V,N)),3.);
   float fres=.24+.76*rim;
   if(tag==14){
     c+=vec3(.292,.338,.39)*(sp+.36*glint)+.13*vec3(.67,.867,1.)*rim+.24*b;
   }else{
     c*=.84+grain*2.;
     c+=b*(.071+.19*inside+(.12+.27*inside)*sat(dot(N,key)));
     c+=vec3(.78,.504,.21)*sp*(.34+.26*inside)+vec3(1.,.76,.42)*glint*fres*.77;
     c+=b*.31*rim;
     if(sacred){
        float reflected=.37*pow(1.-abs(rf.y),4.)+.33*sat(rf.y+.36);
        float patina=fbm(p*6.+pos.y*.76);
        c=b*.69*(lightcol+vec3(1.,.947,.79)*(reflected+.72*sat(dot(N,key))+.132))
          +vec3(1.,.80,.447)*(.56*sp+.38*glint+.21*rim)*min(1.,length(b)*2.);
        c*=.962+.067*patina+grain;
     }
   }
 }
 if(tag==20)c+=b*.63+vec3(.139,.099,.055)*pow(1.-sat(dot(N,V)),3.);
 if(tag==17)c+=vec3(.11,.049,.012);
 if(tag==18||tag==19)c=vec3(1.4,tag==18?.296:.91,tag==18?.04:.27);
 if(tag==21)c+=b*.33;
 if((tag==11||tag==2)&&N.y>.9){
   c+=pow(1.-sat(dot(N,V)),3.)*(.038+.33*wet)*mix(vec3(.80,.723,.59),vec3(.12,.16,.25),night)*(.39+.61*vis);
 }
 if(tag==8)c=b*vec3(1.,.8,.59)*(.66+night*.86);
 if(tag==4){
   float phase=sat(dot(V,N));
   c=b*(.56+.666*phase)+vec3(.316,.09,.012)*(phase*phase+.05*sin(t*4.+pos.x));
   if(b.g<.18)c*=.9+.093*sin(st.y*97.);
 }
 if(tag==5)c+=b*.84;
 if(tag==10)c+=b*.74;
 c=sqrt(max(vec3(0.),c));
 c=c*1.047-.032;
 c=mix(c,vec3(.85)+.19*(1.-exp(-(c-.85)*5.0)),step(vec3(.85),c));
 float luma=dot(c,vec3(.232,.667,.101));
 c=mix(vec3(luma),c,mix(.85,.95,inside));
 c*=vec3(1.015,1.,.993);
 c+=vec3(.008,.015,.022)*pow(1.-sat(luma),3.);
 if(tag==6)c*=vec3(.964,.988,.96);

 float haze=max(r-14.,0.)*.0102;haze=1.-exp(-haze*haze);
 vec3 fog=mix(vec3(.96,.804,.66),vec3(.107,.191,.282),night);
 c=mix(c,fog,haze*.88);
 float sunshine=pow(sat(dot(-V,normalize(vec3(.249,.531,-.94)))),19.);
 float shaft=.68+.26*noise2(vec2((V.x-V.y*.54)*54.,V.z*6.));
 c+=vec3(.165,.108,.056)*sunshine*shaft*smoothstep(7.,25.,r)*(1.-night);
 float halo=pow(sat(dot(-V,normalize(vec3(.249,.531,-.94)))),14.)*.195*smoothstep(4.,25.,r);
 c+=halo*mix(vec3(1.,.6,.25),vec3(.26,.4,.53),night);
 frag=vec4(c,1.);
}
`;

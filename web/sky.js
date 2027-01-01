// The same world direction yields the same stone, pine and cloud across every
// panorama seam. The sky is self-contained, with no remote textures.
export const skyfrag = `
in vec3 ray;
out vec4 frag;
uniform float night,t;
uniform int season;

float hash(vec2 p) {
  vec3 q=fract(p.xyx*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise2(vec2 p){
  vec2 f=fract(p),i=floor(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float ridgeNoise(float u,float y,float n){
  vec2 p=vec2(u*n,y);
  vec2 f=fract(p),a=floor(p);
  vec2 b=vec2(mod(a.x+1.,n),a.y+1.);
  a.x=mod(a.x,n);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(a),hash(vec2(b.x,a.y)),f.x),mix(hash(vec2(a.x,b.y)),hash(b),f.x),f.y);
}
float grain(float p){
  p=fract(p*.1031);
  p*=p+33.33;
  p*=p+p;
  return fract(p);
}
// Integer cell counts close the ridge at the back of the viewer.
float ridge(float u,float count,float salt){
  float x=u*count;
  float i=floor(x),a=fract(x);
  a=mix(a,a*a*(3.-2.*a),.56);
  return mix(grain(i+salt),grain(mod(i+1.,count)+salt),a);
}
float skyline(float u,float layer,float light){
  float seed=134.61*layer+37.;
  float x=fract(u+.31*layer+.385);
  float massif=ridge(x,10.,seed);
  float spur=ridge(x,23.,seed+31.);
  float ledge=ridge(x,60.,seed+84.);
  float peaks=.49*massif+.25*spur+.15*ledge+.071*ridge(x,152.,seed+165.)
    +.032*ridge(x,358.,seed+329.);
  float crest=.04+.1*layer+(peaks-.45)*(.57+.021*layer);
  crest-=.061*light;
  // Leave the sun clear and bring the far and middle summits into view
  // above the two main rooflines approached from the stone bridges.
  if(layer>1.5){
    vec2 foothill=abs(u-vec2(.253,.482)+vec2(.003,-.008)*(layer-2.));
    vec2 bump=1.-smoothstep(vec2(.0),vec2(.055,.047),foothill);
    crest+=dot(bump,vec2(.197,.164));
  }
  // Uneven, closely spaced crowns along the forested ridgeline.
  float pine=x*(674.+layer*270.);
  float crown=1.-2.*abs(fract(pine)-.5);
  float tree=crown*(.31+.76*grain(floor(pine)));
  return crest+(.014-.003*layer)*tree;
}
vec3 rangeColor(float i,float crest,vec3 r,float u,float sun,float gold){
  float farBlue=i/3.;
  float fall=crest-r.y;
  u+=i*.151;
  float y=r.y+2.739*i;
  float body=ridgeNoise(u,y*6.2,68.);
  float fold=ridgeNoise(u+.003*body+.029*y,y*14.+1.53*body,210.);
  float crags=ridgeNoise(u+.003*fold-.016*y,y*35.+fold*1.3,490.);
  float leaves=ridgeNoise(u-.0015*fold,y*179.,1312.);
  float moss=ridgeNoise(u+.00056*crags,y*391.,2552.);
  float facets=(body-.5)*.35+(fold-.5)*.58+(crags-.5)*.44;
  float forest=leaves*.63+moss*.37-.5;
  float facing=smoothstep(-.038,.067,body*.115-.054+(.87-.4*i)*.012);
  float glow=smoothstep(.04,.66,facets*.97+forest*.2+facing*.1);
  float cliff=smoothstep(.54,.92,crags*.46+fold*.35+forest*.25+body*.24);
  vec3 green=mix(vec3(.062,.17,.173),vec3(.19,.325,.25),glow);
  if(season==3) green+=vec3(.165,.041,-.03)*smoothstep(.35,.79,fold*.49+body*.34+leaves*.17);
  if(season==4) green=mix(green,vec3(.77,.84,.84),.61*smoothstep(.24,.77,fold*.43+body*.33+leaves*.24+facets*.62));
  vec3 stone=vec3(.284,.305,.272)+vec3(.212,.209,.177)*glow;
  vec3 face=mix(green,stone,cliff*.47)+forest*.155;
  face+=vec3(.127,.095,.032)*glow*(.5+sun);
  vec3 haze=mix(vec3(.53,.683,.722),vec3(1.,.814,.598),gold);
  face=mix(face,haze,.12+.682*farBlue);
  // A shallow layer of cloud fills the saddles, then fades below the ridge.
  float drift=u+t*(.000154-.000029*i);
  float wisp=ridgeNoise(drift,y*22.,53.);
  float curl=ridgeNoise(drift-wisp*.004,y*74.+wisp*1.48,161.);
  float valley=ridgeNoise(drift,y*6.,19.);
  float bank=.084*i-.022+(valley-.5)*.162+(wisp-.5)*.153+(curl-.5)*.067+forest*.009;
  float vapor=smoothstep(-.056,.102,bank-r.y);
  // Narrow, mobile tendrils separate successive ridges even above the
  // thicker valley cloud. Every octave wraps around the same meridian.
  float tendril=ridgeNoise(drift+.004*curl,101.*y+3.4*wisp,85.);
  float band=bank-r.y+.102+.047*(tendril-.5);
  float veil=(1.-smoothstep(.006,.065,abs(band)))*smoothstep(.16,.88,curl+.31*tendril);
  float air=.12*fall+.46*vapor+.196*smoothstep(.07,.41,fall)+.219*veil;
  air*=smoothstep(-.49,-.092,r.y);
  face=mix(face,mix(haze,vec3(.99,.96,.879),.55),min(.93,air));
  face=mix(vec3(.096,.178,.166),face,smoothstep(-.48,-.14,r.y));
  vec3 dusk=face*vec3(.18,.262,.428)+vec3(.004,.011,.029)*sun;
  return mix(face,dusk,night);
}
vec3 heavens(vec3 r,float d,float gold){
  float h=max(0.,r.y);
  vec2 p=r.xz/(.14+h)*vec2(2.8,4.7)+vec2(t*.004,3.28);
  mat2 rot=mat2(.8,.6,-.6,.8);
  float low=noise2(p);
  p=rot*p*2.13+low*.58;
  float bulk=low*.48+noise2(p)*.27;
  p=rot*p*2.08;
  float tuft=noise2(p);
  float cloud=bulk+.132*tuft+.076*noise2(rot*p*2.16)+.042*noise2(4.39*p);
  float veil=smoothstep(.34,.735,cloud)*(.78-.4*h);
  vec3 sky=mix(vec3(1.,.823,.625),vec3(.202,.46,.595),smoothstep(.13,.66,h));
  sky=mix(sky,vec3(.093,.279,.414),smoothstep(.59,.994,h));
  vec3 vapor=mix(vec3(.995,.935,.841),vec3(.6,.693,.731),smoothstep(.43,.9,cloud+.185*h));
  sky=mix(sky,vapor,veil);
  sky+=vec3(.48,.226,.063)*gold+vec3(1.,.749,.356)*exp(-d*15.);
  vec3 dusk=mix(vec3(.28,.371,.52),vec3(.019,.049,.127),smoothstep(.01,.64,h));
  dusk=mix(dusk,vec3(.014,.023,.066),smoothstep(.67,1.,h));
  dusk+=vec3(.37,.48,.56)*exp(-d*7.7)+vec3(.154,.231,.308)*veil;
  vec2 star=r.xz/(h+.15)*129.;
  float point=1.-smoothstep(.022,.204,length(fract(star)-.5));
  dusk+=point*smoothstep(.979,1.,hash(floor(star)))*(1.-veil)*.94;
  vec3 c=mix(sky,dusk,night);
  float disk=1.-smoothstep(.021,.024,d);
  c=mix(c,mix(vec3(1.,.997,.893),vec3(.95,.977,1.),night),disk);
  return c;
}
void main(){
  if(season==5){frag=vec4(0.,0.,0.,1.);return;}
  vec3 r=normalize(ray);
  vec2 dir=r.xz/max(.00001,length(r.xz));
  float d=distance(r,normalize(vec3(.249,.556,-.94)));
  float sun=max(0.,dot(dir,vec2(.256,-.967)));
  float gold=exp(-d*3.93);
  vec3 c;
  // Front-to-back visibility shades only the first piece of terrain.
  if(r.y<-.48)c=mix(vec3(.096,.178,.166),vec3(.017,.047,.071),night);
  else {
    float sky=1.;
    if(r.y<.92){
      float u=fract(.5+atan(dir.x,-dir.y)*.159154943);
      float cut=smoothstep(.766,1.,sun);
      for(int j=0;j<4;j++){
        float i=float(j);
        if(r.y>.395+.119*i+(j>1?.192:0.))continue;
        float crest=skyline(u,i,cut);
        if(r.y<crest){
          c=rangeColor(i,crest,r,u,sun,gold);
          sky=0.;
          break;
        }
      }
    }
    if(sky>.5)c=heavens(r,d,gold);
  }
  if(season==2||season==4){
    vec3 mist=mix(vec3(.73,.82,.85),vec3(.103,.157,.231),night);
    c=min(c,vec3(1.));
    c=mix(c,mist,(season==2?.55:.34)*smoothstep(-.28,.43,r.y));
    c*=mix(vec3(.73,.87,.91),vec3(.9,.96,1.03),float(season==4));
    c+=vec3(.27,.191,.093)*(1.-smoothstep(.022,.032,d))*(1.-night);
  }
  frag=vec4(c,1.);
}
`;

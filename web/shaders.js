import { mainHeadPose } from './buddha.js';
import { patina } from './surfaces.js';

// Match the orbital reflection mask to the casting in every hall view.
const head = mainHeadPose;
const axis = [Math.cos(head.tilt), Math.sin(head.tilt)].map((v) => v.toFixed(6)).join(',');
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
out float transmission;
out vec2 st;
flat out int tag;
void main(){
 pos=a;norm=n;base=color;st=uv;tag=int(kind+.1);transmission=1.-fract(kind)*1.6;
 if(tag==10){
   float tick=t*.48+a.y*.3;pos.x+=1.45*sin(tick)*sign(a.x);
   pos.z+=.22*cos(tick)+.05*sin(3.0*t+a.x*12.0);
 }
 if(tag==6||tag==25){pos.x+=.065*cos(t*1.15+a.y+.5*a.z)*uv.y;}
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
`;
export { skyfrag } from './sky.js';
export const frag =
  noise +
  `
in vec3 pos,norm,base;
in float transmission;
uniform sampler2D floorMap,reliefMap,goldLeaf;
in vec2 st;
flat in int tag;
uniform vec3 eye;
uniform float t,night,px,waterline;
uniform vec4 offered;
uniform sampler2D decal;
uniform sampler2D shadowtex;
uniform sampler2D mirror;
uniform vec2 res;
uniform mat4 light;
uniform int painted,flip,season;
out vec4 frag;
float sat(float x){return clamp(x,0.,1.);}
${patina}
// Main altar. Keep the age of the leaf fixed to the casting. Two oblique,
// independent mappings prevent a sheet joint continuing across the nose
// and ear, with mipmaps taking over before fine tooling starts to sparkle.
vec3 bronzeLeaf(vec3 b, vec3 N, vec3 V, float distanceToEye){
 float skin=1.-step(2.5,st.x);
 float enamel=1.-step(.45,abs(st.x-5.));
 float trim=step(5.5,st.x);
 float detail=1.-smoothstep(6.,17.,distanceToEye);
 float occ=sat(transmission);
 // The inlaid mark sits closer than the surface spacing of the torso.
 // Filter out interpolation streaks cast by its thin bevel on the chest.
 vec2 sternum=pos.xy-vec2(0.,5.266);
 if(skin>.5 && pos.z> -9.28) {
    float clear=1.-smoothstep(.15,.26,length(sternum));
    occ=mix(occ,max(occ,.91),clear);
 }
 // The second UV component holds the fixed, model-space wear field.
 float wear=clamp(st.y,0.,1.);
 vec3 localP=(pos-vec3(0.,1.59,-9.5))/1.085;
 vec2 orbit=vec2(abs(localP.x)-${(head.width * 0.237).toFixed(6)},
   dot(localP.yz-vec2(${head.pivotY},${head.pivotZ}),vec2(${axis}))-${(head.height * 0.388).toFixed(6)});
 orbit/=vec2(.204,.154);
 float socket=skin*exp(-dot(orbit,orbit))*smoothstep(.23,.53,localP.z);
 float body=sat((b.r-.01)*1.11);
 float recess=sat(.56*(1.-body)+.61*(1.-occ));
 vec2 uv=pos.xy*vec2(1.51,1.69)+pos.z*vec2(.76,-.39);
 vec4 leaf=texture(goldLeaf,uv);
 vec4 fine=texture(goldLeaf,vec2(-pos.y,pos.x)*3.18+pos.z*vec2(1.53,-2.29));
 vec4 bloom=texture(reliefMap,pos.xy*vec2(.71,.61)+pos.z*vec2(.19,.48));
 float age=detail*(.63*(bloom.r-.48)+.37*(bloom.g-.49));
 float tooth=detail*(.63*(leaf.b-.514)+.37*(fine.b-.514));
 float lap=leaf.a*(.087+.18*recess)*(1.-.64*skin)*detail;
 float bare = smoothstep(.46,.76,wear+.52*age+.64*tooth+.19*leaf.a*detail);
 float pits = smoothstep(.155,.298, tooth+.31*age)*(.12+.88*wear);
 float loss=sat(.38*wear+.67*bare+.87*pits);
 float muted=sat(.12+.47*recess-.06*trim+.37*age-.18*tooth+.35*loss);
 float broad=sat(.19+.28*skin+.35*muted+.22*socket+.17*loss-.09*trim-.84*tooth+.31*age);
 vec2 slope=leaf.rg-.502+.59*(vec2(fine.g,-fine.r)-vec2(.502,-.502));
 vec3 M=normalize(N+vec3(slope,dot(slope,vec2(.47,-.32)))*(.146-.074*skin)*detail);
 vec3 H=reflect(-V,M);
 float up=sat(.47+.53*M.y);
 float edge=1.-sat(dot(M,V));edge*=edge;
 float key=sat(dot(M,normalize(vec3(-.57,.69,.84)))*.76+.24);
 float forward=sat(M.z);
 float day=1.-night*.76;
 // The flame screen keeps its mineral red, verdigris and chased borders.
 if(enamel>.5){
   vec3 lacquered=b*(.23+.21*forward+.211*key);
   float glint=pow(sat(dot(H,normalize(vec3(-.61,.25,.77)))),16.);
   lacquered+=vec3(.56,.38,.13)*(.12*glint+.08*edge)*sat(1.6*b.r);
   // A polished red jewel has a sharper return than the ground of the halo.
   if(pos.y>6.48 && pos.z> -9.25 && abs(pos.x)<.2 && b.g<.12*b.r){
      float spec=pow(sat(dot(H,normalize(vec3(-.49,.41,.72)))),50.);
      lacquered+=vec3(.76,.51,.28)*spec+vec3(.09,.011,.003)*key*key;
   }
   return lacquered*(.48+.52*day)*(.41+.59*occ)*(1.-.41*age+.28*tooth);
 }
 // Cool black lacquer picks up a subdued blue edge. This same material
 // carries the warm inlaid details at the eyes, nostrils and lips.
 if(abs(st.x-3.)<.5){
   float sky=pow(sat(dot(H,normalize(vec3(-.57,.45,.82)))),11.);
   float fill=sat(.63*key+.24*up+.13*forward);
   vec3 lacquer=b*vec3(.73,.62,.59)*(.16+.69*fill);
   lacquer+=vec3(.049,.053,.065)*(.142*edge+.044*up+.68*sky+.19*fill*fill);
   return lacquer*(.45+.55*day)*(.27+.73*occ);
 }
 // Light inside the nave comes from the three open bays and the much
 // brighter side openings, with very little return from the dark beams.
 // Use the reflected ray for the openings so that highlights travel with
 // the eye. The irregular leaf softens edges on the exposed skin.
 vec3 paired=vec3(abs(H.x),H.yz);
 float blur=.036+.16*broad;
 float aperture=smoothstep(.23,.86,H.z);
 float door=(1.-smoothstep(.03,.11+blur,abs(H.x+.079)))
           *(1.-smoothstep(.085,.21+blur,abs(H.y+.225)))*aperture;
 float panel=(1.-smoothstep(.036,.17+blur,abs(paired.x-.42)))
            *(1.-smoothstep(.038,.185+blur,abs(H.y+.17)))*aperture;
 float mullion=(1.-.72*broad)*.22*cos(32.*H.x+1.7*H.z)*cos(17.*H.y);
 float window=pow(sat(dot(H,normalize(vec3(-.68,.34,.65)))),mix(54.,14.,broad));
 float upper=pow(sat(dot(H,normalize(vec3(.59,.37,.46)))),mix(62.,20.,broad));
 float glimmer=pow(sat(dot(H,normalize(vec3(-.62,.13,.82)))),mix(172.,57.,broad));
 float lift=pow(sat(dot(paired,normalize(vec3(.74,-.093,-.69)))),mix(29.,11.,broad));
 float light=(.97*door+1.24*panel*(.91+mullion)+.74*window+.71*upper+1.69*glimmer)*day;
 light+=lift*(.28+1.62*day)+.236*edge;
 // Clerestory and the lateral white walls facing the golden robe.
 float side=pow(sat(dot(paired,normalize(vec3(.93,-.035,.075)))),mix(25.,9.,broad));
 float shade=.85-.28*H.x;
 light+=side*(.15+.91*day)*shade+.136*glimmer;
 float sill=exp(-22.*abs(H.y-.121))*(1.-smoothstep(.06,.63,abs(H.z+.28)));
 light+=sill*(1.19*day+.15)*shade;
 float vault=pow(sat(dot(H,normalize(vec3(-.39,.63,.89)))),10.);
 light+=vault*.17*(.44+.56*day);
 // A low bank of lamps and the two lotus offerings. Their reflections
 // move with the eye, and a lit lamp contributes even in the night view.
 float gleam=exp(-14.*abs(H.y+.49))*aperture*(.54+.46*sin(17.*H.x));
 vec3 left=normalize(vec3(-.65,3.03,-5.76)-pos);
 vec3 right=normalize(vec3(.65,3.03,-5.76)-pos);
 float offering=mod(floor(offered.y+.1),2.)*pow(sat(dot(H,left)),68.);
 offering+=step(1.5,offered.y)*pow(sat(dot(H,right)),68.);
 float fire=1.+.033*sin(t*3.85+pos.x);
 float lamps=(.55*gleam+.063*sat(-M.y)+.25*offering)*fire*(.96+.75*night);
 float reflection=pow(sat(dot(H,normalize(vec3(-.35,.24,.81)))),22.);
 lamps+=night*(.56*reflection+.21*glimmer+.36*upper+.14*edge)*fire;
 // A dark, red sizing shows through in folds under the gilding.
 float diffuse=(.014+.012*up+.054*key+.019*forward)*(.31+.69*day);
 diffuse+=(.086+.049*night)*sat(dot(M,normalize(vec3(-.21,-.37,.89))));
 diffuse+=skin*(.029+.069*forward+.079*key+.054*up)*(.39+.61*day);
 vec3 substrate=mix(vec3(1.,.414,.068),vec3(.681,.135,.024),muted);
 vec3 tint=mix(vec3(1.,.475,.065),vec3(1.,.786,.237),sat(.39*light));
 // Warm bounce off the polished laps breaks up the horizontal sill.
 float low=pow(sat(dot(H,normalize(vec3(.11,-.57,.84)))),24.);
 lamps+=low*(.28+.17*night);
 // Each pane glints separately on the image's temples and eyelids.
 float shard=exp(-26.*abs(H.x+.48))*exp(-11.*abs(H.y-.36))*aperture;
 float bay=pow(sat(dot(H,normalize(vec3(.32,.09,.94)))),92.);
 light+=(1.29*shard+.96*bay)*day;
 // Dark timberwork screens the courtyard from the upward-facing chest.
 float shelter=smoothstep(.16,.72,H.y)*(1.-smoothstep(5.37,6.03,pos.y));
 light*=1.-.79*shelter;
 diffuse*=1.-.4*shelter;
 // Near the cheeks the open side aisle casts a long reflection.
 float aisle=pow(sat(dot(H,normalize(vec3(-.86,-.16,.57)))),15.);
 light+=skin*day*(1.52*aisle+.37*low+.19*bay);
 // Keep the folded upper lid readable when a window catches the eye.
 // Broad light across the planes of the face. Keep the frontal panes out
 // of the eye sockets, and let the stronger side opening sculpt the brows.
 float countenance=skin*smoothstep(5.54,5.98,pos.y)*(1.-smoothstep(.51,.82,abs(pos.x)));
 float sideKey=sat(dot(M,normalize(vec3(-.72,.57,.57))));
 float frontal=smoothstep(.35,.86,H.z);
 light*=1.-.18*skin;
 light*=1.-countenance*(.19+.34*frontal);
 diffuse+=countenance*(.22*sideKey+.033)*(.44+.56*day);
 light+=countenance*(.29*window+.18*aisle)*day;
 light*=1.-.78*socket;
 lamps*=1.-.58*socket;
 lamps*=1.-countenance*.42;
 diffuse+=.061*socket*(.4+.6*day);
 light*=1.-.48*loss;
 light/=1.+.108*light;
 float metal=(.099+.901*body);
 tint=mix(tint,vec3(.53,.19,.052),loss);
 substrate=mix(substrate,vec3(.47,.162,.067),loss);
 vec3 finish=substrate*diffuse*metal;
 finish+=tint*light*sqrt(metal)*(1.25-.45*broad)*(1.-.36*muted);
 finish+=vec3(1.,.414,.074)*lamps*sqrt(metal);
 finish*=mix(vec3(.14,.054,.013),vec3(1.),occ*sqrt(occ));
 finish*=1.+(.82-.36*skin)*tooth-(.30-.085*skin)*age-lap;
 finish*=1.-.35*bare-.56*pits;
 finish+=vec3(.023,.009,.003)*skin*(.54+.46*day)*(.18+.82*occ);
 // A touch of vermilion remains under the gilding of the lips.
 float pigment=skin*(1.-smoothstep(.155,.424,b.g/max(.005,b.r)));
 finish*=mix(vec3(1.),vec3(.78,.255,.18),pigment);
 finish*=mix(vec3(1.),vec3(1.08,.963,.81),countenance);
 return finish*(.98+.074*skin);
}

float visibility(vec3 p,vec3 n){
 vec3 a=(light*vec4(p+n*.023,1.)).xyz*.5+.5;
 if(max(abs(a.x-.5),abs(a.y-.5))>.497)return 1.;
 // Weight the four depth comparisons about texel centres. This keeps the
 // silhouette of a sunlit branch smooth without filtering the depth itself.
 vec2 uv=a.xy/px-.5;
 ivec2 k=ivec2(floor(uv));
 vec2 f=fract(uv);
 vec4 depth=vec4(texelFetch(shadowtex,k,0).r,
                 texelFetch(shadowtex,k+ivec2(1,0),0).r,
                 texelFetch(shadowtex,k+ivec2(0,1),0).r,
                 texelFetch(shadowtex,k+ivec2(1,1),0).r);
 vec4 lit=step(a.z-.00056,depth);
 return mix(mix(lit.x,lit.y,f.x),mix(lit.z,lit.w,f.x),f.y);
}
// Intersecting ripples refract the shallow gravel and bend the reflected
// roof line. The stream runs along Z, the sheltered pond moves more slowly.
vec4 water(vec3 V,float r,float vis){
 bool brook=tag==28;
 vec2 p=pos.xz;
 float sunlight=(1.-night)*(season==2?.38:1.);
 float fade=1.-smoothstep(5.,22.,r);
 float bank=brook?3.75-abs(p.x-16.):min(6.-abs(p.y-14.),min(abs(p.x)-2.26,13.-abs(p.x)));
 float depth=smoothstep(-.05,1.36,bank);
 float speed=brook?.38+.18*depth:.079;
 vec2 current=p-vec2(.03,speed)*t;
 // Domain distortion keeps interference patterns from becoming a grid.
 vec2 swell=texture(reliefMap,current*vec2(.19,.13)).rg-.5;
 vec2 fine=texture(reliefMap,p.yx*vec2(.51,.27)+.062*swell-vec2(speed*.27,-.03)*t).gr-.5;
 vec2 q=current+.086*swell;
 vec2 gradient=vec2(.57,.91)*cos(dot(q,vec2(6.83,10.27))+t*.82);
 gradient+=vec2(-.48,.8)*cos(dot(q,vec2(-11.3,17.4))-t*1.25);
 gradient+=vec2(.57,.32)*cos(dot(q,vec2(31.,17.))+t*1.23)*fade;
 gradient+=swell*4.14+fine*4.8*fade;
 if(!brook && abs(p.x)<6.8){
   // The same path as tag 10. Ripples move out from each passing koi.
   float row=clamp(floor((p.y-9.9)/1.89+.5),0.,4.);
   float phase=t*.48-.48*.3;
   vec2 delta=vec2(abs(p.x)-4.12-1.45*sin(phase),p.y-9.9-row*1.89-.22*cos(phase));
   float d=length(delta);
   gradient+=delta/max(d,.01)*sin(36.*d-7.*t)*smoothstep(.03,.19,d)*(1.-smoothstep(.23,.69,d))*1.52;
 }
 vec3 n=normalize(vec3(gradient.x*(brook?.069:.041),1.,gradient.y*(brook?.074:.043)));
 vec3 reflected=reflect(-V,n);
 float fres=pow(1.-sat(dot(n,V)),3.);
 vec2 uv=gl_FragCoord.xy/res;
 float edge=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
 vec2 rip=gradient*vec2(.0044,.0076)*(.45+.55*fade)*smoothstep(0.,.044,edge);
 vec3 refl=texture(mirror,clamp(uv+rip,.001,.999)).rgb;
 vec3 sky=mix(vec3(.50,.64,.68),vec3(.06,.095,.159),night);
 if((brook && waterline<0.)||(!brook && abs(waterline+.34)>.01))refl=sky;
 vec3 waterColor=mix(vec3(.186,.31,.249),vec3(.074,.291,.255),depth);
 if(brook){
   vec2 uvBed=p*.69+gradient*.011;
   vec3 gravel=texture(reliefMap,uvBed).rgb;
   float glint=1.-smoothstep(.0,.12,abs(.52-gravel.g-.153*fine.x));
   waterColor=mix(vec3(.112,.157,.127),vec3(.308,.386,.296),gravel.r+.49*gravel.g-.2);
   waterColor+=vec3(.17,.16,.124)*(.85*gravel.b-.36+glint*.45)*vis;
   waterColor=mix(waterColor,vec3(.047,.22,.184),.44*depth);
 }
 waterColor*=mix(vec3(.34,.46,.63),vec3(1.),1.-night);
 waterColor*=.66+.46*vis+.25*swell.x;
 vec3 c=mix(waterColor,refl,(brook?.26:.35)+.52*fres);
 c+=sky*smoothstep(.23,.57,reflected.y-V.y+.92*fine.y)*(.17+.19*vis);
 float shimmer=pow(sat(dot(reflected,normalize(vec3(.249,.556,-.94)))),115.);
 c+=vec3(1.,.87,.58)*shimmer*vis*(.22+.64*sunlight);
 if(brook){
   float riffle=smoothstep(.136,.49,.62*swell.x+.73*fine.x+.32*fine.y);
   float foam=riffle*smoothstep(.03,.47,length(gradient)*.16);
   c+=vec3(.68,.81,.76)*foam*(.28+.58*vis)*(.48+.52*sunlight);
 }
 return vec4(c,brook?1.:.59+.31*(1.-sat(V.y)));
}
// Closest approach of a view ray and the axis of a sunlit opening in
// the trees. Clip to the first opaque surface, then soften both ends
// of the shaft. The same sun direction drives the courtyard shadows.
float canopy(vec3 offset,vec3 ray,float distanceToSurface,vec3 sun,float radius){
 vec3 side=cross(ray,sun);
 float separation=max(.0001,dot(side,side));
 float along=dot(cross(sun,offset),side)/separation;
 vec3 at=offset+along*ray;
 float high=dot(at,sun);
 float edge=dot(at,side)*inversesqrt(separation)/radius;
 float volume=smoothstep(-.95,1.45,high)*(1.-smoothstep(6.4,10.,high));
 volume*=smoothstep(-.82,.94,distanceToSurface-along)*smoothstep(.24,2.6,along);
 // Soft scatter and two narrower gaps between the leaves.
 float core=exp(-edge*edge*.91);
 float rim=abs(abs(edge)-1.44);
 float split=exp(-rim*rim*23.);
 return (core*.78+.32*split)*volume;
}
float grove(vec3 ray,float distanceToSurface,vec3 sun){
 // Fade the local contribution well before moving indoors.
 vec3 base=vec3(0.);
 float nearGate=1.-smoothstep(3.2,8.3,abs(eye.z-70.));
 float nearPond=1.-smoothstep(9.4,13.8,abs(eye.z-14.));
 float nearStair=1.-smoothstep(5.,7.8,abs(eye.z+54.));
 if(nearGate>0.){
   base=vec3(13.82,0.,68.78);
   nearGate*=smoothstep(8.,13.,eye.x);
 }else if(nearPond>0.)base=vec3(3.54,-.34,10.24);
 else if(nearStair>0.)base=vec3(1.93,4.59,-57.46);
 else return 0.;
 vec3 off=eye-base;
 float h=canopy(off,ray,distanceToSurface,sun,.52);
 vec3 neighbor=nearStair>0.?vec3(7.9,.39,-1.78):vec3(1.71,0.,.46);
 h+=canopy(off+neighbor,ray,distanceToSurface,sun,nearStair>0.?.43:.22)*.69;
 h+=canopy(off-vec3(1.82,0.,-.57),ray,distanceToSurface,sun,.73)*.51;
 float zone=max(nearPond,max(nearGate,nearStair));
 return h*zone*smoothstep(1.1,4.,distanceToSurface)*(1.-smoothstep(9.,14.,eye.y));
}
void main(){
 if(flip==1&&(tag==28||pos.y<waterline+.002))discard;
 vec3 b=base;
 if(painted==1){
   vec4 sm=texture(decal,vec2(st.x,1.-st.y));
   if(sm.a<.355)discard;
   b*=sm.rgb*sm.rgb;
 }
 // Offline mask pass. Red identifies deciduous crowns, green the
 // upward-facing tiles, blue the paved area exposed to rain and snow.
 if(season==5){
   float crown=tag==25||tag==26?1.:0.;
   vec3 up=dot(norm,norm)<.001?normalize(cross(dFdx(pos),dFdy(pos))):norm;
   float roof=tag==9?smoothstep(.21,.86,abs(up.y)):0.;
   float road=(tag==11||tag==2)&&pos.z>1.?smoothstep(.72,.98,abs(up.y)):0.;
   frag=vec4(crown,roof,road,1.);return;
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
 if(tag==7||tag==28){
   frag=water(V,r,vis);return;
 }
 vec2 p=pos.xz+vec2(.161,1.457)*pos.y;
 float grit=hash(floor(p*110.));
 // Bind the grain to the dominant surface axis. Use filtered noise to
 // keep a chisel mark or a streak in the plaster stationary during a walk.
 vec2 plane=abs(N.y)>.72?pos.xz:(abs(N.x)>.72?pos.zy:pos.xy);
 float floorOcc=texture(floorMap,(pos.xz+vec2(25.6,76.8))/vec2(51.2,153.6)).r;
 float bank=pos.z< -52.?5.4:pos.z< -34.?2.4:pos.z< -16.?1.2:0.;
 float above=pos.y-bank;
 float wet=0.,lap=1.,fibre=0.;
 bool wing=(pos.z>30.||pos.z< -15.);
 bool woodDeck=tag==1&&N.y>.92&&(wing?abs(above-.18)<.014:abs(pos.y-1.58)<.015);
 bool marble=tag==2||tag==11||tag==24;
 bool front=pos.x>11.99&&pos.x<20.01&&abs(pos.z-70.)<1.97;
 bool path=tag==11&&N.y>.85;
 bool paving=(path||tag==2&&N.y>.76&&(front||abs(pos.x)<2.12&&abs(pos.z-14.)<6.04));
 bool plaster=tag==27||(tag==2&&b.r>b.b*1.8&&abs(N.y)<.1);
 if(plaster){
   b=limewash(b,plane,above);
 }
 if(marble&&!plaster){
   vec4 slab=texture(reliefMap,plane*.201);
   vec4 flake=texture(reliefMap,plane*.833+slab.rg*.029);
   vec4 sand=texture(reliefMap,plane*2.281);
   b=quarry(b,slab,flake,sand,wet);
   // Riser, lip and tread meet at the same joints. Each of the three
   // mountainside flights and the main stair uses a 15 cm rise.
   bool stair=(tag==2&&abs(pos.x)<3.82&&pos.z>.54&&pos.z<3.92&&pos.y<1.51)
      || (abs(pos.x)<3.72&&((pos.z< -14.97&&pos.z> -18.59)
       ||(pos.z< -32.47&&pos.z> -35.69)||(pos.z< -51.97&&pos.z> -59.49)));
   if(stair){
     float row=floor((pos.y-.007)/.15);
     float x=pos.x*.663+hash(vec2(row,1.));
     float breakage=.015*(flake.g-.5)+.012*(sand.b-.5);
     float joint=abs(fract(x+.5)-.5)+breakage;
     float height=fract((pos.y+.007)/.15);
     float track=1.-smoothstep(.49,2.96,abs(pos.x)+.47*(slab.g-.5));
     float wall=1.-smoothstep(.18,.88,N.y);
     float gap=1.-smoothstep(.0,.012,joint);
     float lower=(1.-smoothstep(.13,.47,height+breakage*9.))*wall;
     b*=.62+.315*hash(vec2(floor(x),row))+.22*track;
     b*=1.-.64*gap-.32*lower;
     b*=1.+.19*wall*smoothstep(.89,1.,height);
     b=moss(b,(1.-track)*.76+gap*.21+lower*.3,slab,flake,sand);
     lap=1.-gap;
   }else if(paving){
     vec2 u=pos.xz*vec2(.855,1.768);
     if(front)u=pos.zx*vec2(.767,3.)+vec2(.31,0.);
     else if(tag==2)u=pos.xz*vec2(1./1.44,2.)+vec2(.5,0.);
     vec2 deriv=max(fwidth(u),vec2(.0005));
     if(tag==11)u.x+=.43*floor(u.y)+.16*hash(vec2(floor(u.y),1.));
     // Softened arrises and a shallow water line along each rail.
     vec2 err=abs(fract(u+.021*(slab.gr-.5))-.5);
     float blend=1.-smoothstep(.079,.27,max(deriv.x,deriv.y));
     float chip=.037*(flake.b-.5)+.029*max(0.,slab.g-.38)+.033*(sand.g-.5);
     vec2 edges=vec2(.5)-err-vec2(.32,.61)*chip;
     float seam=min(edges.x*1.73,edges.y);
     float dirt=(1.-smoothstep(-.004,.027,seam))*blend;
     float lip=(1.-smoothstep(0.,.017,abs(seam-.029)))*blend;
     float tone=hash(floor(u));
     float border=tag==2?smoothstep(1.,1.85,front?abs(pos.z-70.):abs(pos.x)):0.;
     b*=.60+.436*tone+.073*slab.r;
     if(front)b*=.691;
     b*=1.-.764*dirt+lip*.241-.18*border;
     lap=1.-dirt;
     float damp=sat(1.-floorOcc+.26*dirt+.84*border);
     b=moss(b,damp,slab,flake,sand);
   }else{
     float age=1.-smoothstep(.14,1.53,above+.36*(slab.g-.5));
     b*=1.-.275*age;
     b=moss(b,age*.79,slab,flake,sand);
     if(tag==11&&abs(N.y)<.25){
       vec2 mortar=plane*vec2(1.46,4.51);
       mortar.x+=floor(mortar.y)*.51;
       b*=.81+.26*hash(floor(mortar))-.28*smoothstep(.455,.499,max(abs(fract(mortar.x)-.5),abs(fract(mortar.y)-.5)));
     }
   }
 }
 if(tag==9){
   // Soot in the channels and silvered ridges. The short gate roof
   // has fewer courses than the main nave. Filter both axes at distance.
   bool eastern=pos.z>63.&&abs(pos.x-10.)<2.42;
   float u=eastern?st.x*.56:st.x;
   float v=st.y*(eastern?12.:32.);
   float fade=1.-smoothstep(.08,.61,max(fwidth(u),fwidth(v)));
   float flute=.5+.5*cos(u*6.28318);
   float groove=1.-smoothstep(.01,.35,flute);
   float lip=1.-smoothstep(.01,.19,fract(v));
   vec4 clay=texture(reliefMap,plane*.342);
   float kiln=hash(vec2(floor(u+.5),floor(v)));
   float patina=smoothstep(.55,.73,.43*clay.r+.31*clay.g+.26*clay.b);
   b=mix(b,vec3(dot(b,vec3(.32,.57,.11))),.65);
   b*=vec3(.717,.779,.818)*(.56+.483*clay.g+.36*clay.b);
   b*=1.+fade*(.39*flute*flute-.39*groove-.48*lip+.46*(kiln-.5));
   b=mix(b,vec3(.069,.084,.041),patina*.78);
 }
 if(season>1 && (tag==25||tag==26)){
   float canopy=noise2(pos.xz*1.5+pos.y*.7);
   float light=.25+dot(b,vec3(.77,.15,.08));
   if(season==2)b=light*mix(vec3(.049,.15,.052),vec3(.32,.49,.108),canopy);
   if(season==3)b=light*mix(vec3(.42,.015,.009),vec3(1.39,.49,.021),canopy*canopy);
   if(season==4)b=light*mix(vec3(.28,.382,.442),vec3(.966,1.02,1.06),canopy);
 }
 vec3 ambient=mix(vec3(.172,.137,.129),vec3(.38,.466,.587),h);
 vec3 sun=vec3(1.28,1.031,.723);
 ambient=mix(ambient,vec3(.034,.059,.112)*(.59+.86*h),night);
 sun=mix(sun,vec3(.102,.183,.32),night);
 if(tag==6||tag==25){
    b=mix(b,vec3(.99,.82,.68),.033*smoothstep(.24,.56,b.r));
    direct=.48+.46*abs(dot(L,N));ambient+=vec3(.27,.199,.203)*(1.-night*.82);
    vis=.29+.71*vis;
 }
 float inside=(1.-smoothstep(8.,11.,abs(pos.x)))*(1.-smoothstep(-5.,-1.2,pos.z))*step(-14.,pos.z)*step(pos.y,8.5);
 vec2 qCourt=vec2(abs(pos.x),min(min(abs(pos.z-56.),abs(pos.z-38.)),min(min(abs(pos.z+26.),abs(pos.z+44.)),abs(pos.z+66.))));
 float hallDist=min(max(qCourt.x-5.85,qCourt.y-4.8),max(abs(pos.x+15.)-5.85,abs(pos.z+41.)-4.8));
 float localY=pos.y-(pos.z < -52.?5.4:pos.z < -34.?2.4:pos.z < -16.?1.2:0.);
 float shelter=(1.-smoothstep(-.4,.83,hallDist))*(1.-smoothstep(5.16,5.98,localY));
 if(season==2||season==4){
   float cover=(1.-inside)*(season==2?.58:.27);
   sun*=1.-cover;
   ambient+=vec3(.062,.107,.16)*cover*(1.-night*.82);
 }
 vec3 lightcol=ambient+sun*direct*vis;
 lightcol=mix(lightcol,lightcol*vec3(.69,.565,.44)+vec3(.276,.102,.044)*(.3+.7*sat(N.z)),inside);
 if(shelter>0.){
   // Warm bounce from the low votives and cool light from both sets
   // of doors. The screen, columns and the centre aisle shade each other.
   float cx=pos.x+(pos.x< -7.5&&abs(pos.z+41.)<6.?15.:0.);
   float centre=pos.z>47.?56.:pos.z>29.?38.:pos.z> -34.?-26.:pos.z> -54.?(pos.x< -7.5?-41.:-44.):-66.;
   float depth=pos.z-centre;
   vec3 local=vec3(cx,localY,depth);
   float openDoor=smoothstep(.5,5.4,abs(depth))*(1.-smoothstep(3.9,6.5,abs(cx)));
   float highBeam=smoothstep(3.42,5.43,localY);
   vec3 key=normalize(vec3(-.63,.72,.924));
   float wrapped=sat(.11+.89*dot(N,key));
   float gate=sat(.13+.87*dot(N,normalize(vec3(-.17*cx,.42,.83))));
   float rear=sat(dot(N,normalize(vec3(-.20*cx,.57,-1.))));
   float lanterns=0.;
   for(int i=0;i<2;i++){
     vec3 delta=vec3(i==0?-3.6:3.6,3.72,1.2)-local;
     lanterns+=(.31+.69*sat(dot(N,normalize(delta))))/(.83+.43*dot(delta,delta));
   }
   float daylight=1.-.899*night;
   vec3 sky=vec3(.285,.34,.426)*(.25+h*.72)*daylight;
   sky+=vec3(.551,.592,.643)*daylight*(gate*.4+rear*.35+openDoor*.68);
   vec3 woodBounce=vec3(.158,.074,.031)*(.58+.57*(1.-h));
   vec3 fill=wrapped*vec3(.827,.64,.372)*(.87-.58*night)+woodBounce;
   fill+=vec3(1.,.426,.084)*(lanterns*(1.23+1.57*night)+.041);
   vec3 interior=(fill+sky)*(.59+.4*openDoor+.12*sat(N.z))*(1.-.52*highBeam);
   if(tag==3)interior+=vec3(.19,.121,.053)*(.42+.58*gate);
   lightcol=mix(lightcol,interior,shelter*.978);
 }
 if(pos.x>8.4&&pos.x<12.5&&abs(pos.z-70.)<6.6)lightcol+=vec3(.58,.29,.11)*(.45+.72*night);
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
 if(tag==1||tag==16){
   vec2 v=plane;
   if(abs(N.y)<.65&&(abs(N.x)+abs(N.z)>1.04||b.r>3.2*b.g))v=v.yx;
   b=hardwood(b,v,above,fibre);
   if(woodDeck){
     vec2 tile=pos.xz*vec2(.39,3.55);
     tile.x+=.317*floor(tile.y);
     vec2 borders=abs(fract(tile)-.5);
     float line=max(smoothstep(.492,.5,borders.x),smoothstep(.454,.498,borders.y));
     b*=.76+.26*hash(floor(tile));
     b*=1.-.68*line;
     lap=1.-.86*line;
   }
 }
 if(tag==15){
   b*=.85+.10*sin(pos.y*870.)+.10*sin(pos.z*416.+pos.x*571.)+.06*grit;
   float radius=length(vec2(pos.x,pos.z+5.69));
   if(pos.y>2.51)b*=.55+.45*smoothstep(.14,.36,radius);
 }
 // Soil and soot build up under the caps and between carved courses.
 if(tag==1 || tag==23){
   float y=pos.y;
   float below=exp(-3.8*abs(y-7.36))+.72*exp(-3.2*abs(y-11.11));
   float azimuth=abs(N.x)+.24*abs(N.z);
   float surface=1.-.19*below-.14*azimuth;
   b*=surface*mix(vec3(.85,.84,.80),vec3(1.03,1.02,.99),grit);
   if(tag==1){
     // Lacquer wears thin along the exposed face of each round timber.
     b*=vec3(.904,.965,1.02);
     float varnish=pow(sat(dot(reflect(-V,N),normalize(vec3(.53,.26,.69)))),24.);
     lightcol+=vec3(.22,.161,.096)*varnish*vis;
   }else{
     lightcol+=vec3(.22,.174,.107)*(.37+.63*sat(N.z));
   }
 }
 if(tag==24) {
   b*=.82+.16*grit+.09*noise2(p*15.);
   lightcol+=vec3(.05,.044,.038);
 }
 if(tag==22){
   float patina=noise2(p*23.+grit*.28);
   b*=mix(vec3(.42,.63,.56),vec3(1.,.86,.65),smoothstep(.22,.7,patina));
 }
 vec3 c=b*lightcol;
 if(tag==22){
    float glint=pow(sat(dot(reflect(-V,N),L)),19.);
    float edge=pow(1.-sat(dot(V,N)),3.);
    c+=b*(.21+.31*edge)+vec3(.68,.423,.21)*glint*(.19+.81*vis);
 }
 if(tag==9){
    float u=st.x*(pos.z>63.&&abs(pos.x-10.)<2.42?.56:1.);
    float flute=.5+.5*sin(u*6.28318)*(1.-smoothstep(.21,.62,fwidth(u)));
    float sky=pow(1.-sat(dot(N,V)),2.);
    c+=mix(vec3(.067,.089,.114),vec3(.033,.063,.091),night)*sky*(.21+.79*flute*flute);
 }
 if(tag==13||tag==14||tag==3){
   bool sacred=tag==3&&pos.z< -7.3&&pos.z> -14.&&abs(pos.x)<3.92&&pos.y<8.42;
   // Fragment normals are perturbed in a fixed object-space frame. Filter
   // the crumpled foil by pixel footprint to avoid sparkle in distant rows.
   vec3 key=normalize(vec3(-.59,.82,.73));
   float grain=.012*grit+.022*noise2(p*54.);
   float rim=pow(1.-sat(dot(V,N)),3.);
   vec3 rf=reflect(-V,N);
   float sp=pow(sat(dot(N,normalize(V+key))),tag==14?78.:36.);
   float glint=pow(sat(dot(rf,normalize(vec3(.78,.18,.36)))),14.);
   float fres=.24+.76*rim;
   if(sacred && st.x>1.5){
      c=bronzeLeaf(b,N,V,r);
   }else if(tag==3 && (sacred||shelter>.1)){
      vec2 foilUV=pos.xy*vec2(2.12,2.18)+pos.z*vec2(.93,-.78);
      vec4 foil=texture(goldLeaf,foilUV);
      vec4 fleck=texture(goldLeaf,vec2(foilUV.y,-foilUV.x)*1.76);
      vec3 ratio=b/max(.0001,b.r);
      float gilt=smoothstep(.07,.31,b.r)*smoothstep(.17,.44,ratio.g)*(1.-smoothstep(.51,.81,b.b/max(.013,b.g)));
      bool polychrome=st.x>=7.99;
      float sheen=polychrome?clamp(st.x-8.,0.,1.):1.;
      float retreat=pos.z < -66.6 && abs(pos.x)<2.1?1.:0.;
      float closeness=1.-smoothstep(7.,18.,r);
      float hair=1.-smoothstep(.019,.065,b.r);
      vec2 creases=foil.rg+.51*fleck.gr-vec2(.758);
      vec3 n=normalize(N+vec3(creases, dot(creases,vec2(.47,-.38)))*(.012+.119*gilt)*closeness);
      vec3 R=reflect(-V,n);
      float lightness=sat(dot(n,key)*.76+.24),edge=pow(1.-sat(dot(n,V)),4.);
      float rough=sat(.53+.71*(foil.b-.51)+.32*(fleck.b-.51)-.24*foil.a);
      // Broad amber reflection of the courtyard, two narrower window
      // openings and the warm pool of votive lamps below the chin.
      float court=pow(sat(dot(R,normalize(vec3(-.27,.33,.99)))),10.);
      float side=pow(sat(dot(vec3(abs(R.x),R.yz),normalize(vec3(.94,.23,.42)))),14.);
      float high=pow(sat(dot(R,normalize(vec3(-.65,.58,.49)))),mix(84.,29.,rough));
      float low=pow(sat(dot(R,normalize(vec3(.14,-.76,.55)))),12.);
      float right=pow(sat(dot(R,normalize(vec3(.79,.03,.63)))),mix(94.,42.,rough));
      float stripe=exp(-9.*abs(R.y-.13))*(.35+.65*smoothstep(.16,.39,abs(R.x)));
      float day=1.-night*.73;
      float pulse=1.+.031*sin(t*3.85+pos.x);
      vec3 window=vec3(1.,.79,.48)*(.13*court+.435*side+.20*stripe+high*.91)*day;
      window+=vec3(1.,.64,.32)*(.66*right+.136*edge+.19*high);
      vec3 lamps=vec3(1.,.375,.068)*(.16*low+.12*edge+.043)*pulse*(.9+.56*night);
      // Leave red lacquer, the white porcelain and the dark curls distinct.
      float shadow=smoothstep(.07,.93,transmission);
      float weight=(polychrome?.045+.91*sheen:mix(.17,.89,gilt))*(.52+.48*sat(b.r+.22))*(1.-.86*hair);
      vec3 spec=(window+lamps)*weight*(1.28-.52*rough);
      vec3 ambientGold=vec3(.165,.084,.026)+vec3(.79,.698,.52)*(.32+.68*lightness)*(.38+.62*day);
      vec3 soft=b*mix(lightcol*1.04,ambientGold+.48*lightcol,gilt);
      soft+=b*(.15*edge+.22*low+.10*side)+vec3(.028,.032,.052)*hair*(.62+high+.59*side);
      float mottled=.64*foil.b+.36*fleck.b;
      float wear=closeness*(.24*(mottled-.51)-.084*foil.a);
      c=(soft+spec)*mix(1.,.88+wear,gilt);
      c*=mix(vec3(.30,.202,.13),vec3(1.),.36*shadow+.64*transmission);
      c*=1.-.30*retreat;
      // A cast figure sees a dark wooden ceiling, daylight from three door
      // bays and a low, warm row of votive lamps. Store incident radiance in
      // reflection space, with a broader lobe on the rubbed face and hands.
      bool bronzeHead=sheen>.43 && shelter>.15 && pos.z> -60. && b.r>.5 && ratio.g>.33 && ratio.g<.65 && ratio.b<.26;
      if(bronzeHead){
        float rubbed=.082+.016*rough;
        vec3 M=normalize(N+vec3(creases, dot(creases,vec2(.36,-.59)))*.105*closeness);
        vec3 H=reflect(-V,M);
        float skySide=abs(H.x);
        float sweep=pow(sat(dot(H,normalize(vec3(-.54,.47,.79)))),10.);
        float door=exp(-pow(abs(H.y+.135)*2.5,2.)-pow((abs(H.x+.08))*4.6,2.))*smoothstep(.35,.82,H.z);
        float lateral=pow(sat(dot(vec3(skySide,H.yz),normalize(vec3(.86,.065,.47)))),10.);
        float openBay=smoothstep(-.37-rubbed,.01+rubbed,H.y)*(1.-smoothstep(.05-rubbed,.31+rubbed,H.y));
        float pane=smoothstep(.27-rubbed,.61+rubbed,skySide)*smoothstep(-.33,.41,H.z)*openBay;
        float screen=.83+.17*cos(18.*H.x+.91*H.z)*cos(H.y*10.);
        float crown=pow(sat(dot(H,normalize(vec3(.57,.59,.26)))),19.);
        float rimlight=pow(sat(dot(vec3(skySide,H.yz),normalize(vec3(.87,.15,-.5)))),18.);
        float templeLight=exp(-12.*abs(H.y+.52))*(.5+.5*sin(15.*H.x))*smoothstep(.06,.66,H.z);
        float gloss=pow(sat(dot(H,normalize(vec3(-.62,.16,.78)))),58.);
        float reflection=(.47*door+.75*pane*screen+.6*sweep+1.23*gloss+1.05*crown+.45*lateral)*day;
        reflection+=.16*lateral+rimlight*.69+.11*edge;
        float ambient=.08+.128*lightness+.061*sat(M.z)+.048*sat(-M.x);
        float relief=pow(max(.04,transmission),1.34);
        float d=clamp(.84*pow(max(b.r,.002),.61)+.105,.08,1.15);
        vec3 baseGold=vec3(1.,.522,.154);
        vec3 giltTint=mix(vec3(1.,.558,.138),vec3(1.,.742,.33),sat(reflection*.7));
        float scatter=pow(sat(dot(M,normalize(vec3(-.24,.48,.82)))),3.);
        vec3 alloy=baseGold*ambient*(.51+.49*day)*d*d+giltTint*reflection*(1.42-.65*rough)*d;
        alloy+=vec3(1.,.44,.097)*(.37*templeLight+.14*low+.035*scatter)*pulse*(.89+.68*night);
        alloy+=vec3(.21,.087,.018)*scatter*day*.95;
        alloy*=mix(vec3(.23,.13,.058),vec3(1.),relief)*(.98+1.27*wear);
        alloy*=.68;
        alloy+=vec3(.185,.089,.023)*(.69+.29*lightness)*(.47+.53*day)*(.53+.47*relief);
        c=mix(soft*.54,alloy,polychrome?.27+.50*sheen:.77);
      }
      if(polychrome){
        // Use the same foil-loss map as the studio. The gold edge glints,
        // while lacquer, porcelain and inlaid pupils have a softer return.
        float aged=smoothstep(.47,.85,st.y+.65*max(0.,mottled-.51)+.21*foil.a)*closeness;
        c*=mix(vec3(1.),vec3(.54,.32,.22),aged*sheen);
        float bounce=.088+.125*lightness+.056*edge;
        // Pigments in the side shrines sit beneath the roof. Restrict
        // the glaze to the crests and keep the recesses in the armour dark.
        vec3 localKey=abs(pos.z-38.)<4.?normalize(vec3(-sign(pos.x)*.74,.59,.38)):key;
        float direct=sat(dot(localKey,n));
        float cover=(.74+.32*direct)*(.77+.23*shadow);
        vec3 matte=mix(c,vec3(dot(c,vec3(.3,.59,.11))),.133*(1.-sheen));
        c=matte*cover*vec3(1.055,.992,.916);
        c+=sheen*vec3(1.,.641,.32)*pow(sat(dot(R,localKey)),26.)*.36*day*shadow;
        c+=b*(1.-sheen)*bounce*(.36+.64*shadow)*(.38+.62*day);
        c+=retreat*vec3(.12,.078,.036)*smoothstep(.22,.78,b.r)*(.44+.56*lightness)*(.73+.27*day);
      }
   }else if(tag==14){
     c+=vec3(.292,.338,.39)*(sp+.36*glint)+.13*vec3(.67,.867,1.)*rim+.24*b;
   }else{
     c*=.84+grain*2.;
     c+=b*(.071+.19*inside+(.12+.27*inside)*sat(dot(N,key)));
     c+=vec3(.78,.504,.21)*sp*(.34+.26*inside)+vec3(1.,.76,.42)*glint*fres*.77;
     c+=b*.31*rim;
   }
 }
 if(tag==1||tag==2||tag==23||tag==16){
    c*=.33+.67*transmission;
 }
 if(woodDeck||paving){

   float factor=woodDeck?.913:.786;
   float fresnel=pow(1.-sat(dot(N,V)),2.35);
   vec3 ref=reflect(-V,N);
   if(woodDeck){
     // Soft patches of light on polished boards under the shoji.
     float localX=pos.x+(pos.x< -7.5&&abs(pos.z+41.)<6.?15.:0.);
     float localZ=pos.z - (pos.z>47.?56.:pos.z>29.?38.:pos.z> -34.?-26.:pos.z> -54.?(pos.x< -7.5?-41.:-44.):-66.);
     if(shelter>.5){
       float right=5.68-localX;
       float gap=abs(fract((localZ+.59*right)/2.89+.5)-.5);
       float grill=abs(fract((localZ+.59*right)*2.83)-.5);
       float sunPool=smoothstep(.02,.52,right)*(1.-smoothstep(3.35,5.3,right))*(1.-smoothstep(3.8,4.46,abs(localZ+.59*right)));
       sunPool*=smoothstep(.019,.26,gap)*(1.-.19*smoothstep(.28,.5,grill));
       sunPool*=pos.z< -34.&&pos.x> -7.5||pos.z>47.?1.:.08;
       c+=sunPool*vec3(.205,.095,.032)*lap*(1.-night);
       float altar=length(vec2(max(0.,abs(localX)-1.34),max(0.,abs(localZ-.25)-.33)));
       float leg=length(vec2(abs(localX)-1.29,abs(localZ-.25)-.24));
       if(pos.z<30.||pos.z>47.)c*=.30+.70*smoothstep(.015,.19,leg)-.182*(1.-smoothstep(.03,.57,altar));
     }
     float doors=pow(sat(dot(ref,normalize(vec3(.18,.29,-1.)))),13.);
     float sky=pow(sat(dot(vec3(abs(ref.x),ref.y,ref.z),normalize(vec3(.76,.39,-.58)))),12.);
     c+=vec3(.23,.155,.109)*(doors+.89*sky)*fresnel*lap*(.34+fibre)*(.73-.45*night);
   }
   c*=mix(1.-factor,1.,floorOcc);
 }
 // Snow clings to roof ridges. Foot traffic exposes the centre of the path.
 if((tag==9||((tag==11||tag==2)&&pos.z>1.)) && season==4){
    float cover=tag==9?smoothstep(.22,.88,N.y):smoothstep(.75,.96,N.y)*(.26+.65*smoothstep(.38,1.84,abs(pos.x)));
    float crust=.61+.32*noise2(p*2.1)+.08*grit;
    if(tag==9)crust*=.87+.12*cos(6.283185*st.x);
    vec3 frost=vec3(.76,.88,1.02)*(.19+.81*vec3(lightcol.g))*(1.-.74*night);
    c=mix(c,frost,cover*crust);
 }
 if(season==2 && (tag==9||tag==2||tag==11)&&pos.z>1.){
    float film=smoothstep(.37,.96,N.y)*(.35+.65*wet);
    c*=1.-.34*film;
    c+=vec3(.30,.43,.52)*film*pow(1.-sat(dot(N,V)),2.)*(1.-.8*night);
 }
 if(tag==20)c+=b*.63+vec3(.139,.099,.055)*pow(1.-sat(dot(N,V)),3.);
 if(tag==17)c+=vec3(.11,.049,.012);
 if(tag==18||tag==19)c=vec3(1.4,tag==18?.296:.91,tag==18?.04:.27);
 if(tag==21)c+=b*.33;
 if((tag==11||tag==2)&&N.y>.9){
   c+=pow(1.-sat(dot(N,V)),3.)*(.019+.176*wet)*lap*(.33+.67*floorOcc)*mix(vec3(.80,.723,.59),vec3(.12,.16,.25),night)*(.39+.61*vis);
 }
 if(tag==8){
   vec2 q=pos.xy*vec2(1./.214,1./.266);
   float grain=.94+.06*noise2(pos.xy*vec2(11.,63.))+.05*grit;
   float paper=sat(.55+.59*noise2(floor(q+.5)*.41));
   c=b*vec3(1.,.77,.49)*(.57+night*.76)*paper*grain;
   if(abs(pos.x)<11.5&&pos.z> -4.1&&pos.z< -3.95){
      vec2 d=abs(fract((pos.xy-vec2(3.33*floor(pos.x/3.33+.5),5.32))*vec2(1./.214,1./.266))-.5);
      c*=.48+.52*smoothstep(.0,.23,min(d.x,d.y));
   }
 }
 if(tag==4){
   float phase=sat(dot(V,N));
   c=b*(.56+.666*phase)+vec3(.316,.09,.012)*(phase*phase+.05*sin(t*4.+pos.x));
   if(b.g<.18){
      float shade=1.-.34*smoothstep(.23,.48,abs(st.y-.5));
      float wire=pow(.5+.5*cos(st.x*100.53),14.);
      c*=shade*(.94+.073*sin(st.y*97.)-.22*wire+.037*grit);
   }
 }
 // Woven silk with an inlaid hem and staggered eight-petal medallions.
 if(tag==29){
   float hem=min(min(st.x,1.-st.x),1.-st.y);
   vec2 g=st*vec2(4.,6.);
   g.x+=.5*floor(g.y);
   vec2 v=fract(g)-.5;
   float d=length(v), angle=atan(v.y,v.x+.00001);
   float petals=.215+.075*cos(8.*angle);
   float stitch=exp(-84.*abs(d-petals))+.6*exp(-92.*abs(d-.35))+.8*exp(-90.*abs(d-.071));
   float chain=smoothstep(.019,.024,hem)*(1.-smoothstep(.055,.063,hem));
   float band=1.-smoothstep(.004,.006,abs(hem-.078));
   vec3 fabric=b*(.43+.33*sat(dot(N,L))+.26*sat(N.z));
   fabric*=.85+.13*grit+.088*sin(83.*st.y+14.*st.x);
   fabric=mix(fabric,vec3(.127,.031,.009),chain);
   fabric+=vec3(.35,.237,.087)*(.62*stitch+band+chain*pow(.5+.5*cos(st.y*232.+st.x*168.),4.));
   c=fabric*(.38+.61*transmission)*(.65+.35*st.y)*(1.-.66*night);
 }
 // Darker wood at the back of the sanctuary keeps the gilt silhouettes legible.
 if(inside>.0 && tag!=29 && tag!=4 && tag!=12){
   float walls=smoothstep(7.1,10.,-pos.z);
   float ceiling=smoothstep(7.7,8.5,pos.y);
   float focus=max(walls,ceiling);
   if(tag==3&&st.x>1.5){
     float nearAttendant=smoothstep(1.93,2.65,abs(pos.x));
     c*=1.-.32*nearAttendant;
   }else c*=mix(vec3(1.),vec3(.315,.345,.382),inside*focus);
 }
 if(tag==5)c+=b*.84;
 if(tag==10)c+=b*.74;
 c=sqrt(max(vec3(0.),c));
 c=c*1.081-.036;
 c=mix(c,vec3(.85)+.19*(1.-exp(-(c-.85)*5.0)),step(vec3(.85),c));
 float luma=dot(c,vec3(.232,.667,.101));
 c=mix(vec3(luma),c,mix(.815,.93,max(inside,shelter)));
 c*=vec3(1.015,1.,.993);
 c+=vec3(.008,.015,.022)*pow(1.-sat(luma),3.);
 if(tag==6||tag==25)c*=vec3(.964,.988,.96);
 if(tag==1||tag==2||tag==11||tag==23||tag==24){
   c=mix(c,vec3(luma),.061);
   c+=vec3(.019,.03,.04)*(1.-sat(luma))*sat(N.y+.49);
 }

 float haze=max(r-12.,0.)*.0106;haze=1.-exp(-haze*haze);
 vec3 fog=mix(vec3(.78,.837,.816),vec3(.107,.191,.282),night);
 // Humidity hangs low in the trees, leaving the upper canopy clearer.
 if(r>14.&&tag!=3){
   float ground=1.-smoothstep(1.22,10.34,above);
   vec2 hazeUV=pos.xz*vec2(.042,.027)+vec2(.0021*t,.013*pos.y);
   float bank=textureLod(reliefMap,hazeUV,1.).r;
   float vapor=ground*smoothstep(14.,43.,r)*smoothstep(.16,.78,bank);
   haze+=vapor*(1.-haze)*(season==2?.59:.271);
 }
 c=mix(c,fog,haze*.87);
 if(night<.999&&tag!=3&&flip==0&&eye.y<14.&&season!=4){
   float beam=grove(-V,r,L)*(season==2?.08:.217)*(1.-night);
   c+=vec3(1.,.842,.546)*beam*(1.-.61*sat(luma));
 }
 float sunshine=pow(sat(dot(-V,normalize(vec3(.249,.556,-.94)))),19.);
 if(season==2||season==4)sunshine*=.22;
 float shaft=.68+.26*noise2(vec2((V.x-V.y*.54)*54.,V.z*6.));
 c+=vec3(.165,.108,.056)*sunshine*shaft*smoothstep(6.,27.,r)*(1.-night);
 float halo=pow(sat(dot(-V,normalize(vec3(.249,.556,-.94)))),14.)*.195*smoothstep(4.,25.,r);
 c+=halo*mix(vec3(1.,.6,.25),vec3(.26,.4,.53),night);
 // Integrate soft beams between the viewer and the first visible
 // surface. Each slice follows the grilles in world space, including
 // when the visitor looks back at the entrance.
 if(eye.y<8.9&&night<.99&&flip==0){
   bool mainHall=eye.z<1.6&&eye.z> -14.&&abs(eye.x)<9.6;
   bool sideHall=(abs(eye.z-56.)<5.45||abs(eye.z+44.)<5.45||abs(eye.z+66.)<5.45)&&abs(eye.x)<6.2;
   if(mainHall||sideHall){
     float dist=min(11.,r),mass=0.;
     float cz=eye.z>30.?56.:eye.z< -53.?-66.:-44.;
     float y0=eye.z>30.?0.:eye.z< -53.?5.4:2.4;
     for(int j=0;j<7;j++){
       vec3 a=eye-V*(dist*(float(j)+.5)/7.);
       vec2 uv;
       float insideBeam;
       if(mainHall){
         float depth=-4.03-a.z;
         uv=a.xy+vec2(.697,.677)*depth-vec2(3.33,5.32);
         uv/=vec2(1.34,1.95);
         insideBeam=smoothstep(-.1,.57,depth)*(1.-smoothstep(4.5,8.65,depth));
       }else{
         float depth=5.72-a.x;
         uv=vec2(a.z-cz+.59*depth-2.89,a.y-y0+.56*depth-2.72)/vec2(1.31,1.4);
         insideBeam=smoothstep(.0,.52,depth)*(1.-smoothstep(3.1,7.25,depth));
       }
       float aperture=(1.-smoothstep(.31,1.16,abs(uv.x)))*(1.-smoothstep(.5,1.18,abs(uv.y)));
       float lattice=.8+.20*cos(uv.y*14.+.16);
       mass+=insideBeam*aperture*lattice;
     }
     float veil=mass*dist*.013*(1.-night)*(season==2||season==4?.32:1.);
     c=mix(c,vec3(1.,.855,.568),min(.237,veil));
   }
 }
 frag=vec4(c,1.);
}
`;

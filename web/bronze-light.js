// The studio lights move with the camera. The surface grain stays in model space.
const vertex = /* glsl */ `
varying vec3 eye, surfaceNormal, tint, point;
varying float wear, gloss;
uniform float grainScale;
#ifdef SCULPT_SCAN
  attribute float recess;
#endif
void main() {
  vec4 p = modelViewMatrix * vec4(position, 1.);
  eye = -p.xyz;
  surfaceNormal = normalMatrix * normal;
  point = position * grainScale;
  #ifdef SCULPT_SCAN
    wear = 0.; gloss = -1.;
  #else
    wear = uv.y; gloss = uv.x >= 8. ? uv.x - 8. : -1.;
  #endif
  #ifdef SCULPT_SCAN
    tint = vec3(.84, .453, .125) * recess;
  #elif defined(USE_COLOR)
    tint = color.rgb;
  #else
    tint = vec3(.84, .453, .125);
  #endif
  gl_Position = projectionMatrix * p;
}`;

const fragment = /* glsl */ `
varying vec3 eye, surfaceNormal, tint, point;
varying float wear, gloss;
uniform bool clay;
uniform bool raking;
uniform float lacquer;

// Trilinear value noise, independent of UVs and seams.
vec4 random4(vec4 x) {
  x = fract(x * .1031);
  x *= x + 33.33;
  return fract(x * (x + x));
}
float grain(vec3 p) {
  vec3 cell = floor(p);
  vec3 t = fract(p);
  t = t*t*(3.-2.*t);
  vec4 k = dot(cell, vec3(1., 157., 113.)) + vec4(0., 1., 157., 158.);
  vec4 f = mix(random4(k), random4(k + 113.), t.z);
  return mix(mix(f.x, f.y, t.x), mix(f.z, f.w, t.x), t.y) - .5;
}
float gleam(vec3 r, vec3 lamp, float width) {
  return exp2((min(1.,dot(r, lamp))-1.) * width);
}
void main() {
  vec3 v = isOrthographic ? vec3(0.,0.,1.) : normalize(eye);
  vec3 n = normalize(surfaceNormal);
  if (!gl_FrontFacing) n = -n;
  // A fixed side lamp lets the viewer read relief without moving the mesh.
  vec3 key = raking ? normalize(vec3(.937,.28,.211)) : normalize(vec3(-.687, .548, .476));
  vec3 fill = normalize(vec3(.83, .14, .48));
  vec3 rim  = normalize(vec3(.74, .59,-.57));
  float a = max(0., dot(key, n)) * (raking ? 1.35 : 1.);
  float b = max(0., dot(fill, n)) * (raking ? .43 : 1.);
  float c = max(0., dot(rim, n)) * (raking ? .36 : 1.);
  float fresnel = pow(1. - clamp(dot(n, v), 0., 1.), 3.);
  float fleck = grain(point * 267.);
  float stain = grain(point * 27.) + .58 * grain(point * 81.);
  float micro = grain(point * 673.);
  float textureGain = 1. + .184*stain + .152*fleck + .115*micro;
  vec3 base = max(tint, vec3(0.));
  float occlusion = clamp(base.r * 1.15, .0, 1.);
  vec3 result;
  if (clay) {
    // Retain the baked shade in the robe, lift the dark pigment on the curls.
    float shade = mix(.58 + .42*min(1.,occlusion/(1.-.58*wear)), .86, lacquer);
    if(gloss>=0.) shade=.94-.11*wear;
    vec3 body = vec3(.668,.48,.335) * shade;
    result = body * (.19 + .11*n.y + .94*a + .25*b + .62*c);
    result += vec3(.055,.041,.029)*gleam(reflect(-v,n), key, 4.);
    result *= 1.+.23*(textureGain-1.);
  } else {
    vec3 r = reflect(-v, n);
    vec3 bounce = vec3(.056, .042, .031) + .029*n.y;
    vec3 light = bounce + vec3(.845,.709,.558)*a + vec3(.043,.061,.094)*b + .405*c;
    // A silk diffuser, its bright centre, a cooler right-hand panel and a rim.
    float silk = gleam(r, key, 5.3);
    float hot = gleam(r, key, 34.);
    float panel = gleam(r, fill, 13.)*(raking?.22:.59);
    float edge = gleam(r, rim, 9.)*(raking?.42:1.34);
    vec3 foil = vec3(1., .60, .214) * (.34*silk + 1.43*hot);
    foil += vec3(.41,.33,.18)*panel + vec3(1.,.702,.32)*edge;
    foil += vec3(.105,.063,.027)*gleam(r,normalize(vec3(-.3,-1.,.2)), 6.);
    foil += vec3(.51,.35,.14)*fresnel*(.16+.6*a+.6*c);
    float luster = mix(.12 + .88*occlusion, .089, lacquer);
    // A low return from the altar and a tall reflected side opening.
    #ifndef SCULPT_SCAN
      // Model a reflected lattice opening and a row of low votive lamps.
      float gate = smoothstep(.08,.62,r.z);
      vec2 jamb=vec2(12.,2.44949)*(r.xy-vec2(-.543,.164));
      vec2 wash=vec2(4.6904,5.831)*(r.xy-vec2(-.369,.163));
      vec2 pier=vec2(11.3137,3.1623)*(r.xy-vec2(.65,-.07));
      float bars=(.82+.18*cos(31.*r.y))*(.85+.15*cos(47.*r.x));
      float window = gate*(.28*exp(-dot(jamb,jamb))*bars+.49*exp(-dot(wash,wash))
                  +.17*exp(-dot(pier,pier)))*(raking?.09:1.);
      float rail=gate*exp(-81.*(r.y+.493)*(r.y+.493))*(.5+.5*cos(19.*r.x));
      float lamp=.31*rail+.19*gleam(r,normalize(vec3(.11,-.62,.8)),21.);
      foil+=vec3(1.,.659,.285)*window+vec3(1.,.383,.083)*lamp;
      float red = 1.-smoothstep(.155,.393,base.g/max(.004,base.r));
      float speck = smoothstep(.31,.49,fleck+.47*micro+.27*stain);
      float bare = smoothstep(.455,.691,wear+.225*stain+.365*fleck+.247*micro);
      float loss=clamp(.40*wear+.73*bare+(.235+.60*wear)*speck,0.,1.);
      foil *= mix(vec3(1.),vec3(.23,.16,.105),loss);
      base *= mix(vec3(1.),vec3(.37,.225,.165),loss);
      vec2 axis=point.xy/.18;
      vec2 socket=(vec2(abs(axis.x),axis.y)-vec2(.185,4.326))/vec2(.151,.134);
      float lid=exp(-dot(socket,socket))*smoothstep(.05,.1,point.z);
      foil*=1.-.57*lid;
      foil *= mix(vec3(1.),vec3(.7,.28,.19),red);
    #endif
    if(gloss>=0.){
      luster*=gloss;
      light+=vec3(.155,.135,.134)*(1.-gloss)*(.58+.42*a);
    }
    vec3 warm = base * vec3(1.,.91,.81) * light;
    result = (warm + foil * luster * max(.34,1. + fleck*.55 + stain*.28 + micro*.42)) * textureGain;
    result += lacquer * vec3(.014,.016,.023) * (.5+a+b);
    #ifndef SCULPT_SCAN
      float metal=gloss<0.?1.:clamp(gloss*1.37-.29,0.,1.);
      float luma=dot(result,vec3(.305,.577,.118));
      result=mix(result,vec3(luma),.235*(1.-metal))*vec3(1.06,.979-.045*metal,.965-.179*metal);
    #endif
  }
  // A soft shoulder keeps the bright gold warm on an ordinary sRGB canvas.
  result = max(result,vec3(0.)) * 1.23 / (1. + max(result,vec3(0.))*.91);
  gl_FragColor = vec4(result, 1.);
  #include <colorspace_fragment>
}`;

// Estimate local cavity shading on unpainted indexed scans. Opposing normals
// inside a fold face toward one another, unlike a ridge or a planar patch.
function relief(g) {
  const { position: p, normal: n } = g.attributes;
  const a = new Float32Array(p.count);
  if (!g.index) return a.fill(1);
  const idx = g.index.array;
  const count = new Uint32Array(p.count);
  const sum = new Float32Array(p.count);
  function edge(i, j) {
    const x = p.getX(j) - p.getX(i),
      y = p.getY(j) - p.getY(i),
      z = p.getZ(j) - p.getZ(i);
    const d =
      (x * (n.getX(i) - n.getX(j)) + y * (n.getY(i) - n.getY(j)) + z * (n.getZ(i) - n.getZ(j))) /
      Math.sqrt(x * x + y * y + z * z + 1e-20);
    sum[i] += Math.min(0.8, Math.max(0, d));
    count[i]++;
  }
  for (let k = 0; k < idx.length; k += 3) {
    const i = idx[k],
      j = idx[k + 1],
      l = idx[k + 2];
    edge(i, j);
    edge(j, l);
    edge(l, i);
  }
  for (let i = 0; i < a.length; i++) a[i] = 1 / (1 + (2.4 * sum[i]) / (count[i] || 1));
  for (let pass = 0; pass < 2; pass++) {
    sum.fill(0);
    for (let k = 0; k < idx.length; k += 3) {
      const i = idx[k],
        j = idx[k + 1],
        l = idx[k + 2];
      sum[i] += a[j];
      sum[j] += a[l];
      sum[l] += a[i];
    }
    for (let i = 0; i < a.length; i++) if (count[i]) a[i] = 0.45 * a[i] + (0.55 * sum[i]) / count[i];
  }
  return a;
}

export function finish(T, group, scan = false) {
  const prev = [];
  const clay = { value: false },
    raking = { value: false };
  group.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const g = mesh.geometry;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.boundingSphere) g.computeBoundingSphere();
    const recess = g.attributes.recess;
    if (scan) g.setAttribute('recess', new T.BufferAttribute(relief(g), 1));
    const old = mesh.material;
    const material = new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      side: T.DoubleSide,
      toneMapped: false,
      vertexColors: !scan && !!g.attributes.color,
      defines: scan ? { SCULPT_SCAN: 1 } : {},
      uniforms: {
        clay,
        raking,
        lacquer: { value: !scan && g.attributes.uv?.getX(0) === 3 ? 1 : 0 },
        grainScale: { value: scan ? 0.5 / (g.boundingSphere.radius || 1) : 0.18 },
      },
    });
    mesh.material = material;
    prev.push(() => {
      if (mesh.material === material) mesh.material = old;
      if (scan) {
        if (recess) g.setAttribute('recess', recess);
        else g.deleteAttribute('recess');
      }
      material.dispose();
    });
  });
  return {
    setRake(on) {
      raking.value = !!on;
    },
    setClay(on) {
      clay.value = !!on;
    },
    dispose() {
      while (prev.length) prev.pop()();
    },
  };
}

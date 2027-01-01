// The occlusion field is built from the same floor levels as the walkable
// terrain. A stale mesh must never inherit another figure's vertex shading.
export const mapWidth = 512,
  mapHeight = 1536;
export function lightField(bytes, batches) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 12) return null;
  const meta = new DataView(bytes.buffer, bytes.byteOffset, 12);
  const a = meta.getUint32(4, true),
    b = meta.getUint32(8, true);
  if (meta.getUint32(0, true) !== 0x35304c59 || bytes.length !== 12 + a + b + mapWidth * mapHeight)
    return null;
  const halls = batches.find((b) => b.key === 'courts'),
    grounds = batches.find((b) => b.key === 'land');
  if (halls?.pack.length !== 12 * a || grounds?.pack.length !== 12 * b) return null;
  let cursor = 12;
  for (const { pack } of [halls, grounds]) {
    // Store occlusion in the fractional part of the material id. There is
    // no extra vertex buffer and the integer part remains the material.
    for (let i = 11; i < pack.length; i += 12)
      pack[i] = Math.floor(pack[i]) + 0.625 * (1 - bytes[cursor++] / 255);
  }
  const map = new Uint8Array(mapWidth * mapHeight * 4);
  for (let i = 0; i < map.length; i += 4) {
    const k = cursor++,
      n = bytes[k];
    const near =
      k > 12 + a + b + mapWidth && k < bytes.length - mapWidth - 1
        ? (bytes[k - 1] + bytes[k + 1] + bytes[k - mapWidth] + bytes[k + mapWidth]) * 0.25
        : n;
    map[i] = Math.round(n * 0.58 + near * 0.42);
    map[i + 3] = 255;
  }
  return map;
}

// A seamless height field at several scales. Mipmapped sampling reduces
// shimmer in distant woodgrain and fine chips on the stone paving.
export function surfaceField() {
  const w = 256,
    raw = new Uint8Array(w * w * 4),
    noise = new Float32Array(w * w);
  let seed = 5467;
  for (let i = 0; i < noise.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    noise[i] = seed / 4294967296;
  }
  function level(x, y, size) {
    let u = (x * size) / 256,
      v = (y * size) / 256;
    const a = Math.floor(u),
      b = Math.floor(v),
      c = (a + 1) % size,
      d = (b + 1) % size;
    u -= a;
    v -= b;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    return (
      (noise[b * w + a] * (1 - u) + noise[b * w + c] * u) * (1 - v) +
      (noise[d * w + a] * (1 - u) + noise[d * w + c] * u) * v
    );
  }
  for (let j = 0; j < w; j++)
    for (let i = 0; i < w; i++) {
      const k = j * w + i;
      const a = level(i, j, 4),
        b = level(j, i, 9),
        c = level(i, j, 18),
        d = level(j, i, 37),
        e = level(i, j, 92);
      raw[k * 4] = 255 * (0.67 * a + 0.33 * b);
      raw[k * 4 + 1] = 255 * (0.45 * c + 0.29 * d + 0.19 * e + 0.07 * noise[k]);
      raw[k * 4 + 2] = 255 * (0.58 * e + 0.42 * noise[k]);
      raw[k * 4 + 3] = 255 * noise[k];
    }
  return raw;
}

// Periodic, lightly crumpled leaves. R/G store relief slopes, B burnishing,
// A the overlaps between hand-laid sheets. Generated once at startup so both
// the 3D walk and the exported panoramas share the same worn edges.
export function leafField(relief) {
  const side = 256,
    raw = new Uint8Array(side * side * 4),
    height = new Float32Array(side * side);
  const id = (u, v) => (v & 255) * side + (u & 255);
  const tex = (u, v, c) => relief[id(u, v) * 4 + c] / 255;
  const byte = (f) => Math.min(255, Math.max(0, Math.round(f)));
  for (let v = 0; v < side; v++)
    for (let u = 0; u < side; u++) {
      const k = id(u, v),
        grain = tex(u, v, 2),
        mid = tex(u, v, 1),
        flow = tex(u, v, 0);
      const x = (u + 0.5 + 4.8 * (flow - 0.5) + 1.2 * (grain - 0.5)) / 64;
      const y = (v + 0.5 + 4.1 * (tex(v, u, 0) - 0.5) + 1.5 * (mid - 0.5)) / 64;
      const cx = Math.floor(x),
        cy = Math.floor(y);
      const edge = Math.min(0.5 - Math.abs(x - cx - 0.5), 0.5 - Math.abs(y - cy - 0.5));
      const seam = Math.exp(-((edge * 53) ** 2)) * (0.46 + 0.54 * grain);
      const press = tex(37 * (cx & 3), 79 * (cy & 3), 3);
      const ridge = Math.abs(tex(u * 2, v * 2, 1) - 0.43);
      height[k] = 0.46 * mid + 0.38 * flow + 0.055 * grain + 0.2 * ridge + 0.034 * seam;
      raw[4 * k + 2] = byte(
        117 + 48 * (press - 0.5) + 116 * (mid - 0.5) + 48 * (grain - 0.5) + 33 * flow
      );
      raw[4 * k + 3] = byte(255 * seam);
    }
  for (let v = 0; v < side; v++)
    for (let u = 0; u < side; u++) {
      const k = id(u, v) * 4;
      raw[k] = byte(128 + 684 * (height[id(u + 1, v)] - height[id(u - 1, v)]));
      raw[k + 1] = byte(128 + 684 * (height[id(u, v + 1)] - height[id(u, v - 1)]));
    }
  return raw;
}

// The plaster, stone and lacquer all use the same mipmapped relief field.
// These helpers run only in their material branches. Coordinates are metres
// in the local wall or ground plane, never camera or panorama coordinates.
export const patina = `
vec3 limewash(vec3 paint, vec2 uv, float height){
 // A long wash under the coping, narrower runnels and the warm lime
 // ground visible through losses in the outer yellow coat.
 vec4 bed=texture(reliefMap,uv*.159);
 vec4 pit=texture(reliefMap,uv*.624+.064*bed.rg);
 vec4 flow=texture(reliefMap,uv*vec2(.79,.079)+.014*bed.gr);
 vec4 grit=texture(reliefMap,uv*1.63);
 float rise=1.-smoothstep(.75,1.72,height-.88*(bed.r-.45)-.71*(flow.r-.5)+.29*pit.g);
 float cap=smoothstep(2.45,4.13,height+.35*(bed.g-.5));
 float stain=smoothstep(.51,.78,.37*flow.r+.37*flow.g+.26*flow.b);
 float pocks=.31*bed.r+.23*bed.g+.24*pit.g+.14*pit.b+.08*grit.g;
 float loss=smoothstep(.624,.68,pocks+.12*rise+.038*stain);
 float salt=smoothstep(.58,.66,.62*pit.r+.23*pit.g+.15*grit.b);
 vec3 clay=mix(vec3(.58,.394,.18),vec3(.83,.665,.426),salt);
 paint=mix(paint*vec3(.986,1.04,.942),clay,loss*.81);
 paint*=.29+.29*bed.r+.35*bed.g+.24*pit.g+.27*grit.g+.24*grit.b;
 paint*=1.-.16*cap-(.16+.28*cap+.23*rise)*stain;
 float moisture=smoothstep(.21,.78,rise*.69+.26*stain+.31*(pit.g-.54));
 return paint*mix(vec3(1.),vec3(.414,.481,.396),moisture);
}

vec3 quarry(vec3 colour, vec4 bed, vec4 chip, vec4 grain, out float wetness){
 // Dense specks, pale quartz veins and rough, water-darkened patches.
 wetness=smoothstep(.28,.75,.56*bed.r+.24*bed.g+.20*chip.g);
 float mica=abs(.65*chip.r+.25*chip.g+.10*grain.b-.46);
 float vein=(1.-smoothstep(.001,.022,mica))*smoothstep(.32,.62,bed.g);
 float pit=smoothstep(.61,.79,.53*chip.b+.47*grain.b);
 vec3 tint=mix(vec3(.91,.941,1.02),vec3(.46,.55,.61),wetness);
 float rough=.001+.31*bed.g+.48*chip.g+.47*chip.b+.38*grain.b+.28*bed.r;
 return colour*tint*max(.23,rough+.21*vein-.36*pit);
}

vec3 moss(vec3 colour, float damp, vec4 bed, vec4 chip, vec4 grain){
 float clusters=.36*bed.r+.25*bed.g+.21*chip.g+.18*grain.b;
 float fringe=smoothstep(.639,.777,clusters+.22*damp);
 vec3 lichen=mix(vec3(.05,.074,.022),vec3(.195,.223,.092),grain.g);
 return mix(colour,lichen,fringe*.74);
}

vec3 hardwood(vec3 paint, vec2 uv, float above, out float fibre){
 // Split the grain along the timber. Bands of early and late wood bow
 // around knots, and the humbler brown wood shows through worn lacquer.
 vec4 knots=texture(reliefMap,uv*vec2(.227,.537));
 float grain=uv.y+.075*(knots.r-.5)+.036*(knots.g-.5);
 vec4 stripe=texture(reliefMap,vec2(uv.x*.117,grain*1.48));
 vec4 pores=texture(reliefMap,vec2(uv.x*.61,grain*3.57));
 vec4 coat=texture(reliefMap,uv*.316);
 float ripple=grain*41.+stripe.r*1.72;
 float fade=1.-smoothstep(.09,.48,fwidth(ripple));
 float ring=fade*(.5-.5*cos(6.283185*ripple));
 float crack=smoothstep(.62,.78,.38*stripe.r+.44*stripe.g+.18*pores.b);
 float exposed=smoothstep(.635,.772,.39*coat.r+.26*coat.g+.21*coat.b+.14*pores.b+.065*crack);
 float foot=1.-smoothstep(.2,1.38,above+.49*(coat.r-.5));
 fibre=.39*stripe.g+.19*stripe.r+.27*pores.b+.15*knots.r;
 float umber=dot(paint,vec3(.53,.34,.13));
 paint=mix(paint,vec3(.155,.068,.022)*(.49+umber*4.),exposed*.76);
 paint*=.221+1.05*fibre+.21*coat.g+.26*coat.r+.137*pores.g-.183*ring;
 return paint*(1.-.43*crack-.172*foot);
}
`;

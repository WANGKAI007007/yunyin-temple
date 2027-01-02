// An articulated version of the visitor's own figure in the garden's depth pass.
// Geometry is uploaded only when an outfit changes. Motion is measured in metres.
import { standingGeometry } from './devotee.js';
import { heightAt, ramp, shrines } from './precinct.js';

const { abs, sin, cos, PI, min, max, floor } = Math;
const ease = t => t * t * (3 - 2 * t);
export const walkCycle = 1.23;

// The camera glides up ramps. Soles and contact shadows have to find the
// individual stone treads and the tops of the timber floors instead.
export function walkingSurface(x, z) {
  if (abs(x) < 4 && z > -14.7 && z <= 4) {
    if (z < -1.1) {
      const radius = Math.hypot(x, z + 3.53);
      return 1.58 + (radius < 0.53 ? 0.14 * (1 - ease(max(0, (radius - 0.45) / 0.08))) : 0);
    }
    if (z <= 0.65) return 1.505;
    return z > 3.9 ? 0 : (1 + floor((3.9 - z) / 0.35)) * 0.15;
  }
  for (const [start, end, base, top] of ramp)
    if (z <= start && z > end) {
      const n = Math.round((top - base) / 0.15);
      return base + (1 + floor((start - z) * n / (start - end))) * 0.15;
    }
  const y = heightAt(x, z);
  if (z > 68 && z < 72 && x > 12 && x < 20) return y + 0.01;
  if (z >= 8 && z <= 20 && abs(x) < 2) return max(0, y - 0.005);
  for (const h of shrines)
    if (abs(x - h.x) < 6.5 && abs(z - h.z) < 5 && abs(z - h.z) > 4.9) return h.y + 0.145;
  return y;
}

// phase = 0 puts the +X foot directly under its hip, heading down local -Z.
// A planted foot travels backwards at exactly the speed of the actor. During
// swing, interpolate between two *world-space* contacts, including their height.
export function walkingPose({ x, z, y = heightAt(x, z), yaw = 0, phase = 0, stride = 0 }) {
  const weight = min(1, max(0, stride));
  const c = cos(yaw), s = sin(yaw), period = phase / (2 * PI);
  const base = heightAt(x, z);
  const cycle = walkCycle * weight;
  const bridge = (z > 7 && z < 21 && abs(x) < 2) || (z > 68 && z < 72 && x > 11 && x < 21);
  function foot(side) {
    const p = period + (side === 1 ? 0.25 : 0.75);
    const time = p - floor(p);
    const t = max(0, 2 * time - 1);
    const start = (time - 0.25) * cycle;
    const reach = start - cycle * ease(t);
    const surface = d => walkingSurface(x + c * side * 0.096 - s * d, z + s * side * 0.096 + c * d);
    // Support a shoe which straddles a step by the higher tread. The toe
    // projects farther from the pivot than the heel. Ignore gradual slopes.
    function contact(d) {
      const center = surface(d);
      const top = max(surface(d - 0.108), surface(d + 0.052));
      return top - center > 0.06 ? top : center;
    }
    const a = contact(start);
    const b = t > 0 ? contact(start - cycle) : a;
    // Pitch the sole on the curved bridges. Never rotate it through a riser.
    const slope = (surface(reach + 0.08) - surface(reach - 0.08)) / 0.16;
    const pitch = abs(slope) < 0.32 ? -Math.atan(slope) : 0;
    const wave = sin(PI * t);
    // Clear the leading riser early and lower the heel late. A bridge has
    // a continuous incline and needs no additional step clearance.
    const clearance = bridge ? 0 : min(0.15, abs(b - a) * 0.84);
    const lift = wave * wave * 0.106 * weight + ease(min(1, wave * 1.75)) * clearance;
    const roll = -0.22 * sin(2 * PI * t) * wave * weight;
    return { z: reach, y: a - base + (b - a) * ease(t) + lift, pitch: pitch + roll, lift };
  }
  const right = foot(1), left = foot(-1);
  // A small pelvic rise over the planted leg and a weight shift toward it.
  const sway = cos(phase) * weight;
  const support = (1 + sway) * 0.5;
  const bob = (right.y - right.lift) * support + (left.y - left.lift) * (1 - support)
    - 0.035 * sin(phase) ** 2 * weight;
  return { x, y, z, c, s, right, left, sway, bob, weight };
}

const vertex = `
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 color;
layout(location=3) in float part;
uniform mat4 vp;
uniform vec3 origin;
uniform vec2 yaw;
uniform vec4 rightFoot, leftFoot; // forward offset, height, pitch, lift
uniform vec3 gait; // weight transfer, pelvic rise, stride
out vec3 point, norm, tint;

mat2 turn(float a) {
  float c=cos(a), s=sin(a);
  return mat2(c,s,-s,c);
}
void main() {
  vec3 p=position, n=normal;
  vec4 foot=p.x>0.?rightFoot:leftFoot;
  float side=sign(p.x), sway=gait.x, bob=gait.y;
  float twist=(rightFoot.x-leftFoot.x)*.14;
  if (part==2.) {
    // The ankle rolls about the sole. The soft trouser leg yields at the knee.
    float shin=smoothstep(.09,.50,p.y);
    mat2 roll=turn(foot.z*(1.-shin));
    p.yz=roll*p.yz;
    n.yz=roll*n.yz;
    p.x+=.019*sway*shin;
    p.y+=mix(foot.y,bob,shin*.44);
    p.z+=foot.x*(1.-.42*shin)-foot.w*shin;
  } else {
    if (part==3.) {
      // Swing the sleeve from its shoulder, counter to the planted leg.
      float arm=foot.x*.67-.025*side*sway;
      mat2 swing=turn(arm*smoothstep(0.,.18,1.45-p.y));
      vec2 shoulder=vec2(1.41,-.015);
      p.yz=shoulder+swing*(p.yz-shoulder);
      n.yz=swing*n.yz;
      p.x+=side*(1.-smoothstep(.87,1.37,p.y))*abs(arm)*.07;
    }
    float low=part==1.?1.-smoothstep(.12,.97,p.y):0.;
    if (part==1.) {
      // Keep the fabric continuous across the centre seam. Open the pleats
      // on the leading knee, carrying their lower edge just above the shoes.
      vec4 legs=mix(leftFoot,rightFoot,smoothstep(-.155,.155,p.x));
      float spread=abs(rightFoot.x-leftFoot.x);
      float knee=sin(3.14159*low);
      float fold=sin(21.*p.x+4.*p.y+2.3*sway);
      p.z+=low*(.49*legs.x+.79*spread*p.z-.62*legs.w)
           +spread*(.017*fold*low-.057*knee);
      p.y+=low*(.85*(legs.y-bob)+(.043+.013*fold)*spread);
      n.y+=low*n.z*(.57*legs.x-.46*legs.w);
    }
    float trunk=1.-smoothstep(1.42,1.78,p.y);
    mat2 torsion=turn(twist*mix(-trunk,1.,low));
    p.xz=torsion*p.xz;
    n.xz=torsion*n.xz;
    p.x+=sway*(.019+.009*trunk)*(1.-.87*low);
    p.y+=bob;
    p.z-=gait.z*.027*max(0.,p.y-.92);
  }
  mat2 facing=mat2(yaw.x,yaw.y,-yaw.y,yaw.x);
  p.xz=facing*p.xz;
  n.xz=facing*n.xz;
  point=origin+p;
  norm=n;
  tint=color;
  gl_Position=vp*vec4(point,1.);
}`;

const fragment = `
in vec3 point, norm, tint;
uniform vec3 eye;
uniform sampler2D shadowtex;
uniform mat4 light;
uniform float px, night, opacity;
out vec4 result;

float sunlight(vec3 n) {
  if(px<=0.)return 1.;
  vec3 a=(light*vec4(point+n*.023,1.)).xyz*.5+.5;
  if(max(abs(a.x-.5),abs(a.y-.5))>.497)return 1.;
  vec2 uv=a.xy/px-.5, f=fract(uv);
  ivec2 k=ivec2(floor(uv));
  vec4 z=vec4(texelFetch(shadowtex,k,0).r,texelFetch(shadowtex,k+ivec2(1,0),0).r,
              texelFetch(shadowtex,k+ivec2(0,1),0).r,texelFetch(shadowtex,k+ivec2(1),0).r);
  vec4 lit=step(a.z-.00056,z);
  return mix(mix(lit.x,lit.y,f.x),mix(lit.z,lit.w,f.x),f.y);
}
void main(){
  // Screen-door fading keeps the depth of overlapping folds and fingers intact.
  if(opacity<1. && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))>=opacity)discard;
  vec3 n=normalize(norm), v=normalize(eye-point);
  vec3 l=normalize(vec3(.82,.91,.53));
  float direct=sunlight(n);
  float sky=.5+.5*n.y;
  vec3 day=mix(vec3(.172,.137,.129),vec3(.38,.466,.587),sky);
  day+=vec3(1.28,1.031,.723)*max(0.,dot(n,l))*direct;
  vec3 moon=mix(vec3(.071,.043,.041),vec3(.111,.166,.273),sky);
  moon+=vec3(.102,.183,.32)*max(0.,dot(n,l))*direct;
  // Warm, diffuse reflected light under the eaves, with a soft cloth edge.
  vec3 bounce=vec3(.19,.106,.048)*(1.-direct*.85)*(.5+.5*dot(n,v));
  float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
  vec3 c=tint*tint*(mix(day,moon,night)+bounce);
  c+=vec3(.028,.033,.04)*edge*sky*(1.-.48*night);
  c=sqrt(max(vec3(0.),c))*1.081-.036;
  c=mix(c,vec3(.85)+.19*(1.-exp(-(c-.85)*5.)),step(vec3(.85),c));
  result=vec4(c,1.);
}`;

const shadowVertex = `
layout(location=0) in vec3 position;
uniform mat4 vp;
uniform vec3 origin;
uniform vec2 yaw;
out vec2 local;
void main(){
  local=mat2(yaw.x,-yaw.y,yaw.y,yaw.x)*(position.xz-origin.xz);
  gl_Position=vp*vec4(position,1.);
}`;
const shadowFragment = `
in vec2 local;
uniform vec4 feet;
uniform float strength;
out vec4 result;
float contact(vec2 center, float lift) {
  vec2 q=(local-center)*vec2(10.,5.9);
  return exp(-dot(q,q)-lift*11.);
}
void main(){
  float a=contact(vec2(.096,feet.x-.05),feet.y);
  float b=contact(vec2(-.096,feet.z-.05),feet.w);
  float soft=exp(-dot(local,local)*9.);
  result=vec4(.049,.031,.019,strength*(.32*soft+.51*max(a,b)));
}`;

// Lay out the small shadow receiver in separate bands, avoiding a sloping
// decal across the empty space between one stair tread and the next.
const edges = [-1.1, 0.65, ...Array.from({length: 10}, (_, i) => 3.9 - i * 0.35)];
for (const [start, end, base, top] of ramp) {
  const n = Math.round((top - base) / 0.15);
  for (let i = 0; i <= n; ++i) edges.push(start + (end - start) * i / n);
}
for (const h of shrines) for (const d of [-5, -4.9, 4.9, 5]) edges.push(h.z + d);
edges.sort((a, b) => a - b);

function contactPatch(data, { x, y, z }) {
  const east = z > 67 && z < 73 && x > 11 && x < 21;
  const arch = abs(x) < 2 && z > 7 && z < 21;
  const mat = abs(x) < 1.25 && abs(z + 3.53) < 1.25;
  const radius = 0.76, columns = mat ? 12 : east ? 6 : 1;
  const offset = y - heightAt(x, z) + (arch ? 0.012 : 0.009);
  let count = 0;
  function band(a, b) {
    const mid = (a + b) * 0.5;
    function point(u, v) {
      data[count++] = u;
      data[count++] = walkingSurface(mat || east ? u : x, arch || mat ? v : mid) + offset;
      data[count++] = v;
    }
    for (let i = 0; i < columns; i++) {
      const q = x - radius + 2 * radius * i / columns, r = q + 2 * radius / columns;
      point(q, a); point(q, b); point(r, b);
      point(q, a); point(r, b); point(r, a);
    }
  }
  if (arch || mat) {
    const rows = arch ? 6 : columns;
    const step = 2 * radius / rows;
    for (let i = 0; i < rows; ++i)
      band(z - radius + i * step, z - radius + (i + 1) * step);
  } else {
    let a = z - radius;
    for (const b of edges) {
      if (b >= z + radius) break;
      if (b > a) { band(a, b); a = b; }
    }
    band(a, z + radius);
  }
  return count;
}

function compile(gl, vertex, fragment) {
  const p = gl.createProgram(), u = {};
  for (const [type, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, '#version 300 es\nprecision highp float;precision highp sampler2D;\n' + src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(p, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); ++i) {
    const name = gl.getActiveUniform(p, i).name;
    u[name] = gl.getUniformLocation(p, name);
  }
  return { p, u };
}

export function createWalker(gl, { program = compile.bind(null, gl), light, px = 0 } = {}) {
  const actor = program(vertex, fragment);
  const contact = program(shadowVertex, shadowFragment);
  const ground = new Float32Array(12 * 12 * 6 * 3);
  const vao = gl.createVertexArray(), patch = gl.createVertexArray();
  const data = gl.createBuffer();
  const buffers = Array.from({ length: 5 }, () => gl.createBuffer());
  // garden invokes this pass immediately after the opaque batches, always
  // with its depth test on, depth writes on, blending off and no VAO bound.
  const previous = gl.getParameter(gl.CURRENT_PROGRAM);
  const array = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
  const blend = [gl.BLEND_SRC_RGB, gl.BLEND_DST_RGB, gl.BLEND_SRC_ALPHA, gl.BLEND_DST_ALPHA]
    .map(key => gl.getParameter(key));
  gl.bindVertexArray(patch);
  gl.bindBuffer(gl.ARRAY_BUFFER, data);
  gl.bufferData(gl.ARRAY_BUFFER, ground.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(vao);
  for (let i = 0; i < 4; ++i) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[i]);
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, i === 3 ? 1 : 3, i === 3 ? gl.UNSIGNED_BYTE : gl.FLOAT, false, 0, 0);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[4]);
  gl.bindBuffer(gl.ARRAY_BUFFER, array);
  gl.bindVertexArray(null);
  let current;
  function draw(vp, visitor, night, eye, mirror = false) {
    if (!visitor || visitor.opacity <= 0) return;
    const opacity = visitor.opacity ?? 1;
    const pose = walkingPose(visitor);
    const { x, y, z, c, s, right, left } = pose;
    function use({p, u}) {
      gl.useProgram(p);
      gl.uniformMatrix4fv(u.vp, false, vp.elements);
      gl.uniform3f(u.origin, x, y, z);
      gl.uniform2f(u.yaw, c, s);
      return u;
    }
    if (!mirror) {
      const u = use(contact);
      gl.uniform4f(u.feet, right.z, right.lift, left.z, left.lift);
      gl.uniform1f(u.strength, opacity * (1 - 0.31 * night));
      const size = contactPatch(ground, pose);
      gl.bindVertexArray(patch);
      gl.bindBuffer(gl.ARRAY_BUFFER, data);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, ground, 0, size);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.drawArrays(gl.TRIANGLES, 0, size / 3);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.blendFuncSeparate(...blend);
    }
    gl.bindVertexArray(vao);
    const geometry = standingGeometry(visitor.appearance);
    if (current !== geometry) {
      const { positions, normals, colors, parts, indices } = geometry;
      [positions, normals, colors, parts].forEach((values, i) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffers[i]);
        gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW);
      });
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      current = geometry;
    }
    const u = use(actor);
    gl.uniform3f(u.eye, eye.x, eye.y, eye.z);
    gl.uniform1f(u.night, night);
    gl.uniform1f(u.opacity, opacity);
    gl.uniform1i(u.shadowtex, 1);
    if (light) gl.uniformMatrix4fv(u.light, false, light.elements);
    gl.uniform1f(u.px, light ? px : 0);
    gl.uniform3f(u.gait, pose.sway, pose.bob, pose.weight);
    gl.uniform4f(u.rightFoot, right.z, right.y, right.pitch, right.lift);
    gl.uniform4f(u.leftFoot, left.z, left.y, left.pitch, left.lift);
    gl.drawElements(gl.TRIANGLES, geometry.indices.length, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, array);
    gl.useProgram(previous);
  }
  return { draw };
}

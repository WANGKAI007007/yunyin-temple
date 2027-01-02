// The traveller always owns the route and the hit test. Only the camera orbits.
import { canWalk, heightAt } from './precinct.js';
import { walkCycle } from './walker.js';

const { PI, atan, atan2, tan, sin, cos, hypot, exp, abs, min, max } = Math;
const clamp = (n, a, b) => min(b, max(a, n));
const turn = (angle) => atan2(sin(angle), cos(angle));
const approach = (a, b, dt, rate) =>
  abs(b - a) < 0.0001 ? b : b + (a - b) * exp(-dt * rate);

export const hallStops = [7, 16, 8, 19, 9, 0, 5, 6, 1];

export function perspective(params, saved) {
  const requested = params.get('perspective');
  if (requested === 'first' || requested === 'third') return requested === 'third';
  if (params.has('look') || params.get('start') === 'altar') return false;
  if (saved === 'third' || saved === 'first') return saved === 'third';
  return [null, 'walk', 'gate'].includes(params.get('start'));
}

// Probe both sides of the near plane along the entire boom. Retract before
// entering a column or a closed altar, but ease back out through a doorway.
function room(c, reach, side, front) {
  const count = Math.ceil(reach / 0.085);
  for (let i = 1; i <= count; i++) {
    const d = reach * i / count;
    const x = c.x - d * side, z = c.z + d * front;
    const r = min(d * 0.14, 0.11), u = front * r, v = side * r;
    if (!canWalk(x, z) || !canWalk(x + u, z + v) || !canWalk(x - u, z - v))
      return max(0, d - 0.16);
  }
  return reach;
}

export function follower() {
  let actor, distance;
  function reset(c) {
    actor = { x: c.x, z: c.z, yaw: c.yaw, y: heightAt(c.x, c.z), phase: 0, stride: 0 };
    distance = undefined;
  }
  function update(c, dt, aspect, zoom, appearance, reduce = false) {
    if (!actor) reset(c);
    const dx = c.x - actor.x, dz = c.z - actor.z, delta = hypot(dx, dz);
    if (delta > 0.45) reset(c);
    else if (delta > 0.00001) {
      const angle = turn(atan2(dx, -dz) - actor.yaw);
      actor.yaw += clamp(angle, -dt * 9, dt * 9);
      actor.phase = (actor.phase + delta * 2 * PI / walkCycle) % (2 * PI);
    }
    actor.stride = approach(actor.stride, clamp(delta / max(dt * 1.55, 0.0001), 0, 1), dt, 14);
    const floor = heightAt(c.x, c.z);
    Object.assign(actor, { x: c.x, z: c.z, y: floor, appearance });
    const portrait = clamp((1.1 - aspect) / 0.6, 0, 1);
    // Keep the roof at the gate and the entire mandorla inside the frame.
    // Ease in as the traveller approaches so the camera never cuts at a door.
    const gate = min((c.x - 16) / 6, (6 - abs(c.z - 70)) / 3);
    const hall = min((6 - c.z) / 7, (9 - abs(c.x)) / 5, (c.z + 14) / 6);
    const widen = clamp(max(gate, hall), 0, 1);
    const fov = 64 + portrait * 6 + (7 - portrait * 3) * widen * widen * (3 - 2 * widen);
    const elevation = clamp(0.27 - (c.pitch - 0.11) * 0.85, -0.13, 0.95);
    const boom = (4.0 - 0.5 * portrait) * clamp(zoom, 0.62, 1.4);
    const side = sin(c.yaw), front = cos(c.yaw);
    const limit = room(c, boom * cos(elevation), side, front);
    distance = distance === undefined || reduce || limit < distance
      ? limit : approach(distance, limit, dt, 5);
    const x = c.x - side * distance, z = c.z + front * distance;
    const y = max(heightAt(x, z) + 0.65, floor + 1.34 + distance * tan(elevation));
    const blend = clamp((distance - 0.48) / 1.5, 0, 1);
    actor.opacity = clamp((distance - 0.56) / 0.7, 0, 1);
    const foot = 0.815 - portrait * 0.03;
    const full = -atan2(y - floor, max(distance, 2.35)) + atan((2 * foot - 1) * tan(fov * PI / 360));
    // Near a wall the figure dissolves into an unobstructed eye-level view.
    const camera = {
      ...c, x, z, y: (floor + 1.72) * (1 - blend) + y * blend,
      pitch: c.pitch * (1 - blend) + full * blend,
      shift: 0, fov,
    };
    return { camera, actor };
  }
  return { update, reset };
}

export const walkText = {
  'zh-Hans': ['第一人称', '第三人称', '步行至大殿', '逐站到大殿', '切换视角', '按 C 切换视角。第三人称下拖动可环看人物，移动时人物会朝行进方向转身。', '全景模式可逐站参观，按 C 显示或隐藏人物。'],
  'zh-Hant': ['第一人稱', '第三人稱', '步行至大殿', '逐站到大殿', '切換視角', '按 C 切換視角。第三人稱下拖動可環看人物，移動時人物會朝行進方向轉身。', '全景模式可逐站參觀，按 C 顯示或隱藏人物。'],
  en: ['First person', 'Third person', 'Walk to hall', 'Hall tour', 'Switch view', 'Press C to switch views. Drag to orbit your figure. Move to turn in the direction of travel.', 'Panorama visits one stop at a time. Press C to show or hide your figure.'],
  ja: ['一人称', '三人称', '大殿へ歩く', '大殿へ順に', '視点を変更', 'C で視点を切り替えます。ドラッグで人物を見回し、歩くと進行方向に向きます。', 'パノラマでは順に巡ります。C で人物の表示を切り替えます。'],
  th: ['มุมมองตนเอง', 'มองเห็นตัวเอง', 'เดินไปวิหาร', 'ชมทีละจุด', 'เปลี่ยนมุมมอง', 'กด C เพื่อเปลี่ยนมุมมอง ลากเพื่อหมุนรอบตัวละคร เมื่อเดินตัวละครจะหันตามทิศทาง', 'พาโนรามาชมทีละจุด กด C เพื่อแสดงหรือซ่อนตัวละคร'],
};

// Sculpt coordinates in units of the shrine. Keep the base and finial fixed.
// Entries are keyed by assembly, not vertex numbers (the two LODs differ).
// A point on the fingerboard and the same point on the finger must undergo
// precisely the same similarity transform. Never stretch the instrument.
export const crown = 3.608;
export const headScale = 0.675;
export const headCentre = crown + (2.942 - crown) * headScale;
const loadSide = [-1, 1, -1, 1];
const ease = (p) => {
  const s = Math.max(0, Math.min(1, p));
  return s * s * (3 - 2 * s);
};
export function poseGuardian(k) {
  const side = loadSide[k];
  // Weight over the rear foot. The hips turn against the breastplate.
  const turn = [0.084, -0.112, 0.136, -0.059][k];
  const a = Math.cos(turn),
    b = Math.sin(turn);
  const look = [-0.077, 0.087, -0.115, 0.056][k];
  const c = Math.cos(look),
    d = Math.sin(look);
  const shoulder = [0.041, -0.06, -0.035, 0.054][k];
  const co = Math.cos(shoulder),
    si = Math.sin(shoulder);
  const offset = side * 0.044;
  function upper(x, y, z) {
    const across = a * x + b * z;
    return [
      offset + co * across - si * (y - 2.44),
      y + si * across + (co - 1) * (y - 2.44),
      a * z - b * x,
    ];
  }
  function hand(x, y, z) {
    return upper(x * 0.756, 1.956 + (y - 1.75) * 0.756, z * 0.756);
  }
  return {
    head(x, y, z) {
      return [
        offset - si * 0.52 + headScale * (c * x + d * (z - 0.065)),
        crown + (y - crown) * headScale,
        0.062 + headScale * (c * (z - 0.065) - d * x),
      ];
    },
    chest(x, y, z) {
      // Allow a little extra room for the neck above the rolled collar.
      const neck = ease((y - 2.46) / 0.178);
      return upper(
        x * 0.681,
        2.515 + 0.914 * (y - 2.28) + 0.024 * neck - 0.115 * ease((2.178 - y) / 0.29),
        z * 0.732
      );
    },
    boss(x, y, z) {
      return upper(x * 0.709, 2.515 + (y - 2.247) * 0.754, z * 0.732);
    },
    shoulder(x, y, z) {
      // The outer lip of each pauldron drops around the deltoid.
      const fall = ease((Math.abs(x) - 0.49) / 0.545);
      return upper(x * 0.665, 2.523 + (y - 2.28) * 0.916 - 0.068 * fall, z * 0.727);
    },
    ribbon(x, y, z) {
      return upper(x * 0.76, 2.514 + (y - 2.28) * 0.955, z * 0.76);
    },
    waist(x, y, z) {
      return upper(x * 0.68, 1.982 + (y - 1.81) * 0.86, z * 0.734);
    },
    skirt(x, y, z) {
      const lower = ease((1.9 - y) / 0.67);
      const p = upper(
        x * (0.682 + 0.2 * lower),
        1.982 + 0.927 * (y - 1.81),
        z * (0.742 + lower * 0.167)
      );
      p[0] -= offset * lower;
      p[1] -= lower * si * x;
      p[2] += lower * 0.312 * (-side * x);
      return p;
    },
    // Articulate the calf separately from the shoe. The rear knee is
    // straight, the leading knee flexes just above the forward instep.
    leg(x, y, z) {
      const j = Math.sign(x),
        front = j !== side;
      const shin = ease((y - 0.415) / 0.693);
      const thigh = ease((y - 1.03) / 0.68);
      const toe = 1 - ease((y - 0.38) / 0.28);
      const flex = front ? 0.044 : 0.024;
      return [
        x * (0.816 - 0.136 * thigh) +
          j * (0.018 - 0.013 * shin) +
          offset * thigh +
          toe * j * 0.16 * (z - (front ? 0.219 : -0.16)),
        0.234 + (y - 0.234) * 0.842 + shin * 0.274 + thigh * 0.076,
        z * (0.815 - 0.136 * thigh) + flex * shin * (1 - thigh) - 0.024 * thigh,
      ];
    },
    arm(x, y, z) {
      const arm = ease((0.55 - z) / 0.32) * ease((y - 1.8) / 0.53);
      return upper(x * (0.756 - 0.083 * arm), 1.956 + (y - 1.75) * 0.756 + 0.157 * arm, z * 0.756);
    },
    hand,
  };
}

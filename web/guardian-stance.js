// Sculpt coordinates in units of the shrine. Keep the base and finial fixed.
// Entries are keyed by assembly, not vertex numbers (the two LODs differ).
// A point on the fingerboard and the same point on the finger must undergo
// precisely the same similarity transform. Never stretch the instrument.
export const crown = 3.608;
export const headScale = 0.675;
export const headCentre = crown + (2.942 - crown) * headScale;

// Side of the planted leg, hip and thorax offsets, ribcage yaw and roll,
// gaze, hip yaw and roll, then [lateral reach, depth, toe-out, knee travel].
// Distances are absolute in the plinth frame. Angles are in radians.
const stances = [
  // The pipa rests above the planted leg; lift the fingerboard shoulder.
  {
    side: -1,
    shift: 0.123,
    chest: 0.088,
    yaw: 0.151,
    roll: 0.092,
    gaze: -0.198,
    pelvis: 0.145,
    rise: 0.063,
    rear: [0.292, -0.154, 0.24, 0.059],
    lead: [0.466, 0.128, 0.35, 0.133],
  },
  // Broad guard, advancing the empty hand's knee and drawing the sword back.
  {
    side: 1,
    shift: 0.143,
    chest: 0.119,
    yaw: 0.146,
    roll: -0.086,
    gaze: -0.23,
    pelvis: 0.221,
    rise: 0.082,
    rear: [0.352, -0.187, 0.39, 0.085],
    lead: [0.516, 0.079, 0.43, 0.167],
  },
  // Brace the dragon on the near arm, turning the head towards the jewel.
  {
    side: -1,
    shift: 0.157,
    chest: 0.095,
    yaw: -0.144,
    roll: 0.073,
    gaze: 0.257,
    pelvis: 0.185,
    rise: 0.091,
    rear: [0.319, -0.144, 0.29, 0.061],
    lead: [0.487, 0.108, 0.39, 0.15],
  },
  // Settle beneath the parasol. Keep the staff close to plumb.
  {
    side: 1,
    shift: 0.105,
    chest: 0.079,
    yaw: -0.132,
    roll: 0.05,
    gaze: 0.129,
    pelvis: 0.117,
    rise: 0.054,
    rear: [0.278, -0.117, 0.16, 0.047],
    lead: [0.408, 0.158, 0.28, 0.106],
  },
];

const ease = (p) => {
  const s = Math.max(0, Math.min(1, p));
  return s * s * (3 - 2 * s);
};

export function poseGuardian(k) {
  const { side, shift, chest, yaw, roll, gaze, pelvis, rise, rear, lead } = stances[k];
  const a = Math.cos(yaw),
    b = Math.sin(yaw);
  const c = Math.cos(gaze),
    d = Math.sin(gaze);
  const co = Math.cos(roll),
    si = Math.sin(roll);
  const offset = side * chest;
  const hip = side * shift;
  const ca = Math.cos(pelvis),
    sa = side * Math.sin(pelvis);
  // Ankle pivots in figures.js after the common 0.993 leg width correction.
  const legs = [rear, lead].map(([reach, depth, angle, flex], index) => {
    const j = index ? -side : side;
    return {
      x: j * (index ? 0.458 : 0.336) * 0.993,
      z: index ? 0.219 : -0.16,
      ankle: j * reach,
      depth,
      flex,
      cos: Math.cos(angle),
      sin: j * Math.sin(angle),
    };
  });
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
      // The buckle follows the pelvis; the woven panel hangs under gravity.
      const drop = ease((1.71 - y) / 0.941);
      const u = x * 0.68,
        v = z * 0.734;
      return [
        hip * (1 - 0.84 * drop) + ca * u + sa * v,
        1.982 + (y - 1.81) * 0.86 + side * rise * u * (1 - drop),
        ca * v - sa * u + 0.058 * drop,
      ];
    },
    skirt(x, y, z) {
      // The two arrays of scales open towards the projecting knee. Taper
      // the displacement to zero at the belt so the top edges stay seated.
      const lower = ease((1.939 - y) / 0.941);
      const front = ease(0.5 - (side * x) / 0.623);
      const spread = (lead[0] - 0.353) * front + (rear[0] - 0.27) * (1 - front);
      const u = x * (0.682 + (0.2 + spread * 0.92) * lower);
      const v = z * (0.742 + lower * 0.167);
      return [
        hip * (1 - 0.88 * lower) + ca * u + sa * v * (1 - lower),
        1.982 +
          0.927 * (y - 1.81) +
          side * rise * u * (1 - lower) +
          lower * (0.03 - front * (0.042 + 0.077 * Math.abs(x))),
        ca * v - sa * u + lower * (front * (lead[3] + 0.04) - 0.073),
      ];
    },
    leg(x, y, z) {
      // Rotate the whole boot about its ankle. Move the knee along the
      // rotated instep, then draw the thigh back to the socket under the belt.
      const front = Math.sign(x) !== side;
      const foot = legs[front ? 1 : 0];
      const shin = ease((y - 0.479) / 0.479);
      const thigh = ease((y - 0.987) / 0.626);
      const u = (x - foot.x) * 0.816;
      const v = (z - foot.z) * 0.815 + shin * foot.flex;
      const px = foot.ankle + foot.cos * u + foot.sin * v;
      const pz = foot.depth + foot.cos * v - foot.sin * u;
      return [
        px + thigh * (hip + ca * x * 0.68 + sa * z * 0.68 - px),
        0.234 +
          (y - 0.234) * 0.842 +
          shin * (0.274 - (front ? 0.036 : 0)) +
          thigh * (0.076 + side * rise * x),
        pz + thigh * (ca * z * 0.68 - sa * x * 0.68 - pz),
      ];
    },
    arm(x, y, z) {
      const arm = ease((0.55 - z) / 0.32) * ease((y - 1.8) / 0.53);
      return upper(x * (0.756 - 0.083 * arm), 1.956 + (y - 1.75) * 0.756 + 0.157 * arm, z * 0.756);
    },
    hand,
  };
}

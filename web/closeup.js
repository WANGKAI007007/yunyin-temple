import { stations } from './precinct.js';

// Positions coincide with the cubemap origins. Keep the portrait framed
// after rotation by widening the vertical field of view on narrow displays.
const portraits = {
  // yaw, pitch, horizontal-screen FOV, portrait-screen FOV
  1: [0, 0.359, 18.2, 32],
  8: [0, 0.252, 26.5, 53],
  9: [-1.36, 0.175, 31, 51],
  12: [0, 0.259, 26.5, 51],
  13: [0, 0.285, 23.5, 47],
  14: [0, 0.244, 27, 51],
  15: [0, 0.182, 24.5, 47],
};
// Keep all views on the same cubemap. Horizontal coverage is specified
// by a half-angle tangent so rotation never cuts off the two hands.
export const hallStudy = ['detail', 'hands', 'robe', 'group'];
// Matched perspective origins from the hall comparison. A cubemap can
// only rotate at its capture origin, so use the original study there.
export const hallVantages = Object.freeze({
  doorway: [0, 3.18, -0.36, 0, 0.195, 46],
  nave: [0, 3.34, -1.84, 0, 0.244, 35],
  cushion: [0, 2.53, -3.4, 0, 0.48, 34],
  oblique: [1.86, 3.12, -2.66, -0.28, 0.394, 33],
});
export function closeupPose(id, aspect, view = 'detail') {
  const crop = portraits[id];
  if (!crop) return null;
  const [x, y, z] = stations[id],
    [yaw, pitch, wide, tall] = crop;
  if (id === 9 && /^king[0-3]$/.test(view)) {
    const i = Number(view[4]);
    const dx = i < 2 ? -5.05 : 5.05,
      dz = z - (i % 2 ? 35.75 : 40.25);
    const range = Math.hypot(dx, dz);
    const span = Math.max(2.64, 2.34 / Math.max(0.31, aspect));
    return {
      x,
      y,
      z,
      yaw: Math.atan2(dx, dz),
      pitch: Math.atan2(1.02, range),
      shift: 0,
      fov: Math.min(92, (360 / Math.PI) * Math.atan(span / (2 * range))),
    };
  }
  // The main hall can open on all three figures. Fit the horizontal angle
  // first so that turning a phone never crops the two attendants.
  if (id === 1) {
    // A portrait hand study also includes the face. With a horizontal
    // screen the hands alone fill the frame, as in the desktop detail.
    if (Object.hasOwn(hallVantages, view)) {
      const [x, y, z, yaw, pitch, base] = hallVantages[view];
      const minWidth = view === 'doorway' ? 0.245 : 0.133;
      const required = (360 / Math.PI) * Math.atan(minWidth / Math.max(0.1, aspect));
      return { x, y, z, yaw, pitch, shift: 0, fov: Math.min(96, Math.max(base, required)) };
    }
    const portraitHands = aspect < 0.8;
    const settings = {
      group: [0.194, 46, 0.544],
      hands: portraitHands ? [0.212, 37, 0.173] : [0.091, 12.8, 0.173],
      robe: [0.216, 26, 0.284],
    };
    const key = view === true ? 'group' : view;
    if (Object.prototype.hasOwnProperty.call(settings, key)) {
      const [elevation, minimum, halfSpan] = settings[key];
      const required = (360 / Math.PI) * Math.atan(halfSpan / Math.max(0.01, aspect));
      return {
        x,
        y,
        z,
        yaw,
        pitch: elevation,
        shift: 0,
        fov: Math.min(102, Math.max(minimum, required)),
      };
    }
  }
  const amount = Math.max(0, Math.min(1, (1.18 - aspect) / 0.68));
  // Leave room for the view selector beneath the engraved chest mark.
  const elevation = id === 1 ? pitch + 0.021 * amount : pitch;
  return { x, y, z, yaw, pitch: elevation, shift: 0, fov: wide + (tall - wide) * amount };
}

// The live studio and both editions of the slider use the same sculpt-space
// targets. Coordinates are ordered from screen left to right in the front view.
// Each pose stores [x, y, z, vertical span, horizontal span, pitch, yaw].
const palms = {
  king0: [
    ['拨弦', 'Pluck', [-0.3, 1.59, 1.037, 0.63, 0.63, 0.12, 0.36]],
    ['按弦', 'Press', [0.516, 2.366, 0.947, 0.63, 0.63, 0.02, 0.28]],
  ],
  king1: [
    ['竖指', 'Gesture', [-0.27, 1.89, 0.82, 0.68, 0.68, 0.03, 0.39]],
    ['握剑', 'Sword', [0.824, 1.661, 0.859, 0.59, 0.59, 0.09, -0.36]],
  ],
  king2: [
    ['握龙', 'Dragon', [-0.726, 1.909, 0.84, 0.635, 0.635, 0.12, 0.22]],
    ['托珠', 'Jewel', [0.463, 1.78, 0.81, 0.61, 0.61, 0.095, 0.38]],
  ],
  king3: [
    ['垂手', 'Rest', [-0.38, 1.55, 0.81, 0.61, 0.61, 0.135, 0.24]],
    ['执伞', 'Parasol', [0.825, 1.926, 0.767, 0.59, 0.59, 0.09, -0.41]],
  ],
};
export function detailsFor(key, view) {
  if (!Object.prototype.hasOwnProperty.call(palms, key)) return [];
  if (view === 2) return [['法器', 'Object', null], ...palms[key]];
  if (view === 3) {
    const s = key !== 'king2' ? -1 : 1;
    return [
      ['全甲', 'Armour', [0, 1.979, 0.37, 2.25, 2.25, -0.11, 0.11]],
      ['肩甲', 'Shoulder', [s * 0.608, 2.282, 0.334, 0.87, 0.87, -0.08, s * 0.57]],
      ['胸甲', 'Chest', [0, 2.15, 0.375, 1.28, 1.28, -0.09, 0.21 * s]],
    ];
  }
  return [];
}
export function guardianPose(key, view, detail = 0) {
  if (!Object.prototype.hasOwnProperty.call(palms, key)) return null;
  if (view === 0) return [0, 2.931, 0.272, 1.065, 1.065, -0.145, -0.16];
  if (view === 1) return [0, 1.811, 0, 4.077, 3.37, -0.082, -0.057];
  const options = detailsFor(key, view);
  return (options[detail] || options[0])?.[2] || null;
}
export const studies = [
  [0, 0],
  [2, 1],
  [2, 2],
  [3, 1],
  [3, 0],
  [1, 0],
];

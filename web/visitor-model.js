// Personal appearances are held in memory only. No part of the figure
// participates in the anonymous room protocol.
import { devoteeFrame, setAppearance, getAppearance } from './devotee.js';
import { normalizeAppearance } from './visitor-figure.js';
export { robeColors, skinColors } from './visitor-figure.js';

export function setVisitor(profile) {
  setAppearance(profile ? normalizeAppearance(profile) : null);
}

// Use the same articulated model, fabric and pigments for both the rotating
// preview and the ritual. Angle is the camera's azimuth in radians from front.
export function visitorFrame(profile, width, height, options = {}) {
  return devoteeFrame(options.progress || 0, width, !!options.night, false, {
    ...options,
    height,
    profile: normalizeAppearance(profile),
  });
}
let sheet;
function paint(surface, frame) {
  const { w, h, pixels } = frame;
  if (surface.width !== w) surface.width = w;
  if (surface.height !== h) surface.height = h;
  surface.getContext('2d').putImageData(new ImageData(pixels, w, h), 0, 0);
}

export function drawVisitor(ctx, profile, { x = 0, y = 0, width, height }, options = {}) {
  if (!(width > 0 && height > 0)) return;
  // Supersample small canvases. Cap backing storage on very dense displays.
  const fast = Math.max(width, height) <= 240 || options.progress > 0;
  const scale = Math.min(fast ? 1.23 : 2, 980 / Math.max(width, height));
  const frame = visitorFrame(profile, Math.ceil(width * scale), Math.ceil(height * scale), { ...options, fast });
  sheet ||= document.createElement('canvas');
  paint(sheet, frame);
  ctx.drawImage(sheet, x, y, width, height);
}

export function seatedPortrait() {
  if (!getAppearance()) return '';
  const surface = document.createElement('canvas');
  paint(surface, devoteeFrame(0.235, 344, false, true));
  return 'url(' + surface.toDataURL() + ')';
}

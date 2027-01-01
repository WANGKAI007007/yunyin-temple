export function minuteClock(ms) {
  const seconds = Math.ceil(Math.max(0, ms) / 1000);
  return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
}
export function breathPhase(ms) {
  const phase = (ms % 10000) / 10000;
  return { inhaling: phase < 0.5, scale: 0.8 - 0.2 * Math.cos(phase * 2 * Math.PI) };
}
export function roomToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) =>
    v.toString(16).padStart(2, '0')
  ).join('');
}

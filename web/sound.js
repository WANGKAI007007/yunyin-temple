// Web Audio effects. Decode local cues and generate the ambient bed on user input.
const sr = 22050,
  tau = 2 * Math.PI,
  random = (a, b) => a + (b - a) * Math.random();
let ctx,
  bed,
  water,
  insects,
  bronze,
  lastHit = -100;
const voices = new Set();
// Fetch bytes without opening an audio device. Decode on the first gesture.
// The server never receives interaction logs or request parameters.
const files = new Map();
const decoded = new Map();
let weather = 'clear',
  lastDrum = -100,
  played = 0;
function bytes(name) {
  if (!files.has(name))
    files.set(
      name,
      fetch(new URL('./audio/' + name + '.mp3', import.meta.url))
        .then((r) => {
          if (!r.ok) throw Error('Unavailable sound');
          return r.arrayBuffer();
        })
        .catch(() => {
          files.delete(name);
          return null;
        })
    );
  return files.get(name);
}
export function prepareSounds() {
  if (navigator.connection?.saveData) return;
  bytes('gong');
  bytes('drum');
}
function sample(name) {
  if (!decoded.has(name))
    decoded.set(
      name,
      bytes(name)
        .then(
          (b) =>
            b &&
            new Promise((resolve, reject) => {
              ctx.decodeAudioData(b.slice(0), resolve, reject);
            })
        )
        .catch(() => null)
        .then((value) => {
          if (!value) decoded.delete(name);
          return value;
        })
    );
  return decoded.get(name);
}
export function soundWeather(next) {
  if (weather === next) return;
  weather = next;
  if (bed?.on) mixSky(bed);
}
function mixSky(b) {
  const wet = weather === 'summer',
    cold = weather === 'winter';
  const fade = (node, v) => node.gain.setTargetAtTime(v, ctx.currentTime, 0.28);
  fade(b.dark, b.night && !cold && !wet ? 1 : 0);
  fade(b.day, !b.night && !wet ? (cold ? 0.37 : 1) : 0);
  fade(b.stream, wet ? 0.31 : cold ? 0.47 : 1);
  fade(b.shower, wet ? 0.81 : 0);
  if (wet && !b.rain)
    sample('rain').then((buf) => {
      if (!buf || b !== bed || !b.on || b.rain || weather !== 'summer') return;
      b.rain = play(buf, b.shower, true);
    });
  clearTimeout(b.dry);
  if (!wet && b.rain)
    b.dry = setTimeout(() => {
      if (b === bed && weather !== 'summer' && b.rain) {
        b.rain.stop();
        b.rain = null;
      }
    }, 2100);
  birds(b);
}
export function silenceStrikes() {
  played++;
  if (!ctx) return;
  for (const src of voices) {
    src.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.025);
    src.stop(ctx.currentTime + 0.16);
  }
  voices.clear();
}

function unlock() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return false;
  try {
    if (!ctx || ctx.state === 'closed') {
      ctx = new Audio();
      lastHit = lastDrum = -100;
      const silent = ctx.createBufferSource();
      silent.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      silent.connect(ctx.destination);
      silent.start(0);
    }
    if (ctx.state !== 'running') ctx.resume()?.catch(() => {});
    return true;
  } catch {
    return false;
  }
}
function gain(to, value) {
  const g = ctx.createGain();
  g.gain.value = value;
  g.connect(to);
  return g;
}
function play(buf, to, loop = false) {
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = loop;
  src.connect(to);
  src.onended = () => {
    src.disconnect();
    voices.delete(src);
  };
  src.start();
  return src;
}
function stereo(seconds, fill) {
  const buf = ctx.createBuffer(2, Math.round(sr * seconds), sr);
  for (let c = 0; c < 2; c++) fill(buf.getChannelData(c), c);
  return buf;
}
// Two overlapping timescales of filtered leaf noise and scattered water droplets.
function brook() {
  return stereo(12.1, (out, c) => {
    const x = new Float32Array(out.length + sr);
    let deep = 0,
      wind = 0,
      leaf = 0,
      water = 0;
    for (let i = 0; i < x.length; i++) {
      let n = Math.random() * 2 - 1,
        t = i / sr;
      deep += 0.014 * (n - deep);
      wind += 0.082 * (n - wind);
      leaf += 0.32 * (n - leaf);
      water += 0.58 * (n - water);
      let sway = 0.73 + 0.21 * Math.sin(t * 1.33 + 0.3 * c) + 0.14 * Math.sin(0.88 * t + 1.26 * c);
      x[i] = sway * (0.119 * (wind - deep) + 0.025 * (leaf - wind)) + 0.019 * (water - leaf);
    }
    for (let i = 0; i < x.length; i += Math.floor(random(30, 490))) {
      let f = (random(480, 2450) * tau) / sr,
        vol = random(0.004, 0.021),
        phase = 0,
        life = random(0.992, 0.998);
      for (let j = 0; j < 900 && i + j < x.length; j++) {
        phase += f;
        f *= 1.00037;
        x[i + j] += vol * Math.sin(phase) * Math.min(1, j * 0.05);
        vol *= life;
      }
    }
    for (let i = 0; i < out.length; i++) {
      let u = Math.min(1, i / sr);
      out[i] = i < sr ? x[i] * Math.sqrt(u) + x[out.length + i] * Math.sqrt(1 - u) : x[i];
    }
  });
}
function cricket() {
  return stereo(7.35, (out, c) => {
    for (let t = 0.08; t < 7; t += random(0.39, 0.84)) {
      let f = random(3875, 3945) + c * 486,
        amp = random(0.0033, 0.0084);
      for (let n = 0; n < 4; n++) {
        let a = Math.round((t + n * 0.047) * sr);
        for (let i = 0; i < 720; i++) {
          let x = i / 720;
          out[a + i] += amp * Math.sin((tau * (f - 83 * x) * i) / sr) * Math.sin(Math.PI * x) ** 2;
        }
      }
    }
  });
}
function birds(b) {
  clearTimeout(b.chirp);
  if (b.night || !b.on || weather === 'summer') return;
  b.chirp = setTimeout(
    () => {
      if (b !== bed || !b.on || b.night) return;
      if (ctx.state === 'running' && !document.hidden) {
        const pan = random(0.24, 0.76),
          freq = random(1740, 3140),
          calls = [];
        for (let t = 0.03; t < 0.57; t += random(0.17, 0.34))
          calls.push([
            Math.floor(sr * t),
            random(0.09, 0.21),
            freq * random(0.9, 1.1),
            random(-860, 430),
          ]);
        let bird = stereo(1.1, (out, c) => {
          for (let [start, duration, f, sweep] of calls) {
            let phase = 0;
            for (let i = 0; i < duration * sr; i++) {
              let u = i / (duration * sr);
              phase +=
                (tau * (f + sweep * u + 495 * Math.sin(Math.PI * u) + 79 * Math.sin(19 * u))) / sr;
              let y = 0.024 * Math.sin(phase) * Math.sin(Math.PI * u) ** 2;
              out[start + i] += y * (c ? pan : 1 - pan);
              out[start + i + 3400] += y * 0.11;
            }
          }
        });
        play(bird, b.day);
      }
      birds(b);
    },
    random(4700, 13900)
  );
}
export function ambient(on, night = false) {
  if (on && !unlock()) return;
  if (!bed && !on) return;
  if (!bed) {
    const master = gain(ctx.destination, 0),
      dark = gain(master, 0),
      day = gain(master, 1);
    water ??= brook();
    insects ??= cricket();
    const stream = gain(master, 1),
      shower = gain(master, 0);
    bed = {
      master,
      dark,
      day,
      stream,
      shower,
      flow: play(water, stream, true),
      bugs: play(insects, dark, true),
    };
  }
  const b = bed;
  if (b.on === on && b.night === night) return;
  clearTimeout(b.stop);
  b.on = on;
  b.night = night;
  const fade = (node, value) => node.gain.setTargetAtTime(value, ctx.currentTime, 0.19);
  fade(b.master, on ? 1 : 0);
  if (on) mixSky(b);
  else clearTimeout(b.chirp);
  if (!on)
    b.stop = setTimeout(() => {
      if (b !== bed || b.on) return;
      clearTimeout(b.dry);
      b.rain?.stop();
      b.stream.disconnect();
      b.shower.disconnect();
      b.flow.stop();
      b.bugs.stop();
      b.master.disconnect();
      b.day.disconnect();
      b.dark.disconnect();
      bed = null;
    }, 1400);
}
// Inharmonic bronze resonances in near-split pairs. A wooden impact excites
// the short upper modes first, followed by the slowly beating shell.
function bell() {
  const dry = new Float32Array(sr * 12);
  for (const [hz, level, decay, attack] of [
    [86.2, 0.096, 3.14, 0.037],
    [86.92, 0.054, 2.81, 0.044],
    [148.4, 0.079, 2.11, 0.026],
    [149.52, 0.048, 2.47, 0.023],
    [205.1, 0.075, 2.07, 0.016],
    [207.04, 0.038, 1.88, 0.024],
    [328.6, 0.057, 1.55, 0.011],
    [330.37, 0.025, 1.27, 0.015],
    [473.7, 0.032, 1.1, 0.009],
    [610.9, 0.026, 0.81, 0.007],
    [759.1, 0.019, 0.52, 0.006],
    [923.4, 0.018, 0.4, 0.005],
    [1273.1, 0.012, 0.24, 0.003],
    [1593.2, 0.01, 0.15, 0.003],
    [2274.2, 0.009, 0.13, 0.003],
    [110.8, 0.155, 0.046, 0.003],
    [247.4, 0.071, 0.032, 0.001],
  ]) {
    let a = level,
      k = Math.exp(-1 / (sr * decay)),
      r = Math.exp(-1 / (sr * attack)),
      h = 1;
    let step = (tau * hz) / sr,
      co = 2 * Math.cos(step),
      prev = -Math.sin(step),
      y = 0;
    for (let i = 0; i < dry.length && a > 0.00003; i++) {
      dry[i] += a * (1 - h) * y;
      let next = co * y - prev;
      prev = y;
      y = next;
      a *= k;
      h *= r;
    }
  }
  let wood = 0;
  for (let i = 0; i < 3400; i++) {
    wood += 0.31 * (Math.random() - 0.5 - wood);
    dry[i] += 0.51 * wood * Math.min(1, i / 32) * Math.exp(-i / 408);
  }
  return stereo(12, (out, c) => {
    const d1 = c ? 817 : 993,
      d2 = c ? 2113 : 1760,
      d3 = c ? 4112 : 4827;
    for (let i = 0; i < dry.length; i++) {
      const y =
        dry[i] + 0.21 * (dry[i - d1] || 0) + 0.14 * (dry[i - d2] || 0) + 0.25 * (out[i - d3] || 0);
      out[i] = y * Math.min(1, (dry.length - i) / sr);
    }
  });
}
// A tap is a single requested sound, independent of continuous ambience.
export async function strike(kind = 'gong') {
  const drum = kind === 'drum';
  if (!unlock() || ctx.currentTime - (drum ? lastDrum : lastHit) < (drum ? 0.36 : 0.58)) return false;
  if (drum) lastDrum = ctx.currentTime;
  else lastHit = ctx.currentTime;
  const ticket = played;
  const clip = await sample(drum ? 'drum' : 'gong');
  if (ticket !== played || document.hidden) return false;
  if (!clip && drum) return false;
  if (!clip) bronze ??= bell();
  if (voices.size >= 4) {
    const oldest = voices.values().next().value;
    oldest.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    oldest.stop(ctx.currentTime + 0.35);
    voices.delete(oldest);
  }
  const bus = gain(ctx.destination, clip ? (drum ? 0.72 : 0.5) : 0.82);
  const src = play(clip || bronze, bus);
  src.bus = bus;
  voices.add(src);
  src.onended = () => {
    voices.delete(src);
    src.disconnect();
    bus.disconnect();
  };
  return true;
}

// Single, dry, inharmonic wooden bead impact. Follows ambient sound preference.
export function beadTap() {
  if (!unlock()) return;
  for (const [f, a, s] of [
    [760, 0.052, 0.048],
    [1890, 0.015, 0.022],
    [430, 0.023, 0.033],
  ]) {
    const o = ctx.createOscillator(),
      g = ctx.createGain(),
      t = ctx.currentTime;
    o.frequency.value = f;
    g.gain.setValueAtTime(a, t);
    g.gain.exponentialRampToValueAtTime(0.00001, t + s * 3);
    o.connect(g).connect(ctx.destination);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
    o.start(t);
    o.stop(t + s * 3);
  }
}

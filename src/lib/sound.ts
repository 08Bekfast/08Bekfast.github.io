// Synthesized UI sounds (Web Audio, no sample files).
// The mouse click is modelled as a one-button mouse microswitch: a sharp
// contact transient, two damped plastic-shell resonances and a faint low
// "body" thump; the release is shorter, higher and quieter than the press.
let ctx: AudioContext | null = null;
let buffers: { down: AudioBuffer; up: AudioBuffer } | null = null;
export const sound = { enabled: true };

type Mode = { len: number; noise: number; noiseTau: number; modes: [freq: number, amp: number, tau: number][] };

const DOWN: Mode = {
  len: 0.035,
  noise: 0.9,
  noiseTau: 0.0005,
  modes: [
    [2750, 0.55, 0.0032],
    [5400, 0.3, 0.0016],
    [1250, 0.18, 0.005],
    [170, 0.22, 0.009],
  ],
};
const UP: Mode = {
  len: 0.025,
  noise: 0.6,
  noiseTau: 0.0004,
  modes: [
    [3300, 0.4, 0.0024],
    [6100, 0.22, 0.0012],
    [210, 0.1, 0.006],
  ],
};

function render(c: AudioContext, m: Mode) {
  const sr = c.sampleRate;
  const n = Math.ceil(m.len * sr);
  const buf = c.createBuffer(1, n, sr);
  const out = buf.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    // ~0.3 ms attack so the transient doesn't read as a digital tick
    const atk = Math.min(1, t / 0.0003);
    let v = (Math.random() * 2 - 1) * m.noise * Math.exp(-t / m.noiseTau);
    for (const [f, a, tau] of m.modes) v += a * Math.sin(2 * Math.PI * f * t) * Math.exp(-t / tau);
    out[i] = v * atk;
    peak = Math.max(peak, Math.abs(out[i]));
  }
  for (let i = 0; i < n; i++) out[i] /= peak;
  return buf;
}

function audio() {
  if (typeof window === "undefined") return null;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  buffers ??= { down: render(ctx, DOWN), up: render(ctx, UP) };
  return ctx;
}

function shoot(buf: AudioBuffer, gain: number) {
  const c = ctx!;
  const src = c.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = 0.96 + Math.random() * 0.08; // no two clicks identical
  const g = c.createGain();
  g.gain.value = gain * (0.9 + Math.random() * 0.2);
  // small-speaker colour: roll off the extreme lows and highs
  const hp = c.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 120;
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 9000;
  src.connect(hp).connect(lp).connect(g).connect(c.destination);
  src.start();
}

/** Mouse button pressed / released. */
export function clickDown() {
  if (!sound.enabled) return;
  try {
    if (audio()) shoot(buffers!.down, 0.32);
  } catch {}
}
export function clickUp() {
  if (!sound.enabled) return;
  try {
    if (audio()) shoot(buffers!.up, 0.2);
  } catch {}
}

type Kind = "error" | "eat";

export function play(kind: Kind) {
  if (!sound.enabled) return;
  try {
    const c = audio();
    if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    const [f0, f1, dur] = kind === "error" ? [220, 180, 0.12] : [980, 1300, 0.04];
    o.type = "square";
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.04, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.01);
  } catch {}
}

/**
 * Sounds for the intro film. Browsers block audio until the visitor has
 * interacted, so on a first visit the film is silent; on a replay it isn't.
 */
export function foley(kind: "step" | "sit" | "power" | "off") {
  if (!sound.enabled || typeof navigator === "undefined" || !navigator.userActivation?.hasBeenActive) return;
  try {
    const c = audio();
    if (!c) return;
    const t = c.currentTime;
    const thump = (f0: number, f1: number, dur: number, gain: number, type: OscillatorType = "sine", at = t) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, at);
      o.frequency.exponentialRampToValueAtTime(f1, at + dur);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(gain, at + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      o.connect(g).connect(c.destination);
      o.start(at);
      o.stop(at + dur + 0.02);
    };
    if (kind === "step") thump(105 + Math.random() * 20, 55, 0.11, 0.12);
    if (kind === "sit") {
      thump(90, 45, 0.2, 0.16);
      thump(420, 310, 0.16, 0.012, "sawtooth", t + 0.08);
    }
    if (kind === "power") {
      shoot(buffers!.down, 0.45);
      thump(120, 42, 0.5, 0.2); // degauss
      thump(100, 98, 1.1, 0.03, "triangle", t + 0.05);
    }
    if (kind === "off") {
      shoot(buffers!.down, 0.4);
      thump(900, 60, 0.35, 0.05);
    }
  } catch {}
}

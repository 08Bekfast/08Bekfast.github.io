// Tiny synthesized UI sounds (Web Audio). Off by default; the store flips `enabled`.
let ctx: AudioContext | null = null;
export const sound = { enabled: false };

type Kind = "click" | "open" | "close" | "error" | "eat";

export function play(kind: Kind) {
  if (!sound.enabled || typeof window === "undefined") return;
  try {
    ctx ??= new AudioContext();
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const spec: Record<Kind, [OscillatorType, number, number, number]> = {
      click: ["square", 1800, 1800, 0.018],
      open: ["triangle", 520, 880, 0.07],
      close: ["triangle", 700, 380, 0.06],
      error: ["square", 220, 180, 0.12],
      eat: ["square", 980, 1300, 0.04],
    };
    const [type, f0, f1, dur] = spec[kind];
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(kind === "click" ? 0.025 : 0.05, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.01);
  } catch {}
}

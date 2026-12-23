/** One pixel per clock through five valid/ready stages; demosaic waits on a line buffer. */
export const W = 22, H = 13, TOTAL = W * H;
export const STAGES = ["BLC", "Demosaic", "AWB", "CCM", "Gamma"] as const;

type RGB = [number, number, number];
const lin = (v: number) => Math.pow(v, 2.2);
const css = (c: RGB) => `rgb(${c.map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255)).join(",")})`;
export const bayer = (x: number, y: number) => (y % 2 === 0 ? (x % 2 === 0 ? 0 : 1) : x % 2 === 0 ? 1 : 2);

function scene(u: number, v: number): RGB {
  const ridge = (b: number, a: number, f: number, p: number) => b + a * Math.sin(u * f + p) + a * 0.5 * Math.sin(u * f * 2.3 + p * 2);
  if (Math.hypot((u - 0.74) * 1.7, v - 0.22) < 0.11) return [1, 0.92, 0.7];
  if (v > ridge(0.84, 0.03, 6, 1)) return [0.2, 0.32, 0.18];
  if (v > ridge(0.66, 0.06, 5, 2.4)) return [0.33, 0.4, 0.46];
  if (v > ridge(0.45, 0.1, 7, 0.4)) return v < ridge(0.45, 0.1, 7, 0.4) + 0.12 ? [0.95, 0.96, 0.98] : [0.5, 0.5, 0.6];
  return [0.35 + v * 0.9, 0.55 + v * 0.35, 0.86 - v * 0.25];
}
const MIX = [[0.78, 0.18, 0.04], [0.14, 0.74, 0.12], [0.03, 0.25, 0.72]];
const SENS = [0.52, 1, 0.64];

/** Colour of every pixel after each stage. Index 0 is the raw sensor value. */
export const LOOK: string[][] = (() => {
  const src: RGB[] = [], raw: number[] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const l = scene((x + 0.5) / W, (y + 0.5) / H).map(lin) as RGB;
      const s = MIX.map((r, k) => (r[0] * l[0] + r[1] * l[1] + r[2] * l[2]) * SENS[k]) as RGB;
      src.push(s);
      raw.push(s[bayer(x, y)]);
    }
  const at = (x: number, y: number) => raw[(y < 0 ? -y : y >= H ? 2 * H - 2 - y : y) * W + (x < 0 ? -x : x >= W ? 2 * W - 2 - x : x)];
  const dem = raw.map((v, i): RGB => {
    const x = i % W, y = Math.floor(i / W), c = bayer(x, y);
    const cross = (at(x - 1, y) + at(x + 1, y) + at(x, y - 1) + at(x, y + 1)) / 4;
    const diag = (at(x - 1, y - 1) + at(x + 1, y - 1) + at(x - 1, y + 1) + at(x + 1, y + 1)) / 4;
    const hz = (at(x - 1, y) + at(x + 1, y)) / 2, vt = (at(x, y - 1) + at(x, y + 1)) / 2;
    if (c === 0) return [v, cross, diag];
    if (c === 2) return [diag, cross, v];
    return y % 2 === 0 ? [hz, v, vt] : [vt, v, hz];
  });
  const awb = dem.map((c): RGB => [c[0] / SENS[0], c[1], c[2] / SENS[2]]);
  const ccm = awb.map(([r, g, b]): RGB => [1.34 * r - 0.319 * g - 0.021 * b, -0.259 * r + 1.494 * g - 0.235 * b, 0.034 * r - 0.505 * g + 1.471 * b]);
  const gam = ccm.map((c) => c.map((v) => Math.pow(Math.max(0, v), 1 / 2.2)) as RGB);
  const mosaic = (gain: number, off: number) => raw.map((v, i) => {
    const c: RGB = [0, 0, 0];
    c[bayer(i % W, Math.floor(i / W))] = v * gain + off;
    return css(c);
  });
  return [mosaic(1.1, 0.1), mosaic(1.2, 0), dem.map(css), awb.map(css), ccm.map(css), gam.map(css)];
})();

export type Sample = { valid: boolean; ready: boolean; sof: boolean; eol: boolean; px: number };

export class Stream {
  next = 0; // next pixel the sensor sends
  reg: (number | null)[] = [null, null, null, null, null];
  lines: number[] = [];
  out: number[] = [];
  cycle = 0;
  stalled = 0;
  wave: Sample[] = [];
  jitter = false;
  hold = false;
  private idle = 0;
  private busy = 0;

  constructor() {
    for (let i = 0; i < 150; i++) this.tick(); // open with part of a frame through
  }

  tick() {
    this.cycle++;
    const R = this.reg, last = R.length - 1;
    if (this.jitter) {
      if (this.busy > 0) this.busy--;
      else if (Math.random() < 0.12) this.busy = 2 + Math.floor(Math.random() * 7);
    } else this.busy = 0;
    const ready = !this.hold && this.busy === 0;
    const px = R[last];
    this.wave.push({ valid: px !== null, ready, sof: px === 0, eol: px !== null && px % W === W - 1, px: px ?? -1 });
    if (this.wave.length > 90) this.wave.shift();
    if (px !== null) {
      if (ready) {
        this.out.push(px);
        R[last] = null;
      } else this.stalled++;
    }
    for (let k = last; k > 1; k--) if (R[k] === null && R[k - 1] !== null) [R[k], R[k - 1]] = [R[k - 1], null];
    // Demosaic: a pixel leaves once the row below it has arrived (3×3 window)
    if (R[1] === null && this.lines.length) {
      const n = this.lines[0];
      if (this.next - (R[0] !== null ? 1 : 0) >= Math.min(TOTAL, n + W + 2)) R[1] = this.lines.shift()!;
    }
    if (R[0] !== null && this.lines.length < W + 3) {
      this.lines.push(R[0]);
      R[0] = null;
    }
    if (R[0] === null && this.next < TOTAL) R[0] = this.next++;
    if (this.out.length === TOTAL && ++this.idle > 30) {
      this.next = 0;
      this.out = [];
      this.lines = [];
      this.idle = 0;
    }
  }
}

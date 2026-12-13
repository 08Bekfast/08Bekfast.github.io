/**
 * Client-side camera ISP model, stage by stage, on Float32 buffers.
 *
 *   source sRGB ──decode──▶ linear ──sensor model──▶ RGGB mosaic (+ noise, + pedestal)
 *   ▶ BLC ▶ bilinear demosaic ▶ AWB (grey-world / manual) ▶ 3×3 CCM ▶ gamma LUT ▶ sRGB-ish out
 *
 * Values are kept on a 0–255 scale. Each stage is cached and only recomputed when
 * its own parameters (or an earlier stage) change, so sliders stay interactive.
 */

export const STAGES = [
  { id: "raw", label: "RAW Bayer" },
  { id: "blc", label: "BLC" },
  { id: "demosaic", label: "Demosaic" },
  { id: "awb", label: "AWB" },
  { id: "ccm", label: "CCM" },
  { id: "gamma", label: "Final Gamma" },
] as const;
export type StageId = (typeof STAGES)[number]["id"];

export type IspParams = {
  blc: number; // black level register, 0–40
  pedestal: boolean; // sensor adds a black-level offset
  noise: boolean; // shot + read noise
  awbAuto: boolean; // grey-world on/off
  rGain: number; // manual gains, used when awbAuto is off
  bGain: number;
  ccm: number; // CCM strength: 0 = identity, 1 = calibrated, >1 = oversaturated
  gamma: number; // 1.0–2.8
};

export const PEDESTAL = 16;
export const DEFAULTS: IspParams = { blc: PEDESTAL, pedestal: true, noise: true, awbAuto: true, rGain: 1, bGain: 1, ccm: 1, gamma: 2.2 };

/* Sensor model: colour-filter crosstalk (rows sum to 1) and per-channel sensitivity. */
const CROSS = [
  [0.72, 0.22, 0.06],
  [0.14, 0.72, 0.14],
  [0.06, 0.26, 0.68],
];
const SENS = [0.5, 1.0, 0.66];
const FULL = 235; // linear white lands here before the pedestal

function invert3(m: number[][]) {
  const [a, b, c] = m[0], [d, e, f] = m[1], [g, h, i] = m[2];
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
  const det = a * A + b * B + c * C;
  return [
    [A / det, -(b * i - c * h) / det, (b * f - c * e) / det],
    [B / det, (a * i - c * g) / det, -(a * f - c * d) / det],
    [C / det, -(a * h - b * g) / det, (a * e - b * d) / det],
  ];
}
/** The calibrated CCM undoes the crosstalk. */
export const CCM_CAL = invert3(CROSS);

const DECODE = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  DECODE[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function gaussField(n: number, seed: number) {
  const out = new Float32Array(n);
  let s = seed >>> 0;
  const rnd = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (((t ^ (t >>> 14)) >>> 0) + 1) / 4294967297;
  };
  for (let i = 0; i < n; i += 2) {
    const r = Math.sqrt(-2 * Math.log(rnd())), th = 2 * Math.PI * rnd();
    out[i] = r * Math.cos(th);
    if (i + 1 < n) out[i + 1] = r * Math.sin(th);
  }
  return out;
}

const cfa = (x: number, y: number) => ((y & 1) === 0 ? ((x & 1) === 0 ? 0 : 1) : (x & 1) === 0 ? 1 : 2);

export class IspEngine {
  w = 0;
  h = 0;
  private src = new Uint8ClampedArray(0);
  private noiseF = new Float32Array(0);
  private raw = new Float32Array(0);
  private blcB = new Float32Array(0);
  private dem = new Float32Array(0);
  private awbB = new Float32Array(0);
  private ccmB = new Float32Array(0);
  out = new ImageData(1, 1);
  private view = new ImageData(1, 1);
  private keys = ["", "", "", "", "", ""];
  hist = { r: new Uint32Array(256), g: new Uint32Array(256), b: new Uint32Array(256) };
  greyWorld = { r: 1, b: 1 };
  gains = { r: 1, b: 1 };
  ms = 0;

  get ready() {
    return this.w > 0;
  }

  setSource(img: ImageData) {
    this.w = img.width;
    this.h = img.height;
    const n = this.w * this.h;
    this.src = img.data;
    this.noiseF = gaussField(n, 0x15b);
    this.raw = new Float32Array(n);
    this.blcB = new Float32Array(n);
    this.dem = new Float32Array(n * 3);
    this.awbB = new Float32Array(n * 3);
    this.ccmB = new Float32Array(n * 3);
    this.out = new ImageData(this.w, this.h);
    this.view = new ImageData(this.w, this.h);
    this.keys = ["", "", "", "", "", ""];
  }

  process(p: IspParams) {
    const t0 = performance.now();
    const k = [
      `${p.pedestal}${p.noise}`,
      `${p.blc}`,
      "dem", // depends only on earlier stages
      p.awbAuto ? "auto" : `${p.rGain},${p.bGain}`,
      `${p.ccm}`,
      `${p.gamma}`,
    ];
    let dirty = false;
    const steps = [() => this.sensor(p), () => this.blc(p.blc), () => this.demosaic(), () => this.awb(p), () => this.ccm(p.ccm), () => this.gamma(p.gamma)];
    for (let i = 0; i < 6; i++) {
      if (dirty || this.keys[i] !== k[i] || this.keys[i] === "") {
        dirty = true;
        steps[i]();
        this.keys[i] = k[i];
      }
    }
    this.ms = performance.now() - t0;
  }

  private sensor(p: IspParams) {
    const { w, h, src, raw, noiseF } = this;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x, j = i * 4, ch = cfa(x, y);
        const m = CROSS[ch];
        let v = (m[0] * DECODE[src[j]] + m[1] * DECODE[src[j + 1]] + m[2] * DECODE[src[j + 2]]) * SENS[ch] * FULL;
        if (p.noise) v += noiseF[i] * (0.55 * Math.sqrt(v) + 0.9);
        if (p.pedestal) v += PEDESTAL;
        raw[i] = v < 0 ? 0 : v > 255 ? 255 : v;
      }
  }

  private blc(b: number) {
    const { raw, blcB } = this;
    const k = 255 / (255 - b);
    for (let i = 0; i < raw.length; i++) {
      const v = raw[i] - b;
      blcB[i] = v > 0 ? v * k : 0;
    }
  }

  /** Bilinear RGGB demosaic. Edges mirror by two pixels so CFA parity is preserved. */
  private demosaic() {
    const { w, h, blcB: s, dem } = this;
    for (let y = 0; y < h; y++) {
      const yu = (y > 0 ? y - 1 : 1) * w, yc = y * w, yd = (y < h - 1 ? y + 1 : y - 1) * w;
      const evenRow = (y & 1) === 0;
      for (let x = 0; x < w; x++) {
        const xl = x > 0 ? x - 1 : 1, xr = x < w - 1 ? x + 1 : x - 1;
        const c = s[yc + x];
        const cross = (s[yu + x] + s[yd + x] + s[yc + xl] + s[yc + xr]) * 0.25;
        const diag = (s[yu + xl] + s[yu + xr] + s[yd + xl] + s[yd + xr]) * 0.25;
        const horiz = (s[yc + xl] + s[yc + xr]) * 0.5;
        const vert = (s[yu + x] + s[yd + x]) * 0.5;
        const o = (yc + x) * 3;
        const evenCol = (x & 1) === 0;
        if (evenRow && evenCol) { dem[o] = c; dem[o + 1] = cross; dem[o + 2] = diag; } // R site
        else if (!evenRow && !evenCol) { dem[o] = diag; dem[o + 1] = cross; dem[o + 2] = c; } // B site
        else if (evenRow) { dem[o] = horiz; dem[o + 1] = c; dem[o + 2] = vert; } // G on R row
        else { dem[o] = vert; dem[o + 1] = c; dem[o + 2] = horiz; } // G on B row
      }
    }
  }

  private awb(p: IspParams) {
    const { dem, awbB } = this;
    let sr = 0, sg = 0, sb = 0;
    for (let o = 0; o < dem.length; o += 9) {
      const r = dem[o], g = dem[o + 1], b = dem[o + 2];
      if (r > 245 || g > 245 || b > 245 || r + g + b < 3) continue; // skip clipped and black
      sr += r; sg += g; sb += b;
    }
    this.greyWorld = { r: sr > 0 ? sg / sr : 1, b: sb > 0 ? sg / sb : 1 };
    const gr = p.awbAuto ? this.greyWorld.r : p.rGain;
    const gb = p.awbAuto ? this.greyWorld.b : p.bGain;
    this.gains = { r: gr, b: gb };
    for (let o = 0; o < dem.length; o += 3) {
      awbB[o] = dem[o] * gr;
      awbB[o + 1] = dem[o + 1];
      awbB[o + 2] = dem[o + 2] * gb;
    }
  }

  private ccm(strength: number) {
    const M = CCM_CAL.map((row, r) => row.map((v, c) => (r === c ? 1 : 0) + strength * (v - (r === c ? 1 : 0))));
    const { awbB: s, ccmB } = this;
    for (let o = 0; o < s.length; o += 3) {
      const r = s[o], g = s[o + 1], b = s[o + 2];
      ccmB[o] = M[0][0] * r + M[0][1] * g + M[0][2] * b;
      ccmB[o + 1] = M[1][0] * r + M[1][1] * g + M[1][2] * b;
      ccmB[o + 2] = M[2][0] * r + M[2][1] * g + M[2][2] * b;
    }
  }

  private gamma(g: number) {
    const lut = new Uint8ClampedArray(1024);
    for (let k = 0; k < 1024; k++) lut[k] = Math.round(255 * Math.pow(k / 1023, 1 / g));
    const { ccmB: s, out, hist } = this;
    hist.r.fill(0); hist.g.fill(0); hist.b.fill(0);
    const d = out.data;
    for (let i = 0, o = 0; o < s.length; i += 4, o += 3) {
      const r = lut[s[o] <= 0 ? 0 : s[o] >= 255 ? 1023 : (s[o] * 4.0118) | 0];
      const gg = lut[s[o + 1] <= 0 ? 0 : s[o + 1] >= 255 ? 1023 : (s[o + 1] * 4.0118) | 0];
      const b = lut[s[o + 2] <= 0 ? 0 : s[o + 2] >= 255 ? 1023 : (s[o + 2] * 4.0118) | 0];
      d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
      hist.r[r]++; hist.g[gg]++; hist.b[b]++;
    }
  }

  /** Display image for any stage. Mosaic stages show each photosite in its filter colour. */
  stageImage(stage: StageId): ImageData {
    if (stage === "gamma") return this.out;
    const d = this.view.data;
    const { w, h } = this;
    if (stage === "raw" || stage === "blc") {
      const s = stage === "raw" ? this.raw : this.blcB;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = y * w + x, j = i * 4, ch = cfa(x, y), v = s[i];
          d[j] = ch === 0 ? v : 0; d[j + 1] = ch === 1 ? v : 0; d[j + 2] = ch === 2 ? v : 0; d[j + 3] = 255;
        }
    } else {
      const s = stage === "demosaic" ? this.dem : stage === "awb" ? this.awbB : this.ccmB;
      for (let i = 0, o = 0; o < s.length; i += 4, o += 3) {
        d[i] = s[o]; d[i + 1] = s[o + 1]; d[i + 2] = s[o + 2]; d[i + 3] = 255;
      }
    }
    return this.view;
  }
}

/** Loads an image URL into ImageData, downscaled to fit maxW×maxH, even dimensions (whole Bayer quads). */
export function loadImageData(src: string, maxW = 720, maxH = 540): Promise<ImageData> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (/^https?:/.test(src) && !src.startsWith(location.origin)) img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => {
      const k = Math.min(1, maxW / img.naturalWidth, maxH / img.naturalHeight);
      const w = Math.max(2, Math.round((img.naturalWidth * k) / 2) * 2);
      const h = Math.max(2, Math.round((img.naturalHeight * k) / 2) * 2);
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d", { willReadFrequently: true })!;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, w, h);
      try {
        resolve(ctx.getImageData(0, 0, w, h));
      } catch {
        reject(new Error("That image is on another site that blocks pixel access. Save it and drop the file instead."));
      }
    };
    img.onerror = () => reject(new Error("Could not decode that image."));
    img.src = src;
  });
}

export const q88 = (g: number) => "0x" + Math.round(g * 256).toString(16).toUpperCase().padStart(4, "0");
export const hex = (v: number, n = 3) => "0x" + Math.round(v).toString(16).toUpperCase().padStart(n, "0");

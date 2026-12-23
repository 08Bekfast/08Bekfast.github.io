/** 16-cell series pack: OCV curve, internal resistance, passive balancing and a protection state machine. */
export const N = 16;
export const LIMITS = { ov: 4.2, ovRelease: 4.15, uv: 2.9, uvRelease: 3.1, balStart: 0.004, bleedOhm: 33 };
const CAP_AH = 4.2, R_INT = 0.018;
const OCV: [number, number][] = [[0, 2.8], [0.04, 3.2], [0.1, 3.42], [0.25, 3.58], [0.45, 3.68], [0.6, 3.82], [0.8, 4.02], [0.93, 4.12], [1, 4.2], [1.08, 4.32]];

export type Mode = "charge" | "rest" | "drive";
export type Fault = null | { kind: "OV" | "UV"; cell: number };

export const ocv = (soc: number) => {
  const s = Math.min(1.08, Math.max(0, soc));
  for (let i = 1; i < OCV.length; i++)
    if (s <= OCV[i][0]) {
      const [a, va] = OCV[i - 1], [b, vb] = OCV[i];
      return va + ((vb - va) * (s - a)) / (b - a);
    }
  return OCV[OCV.length - 1][1];
};
export const socAt = (v: number) => {
  let lo = 0, hi = 1.08;
  for (let i = 0; i < 30; i++) {
    const m = (lo + hi) / 2;
    if (ocv(m) < v) lo = m;
    else hi = m;
  }
  return lo;
};

const START = [0.62, 0.6, 0.63, 0.615, 0.595, 0.64, 0.61, 0.62, 0.57, 0.625, 0.605, 0.63, 0.615, 0.6, 0.62, 0.61];

export class Pack {
  soc = [...START];
  v = START.map(ocv);
  bleed = new Array<boolean>(N).fill(false);
  mode: Mode = "charge";
  balance = true;
  fault: Fault = null;
  current = 0;
  closed = true;
  hist: number[] = []; // spread between highest and lowest cell, mV
  private acc = 0;

  constructor() {
    for (let i = 0; i < 300; i++) this.step(2); // open mid-charge, not on a blank chart
  }
  reset() {
    this.soc = [...START];
    this.fault = null;
    this.closed = true;
    this.hist = [];
  }
  setCell(i: number, volts: number) {
    this.soc[i] = socAt(volts);
  }
  /** dt is simulated seconds. */
  step(dt: number) {
    // Constant current, then taper so the highest cell settles just under the limit
    const taper = (LIMITS.ov - 0.01 - Math.max(...this.soc.map(ocv))) / R_INT;
    const want = this.mode === "charge" ? Math.max(0, Math.min(4, taper)) : this.mode === "drive" ? -9 : 0;
    if (this.fault) {
      // Latched until the cell recovers past the release threshold
      const cell = this.v[this.fault.cell];
      if (this.fault.kind === "OV" ? cell < LIMITS.ovRelease : cell > LIMITS.uvRelease) this.fault = null;
    }
    this.closed = !this.fault || (this.fault.kind === "OV" ? this.mode === "drive" : this.mode === "charge");
    this.current = this.closed ? want : 0;
    const min = Math.min(...this.v);
    for (let i = 0; i < N; i++) {
      const rest = ocv(this.soc[i]);
      this.bleed[i] = this.balance && this.mode !== "drive" && this.v[i] - min > LIMITS.balStart * (this.bleed[i] ? 0.5 : 1);
      const ib = this.bleed[i] ? (rest / LIMITS.bleedOhm) : 0;
      this.soc[i] = Math.min(1.08, Math.max(0, this.soc[i] + ((this.current - ib) * dt) / 3600 / CAP_AH));
      this.v[i] = ocv(this.soc[i]) + this.current * R_INT;
      if (!this.fault && this.v[i] > LIMITS.ov) this.fault = { kind: "OV", cell: i };
      if (!this.fault && this.v[i] < LIMITS.uv) this.fault = { kind: "UV", cell: i };
    }
    this.acc += dt;
    if (this.acc > 12) {
      this.acc = 0;
      this.hist.push((Math.max(...this.v) - Math.min(...this.v)) * 1000);
      if (this.hist.length > 900) this.hist.shift();
    }
  }
}

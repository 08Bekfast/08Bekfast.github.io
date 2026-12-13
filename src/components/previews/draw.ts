/*
 * Stand-in animations for project media. Each draws one frame at time t (seconds)
 * onto a 16:10 canvas. They are replaced automatically once a real clip is set
 * in src/data/projects.ts.
 */
import type { PreviewKind } from "@/data/projects";

export type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, mono: string) => void;

const INK = "#171715";
const INK2 = "#63615B";
const LINE = "#DCD6C8";
const ACC = "#B84A2E";
const PAPER = "#F4F1EA";
const SURF = "#EAE5DA";

const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/* ── ISP: scanline sweeps across a Bayer mosaic, leaving demosaiced RGB behind ── */
const CC = [
  [115, 82, 68], [194, 150, 130], [98, 122, 157], [87, 108, 67], [133, 128, 177], [103, 189, 170],
  [214, 126, 44], [80, 91, 166], [193, 90, 99], [94, 60, 108], [157, 188, 64], [224, 163, 46],
  [56, 61, 150], [70, 148, 73], [175, 54, 60], [231, 199, 31], [187, 86, 149], [8, 133, 161],
  [243, 243, 242], [200, 200, 200], [160, 160, 160], [122, 122, 121], [85, 85, 85], [52, 52, 52],
];
function scene(u: number, v: number): number[] {
  if (u > 0.6 && u < 0.95 && v > 0.58 && v < 0.94) {
    const pu = (u - 0.615) / 0.32, pv = (v - 0.6) / 0.32;
    const c = Math.floor(pu * 6), r = Math.floor(pv * 4);
    if (c >= 0 && c < 6 && r >= 0 && r < 4) return CC[r * 6 + c];
    return [24, 24, 24];
  }
  const mix = (a: number[], b: number[], k: number) => a.map((x, i) => x + (b[i] - x) * k);
  if (Math.hypot((u - 0.24) * 1.6, v - 0.22) < 0.075) return [250, 242, 219];
  if (v > 0.84 + 0.02 * Math.sin(u * 11)) return [51, 69, 41];
  if (v > 0.71 + 0.03 * Math.sin(u * 5 + 2)) return [71, 92, 66];
  if (v > 0.6 + 0.04 * Math.sin(u * 7 + 3) + 0.02 * Math.sin(u * 19)) return [102, 120, 128];
  if (v > 0.49 + 0.05 * Math.sin(u * 9 + 1) + 0.03 * Math.sin(u * 23)) return [158, 173, 189];
  return mix([108, 153, 204], [219, 224, 219], Math.min(v / 0.55, 1));
}
const COLS = 64, ROWS = 40;
let ispCache: { rgb: string[]; raw: string[] } | null = null;
function ispColors() {
  if (ispCache) return ispCache;
  const rgb: string[] = [], raw: string[] = [];
  const resp = [0.46, 1, 0.58];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const s = scene((c + 0.5) / COLS, (r + 0.5) / ROWS);
      rgb.push(`rgb(${s[0]},${s[1]},${s[2]})`);
      const ch = r % 2 === 0 ? (c % 2 === 0 ? 0 : 1) : c % 2 === 0 ? 1 : 2; // RGGB
      const lin = Math.pow(s[ch] / 255, 2.2) * resp[ch] * 0.9 + 0.05;
      const v = Math.min(255, Math.round(lin * 255 * 1.5));
      raw.push(ch === 0 ? `rgb(${v},${v * 0.1},${v * 0.08})` : ch === 1 ? `rgb(${v * 0.12},${v},${v * 0.1})` : `rgb(${v * 0.1},${v * 0.14},${v})`);
    }
  return (ispCache = { rgb, raw });
}
const isp: Draw = (ctx, w, h, t, mono) => {
  const { rgb, raw } = ispColors();
  const cw = w / COLS, ch = h / ROWS;
  const period = 7;
  const p = (t % period) / period;
  const scan = p * (COLS + 16) - 4;
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, w, h);
  const gap = cw > 6 ? 1 : 0;
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      ctx.fillStyle = c < scan ? rgb[i] : raw[i];
      ctx.fillRect(c * cw, r * ch, cw - gap, ch - gap);
    }
  const x = Math.max(0, Math.min(scan, COLS)) * cw;
  ctx.fillStyle = ACC;
  ctx.fillRect(x - 1, 0, 2, h);
  const fs = Math.max(9, Math.round(w / 60));
  ctx.font = `500 ${fs}px ${mono}`;
  const label = `DEMOSAIC  COL ${String(Math.max(0, Math.min(Math.floor(scan), COLS - 1)) * 30).padStart(4, "0")}`;
  const lw = ctx.measureText(label).width + fs;
  const lx = Math.min(Math.max(x + 6, 6), w - lw - 6);
  ctx.fillStyle = INK;
  ctx.fillRect(lx, 8, lw, fs * 1.8);
  ctx.fillStyle = PAPER;
  ctx.fillText(label, lx + fs / 2, 8 + fs * 1.25);
};

/* ── BMS: 16 cell voltages, one cell bleeding down through passive balancing ── */
const OFFS = [0.004, -0.006, 0.002, 0.0, -0.003, 0.005, 0, -0.002, 0.003, -0.004, 0.001, 0.002, -0.005, 0.0, 0.004, -0.001];
const BAL = 6;
const bms: Draw = (ctx, w, h, t, mono) => {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  const fs = Math.max(9, Math.round(w / 62));
  const phase = (t % 9) / 9;
  const volts = OFFS.map((o, i) => 4.05 + o + 0.0015 * Math.sin(t * 1.7 + i * 1.3) + (i === BAL ? 0.055 * Math.pow(1 - phase, 1.4) : 0));
  const pack = volts.reduce((a, b) => a + b, 0);
  const dv = (Math.max(...volts) - Math.min(...volts)) * 1000;
  const L = fs * 4.2, R = w - fs * 1.4, T = fs * 3.6, B = h - fs * 2.6;
  const lo = 3.98, hi = 4.14;
  const y = (v: number) => B - ((v - lo) / (hi - lo)) * (B - T);
  ctx.font = `${fs}px ${mono}`;
  ctx.textBaseline = "middle";
  for (const g of [4.0, 4.05, 4.1]) {
    ctx.fillStyle = LINE;
    ctx.fillRect(L, Math.round(y(g)), R - L, 1);
    ctx.fillStyle = INK2;
    ctx.fillText(g.toFixed(2), fs * 0.8, y(g));
  }
  const slot = (R - L) / 16;
  const bw = slot * 0.56;
  volts.forEach((v, i) => {
    const x = L + i * slot + (slot - bw) / 2;
    ctx.fillStyle = i === BAL ? ACC : INK;
    ctx.fillRect(x, y(v), bw, B - y(v));
    ctx.fillStyle = INK2;
    ctx.textAlign = "center";
    ctx.fillText(String(i + 1).padStart(2, "0"), x + bw / 2, B + fs * 1.2);
    ctx.textAlign = "start";
  });
  ctx.fillStyle = INK;
  ctx.fillRect(L, B, R - L, 1);
  ctx.font = `500 ${fs}px ${mono}`;
  ctx.fillStyle = INK;
  ctx.fillText(`PACK ${pack.toFixed(2)} V`, fs * 0.8, fs * 1.5);
  ctx.textAlign = "end";
  ctx.fillStyle = INK2;
  ctx.fillText(`ΔV ${dv.toFixed(0).padStart(2, " ")} mV   `, R - fs * 9.5, fs * 1.5);
  ctx.fillStyle = ACC;
  ctx.fillText(`BAL C07 ${volts[BAL].toFixed(3)} V`, R, fs * 1.5);
  ctx.textAlign = "start";
  ctx.textBaseline = "alphabetic";
};

/* ── SAME51: UART log of GMAC bring-up and descriptor traffic ── */
const BOOT = [
  "gmac: init rmii, 16 rx / 8 tx descriptors",
  "mdio: phy 0x0022:1556 ksz8081 found",
  "mdio: link up 100M full duplex",
  "lwip: netif up 192.168.1.20/24",
];
const PROTO = ["udp 192.168.1.7:5005", "tcp 192.168.1.7:80 ack", "arp who-has .20 tell .7", "icmp echo request", "udp 192.168.1.7:5005", "tcp 192.168.1.7:80 psh"];
function ethLine(k: number): { ts: string; tag: string; body: string } {
  const ts = `[${(12 + k * 0.0137).toFixed(4).padStart(9, " ")}]`;
  if (k < BOOT.length) return { ts, tag: "", body: BOOT[k] };
  if (k % 29 === 0) return { ts, tag: "", body: "lwip: tcp_write 1460 B queued" };
  const tx = hash(k) < 0.27;
  const len = tx ? [60, 1514, 590][k % 3] : [74, 60, 98, 1514, 342][k % 5];
  return { ts, tag: tx ? "tx" : "rx", body: `d${String(tx ? k % 8 : k % 16).padStart(2, "0")}  len=${String(len).padStart(4, " ")}  ${PROTO[Math.floor(hash(k + 9) * PROTO.length)]}` };
}
const eth: Draw = (ctx, w, h, t, mono) => {
  const term = "#1d1d1b";
  ctx.fillStyle = term;
  ctx.fillRect(0, 0, w, h);
  const fs = Math.max(9, Math.round(w / 58));
  const lh = fs * 1.55;
  const bar = fs * 2.2;
  ctx.fillStyle = "#262623";
  ctx.fillRect(0, 0, w, bar);
  ctx.font = `${fs}px ${mono}`;
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#8f8c84";
  ctx.fillText("ttyACM0 · 115200 · same51-gmac", fs, bar / 2);
  const loop = t % 32;
  const n = Math.floor(loop / 0.2);
  ctx.textAlign = "end";
  ctx.fillStyle = n >= 2 ? "#d9785a" : "#8f8c84";
  ctx.fillText(n >= 2 ? "LINK 100M FD" : "LINK DOWN", w - fs, bar / 2);
  ctx.textAlign = "start";
  const rows = Math.floor((h - bar - fs * 1.2) / lh);
  const first = Math.max(0, n - rows + 1);
  for (let k = first; k <= n; k++) {
    const yy = bar + fs * 0.9 + (k - first) * lh + lh / 2;
    const l = ethLine(k);
    let x = fs;
    ctx.fillStyle = "#6f6c64";
    ctx.fillText(l.ts, x, yy);
    x += ctx.measureText(l.ts + " ").width;
    if (l.tag) {
      ctx.fillStyle = l.tag === "tx" ? "#d9785a" : "#f4f1ea";
      ctx.fillText(l.tag, x, yy);
      x += ctx.measureText(l.tag + "  ").width;
    }
    ctx.fillStyle = "#cfcbc0";
    ctx.fillText(l.body, x, yy);
    if (k === n && Math.floor(t * 2) % 2 === 0) {
      ctx.fillStyle = "#f4f1ea";
      ctx.fillRect(x + ctx.measureText(l.body + " ").width, yy - fs / 2, fs * 0.6, fs);
    }
  }
  ctx.textBaseline = "alphabetic";
};

/* ── CAN: two-channel logic capture with decoded frames scrolling past ── */
const IDS = ["120", "1A0", "2F0", "100"];
const FRAME = 66, IDLE = 30, PERIOD = FRAME + IDLE;
const can: Draw = (ctx, w, h, t, mono) => {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  const fs = Math.max(9, Math.round(w / 62));
  const bit = Math.max(3, w / 150);
  const off = t * 70 * bit;
  const top = fs * 3;
  const lane = (h - top - fs * 4.4) / 2;
  // grid
  ctx.fillStyle = "#efebe2";
  const first10 = Math.floor(off / bit / 10) * 10;
  for (let b = first10; b * bit - off < w; b += 10) ctx.fillRect(Math.round(b * bit - off), top - fs * 0.6, 1, h - top);
  const dominant = (wb: number) => {
    const k = Math.floor(wb / PERIOD), b = ((wb % PERIOD) + PERIOD) % PERIOD;
    if (b >= FRAME) return false;
    if (b === 0) return true;
    if (b >= FRAME - 9) return b === FRAME - 9; // ACK slot dominant, EOF recessive
    return hash(k * 131 + b) < 0.48;
  };
  const trace = (y0: number, high: boolean, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const amp = lane * 0.55;
    const startBit = Math.floor(off / bit);
    let prev: number | null = null;
    for (let b = startBit; (b - 1) * bit - off < w; b++) {
      const d = dominant(b);
      const yy = y0 + lane * 0.78 - (d === high ? amp : 0);
      const x = b * bit - off;
      if (prev === null) ctx.moveTo(x, yy);
      else if (prev !== yy) ctx.lineTo(x, yy);
      ctx.lineTo(x + bit, yy);
      prev = yy;
    }
    ctx.stroke();
  };
  ctx.font = `${fs}px ${mono}`;
  ctx.fillStyle = INK2;
  ctx.fillText("CH1 CANH", fs, top + fs * 0.4);
  ctx.fillText("CH2 CANL", fs, top + lane + fs * 0.4);
  ctx.textAlign = "end";
  ctx.fillText("500 kbit/s · 2 µs/bit", w - fs, fs * 1.5);
  ctx.textAlign = "start";
  trace(top, true, INK);
  trace(top + lane, false, INK2);
  // decoded frames
  const dy = h - fs * 3.4;
  const k0 = Math.floor(off / bit / PERIOD) - 1;
  for (let k = k0; k < k0 + 4 + w / (PERIOD * bit); k++) {
    const x0 = (k * PERIOD + 1) * bit - off;
    const x1 = (k * PERIOD + FRAME - 10) * bit - off;
    if (x1 < 0 || x0 > w) continue;
    ctx.fillStyle = SURF;
    ctx.fillRect(x0, dy, x1 - x0, fs * 2);
    ctx.fillStyle = ACC;
    ctx.fillRect(x0, dy, 2, fs * 2);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, dy, x1 - x0, fs * 2);
    ctx.clip();
    ctx.fillStyle = INK;
    const id = IDS[((k % 4) + 4) % 4];
    const data = Array.from({ length: 4 }, (_, j) => Math.floor(hash(k * 7 + j) * 255).toString(16).toUpperCase().padStart(2, "0")).join(" ");
    ctx.fillText(`ID 0x${id}  DLC 8  ${data} …`, x0 + fs * 0.7, dy + fs * 1.35);
    ctx.restore();
  }
};

export const draws: Record<PreviewKind, Draw> = { isp, bms, eth, can };

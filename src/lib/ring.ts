/** Receive side of an Ethernet MAC: a 16-entry DMA descriptor ring shared by hardware and CPU. */
export const RING = 16;

export type Part = { name: string; from: number; to: number; value: string };
export type Frame = { n: number; kind: string; bytes: number[]; parts: Part[] };
export type Desc = { own: "dma" | "cpu"; addr: boolean; fill: number; frame: Frame | null };

const MAC_ME = [0x02, 0x00, 0x00, 0x51, 0x00, 0x20], MAC_PC = [0x02, 0x00, 0x00, 0x51, 0x00, 0x07];
const IP_ME = [192, 168, 1, 20], IP_PC = [192, 168, 1, 7];
const u16 = (n: number) => [(n >> 8) & 255, n & 255];
const mac = (b: number[]) => b.map((x) => x.toString(16).padStart(2, "0")).join(":");

/** RFC 1071 ones'-complement checksum. */
export function checksum(b: number[]) {
  let s = 0;
  for (let i = 0; i < b.length; i += 2) s += (b[i] << 8) | (b[i + 1] ?? 0);
  while (s >> 16) s = (s & 0xffff) + (s >> 16);
  return ~s & 0xffff;
}

export function makeFrame(n: number): Frame {
  const icmp = n % 5 === 3;
  const text = `sensor ${String(n).padStart(4, "0")}`;
  const body = [...text].map((c) => c.charCodeAt(0));
  let l4: number[];
  if (icmp) {
    const h = [8, 0, 0, 0, ...u16(0x51), ...u16(n), ...body];
    const c = u16(checksum(h));
    h[2] = c[0];
    h[3] = c[1];
    l4 = h;
  } else l4 = [...u16(5005), ...u16(5005), ...u16(8 + body.length), 0, 0, ...body];
  const ip = [0x45, 0, ...u16(20 + l4.length), ...u16(n), 0x40, 0, 64, icmp ? 1 : 17, 0, 0, ...IP_PC, ...IP_ME];
  const ck = checksum(ip);
  [ip[10], ip[11]] = u16(ck);
  const bytes = [...MAC_ME, ...MAC_PC, 0x08, 0x00, ...ip, ...l4];
  while (bytes.length < 60) bytes.push(0); // minimum frame, FCS not shown
  const end = 34 + l4.length;
  return {
    n,
    kind: icmp ? "ICMP echo" : "UDP 5005",
    bytes,
    parts: [
      { name: "Destination MAC", from: 0, to: 6, value: mac(MAC_ME) },
      { name: "Source MAC", from: 6, to: 12, value: mac(MAC_PC) },
      { name: "EtherType", from: 12, to: 14, value: "IPv4" },
      { name: "IPv4 header", from: 14, to: 34, value: `${IP_PC.join(".")} → ${IP_ME.join(".")}, checksum 0x${ck.toString(16).padStart(4, "0")} ok` },
      { name: icmp ? "ICMP header" : "UDP header", from: 34, to: 42, value: icmp ? `echo request, seq ${n}` : `5005 → 5005, ${8 + body.length} bytes` },
      { name: "Payload", from: 42, to: end, value: `"${text}"` },
      { name: "Padding", from: end, to: bytes.length, value: `${bytes.length - end} zero bytes, to reach 60` },
    ].filter((p) => p.to > p.from),
  };
}

export class RxRing {
  d: Desc[] = [];
  hw = 0;
  cpu = 0;
  n = 0;
  rx = 0;
  dropped = 0;
  halted = false;
  bug = false;
  last: Frame | null = null;
  delivered: Frame[] = [];
  private inT = 0;
  private cpuT = 0;
  private refill: { i: number; t: number } | null = null;

  constructor() {
    this.reset();
  }
  reset() {
    this.d = Array.from({ length: RING }, () => ({ own: "dma", addr: true, fill: 0, frame: null }) as Desc);
    this.hw = this.cpu = this.n = this.rx = this.dropped = 0;
    this.halted = false;
    this.refill = null;
    this.inT = this.cpuT = 0;
    this.delivered = [];
  }
  restart() {
    this.halted = false;
    for (const x of this.d) if (x.own === "dma") x.addr = true;
  }
  get waiting() {
    return this.d.filter((x) => x.own === "cpu").length;
  }
  /** rate: frames/s on the wire; serve: frames/s the CPU can hand to lwIP. */
  step(dt: number, rate: number, serve: number) {
    // Hardware side
    this.inT += dt * rate;
    const cur = this.d[this.hw];
    if (!this.halted && cur.own === "dma") {
      if (!cur.addr) this.halted = true; // fetched a descriptor whose address isn't written yet
      else cur.fill = Math.min(1, this.inT);
    }
    if (this.inT >= 1) {
      this.inT -= 1;
      const f = makeFrame(++this.n);
      if (this.halted || cur.own !== "dma" || !cur.addr) this.dropped++;
      else {
        cur.frame = f;
        cur.fill = 1;
        cur.own = "cpu";
        this.last = f;
        this.rx++;
        this.hw = (this.hw + 1) % RING;
        this.d[this.hw].fill = 0;
      }
    }
    // CPU side: take a finished frame, then give the descriptor back with a fresh buffer
    if (this.refill) {
      this.refill.t -= dt * serve;
      if (this.refill.t <= 0) {
        this.d[this.refill.i].addr = true;
        this.d[this.refill.i].own = "dma"; // correct order: address first, ownership last
        this.refill = null;
      }
      return;
    }
    this.cpuT += dt * serve;
    if (this.cpuT >= 0.5) {
      const x = this.d[this.cpu];
      if (x.own === "cpu" && x.frame) {
        this.cpuT = 0;
        this.delivered.unshift(x.frame);
        this.delivered.length = Math.min(this.delivered.length, 6);
        x.frame = null;
        x.fill = 0;
        x.addr = false;
        if (this.bug) x.own = "dma"; // the race: ownership goes back before the address is written
        this.refill = { i: this.cpu, t: 0.5 };
        this.cpu = (this.cpu + 1) % RING;
      } else this.cpuT = 0.5;
    }
  }
}

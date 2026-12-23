/** Classical CAN 2.0A data frames, bit for bit: CRC-15, bit stuffing, arbitration, error counters. */
export type Field = "SOF" | "ID" | "RTR" | "CTRL" | "DATA" | "CRC" | "DEL" | "ACK" | "EOF";
export type Bit = { v: 0 | 1; f: Field; stuff: boolean };
export type Msg = { id: number; data: number[] };

export function crc15(bits: number[]) {
  let crc = 0;
  for (const b of bits) {
    const next = b ^ ((crc >> 14) & 1);
    crc = (crc << 1) & 0x7fff;
    if (next) crc ^= 0x4599;
  }
  return crc;
}

const bitsOf = (n: number, w: number) => Array.from({ length: w }, (_, i) => (n >> (w - 1 - i)) & 1);

export function encode(m: Msg): { bits: Bit[]; crc: number } {
  const raw: [Field, number][] = [["SOF", 0]];
  for (const b of bitsOf(m.id & 0x7ff, 11)) raw.push(["ID", b]);
  raw.push(["RTR", 0], ["CTRL", 0], ["CTRL", 0]);
  for (const b of bitsOf(m.data.length, 4)) raw.push(["CTRL", b]);
  for (const d of m.data) for (const b of bitsOf(d, 8)) raw.push(["DATA", b]);
  const crc = crc15(raw.map((r) => r[1]));
  for (const b of bitsOf(crc, 15)) raw.push(["CRC", b]);
  // Stuffing covers SOF through the CRC sequence: after five equal bits, insert the opposite.
  const out: Bit[] = [];
  let run = 0, last = -1;
  for (const [f, v] of raw) {
    out.push({ v: v as 0 | 1, f, stuff: false });
    run = v === last ? run + 1 : 1;
    last = v;
    if (run === 5) {
      const s = (1 - v) as 0 | 1;
      out.push({ v: s, f, stuff: true });
      last = s;
      run = 1;
    }
  }
  out.push({ v: 1, f: "DEL", stuff: false }, { v: 0, f: "ACK", stuff: false }, { v: 1, f: "DEL", stuff: false });
  for (let i = 0; i < 7; i++) out.push({ v: 1, f: "EOF", stuff: false });
  return { bits: out, crc };
}

export type Round = {
  a: Bit[];
  b: Bit[];
  winner: "A" | "B" | "tie";
  lostAt: number; // bit index where the loser read dominant while sending recessive
  bus: Bit[];
  crc: number;
};

/** Both nodes start on the same SOF. The bus is a wired AND: dominant (0) wins. */
export function arbitrate(a: Msg, b: Msg): Round {
  const A = encode(a), B = encode(b);
  let lostAt = -1;
  let winner: Round["winner"] = "tie";
  for (let i = 0; i < Math.min(A.bits.length, B.bits.length); i++) {
    if (A.bits[i].v !== B.bits[i].v) {
      winner = A.bits[i].v === 0 ? "A" : "B";
      lostAt = i;
      break;
    }
  }
  const w = winner === "B" ? B : A;
  return { a: A.bits, b: B.bits, winner, lostAt, bus: w.bits, crc: w.crc };
}

/** Fault confinement as a transmitter sees it: +8 per error, −1 per success. */
export const nodeState = (tec: number) => (tec > 255 ? "bus-off" : tec > 127 ? "error passive" : "error active");

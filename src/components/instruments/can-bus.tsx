"use client";

import { useMemo, useRef, useState } from "react";
import { arbitrate, nodeState, type Field } from "@/lib/can";
import { Bar, G, Note, put, Segments, Shell, Slide, Stage } from "./kit";

const COLOR: Record<Field, string> = { SOF: G.grey, ID: G.yellow, RTR: G.grey, CTRL: G.violet, DATA: G.blue, CRC: G.green, DEL: G.grey, ACK: G.red, EOF: G.grey };
const NAME: Record<Field, string> = { SOF: "SOF", ID: "Identifier", RTR: "RTR", CTRL: "Control", DATA: "Data", CRC: "CRC-15", DEL: "", ACK: "ACK", EOF: "End of frame" };
const hex = (n: number, w: number) => n.toString(16).toUpperCase().padStart(w, "0");
const GAP = 9; // error flag / intermission bits drawn after a frame

type Row = { n: number; from: string; id: number; data: number[]; ok: boolean; note: string };

const SEED: Row[] = [0, 1, 2, 3, 4].map((i) => {
  const b = i % 2 === 1, t = 408 - i;
  return { n: 5 - i, from: b ? "B" : "A", id: b ? 0x1a0 : 0x120, data: b ? [0x84, 0x01] : [t >> 8, t & 255], ok: true, note: b ? "" : "B backed off" };
});

function HexField({ label, value, max, width, onChange }: { label: string; value: number; max: number; width: number; onChange: (n: number) => void }) {
  const [txt, setTxt] = useState(hex(value, width));
  return (
    <label className="flex items-center gap-1.5 font-semibold">
      {label}
      <span className="flex items-center border border-line bg-card font-mono text-[12px] font-normal">
        <span className="pl-1.5 text-ink-2">0x</span>
        <input value={txt} maxLength={width} spellCheck={false} className="h-[22px] w-[34px] bg-transparent px-0.5 uppercase outline-none"
          onChange={(e) => {
            const s = e.target.value.replace(/[^0-9a-f]/gi, "");
            setTxt(s);
            const n = parseInt(s, 16);
            if (!Number.isNaN(n)) onChange(Math.min(n, max));
          }}
          onBlur={() => setTxt(hex(value, width))} />
      </span>
    </label>
  );
}

export function CanBus() {
  const [idA, setA] = useState(0x120);
  const [idB, setB] = useState(0x1a0);
  const [temp, setTemp] = useState(41);
  const [speed, setSpeed] = useState(32);
  const [run, setRun] = useState<"run" | "hold">("run");
  const st = useRef({ pos: 0, n: 5, inject: false, errAt: -1, tec: { A: 0, B: 0 }, log: SEED });

  const dataA = useMemo(() => [Math.round(temp * 10) >> 8, Math.round(temp * 10) & 255], [temp]);
  const dataB = useMemo(() => [temp > 45 ? 0xff : Math.max(0, Math.round((temp - 30) * 12)), 0x01], [temp]);
  const rd = useMemo(() => {
    const same = idA === idB;
    return { ...arbitrate({ id: idA, data: dataA }, { id: idB, data: same ? dataA : dataB }), same };
  }, [idA, idB, dataA, dataB]);

  return (
    <Shell>
      <Bar>
        <HexField label="Node A" value={idA} max={0x7ff} width={3} onChange={(n) => (setA(n), (st.current.pos = 0))} />
        <HexField label="Node B" value={idB} max={0x7ff} width={3} onChange={(n) => (setB(n), (st.current.pos = 0))} />
        <Segments label="Bus" value={run} options={[["run", "Run"], ["hold", "Hold"]]} onChange={setRun} />
        <button className="btn" onClick={() => (st.current.inject = true)}>Corrupt a bit</button>
        <Slide label="Temp" value={temp} min={20} max={70} onChange={setTemp} show={`${temp} °C`} />
        <Slide label="Bit rate" value={speed} min={4} max={160} onChange={setSpeed} show={`${speed} bit/s`} />
      </Bar>
      <Stage
        label={`CAN bus trace. Node A 0x${hex(idA, 3)} and node B 0x${hex(idB, 3)} start together; ${rd.winner === "tie" ? "identical frames" : `node ${rd.winner} wins arbitration`}.`}
        className="min-h-[400px] flex-1"
        step={(dt) => {
          const s = st.current;
          if (run === "hold") return;
          const from = s.pos;
          s.pos += dt * speed;
          const win = rd.winner === "B" ? "B" : "A";
          const body = rd.bus.findIndex((b) => b.f === "DATA");
          if (s.inject && s.errAt < 0 && s.pos > body && from < rd.bus.length - 14) {
            s.errAt = Math.max(body, Math.ceil(s.pos));
            s.inject = false;
          }
          const end = s.errAt >= 0 ? s.errAt + 1 + 6 + 8 + 3 : rd.bus.length + GAP;
          if (s.pos >= end) {
            const bad = s.errAt >= 0;
            s.tec[win] = bad ? Math.min(256, s.tec[win] + 8) : Math.max(0, s.tec[win] - 1);
            s.log.unshift({ n: ++s.n, from: win, id: win === "A" ? idA : idB, data: win === "A" || rd.same ? dataA : dataB, ok: !bad, note: bad ? "bit error, will resend" : rd.lostAt >= 0 ? `${win === "A" ? "B" : "A"} backed off` : "" });
            s.log.length = Math.min(s.log.length, 12);
            s.pos = 0;
            s.errAt = -1;
          }
        }}
        draw={(ctx, w, h, mono) => {
          const s = st.current;
          const small = w < 480;
          const fs = small ? 10 : 12;
          ctx.fillStyle = G.bg;
          ctx.fillRect(0, 0, w, h);
          ctx.textBaseline = "middle";
          ctx.font = `${fs}px ${mono}`;
          const left = small ? 40 : 68;
          const view = small ? 26 : Math.min(58, Math.floor((w - left) / 11));
          const bw = (w - left - 10) / view;
          const start = Math.max(0, Math.min(s.pos - view * 0.72, rd.bus.length + GAP - view));
          const X = (i: number) => left + (i - start) * bw;
          const laneTop = 46, lane = Math.max(38, Math.min(62, (h - 200) / 3)), amp = lane * 0.52;
          const err = s.errAt;
          const busVal = (i: number): 0 | 1 => {
            if (err >= 0 && i >= err) {
              if (i === err) return (1 - rd.bus[Math.min(err, rd.bus.length - 1)].v) as 0 | 1;
              return i <= err + 6 ? 0 : 1;
            }
            return i < rd.bus.length ? rd.bus[i].v : 1;
          };
          const lost = rd.lostAt;
          const drives = (who: "A" | "B", i: number): 0 | 1 => {
            const bits = who === "A" ? rd.a : rd.b;
            if (rd.winner !== "tie" && rd.winner !== who && lost >= 0 && i > lost) {
              return bits.length && rd.bus[i]?.f === "ACK" && err < 0 ? 0 : 1; // loser turns receiver, and acknowledges
            }
            if (err >= 0 && i > err) return i <= err + 6 ? 0 : 1;
            if (rd.bus[i]?.f === "ACK") return 1; // a transmitter leaves the ACK slot recessive
            return bits[i]?.v ?? 1;
          };
          // fields band
          let i0 = 0;
          for (let i = 1; i <= rd.bus.length; i++) {
            if (i < rd.bus.length && rd.bus[i].f === rd.bus[i0].f) continue;
            const f = rd.bus[i0].f;
            const cut = err >= 0 ? Math.min(i, err) : i;
            const xa = Math.max(left, X(i0)), xb = Math.min(w - 10, X(cut));
            if (xb > xa) {
              ctx.fillStyle = COLOR[f] + "26";
              ctx.fillRect(xa, laneTop - 14, xb - xa, lane * 3 + 18);
              ctx.fillStyle = COLOR[f];
              ctx.fillRect(xa, laneTop - 14, xb - xa - 1, 2);
              const label = NAME[f];
              if (label && ctx.measureText(label).width < xb - xa - 4) put(ctx, label, xa + 4, laneTop - 24, COLOR[f]);
            }
            i0 = i;
          }
          if (err >= 0) {
            const xa = Math.max(left, X(err)), xb = Math.min(w - 10, X(err + 7));
            if (xb > xa) {
              ctx.fillStyle = G.red + "40";
              ctx.fillRect(xa, laneTop - 14, xb - xa, lane * 3 + 18);
              put(ctx, "Error flag", xa + 4, laneTop - 24, G.red);
            }
          }
          const trace = (row: number, name: string, color: string, val: (i: number) => 0 | 1) => {
            const y0 = laneTop + row * lane + 6;
            put(ctx, name, small ? 6 : 12, y0 + amp / 2, color);
            ctx.strokeStyle = color;
            ctx.lineWidth = row === 2 ? 2.5 : 1.75;
            ctx.beginPath();
            const n0 = Math.max(0, Math.floor(start));
            for (let i = n0; i < Math.min(s.pos, n0 + view + 2); i++) {
              const y = y0 + (val(i) ? 0 : amp);
              const xa = Math.max(left, X(i)), xb = Math.min(X(i + 1), X(s.pos), w - 10);
              if (xb < xa) continue;
              if (i === n0) ctx.moveTo(xa, y);
              else ctx.lineTo(xa, y);
              ctx.lineTo(xb, y);
            }
            ctx.stroke();
          };
          trace(0, small ? "A" : "Node A", rd.winner === "B" && s.pos > lost ? G.grey : G.yellow, (i) => drives("A", i));
          trace(1, small ? "B" : "Node B", rd.winner === "A" && s.pos > lost ? G.grey : G.blue, (i) => drives("B", i));
          trace(2, "Bus", G.text, busVal);
          // bit values and stuff bits
          const vy = laneTop + lane * 3 + 14;
          for (let i = Math.floor(start); i < s.pos - 0.5 && i < start + view; i++) {
            if (X(i) < left) continue;
            const b = err >= 0 && i >= err ? null : rd.bus[i];
            if (b?.stuff) {
              ctx.fillStyle = G.red;
              ctx.fillRect(X(i) + 1, vy - 8, bw - 2, 16);
            }
            if (bw > 8) put(ctx, String(busVal(i)), X(i) + bw / 2, vy, b?.stuff ? "#1a0d08" : G.dim, "center");
          }
          if (lost >= 0 && s.pos > lost && X(lost) > left) {
            const x = X(lost) + bw / 2, row = rd.winner === "A" ? 1 : 0;
            ctx.strokeStyle = G.red;
            ctx.lineWidth = 1.5;
            const cy = laneTop + row * lane + 6 + amp / 2;
            ctx.beginPath();
            ctx.arc(x, cy, amp * 0.62, 0, 7);
            ctx.stroke();
            put(ctx, small ? "lost" : "sent 1, read 0: stops sending", Math.min(x + amp * 0.62 + 8, w - (small ? 30 : 220)), cy + (small ? 0 : amp * 0.25), G.red);
          }
          // TEC bars + log
          const ly = vy + 24;
          ctx.fillStyle = G.panel;
          ctx.fillRect(0, ly, w, h - ly);
          let ty = ly + 16;
          (["A", "B"] as const).forEach((k, i) => {
            const x = small ? 8 + i * (w / 2) : 12 + i * 320;
            const tec = s.tec[k], bwid = small ? 40 : 90;
            put(ctx, `${k} errors`, x, ty, G.dim);
            const bx = x + ctx.measureText("A errors ").width;
            ctx.fillStyle = G.grid;
            ctx.fillRect(bx, ty - 4, bwid, 8);
            ctx.fillStyle = tec > 127 ? G.red : G.green;
            ctx.fillRect(bx, ty - 4, (bwid * Math.min(tec, 256)) / 256, 8);
            put(ctx, small ? String(tec) : `${tec} ${nodeState(tec)}`, bx + bwid + 6, ty, tec > 127 ? G.red : G.dim);
          });
          ty += 22;
          s.log.forEach((r) => {
            if (ty > h - 8) return;
            const c = r.ok ? G.text : G.red;
            put(ctx, String(r.n).padStart(3, "0"), 12, ty, G.dim);
            put(ctx, `0x${hex(r.id, 3)}`, small ? 40 : 56, ty, r.from === "A" ? G.yellow : G.blue);
            put(ctx, `[${r.data.length}] ${r.data.map((d) => hex(d, 2)).join(" ")}`, small ? 86 : 112, ty, c);
            const v = r.id === idA && r.from === "A" ? `temp ${((r.data[0] * 256 + r.data[1]) / 10).toFixed(1)} °C` : `fan ${Math.round((r.data[0] / 255) * 100)} %`;
            put(ctx, r.ok ? v : "error", small ? 164 : 210, ty, c);
            if (!small || w > 330) put(ctx, r.note, small ? 248 : 330, ty, G.dim);
            ty += fs + 6;
          });
        }}
      />
      <Note>
        Both nodes start at once. The lower ID keeps sending; the other hears a 0 where it sent a 1 and backs off without damaging the frame. Red bits are stuffing. CRC of this frame: 0x{hex(rd.crc, 4)}. Slowed down so you can read it; a real 500 kbit/s bit lasts 2 µs.
      </Note>
    </Shell>
  );
}

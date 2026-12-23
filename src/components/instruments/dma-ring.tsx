"use client";

import { useRef, useState } from "react";
import { RING, RxRing, type Frame } from "@/lib/ring";
import { Bar, G, Note, put, Segments, Shell, Slide, Stage } from "./kit";

const PART = ["#e07a5a", "#dcb457", "#b79ad0", "#7fb0d6", "#83bd8b", "#ece7da", "#6b675d"];

export function DmaRing() {
  const sim = useRef<RxRing>(null);
  sim.current ??= new RxRing();
  const r = sim.current;
  const [rate, setRate] = useState(5);
  const [serve, setServe] = useState(6);
  const [order, setOrder] = useState<"fix" | "bug">("fix");
  const [frame, setFrame] = useState<Frame | null>(null);
  const [pinned, setPinned] = useState(false);
  const [part, setPart] = useState<number | null>(null);
  const hit = useRef<{ cx: number; cy: number; r0: number; r1: number }>({ cx: 0, cy: 0, r0: 0, r1: 0 });
  const seen = useRef<Frame | null>(null);

  return (
    <Shell>
      <Bar>
        <Slide label="Wire" value={rate} min={1} max={20} onChange={setRate} show={`${rate} frames/s`} />
        <Slide label="CPU" value={serve} min={1} max={20} onChange={setServe} show={`${serve} frames/s`} />
        <span className="flex items-center gap-2 font-semibold">
          Refill order
          <Segments label="Refill order" value={order} options={[["fix", "Address first"], ["bug", "Ownership first"]]}
            onChange={(v) => {
              setOrder(v);
              r.bug = v === "bug";
              if (v === "fix") r.restart();
            }} />
        </span>
        <button className="btn" onClick={() => r.reset()}>Reset</button>
      </Bar>
      <Stage
        label="Sixteen receive descriptors in a ring. Blue belongs to the Ethernet DMA, red is waiting for the CPU."
        className="min-h-[300px] flex-1"
        step={(dt) => {
          r.step(dt, rate, serve);
          if (!pinned && r.last !== seen.current) {
            seen.current = r.last;
            setFrame(r.last);
          }
        }}
        onPointer={(x, y, _w, _h, kind) => {
          if (kind !== "down") return;
          const g = hit.current, dx = x - g.cx, dy = y - g.cy, dist = Math.hypot(dx, dy);
          if (dist < g.r0 || dist > g.r1) return;
          const a = (Math.atan2(dy, dx) + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2);
          const f = r.d[Math.floor((a / (Math.PI * 2)) * RING)].frame;
          if (f) {
            setFrame(f);
            setPinned(true);
          }
        }}
        draw={(ctx, w, h, mono) => {
          const small = w < 520;
          const fs = small ? 10.5 : 12;
          ctx.fillStyle = G.bg;
          ctx.fillRect(0, 0, w, h);
          ctx.textBaseline = "middle";
          const cx = w / 2, cy = h / 2, r1 = Math.min(h / 2 - 16, w * (small ? 0.27 : 0.24)), r0 = r1 * 0.64;
          hit.current = { cx, cy, r0, r1 };
          const step = (Math.PI * 2) / RING;
          r.d.forEach((d, i) => {
            const a0 = -Math.PI / 2 + i * step + 0.02, a1 = a0 + step - 0.04;
            const arc = (ra: number, rb: number, fill: string) => {
              ctx.beginPath();
              ctx.arc(cx, cy, rb, a0, a1);
              ctx.arc(cx, cy, ra, a1, a0, true);
              ctx.closePath();
              ctx.fillStyle = fill;
              ctx.fill();
            };
            const stale = d.own === "dma" && !d.addr;
            arc(r0, r1, d.own === "cpu" ? G.red : stale ? "#5a4a22" : !d.addr ? "#4a3029" : "#2b4a63");
            if (d.own === "dma" && d.fill > 0 && i === r.hw && !r.halted) arc(r0, r0 + (r1 - r0) * d.fill, G.blue);
            if (d.frame && d.frame === frame) {
              ctx.strokeStyle = G.text;
              ctx.lineWidth = 2;
              ctx.stroke();
            }
            const m = (a0 + a1) / 2, rm = (r0 + r1) / 2;
            ctx.font = `600 ${fs}px ${mono}`;
            put(ctx, stale ? "?" : String(i), cx + Math.cos(m) * rm, cy + Math.sin(m) * rm, d.own === "cpu" ? "#1a0d08" : stale ? G.yellow : "#c9dcea", "center");
          });
          const hand = (i: number, color: string, len: number, name: string) => {
            const a = -Math.PI / 2 + (i + 0.5) * step;
            ctx.strokeStyle = ctx.fillStyle = color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * r0 * 0.42, cy + Math.sin(a) * r0 * 0.42);
            ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(cx + Math.cos(a) * len, cy + Math.sin(a) * len, 4, 0, 7);
            ctx.fill();
            void name;
          };
          hand(r.hw, G.blue, r0 - 6, "DMA");
          hand(r.cpu, G.red, r0 - 14, "CPU");
          ctx.font = `600 ${fs}px ${mono}`;
          put(ctx, "DMA", cx, cy - 8, G.blue, "center");
          put(ctx, "CPU", cx, cy + 9, G.red, "center");

          // wire in, stack out
          const ax = cx - r1 - 12, bx = cx + r1 + 12;
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = G.grey;
          ctx.beginPath();
          ctx.moveTo(8, cy); ctx.lineTo(ax, cy); ctx.moveTo(bx, cy); ctx.lineTo(w - 8, cy);
          ctx.stroke();
          const p = r.d[r.hw].own === "dma" ? r.d[r.hw].fill : 1;
          ctx.fillStyle = r.halted ? G.grey : G.blue;
          ctx.fillRect(8 + (ax - 30) * p, cy - 7, 22, 14);
          ctx.font = `600 ${fs}px ${mono}`;
          put(ctx, small ? "PHY" : "From the PHY", 12, cy - 22, G.text);
          put(ctx, small ? "lwIP" : "To lwIP", w - 12, cy - 22, G.text, "right");
          ctx.font = `${fs}px ${mono}`;
          put(ctx, `${r.rx} in`, 12, cy + 22, G.dim);
          put(ctx, `${r.dropped} lost`, 12, cy + 22 + fs + 5, r.dropped ? G.red : G.dim);
          r.delivered.forEach((f, i) => {
            if (i < (small ? 3 : 5)) put(ctx, small ? `#${f.n}` : `#${f.n} ${f.kind}`, w - 12, cy + 22 + i * (fs + 5), i ? G.grey : G.dim, "right");
          });
          const wait = r.waiting;
          const msg = r.halted ? "RX stopped: the DMA read an unwritten address" : wait === RING ? "Ring full: no buffer for the DMA" : `${wait} of ${RING} waiting for the CPU`;
          ctx.font = `600 ${fs}px ${mono}`;
          put(ctx, msg, 12, 18, r.halted || wait === RING ? G.red : G.dim);
        }}
      />
      <div className="border-t border-line bg-[#201f1c] px-3 py-2.5 font-mono text-[11px] leading-[1.65] text-[#ece7da]">
        {frame ? (
          <>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="font-medium">Frame #{frame.n} · {frame.kind} · {frame.bytes.length} bytes</span>
              <button className="border border-[#6b675d] px-1.5 hover:bg-[#ece7da] hover:text-[#161614]" onClick={() => setPinned(!pinned)}>{pinned ? "Follow live" : "Hold"}</button>
            </div>
            <p className="flex flex-wrap gap-x-[0.6em]" onPointerLeave={() => setPart(null)}>
              {frame.bytes.map((b, i) => {
                const k = frame.parts.findIndex((q) => i >= q.from && i < q.to);
                return (
                  <span key={i} onPointerEnter={() => setPart(k)} onClick={() => setPart(k)} style={{ color: PART[k], opacity: part === null || part === k ? 1 : 0.35 }}>
                    {b.toString(16).padStart(2, "0")}
                  </span>
                );
              })}
            </p>
            <p className="mt-1 min-h-[1.65em] text-[#bdb7a8]">{part !== null && frame.parts[part] ? `${frame.parts[part].name}: ${frame.parts[part].value}` : "Point at the bytes to decode them."}</p>
          </>
        ) : (
          <p className="min-h-[6em] text-[#8d887b]">Waiting for the first frame.</p>
        )}
      </div>
      <Note>Raise Wire above CPU and the ring fills. Then switch to “Ownership first”: with the ring nearly full, the DMA catches a descriptor before its address is written, and receive stops. Click a red slot to inspect its frame.</Note>
    </Shell>
  );
}

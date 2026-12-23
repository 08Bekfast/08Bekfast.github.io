"use client";

import { useRef, useState } from "react";
import { LIMITS, N, Pack, type Mode } from "@/lib/pack";
import { Bar, G, Note, put, Segments, Shell, Slide, Stage } from "./kit";

const LO = 2.8, HI = 4.35;

export function PackMonitor() {
  const sim = useRef<Pack>(null);
  sim.current ??= new Pack();
  const pk = sim.current;
  const [mode, setMode] = useState<Mode>("charge");
  const [bal, setBal] = useState(true);
  const [speed, setSpeed] = useState(120);
  const drag = useRef<number | null>(null);
  const geo = useRef({ x0: 0, slot: 1, top: 0, bot: 1 });

  return (
    <Shell>
      <Bar>
        <Segments label="Pack mode" value={mode} options={[["charge", "Charge"], ["rest", "Rest"], ["drive", "Drive"]]} onChange={(m) => (setMode(m), (pk.mode = m))} />
        <label className="flex items-center gap-1.5 font-semibold">
          <input type="checkbox" checked={bal} onChange={(e) => (setBal(e.target.checked), (pk.balance = e.target.checked))} /> Balance
        </label>
        <button className="btn" onClick={() => pk.setCell(6, 4.24)}>Overcharge cell 7</button>
        <button className="btn" onClick={() => pk.reset()}>Reset</button>
        <Slide label="Speed" value={speed} min={10} max={600} step={10} onChange={setSpeed} show={`${speed}×`} />
      </Bar>
      <Stage
        label="Sixteen cell voltages with balancing and protection state. Drag a cell to set its voltage."
        className="min-h-[360px] flex-1 cursor-ns-resize"
        step={(dt) => {
          for (let i = 0; i < 4; i++) pk.step((dt * speed) / 4);
        }}
        onPointer={(x, y, _w, _h, kind) => {
          const g = geo.current;
          if (kind === "up") drag.current = null;
          if (kind === "down") {
            const i = Math.floor((x - g.x0) / g.slot);
            drag.current = i >= 0 && i < N && y > g.top - 20 && y < g.bot + 24 ? i : null;
          }
          if (drag.current !== null && kind !== "up") pk.setCell(drag.current, LO + ((g.bot - Math.min(Math.max(y, g.top), g.bot)) / (g.bot - g.top)) * (HI - LO));
        }}
        draw={(ctx, w, h, mono) => {
          const small = w < 480;
          const fs = small ? 10 : 12;
          ctx.fillStyle = G.bg;
          ctx.fillRect(0, 0, w, h);
          ctx.textBaseline = "middle";
          const hi = Math.max(...pk.v), lo = Math.min(...pk.v), sum = pk.v.reduce((a, b) => a + b, 0);

          // header: state, pack voltage, spread, contactor
          const state = pk.fault ? `FAULT ${pk.fault.kind} C${pk.fault.cell + 1}` : pk.mode === "charge" ? "CHARGING" : pk.mode === "drive" ? "DRIVING" : "RESTING";
          ctx.font = `600 ${small ? 18 : 24}px ${mono}`;
          put(ctx, `${sum.toFixed(2)} V`, 14, 26, G.text);
          const nx = 14 + ctx.measureText("00.00 V").width + 18;
          ctx.font = `${fs}px ${mono}`;
          put(ctx, `${pk.current >= 0 ? "+" : "−"}${Math.abs(pk.current).toFixed(1)} A`, nx, 20, G.dim);
          put(ctx, `spread ${((hi - lo) * 1000).toFixed(0)} mV`, nx, 36, G.dim);
          ctx.font = `600 ${fs}px ${mono}`;
          const sw = ctx.measureText(state).width + 16;
          ctx.fillStyle = pk.fault ? G.red : G.panel;
          ctx.fillRect(w - 14 - sw, 15, sw, 22);
          put(ctx, state, w - 14 - sw / 2, 26.5, pk.fault ? "#1a0d08" : G.green, "center");
          if (!small) {
            const cx = w - 14 - sw - 96;
            ctx.strokeStyle = pk.closed ? G.green : G.red;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx, 26); ctx.lineTo(cx + 20, 26);
            ctx.lineTo(cx + 44, pk.closed ? 26 : 12);
            ctx.moveTo(cx + 46, 26); ctx.lineTo(cx + 66, 26);
            ctx.stroke();
          }

          const histH = Math.max(54, h * 0.2);
          const top = 62, bot = h - histH - 52, x0 = small ? 34 : 46, slot = (w - x0 - 12) / N;
          geo.current = { x0, slot, top, bot };
          const Y = (v: number) => bot - ((Math.min(HI, Math.max(LO, v)) - LO) / (HI - LO)) * (bot - top);
          ctx.font = `${fs}px ${mono}`;
          for (const v of [3.0, 3.3, 3.6, 3.9]) {
            ctx.fillStyle = G.grid;
            ctx.fillRect(x0, Math.round(Y(v)), w - x0 - 12, 1);
            put(ctx, v.toFixed(1), x0 - 8, Y(v), G.dim, "right");
          }
          for (const [v, l] of [[LIMITS.ov, "OV"], [LIMITS.uv, "UV"]] as const) {
            ctx.fillStyle = G.red;
            for (let x = x0; x < w - 12; x += 7) ctx.fillRect(x, Math.round(Y(v)), 4, 1);
            put(ctx, l, x0 - 8, Y(v), G.red, "right");
          }
          pk.v.forEach((v, i) => {
            const x = x0 + i * slot + slot * 0.18, bw = slot * 0.64, y = Y(v);
            const bad = pk.fault?.cell === i;
            ctx.fillStyle = bad ? G.red : pk.bleed[i] ? G.yellow : G.green;
            ctx.fillRect(x, y, bw, bot - y);
            ctx.fillStyle = "rgba(255,255,255,.25)";
            ctx.fillRect(x, y, bw, 2);
            if (pk.bleed[i]) {
              // bleed resistor under the cell
              ctx.strokeStyle = G.yellow;
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              const cx = x + bw / 2, a = Math.min(4, bw / 3);
              ctx.moveTo(cx, bot + 1);
              for (let k = 0; k < 5; k++) ctx.lineTo(cx + (k % 2 ? a : -a), bot + 4 + k * 3);
              ctx.lineTo(cx, bot + 19);
              ctx.stroke();
            }
            if (!small || i % 3 === 0) put(ctx, String(i + 1), x + bw / 2, bot + 29, bad ? G.red : G.dim, "center");
          });

          // max/min envelope over time: watch it close as balancing works
          const hy = h - histH + 2, hb = h - 12;
          const H = pk.hist, peak = Math.max(20, ...H) * 1.08;
          put(ctx, small ? "spread" : "Spread between highest and lowest cell", x0, hy - 6, G.dim);
          put(ctx, `${((hi - lo) * 1000).toFixed(0)} mV`, w - 12, hy - 6, G.yellow, "right");
          ctx.fillStyle = G.grid;
          ctx.fillRect(x0, hb, w - x0 - 12, 1);
          if (H.length > 1) {
            const X = (i: number) => x0 + (i / Math.max(120, H.length - 1)) * (w - x0 - 12), YY = (v: number) => hb - (v / peak) * (hb - hy - 8);
            ctx.beginPath();
            H.forEach((v, i) => ctx.lineTo(X(i), YY(v)));
            ctx.strokeStyle = G.yellow;
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.lineTo(X(H.length - 1), hb);
            ctx.lineTo(x0, hb);
            ctx.fillStyle = "rgba(220,180,87,.18)";
            ctx.fill();
          }
        }}
      />
      <Note>Drag any cell up or down. Yellow cells are bleeding through 33 Ω until they match the lowest. Past the dashed limits the contactor opens. Simulated pack, not logged data.</Note>
    </Shell>
  );
}

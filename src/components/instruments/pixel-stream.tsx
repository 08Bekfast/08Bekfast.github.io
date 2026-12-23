"use client";

import { useRef, useState } from "react";
import { H, LOOK, STAGES, Stream, TOTAL, W } from "@/lib/stream";
import { Bar, G, Note, put, Segments, Shell, Slide, Stage } from "./kit";

export function PixelStream() {
  const sim = useRef<Stream>(null);
  sim.current ??= new Stream();
  const s = sim.current;
  const [hz, setHz] = useState(48);
  const [sink, setSink] = useState<"steady" | "jitter" | "hold">("steady");
  const acc = useRef(0);

  return (
    <Shell>
      <Bar>
        <span className="flex items-center gap-2 font-semibold">
          Receiver
          <Segments label="Receiver" value={sink} options={[["steady", "Always ready"], ["jitter", "Stalls"], ["hold", "Blocked"]]}
            onChange={(v) => {
              setSink(v);
              s.jitter = v === "jitter";
              s.hold = v === "hold";
            }} />
        </span>
        <button className="btn" onClick={() => s.tick()}>Step one clock</button>
        <Slide label="Clock" value={hz} min={0} max={240} step={4} onChange={setHz} show={hz ? `${hz} Hz` : "paused"} />
      </Bar>
      <Stage
        label="Bayer pixels moving through black level, demosaic, white balance, colour matrix and gamma, with the output handshake below."
        className="min-h-[400px] flex-1"
        step={(dt) => {
          acc.current += dt * hz;
          while (acc.current >= 1) {
            s.tick();
            acc.current -= 1;
          }
        }}
        draw={(ctx, w, h, mono) => {
          const small = w < 520;
          const fs = small ? 10 : 12;
          ctx.fillStyle = G.bg;
          ctx.fillRect(0, 0, w, h);
          ctx.textBaseline = "middle";
          ctx.font = `${fs}px ${mono}`;
          const waveH = small ? 128 : 150;
          const pad = 14;
          const cell = Math.min((w - pad * 3) / 2 / W, (h - waveH - (small ? 128 : 140)) / H);
          const iw = cell * W, ih = cell * H;
          const lx = pad, rx = w - pad - iw, ty = 30;
          const frame = (x: number, name: string, right: string) => {
            put(ctx, name, x, 16, G.text);
            put(ctx, right, x + iw, 16, G.dim, "right");
            ctx.fillStyle = "#0c0c0b";
            ctx.fillRect(x, ty, iw, ih);
          };
          frame(lx, small ? "Sensor" : "Sensor (RGGB)", `${s.next}/${TOTAL}`);
          for (let i = 0; i < TOTAL; i++) {
            ctx.globalAlpha = i < s.next ? 0.35 : 1;
            ctx.fillStyle = LOOK[0][i];
            ctx.fillRect(lx + (i % W) * cell, ty + Math.floor(i / W) * cell, cell - 0.6, cell - 0.6);
          }
          ctx.globalAlpha = 1;
          // pixels parked in the line buffer
          ctx.strokeStyle = G.yellow;
          ctx.lineWidth = 1;
          for (const i of s.lines) ctx.strokeRect(lx + (i % W) * cell + 0.5, ty + Math.floor(i / W) * cell + 0.5, cell - 1.4, cell - 1.4);
          frame(rx, "Output", `${s.out.length}/${TOTAL}`);
          for (const i of s.out) {
            ctx.fillStyle = LOOK[5][i];
            ctx.fillRect(rx + (i % W) * cell, ty + Math.floor(i / W) * cell, cell + 0.4, cell + 0.4);
          }

          // pipeline registers
          const py = ty + ih + 22, gap = small ? 6 : 14, bw = (w - pad * 2 - gap * 4) / 5, bh = small ? 46 : 52;
          s.reg.forEach((px, k) => {
            const x = pad + k * (bw + gap);
            ctx.fillStyle = G.panel;
            ctx.fillRect(x, py, bw, bh);
            ctx.strokeStyle = px !== null ? G.dim : G.grid;
            ctx.strokeRect(x + 0.5, py + 0.5, bw - 1, bh - 1);
            put(ctx, small ? ["BLC", "Dem.", "AWB", "CCM", "Gam."][k] : STAGES[k], x + 7, py + 13, G.text);
            if (px !== null) {
              ctx.fillStyle = LOOK[k + 1][px];
              ctx.fillRect(x + 7, py + 24, 18, bh - 31);
              if (!small) put(ctx, `x${px % W} y${Math.floor(px / W)}`, x + 32, py + 24 + (bh - 31) / 2, G.dim);
            } else put(ctx, small ? "–" : "bubble", x + 7, py + 34, G.grey);
            if (k < 4) {
              ctx.fillStyle = px !== null ? G.dim : G.grid;
              ctx.fillRect(x + bw, py + bh / 2, gap, 1.5);
            }
          });
          // line buffer gauge
          const gy = py + bh + 16;
          put(ctx, small ? "Line buf" : "Demosaic line buffer", pad, gy, G.yellow);
          const gx = pad + (small ? 62 : 156), gw = w - pad - gx - (small ? 40 : 218), lit = s.lines.length / (W + 3);
          ctx.fillStyle = G.grid;
          ctx.fillRect(gx, gy - 4, gw, 8);
          ctx.fillStyle = G.yellow;
          ctx.fillRect(gx, gy - 4, gw * lit, 8);
          put(ctx, small ? `${s.lines.length}px` : `${s.lines.length} px · ${s.stalled} cycles stalled`, w - pad, gy, G.dim, "right");

          // output handshake
          const wy = h - waveH + 14;
          ctx.fillStyle = G.panel;
          ctx.fillRect(0, wy - 14, w, waveH);
          const rows = ["clk", "valid", "ready", "user", "last", "data"];
          const rh = (waveH - 10) / rows.length, x0 = small ? 46 : 66;
          const n = Math.min(s.wave.length, small ? 26 : 56), cw = (w - x0 - pad) / (small ? 26 : 56);
          const ws = s.wave.slice(-n);
          ws.forEach((q, i) => {
            if (q.valid && !q.ready) {
              ctx.fillStyle = "rgba(224,122,90,.2)";
              ctx.fillRect(x0 + i * cw, wy - 10, cw, waveH - 8);
            }
          });
          rows.forEach((r, k) => {
            const yb = wy + k * rh + rh * 0.62, yt = yb - rh * 0.58;
            put(ctx, r, pad, (yb + yt) / 2, G.dim);
            if (r === "data") {
              ws.forEach((q, i) => {
                ctx.fillStyle = q.valid ? LOOK[5][q.px] : G.grid;
                ctx.fillRect(x0 + i * cw + 0.5, yt, cw - 1, yb - yt);
              });
              return;
            }
            ctx.strokeStyle = r === "ready" ? G.blue : r === "valid" ? G.green : r === "clk" ? G.grey : G.yellow;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ws.forEach((q, i) => {
              const x = x0 + i * cw;
              if (r === "clk") {
                ctx.lineTo(x, yb); ctx.lineTo(x, yt); ctx.lineTo(x + cw / 2, yt); ctx.lineTo(x + cw / 2, yb); ctx.lineTo(x + cw, yb);
                return;
              }
              const v = r === "valid" ? q.valid : r === "ready" ? q.ready : r === "user" ? q.sof : q.eol;
              ctx.lineTo(x, v ? yt : yb);
              ctx.lineTo(x + cw, v ? yt : yb);
            });
            ctx.stroke();
          });
        }}
      />
      <Note>A pixel moves only on a clock where valid and ready are both high. Pick “Blocked” and the stages back up from right to left. Demosaic is the slow start: it holds a full row, because each output needs the row below it.</Note>
    </Shell>
  );
}

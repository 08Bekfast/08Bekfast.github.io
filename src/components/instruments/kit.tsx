"use client";

import { useEffect, useRef } from "react";
import { useLatest } from "@/lib/store";

/** Scope-glass colours: fixed across themes, like a real instrument's screen. */
export const G = {
  bg: "#161614", panel: "#201f1c", grid: "#2f2d28", dim: "#8d887b", text: "#ece7da",
  red: "#e07a5a", yellow: "#dcb457", blue: "#7fb0d6", green: "#83bd8b", violet: "#b79ad0", grey: "#6b675d",
};

export type Draw2D = (ctx: CanvasRenderingContext2D, w: number, h: number, mono: string) => void;

/**
 * Canvas that calls `step(dt)` then `draw` each frame, only while on screen.
 * With reduced motion it steps at 4 Hz so the values stay readable.
 */
export function Stage({ draw, step, label, className, onPointer }: {
  draw: Draw2D;
  step?: (dt: number) => void;
  label: string;
  className?: string;
  onPointer?: (x: number, y: number, w: number, h: number, kind: "down" | "move" | "up") => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const d = useLatest(draw), s = useLatest(step), p = useLatest(onPointer);
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const mono = getComputedStyle(document.documentElement).getPropertyValue("--font-plex").trim() || "monospace";
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, raf = 0, vis = false, last = 0, acc = 0;
    const size = () => {
      w = c.clientWidth;
      h = c.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (w) d.current(ctx, w, h, mono);
    };
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000 || 0);
      last = now;
      acc += dt;
      if (!calm || acc > 0.25) {
        s.current?.(calm ? 0.1 : dt);
        acc = 0;
        if (w) d.current(ctx, w, h, mono);
      }
      if (vis) raf = requestAnimationFrame(loop);
    };
    const ro = new ResizeObserver(size);
    ro.observe(c);
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      vis = e.isIntersecting;
      last = performance.now();
      if (vis) raf = requestAnimationFrame(loop);
    });
    io.observe(c);
    return () => {
      vis = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [d, s]);
  const at = (kind: "down" | "move" | "up") => (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!p.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (kind === "down") e.currentTarget.setPointerCapture(e.pointerId);
    p.current(e.clientX - r.left, e.clientY - r.top, r.width, r.height, kind);
  };
  return (
    <canvas ref={ref} role="img" aria-label={label} className={`block w-full ${onPointer ? "touch-pan-y" : ""} ${className ?? ""}`}
      onPointerDown={onPointer && at("down")} onPointerMove={onPointer && at("move")} onPointerUp={onPointer && at("up")} />
  );
}

/** Controls strip under or over the glass. */
export function Bar({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line-soft bg-chrome px-3 py-2 text-[12px]">{children}</div>;
}

export function Segments<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex border border-line">
      {options.map(([v, l]) => (
        <button key={v} role="radio" aria-checked={v === value} onClick={() => onChange(v)}
          className={`h-[24px] border-r border-line px-2.5 text-[12px] font-semibold last:border-r-0 ${v === value ? "bg-ink text-chrome" : "bg-chrome hover:bg-content"}`}>
          {l}
        </button>
      ))}
    </div>
  );
}

export function Slide({ label, value, min, max, step = 1, onChange, show }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; show: string }) {
  return (
    <label className="flex min-w-[170px] flex-1 items-center gap-2">
      <span className="whitespace-nowrap font-semibold">{label}</span>
      <input type="range" className="reg min-w-[60px]" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <span className="min-w-[78px] whitespace-nowrap text-right font-mono text-[11px] tabular-nums">{show}</span>
    </label>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  return <div className="flex h-full flex-col bg-content">{children}</div>;
}

export function Note({ children }: { children: React.ReactNode }) {
  return <p className="border-t border-line-soft bg-chrome px-3 py-2 text-[12px] leading-snug text-ink-2">{children}</p>;
}

/** clipped text helper */
export function put(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, color: string, align: CanvasTextAlign = "left") {
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(s, x, y);
  ctx.textAlign = "left";
}

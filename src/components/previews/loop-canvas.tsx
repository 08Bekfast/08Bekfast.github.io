"use client";

import { useEffect, useRef } from "react";
import type { PreviewKind } from "@/data/projects";
import { draws } from "./draw";

/**
 * Animated stand-in for a project clip. Runs only while on screen,
 * and draws a single still frame when the visitor prefers reduced motion.
 */
export function LoopCanvas({ kind, label }: { kind: PreviewKind; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const draw = draws[kind];
    const mono = getComputedStyle(document.documentElement).getPropertyValue("--font-plex").trim() || "monospace";
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, raf = 0, visible = false;
    const start = performance.now() - 2500;

    const frame = (now: number) => {
      draw(ctx, w, h, (now - start) / 1000, mono);
      if (visible && !still) raf = requestAnimationFrame(frame);
    };
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!visible || still) draw(ctx, w, h, 4, mono);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        cancelAnimationFrame(raf);
        if (visible && !still) raf = requestAnimationFrame(frame);
      },
      { threshold: 0.15 },
    );
    io.observe(canvas);
    document.fonts?.ready.then(resize);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [kind]);

  return <canvas ref={ref} role="img" aria-label={label} className="block h-full w-full" />;
}

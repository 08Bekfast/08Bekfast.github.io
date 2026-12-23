"use client";

import { useEffect, useRef, useState } from "react";
import { foley } from "@/lib/sound";
import { useLatest } from "@/lib/store";

export const INTRO_KEY = "macos.intro";

/** Full-screen film over the live desktop. Any click, key or tap ends it. */
export function Intro({ onDone }: { onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const done = useLatest(onDone);
  const [leaving, setLeaving] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    document.documentElement.removeAttribute("data-intro");
    try {
      localStorage.setItem(INTRO_KEY, "1");
    } catch {}
    let raf = 0, dead = false, ending = 0;
    let film: import("./scene").Film | null = null;

    const finish = (ms: number) => {
      if (ending || dead) return;
      setLeaving(true);
      ending = window.setTimeout(() => done.current(), ms);
    };
    const skip = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      finish(180);
    };
    window.addEventListener("keydown", skip, true);
    // A slow connection should reach the desktop, not wait for a film.
    const giveUp = window.setTimeout(() => !film && finish(0), 4000);

    (async () => {
      try {
        const root = document.getElementById("desk-root");
        if (!root || !canvas.current) return finish(0);
        const [{ createFilm, DURATION, CUES }, { snapshotDesktop }] = await Promise.all([import("./scene"), import("./snapshot"), document.fonts.ready]);
        const w = window.innerWidth, h = window.innerHeight;
        const shot = await snapshotDesktop(root, w, h, Math.min(window.devicePixelRatio || 1, 2));
        if (dead || ending || !canvas.current) return;
        film = createFilm(canvas.current, w, h, shot);
        film.render(0);
        const cues: [number, () => void][] = [
          ...CUES.step.map((t): [number, () => void] => [t, () => foley("step")]),
          [CUES.sit, () => foley("sit")],
          [CUES.power, () => foley("power")],
        ];
        setPlaying(true);
        // Film time advances by capped steps, so a dropped frame never skips the action.
        const began = performance.now();
        let last = began, t = 0, frames = 0;
        const loop = (now: number) => {
          t += Math.min(0.05, (now - last) / 1000);
          const hold = process.env.NODE_ENV === "development" && (window as unknown as { __film?: number }).__film;
          if (typeof hold === "number") t = hold; // dev: scrub to a frame
          last = now;
          while (cues.length && cues[0][0] <= t) cues.shift()![1]();
          film!.render(Math.min(t, DURATION));
          // Slow graphics: halve the resolution once, early on
          if (++frames === 20 && now - began > 20 * 34) film!.lighten();
          if (t >= DURATION || (now - began > 13000 && typeof hold !== "number")) finish(260);
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
      } catch {
        finish(0); // no WebGL: go straight to the desktop
      }
    })();

    const resize = () => finish(0);
    window.addEventListener("resize", resize);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      clearTimeout(giveUp);
      clearTimeout(ending);
      window.removeEventListener("keydown", skip, true);
      window.removeEventListener("resize", resize);
      film?.dispose();
    };
  }, [done]);

  const skip = () => {
    if (leaving) return;
    setLeaving(true);
    window.setTimeout(() => done.current(), 180);
  };

  return (
    <div
      role="dialog"
      aria-label="Intro"
      onPointerDown={skip}
      className="fixed inset-0 z-[10000] bg-[#0d0b09] transition-opacity ease-out"
      style={{ opacity: leaving ? 0 : 1, transitionDuration: leaving ? "240ms" : "0ms" }}
    >
      <canvas ref={canvas} className="block h-full w-full transition-opacity duration-500" style={{ opacity: playing ? 1 : 0 }} />
      <button onClick={skip} className="absolute bottom-6 right-6 border border-[#e6e5e0]/60 bg-[#0d0b09]/70 px-3 py-1.5 text-[13px] font-semibold text-[#e6e5e0] hover:bg-[#e6e5e0] hover:text-[#141414]">
        Skip intro
      </button>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { play } from "@/lib/sound";

const COLS = 20, ROWS = 16, CELL = 19;
type P = { x: number; y: number };
type Phase = "ready" | "run" | "pause" | "over";
const DIRS: Record<string, P> = {
  ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 }, W: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 }, S: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 }, A: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 }, D: { x: 1, y: 0 },
};

export function Snake({ active }: { active: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const game = useRef({ snake: [{ x: 6, y: 8 }, { x: 5, y: 8 }, { x: 4, y: 8 }] as P[], dir: { x: 1, y: 0 }, queue: [] as P[], food: { x: 14, y: 8 } as P });
  const [phase, setPhase] = useState<Phase>("ready");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);

  useEffect(() => {
    setBest(Number(localStorage.getItem("snake.hi") || 0));
  }, []);

  const reset = () => {
    game.current = { snake: [{ x: 6, y: 8 }, { x: 5, y: 8 }, { x: 4, y: 8 }], dir: { x: 1, y: 0 }, queue: [], food: { x: 14, y: 8 } };
    setScore(0);
  };

  const draw = () => {
    const c = canvas.current, ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const css = getComputedStyle(c);
    const bg = css.getPropertyValue("--content").trim() || "#fff";
    const ink = css.getPropertyValue("--ink").trim() || "#000";
    const soft = css.getPropertyValue("--line-soft").trim() || "#ccc";
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = soft;
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) ctx.fillRect(x * CELL + 9, y * CELL + 9, 1, 1);
    const g = game.current;
    ctx.fillStyle = ink;
    const f = g.food;
    ctx.fillRect(f.x * CELL + 5, f.y * CELL + 5, CELL - 10, CELL - 10);
    ctx.strokeStyle = ink;
    ctx.strokeRect(f.x * CELL + 2.5, f.y * CELL + 2.5, CELL - 5, CELL - 5);
    g.snake.forEach((s, i) => ctx.fillRect(s.x * CELL + 1, s.y * CELL + 1, CELL - 2, CELL - 2 - (i === 0 ? 0 : 0)));
  };

  useEffect(() => {
    draw();
  });

  useEffect(() => {
    if (phase !== "run") return;
    const speed = Math.max(60, 120 - score * 3);
    const id = window.setInterval(() => {
      const g = game.current;
      const next = g.queue.shift();
      if (next && !(next.x === -g.dir.x && next.y === -g.dir.y)) g.dir = next;
      const h = { x: g.snake[0].x + g.dir.x, y: g.snake[0].y + g.dir.y };
      if (h.x < 0 || h.y < 0 || h.x >= COLS || h.y >= ROWS || g.snake.some((s) => s.x === h.x && s.y === h.y)) {
        play("error");
        setPhase("over");
        setBest((b) => {
          const v = Math.max(b, score);
          localStorage.setItem("snake.hi", String(v));
          return v;
        });
        return;
      }
      g.snake.unshift(h);
      if (h.x === g.food.x && h.y === g.food.y) {
        play("eat");
        setScore((s) => s + 1);
        let f: P;
        do f = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) };
        while (g.snake.some((s) => s.x === f.x && s.y === f.y));
        g.food = f;
      } else g.snake.pop();
      draw();
    }, speed);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, score]);

  useEffect(() => {
    if (active) rootRef.current?.focus({ preventScroll: true });
  }, [active]);

  useEffect(() => {
    if (!active) {
      if (phase === "run") setPhase("pause");
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      const dir = DIRS[e.key];
      if (dir || e.key === " ") e.preventDefault();
      if (e.key === " ") {
        if (phase === "run") setPhase("pause");
        else {
          if (phase === "over") reset();
          setPhase("run");
        }
        return;
      }
      if (!dir) return;
      if (phase === "ready" || phase === "pause") setPhase("run");
      if (phase === "over") {
        reset();
        setPhase("run");
      }
      const q = game.current.queue;
      if (q.length < 3) q.push(dir);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, phase]);

  const msg = phase === "ready" ? "Arrows / WASD to start" : phase === "pause" ? "Paused · Space to resume" : phase === "over" ? "Game over · Space to restart" : "";

  return (
    <div ref={rootRef} tabIndex={-1} className="flex h-full flex-col items-center bg-chrome outline-none" onPointerDown={() => rootRef.current?.focus()}>
      <div className="flex w-full justify-between border-b border-line-soft px-2.5 py-1 font-mono text-[11px]">
        <span>SCORE {String(score).padStart(3, "0")}</span>
        <span>HI {String(Math.max(best, score)).padStart(3, "0")}</span>
      </div>
      <div className="relative m-auto border border-line">
        <canvas ref={canvas} width={COLS * CELL} height={ROWS * CELL} className="block" aria-label="Snake game board" />
        {msg && (
          <div className="absolute inset-x-0 bottom-3 mx-auto w-max border border-line bg-chrome px-2 py-1 font-mono text-[11px] shadow-[2px_2px_0_var(--shadow)]">
            {msg}
          </div>
        )}
      </div>
    </div>
  );
}

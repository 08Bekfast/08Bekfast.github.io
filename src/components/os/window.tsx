"use client";

import { useEffect, useRef, useState } from "react";
import { appSpec } from "@/lib/apps";
import { useDesktop, type Win } from "@/lib/store";

/** A Platinum window: pinstriped title bar when active, close box, windowshade, grow box. */
export function Window({ win, children, onDragOver, onDrop }: { win: Win; children: React.ReactNode; onDragOver?: React.DragEventHandler; onDrop?: React.DragEventHandler }) {
  const { focus, focusWin, close, shade, setRect, desk } = useDesktop();
  const spec = appSpec(win.id);
  const active = focus === win.id;
  const [live, setLive] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const op = useRef<{ kind: "move" | "size"; sx: number; sy: number; r: { x: number; y: number; w: number; h: number } } | null>(null);
  const r = live ?? { x: win.x, y: win.y, w: win.w, h: win.h };

  useEffect(() => {
    setLive(null);
  }, [win.x, win.y, win.w, win.h]);

  const start = (kind: "move" | "size") => (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest("[data-nodrag]")) return;
    e.preventDefault();
    focusWin(win.id);
    op.current = { kind, sx: e.clientX, sy: e.clientY, r: { x: win.x, y: win.y, w: win.w, h: win.h } };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const o = op.current;
    if (!o) return;
    const dx = e.clientX - o.sx, dy = e.clientY - o.sy;
    if (o.kind === "move") {
      const x = Math.min(Math.max(o.r.x + dx, 80 - o.r.w), desk.w - 80);
      const y = Math.min(Math.max(o.r.y + dy, 0), desk.h - 24);
      setLive({ ...o.r, x, y });
    } else {
      setLive({ ...o.r, w: Math.max(spec.minW, o.r.w + dx), h: Math.max(spec.minH, o.r.h + dy) });
    }
  };
  const end = () => {
    if (op.current && live) setRect(win.id, live.x, live.y, live.w, live.h);
    op.current = null;
  };

  return (
    <section
      role="dialog"
      aria-label={spec.title}
      className="win absolute flex flex-col"
      style={{ left: r.x, top: r.y, width: r.w, height: win.shaded ? undefined : r.h, zIndex: win.z }}
      onPointerDownCapture={() => focusWin(win.id)}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <header
        className="relative flex h-[20px] shrink-0 touch-none select-none items-center px-[6px]"
        onPointerDown={start("move")}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onDoubleClick={(e) => !(e.target as HTMLElement).closest("[data-nodrag]") && shade(win.id)}
      >
        {active && <div className="pinstripe absolute inset-x-[4px] inset-y-[4px]" />}
        {active && (
          <button
            data-nodrag
            aria-label="Close"
            title="Close"
            onClick={() => close(win.id)}
            className="relative z-10 flex h-[12px] w-[12px] items-center justify-center border border-line bg-chrome text-[9px] leading-none text-ink hover:bg-ink hover:text-chrome"
          >
            <span aria-hidden className="hidden">■</span>
          </button>
        )}
        <h2
          className={`pointer-events-none absolute left-1/2 max-w-[70%] -translate-x-1/2 truncate px-2 text-[12px] font-bold tracking-[-0.01em] ${active ? "bg-chrome text-ink" : "text-ink-2"}`}
        >
          {spec.title}
        </h2>
        {active && (
          <button
            data-nodrag
            aria-label={win.shaded ? "Expand" : "Collapse"}
            title={win.shaded ? "Expand" : "Collapse"}
            onClick={() => shade(win.id)}
            className="relative z-10 ml-auto flex h-[12px] w-[12px] items-center justify-center border border-line bg-chrome hover:bg-ink"
          >
            <span className="block h-px w-[6px] bg-ink" />
          </button>
        )}
      </header>
      {!win.shaded && (
        <div className="relative mx-[3px] mb-[3px] flex min-h-0 flex-1 flex-col border border-line bg-content">
          {children}
          {/* Freeze iframes/objects under a moving pointer */}
          {op.current && <div className="absolute inset-0" />}
        </div>
      )}
      {!win.shaded && spec.resizable && (
        <div
          aria-hidden
          className="absolute bottom-0 right-0 h-[14px] w-[14px] cursor-se-resize touch-none"
          onPointerDown={start("size")}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" style={{ shapeRendering: "crispEdges" }}>
            <path d="M4 13L13 4M8 13L13 8M11.5 13L13 11.5" stroke="var(--ink-2)" />
          </svg>
        </div>
      )}
    </section>
  );
}

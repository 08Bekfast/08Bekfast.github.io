"use client";

import { useEffect, useRef } from "react";
import { useDesktop } from "@/lib/store";

/** Classic open animation: outline rectangles expand from the icon to the window. */
export function ZoomRects() {
  const { zoom } = useDesktop();
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (!zoom || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const f = zoom.from, t = zoom.to;
    refs.current.forEach((el, i) => {
      el?.animate(
        [
          { left: `${f.left}px`, top: `${f.top - 28}px`, width: `${f.width}px`, height: `${f.height}px`, opacity: 1 },
          { left: `${t.x}px`, top: `${t.y}px`, width: `${t.w}px`, height: `${t.h}px`, opacity: 1 },
        ],
        { duration: 170, delay: i * 35, easing: "ease-out", fill: "none" },
      );
    });
  }, [zoom]);

  if (!zoom) return null;
  return (
    <>
      {[0, 1, 2].map((i) => (
        <div key={`${zoom.key}-${i}`} ref={(el) => { refs.current[i] = el; }} className="pointer-events-none absolute z-[4000] border border-dashed border-ink opacity-0" />
      ))}
    </>
  );
}

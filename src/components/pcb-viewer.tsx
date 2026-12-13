"use client";

/**
 * PCB / schematic viewer slot.
 *
 * To show your real board, set one of these on the project in src/data/projects.ts:
 *
 *   artifact: { type: "pcb", kicad: "/media/bms/bms.kicad_pcb" }
 *     Rendered by KiCanvas (https://kicanvas.org), which reads .kicad_pcb and
 *     .kicad_sch files directly in the browser. Copy the file into public/media/bms/.
 *
 *   artifact: { type: "pcb", glb: "/media/bms/bms.glb" }
 *     Rendered by <model-viewer>. In KiCad: File → Export → STEP, convert to .glb
 *     (e.g. with Blender or an online STEP→glTF converter), keep it under ~5 MB.
 *
 * The viewer scripts load only when a file is set. Until then, the placeholder
 * SVG board below is shown, with pan, zoom and layer toggles.
 */

import { Minus, Plus, Scan } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

const loaded = new Set<string>();
function loadModule(src: string) {
  if (loaded.has(src)) return;
  loaded.add(src);
  const s = document.createElement("script");
  s.type = "module";
  s.src = src;
  document.head.appendChild(s);
}

export function PcbViewer({ kicad, glb }: { kicad?: string; glb?: string }) {
  useEffect(() => {
    if (kicad) loadModule("https://kicanvas.org/kicanvas/kicanvas.js");
    else if (glb) loadModule("https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js");
  }, [kicad, glb]);

  if (kicad)
    return (
      <div
        className="aspect-[16/10] overflow-hidden rounded-[4px] border border-line bg-card"
        dangerouslySetInnerHTML={{ __html: `<kicanvas-embed src="${kicad}" controls="basic" style="width:100%;height:100%"></kicanvas-embed>` }}
      />
    );
  if (glb)
    return (
      <div
        className="aspect-[16/10] overflow-hidden rounded-[4px] border border-line bg-card"
        dangerouslySetInnerHTML={{ __html: `<model-viewer src="${glb}" camera-controls shadow-intensity="0" exposure="1" style="width:100%;height:100%" alt="3D board model"></model-viewer>` }}
      />
    );
  return <PlaceholderBoard />;
}

/* ── Placeholder board ─────────────────────────────────────────────── */

const VB = { w: 800, h: 500 };
type Layers = { front: boolean; back: boolean; silk: boolean };

function PlaceholderBoard() {
  const [view, setView] = useState({ s: 1, x: 0, y: 0 });
  const [layers, setLayers] = useState<Layers>({ front: true, back: true, silk: true });
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);

  const zoomAt = useCallback((factor: number, cx = VB.w / 2, cy = VB.h / 2) => {
    setView((v) => {
      const s = Math.min(8, Math.max(1, v.s * factor));
      const k = s / v.s;
      const x = cx - (cx - v.x) * k;
      const y = cy - (cy - v.y) * k;
      return clamp({ s, x, y });
    });
  }, []);

  // Ctrl/⌘ + wheel (and trackpad pinch) zooms; a plain wheel keeps scrolling the page.
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.01), ((e.clientX - r.left) / r.width) * VB.w, ((e.clientY - r.top) / r.height) * VB.h);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const toggle = (k: keyof Layers) => setLayers((l) => ({ ...l, [k]: !l[k] }));
  const zoomed = view.s > 1.001;

  return (
    <div className="overflow-hidden rounded-[4px] border border-line bg-[#1c1c1a]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2e2e2b] px-3 py-2 font-mono text-[11px] text-[#a19d93]">
        <span>bms_main.kicad_pcb · placeholder</span>
        <div className="flex items-center gap-1">
          {(
            [
              ["front", "F.Cu"],
              ["back", "B.Cu"],
              ["silk", "Silk"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              onClick={() => toggle(k)}
              aria-pressed={layers[k]}
              className={`rounded-[3px] px-2 py-1 transition-colors ${layers[k] ? "bg-[#2e2e2b] text-[#f4f1ea]" : "text-[#6f6c64] hover:text-[#a19d93]"}`}
            >
              {label}
            </button>
          ))}
          <span className="mx-1 h-4 w-px bg-[#2e2e2b]" />
          <button onClick={() => zoomAt(1 / 1.4)} aria-label="Zoom out" className="rounded-[3px] p-1 hover:bg-[#2e2e2b] hover:text-[#f4f1ea]">
            <Minus size={14} />
          </button>
          <span className="w-10 text-center tabular-nums">{Math.round(view.s * 100)}%</span>
          <button onClick={() => zoomAt(1.4)} aria-label="Zoom in" className="rounded-[3px] p-1 hover:bg-[#2e2e2b] hover:text-[#f4f1ea]">
            <Plus size={14} />
          </button>
          <button onClick={() => setView({ s: 1, x: 0, y: 0 })} aria-label="Fit board" className="rounded-[3px] p-1 hover:bg-[#2e2e2b] hover:text-[#f4f1ea]">
            <Scan size={14} />
          </button>
        </div>
      </div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VB.w} ${VB.h}`}
        className={`block aspect-[16/10] w-full select-none ${zoomed ? "cursor-grab touch-none active:cursor-grabbing" : ""}`}
        role="img"
        aria-label="Placeholder PCB layout of the BMS board"
        onDoubleClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          zoomAt(2, ((e.clientX - r.left) / r.width) * VB.w, ((e.clientY - r.top) / r.height) * VB.h);
        }}
        onPointerDown={(e) => {
          if (!zoomed) return;
          drag.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const r = e.currentTarget.getBoundingClientRect();
          const k = VB.w / r.width;
          const dx = (e.clientX - drag.current.x) * k, dy = (e.clientY - drag.current.y) * k;
          drag.current = { x: e.clientX, y: e.clientY };
          setView((v) => clamp({ ...v, x: v.x + dx, y: v.y + dy }));
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <g transform={`translate(${view.x} ${view.y}) scale(${view.s})`}>
          <Board layers={layers} />
        </g>
      </svg>
      <p className="border-t border-[#2e2e2b] px-3 py-2 font-mono text-[11px] text-[#6f6c64]">
        Double-click or + to zoom · drag to pan · Ctrl/⌘ + scroll to zoom
      </p>
    </div>
  );
}

function clamp(v: { s: number; x: number; y: number }) {
  const minX = VB.w - VB.w * v.s, minY = VB.h - VB.h * v.s;
  return { s: v.s, x: Math.min(0, Math.max(minX, v.x)), y: Math.min(0, Math.max(minY, v.y)) };
}

const MASK = "#24382c";
const CU_F = "#c9a25d";
const CU_B = "#6f8796";
const PAD = "#d8b46c";
const SILK = "#ece8dc";

function Board({ layers }: { layers: Layers }) {
  const taps = Array.from({ length: 17 }, (_, i) => i);
  const afe = { x: 300, y: 130, w: 110, h: 220 };
  const afePinY = (i: number) => afe.y + 14 + i * 8.4;
  const mcu = { x: 590, y: 180, s: 100 };
  return (
    <g fontFamily="var(--font-plex), monospace">
      <rect x={30} y={30} width={740} height={440} rx={14} fill={MASK} stroke="#3d5546" />
      {/* B.Cu: ground hatch + signal runs under the isolation barrier */}
      {layers.back && (
        <g stroke={CU_B} fill="none" strokeWidth={4} opacity={0.85}>
          {Array.from({ length: 9 }, (_, i) => (
            <line key={i} x1={600 + i * 18} y1={330} x2={560 + i * 18} y2={440} strokeWidth={1.5} opacity={0.5} />
          ))}
          <path d={`M${afe.x + afe.w} 200 H470 L490 220 H540 L560 200 H${mcu.x}`} />
          <path d={`M${afe.x + afe.w} 230 H470 L490 250 H540 L560 230 H${mcu.x}`} />
          <path d="M120 420 H520 L540 400 H700" />
        </g>
      )}
      {/* F.Cu: cell taps → balance resistors → AFE */}
      {layers.front && (
        <g stroke={CU_F} fill="none" strokeWidth={3}>
          {taps.map((i) => {
            const y = 70 + i * 22;
            const ay = afePinY(i);
            return <path key={i} d={`M92 ${y} H150 M174 ${y} H210 L${240} ${ay} H${afe.x}`} />;
          })}
          <path d={`M${mcu.x + mcu.s} 210 H720 V120`} />
          <path d={`M${mcu.x + mcu.s} 240 H710 V380`} />
        </g>
      )}
      {/* pads and parts (always drawn: they exist on both copper layers) */}
      <g fill={PAD}>
        {taps.map((i) => (
          <g key={i}>
            <rect x={72} y={70 + i * 22 - 7} width={20} height={14} rx={2} />
            <rect x={150} y={70 + i * 22 - 5} width={8} height={10} />
            <rect x={166} y={70 + i * 22 - 5} width={8} height={10} />
          </g>
        ))}
        {Array.from({ length: 24 }, (_, i) => (
          <g key={i}>
            <rect x={afe.x - 12} y={afePinY(i) - 2} width={12} height={4} />
            <rect x={afe.x + afe.w} y={afePinY(i) - 2} width={12} height={4} />
          </g>
        ))}
        {Array.from({ length: 12 }, (_, i) => (
          <g key={i}>
            <rect x={mcu.x + 10 + i * 7.3} y={mcu.y - 10} width={3.5} height={10} />
            <rect x={mcu.x + 10 + i * 7.3} y={mcu.y + mcu.s} width={3.5} height={10} />
            <rect x={mcu.x - 10} y={mcu.y + 10 + i * 7.3} width={10} height={3.5} />
            <rect x={mcu.x + mcu.s} y={mcu.y + 10 + i * 7.3} width={10} height={3.5} />
          </g>
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <g key={i}>
            <rect x={488} y={180 + i * 12} width={10} height={5} />
            <rect x={546} y={180 + i * 12} width={10} height={5} />
          </g>
        ))}
        {[0, 1, 2, 3].map((i) => (
          <circle key={i} cx={720} cy={100 + i * 22} r={7} />
        ))}
        {[0, 1].map((i) => (
          <rect key={i} x={700} y={370 + i * 30} width={26} height={20} rx={2} />
        ))}
        {[
          [60, 60],
          [740, 60],
          [60, 440],
          [740, 440],
        ].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r={12} />
        ))}
      </g>
      <g fill="#1c1c1a">
        {[
          [60, 60],
          [740, 60],
          [60, 440],
          [740, 440],
        ].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r={6} />
        ))}
        {/* isolation slot */}
        <rect x={468} y={150} width={6} height={200} rx={3} />
      </g>
      <rect x={afe.x} y={afe.y} width={afe.w} height={afe.h} fill="#161615" />
      <rect x={mcu.x} y={mcu.y} width={mcu.s} height={mcu.s} fill="#161615" />
      <rect x={498} y={174} width={48} height={100} fill="#161615" />
      {layers.silk && (
        <g fill={SILK} fontSize={11} stroke="none">
          <text x={72} y={52}>J1 CELL TAPS</text>
          <text x={178} y={52}>R1–R16</text>
          <text x={afe.x + 12} y={afe.y + 24}>U1</text>
          <text x={afe.x + 12} y={afe.y + 40}>BQ76952</text>
          <text x={502} y={166}>U2 ISO</text>
          <text x={mcu.x + 10} y={mcu.y + 22}>U3</text>
          <text x={mcu.x + 10} y={mcu.y + 38}>MCU</text>
          <text x={690} y={86}>J2 CAN</text>
          <text x={650} y={366}>J3 CONT</text>
          <text x={90} y={458}>BMS-16S REV A · PLACEHOLDER</text>
          <line x1={480} y1={130} x2={480} y2={370} stroke={SILK} strokeDasharray="6 5" />
          <text x={436} y={386}>HV | LV</text>
          <circle cx={afe.x + 8} cy={afe.y - 8} r={3} />
        </g>
      )}
    </g>
  );
}

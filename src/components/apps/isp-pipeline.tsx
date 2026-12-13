"use client";

import { useEffect, useRef, useState } from "react";
import { photos } from "@/lib/photos";
import { DEFAULTS, IspEngine, PEDESTAL, STAGES, hex, loadImageData, q88, type IspParams, type StageId } from "@/lib/isp";
import { acceptsDrop, readDrop, useDesktop } from "@/lib/store";

function Slider({ label, value, min, max, step, onChange, fmt, disabled }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; fmt: (v: number) => string; disabled?: boolean }) {
  return (
    <label className={`block ${disabled ? "opacity-60" : ""}`}>
      <span className="flex justify-between font-mono text-[11px]">
        <span>{label}</span>
        <span className="tabular-nums">{fmt(value)}</span>
      </span>
      <input className="reg" type="range" min={min} max={max} step={step} value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border border-line-soft px-2.5 pb-2.5 pt-1">
      <legend className="px-1 text-[11px] font-bold">{title}</legend>
      <div className="space-y-2">{children}</div>
    </fieldset>
  );
}

const HIST_COLORS = ["#d2463a", "#3fa34d", "#3a6ec8"];

export function IspPipeline({ embedded = false }: { embedded?: boolean }) {
  const d = useDesktop();
  const engineRef = useRef<IspEngine | null>(null);
  const leftC = useRef<HTMLCanvasElement>(null);
  const rightC = useRef<HTMLCanvasElement>(null);
  const histC = useRef<HTMLCanvasElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const fileIn = useRef<HTMLInputElement>(null);
  const splitDrag = useRef(false);

  const [p, setP] = useState<IspParams>(DEFAULTS);
  const [stage, setStage] = useState<StageId>("raw");
  const [split, setSplit] = useState(50);
  const [source, setSource] = useState({ src: photos[0].file, name: photos[0].title });
  const [dims, setDims] = useState({ w: 720, h: 480 });
  const [loaded, setLoaded] = useState(0);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const [wide, setWide] = useState(!embedded);
  const [regs, setRegs] = useState({ gr: 1, gb: 1, gwr: 1, gwb: 1, ms: 0 });

  const set = <K extends keyof IspParams>(k: K, v: IspParams[K]) => setP((x) => ({ ...x, [k]: v }));

  // Photos sent from Photos.app, the desktop icon, or the Terminal.
  useEffect(() => {
    if (d.isp) setSource({ src: d.isp.src, name: d.isp.name });
  }, [d.isp]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWide(e.contentRect.width >= 700));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadImageData(source.src).then(
      (img) => {
        if (cancelled) return;
        engineRef.current ??= new IspEngine();
        engineRef.current.setSource(img);
        for (const c of [leftC.current, rightC.current]) if (c) { c.width = img.width; c.height = img.height; }
        setDims({ w: img.width, h: img.height });
        setError("");
        setLoaded((n) => n + 1);
      },
      (e: Error) => !cancelled && setError(e.message),
    );
    return () => {
      cancelled = true;
    };
  }, [source.src]);

  useEffect(() => {
    const eng = engineRef.current;
    if (!eng?.ready) return;
    const id = requestAnimationFrame(() => {
      eng.process(p);
      rightC.current?.getContext("2d")?.putImageData(eng.out, 0, 0);
      leftC.current?.getContext("2d")?.putImageData(eng.stageImage(stage), 0, 0);
      drawHist(histC.current, eng.hist);
      setRegs({ gr: eng.gains.r, gb: eng.gains.b, gwr: eng.greyWorld.r, gwb: eng.greyWorld.b, ms: eng.ms });
    });
    return () => cancelAnimationFrame(id);
  }, [p, stage, loaded]);

  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setOver(false);
    const r = await readDrop(e.dataTransfer);
    if (r) setSource(r);
  };

  const splitAt = (clientX: number, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    setSplit(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)));
  };

  const ar = dims.w / dims.h;
  const stageLabel = STAGES.find((s) => s.id === stage)!.label;
  const linear = stage === "demosaic" || stage === "awb" || stage === "ccm";
  const lut = (x: number) => Math.round(255 * Math.pow(x / 255, 1 / p.gamma));

  const sidebar = (
    <div className={`scroll space-y-2.5 overflow-y-auto p-2.5 ${wide ? "w-[232px] shrink-0 border-l border-line-soft" : ""}`}>
      <Group title="Sensor">
        <label className="flex items-center gap-2 font-mono text-[11px]">
          <input type="checkbox" checked={p.pedestal} onChange={(e) => set("pedestal", e.target.checked)} /> Pedestal +{PEDESTAL}
        </label>
        <label className="flex items-center gap-2 font-mono text-[11px]">
          <input type="checkbox" checked={p.noise} onChange={(e) => set("noise", e.target.checked)} /> Shot + read noise
        </label>
      </Group>
      <Group title="Black level">
        <Slider label="BLC_REG" value={p.blc} min={0} max={40} step={1} onChange={(v) => set("blc", v)} fmt={(v) => `${v}`} />
      </Group>
      <Group title="White balance">
        <label className="flex items-center gap-2 font-mono text-[11px]">
          <input
            type="checkbox"
            checked={p.awbAuto}
            onChange={(e) =>
              setP((x) => ({ ...x, awbAuto: e.target.checked, rGain: Number(regs.gwr.toFixed(2)), bGain: Number(regs.gwb.toFixed(2)) }))
            }
          />
          Grey-world auto
        </label>
        <Slider label="R_Gain" value={p.awbAuto ? regs.gwr : p.rGain} min={0.5} max={3} step={0.01} onChange={(v) => set("rGain", v)} fmt={(v) => v.toFixed(2)} disabled={p.awbAuto} />
        <Slider label="B_Gain" value={p.awbAuto ? regs.gwb : p.bGain} min={0.5} max={3} step={0.01} onChange={(v) => set("bGain", v)} fmt={(v) => v.toFixed(2)} disabled={p.awbAuto} />
      </Group>
      <Group title="Colour matrix">
        <Slider label="CCM strength" value={p.ccm} min={0} max={1.5} step={0.01} onChange={(v) => set("ccm", v)} fmt={(v) => v.toFixed(2)} />
      </Group>
      <Group title="Gamma">
        <Slider label="γ" value={p.gamma} min={1} max={2.8} step={0.01} onChange={(v) => set("gamma", v)} fmt={(v) => v.toFixed(2)} />
      </Group>
      <button className="btn w-full justify-center" onClick={() => setP(DEFAULTS)}>
        Reset registers
      </button>
    </div>
  );

  return (
    <div
      ref={root}
      className={`relative flex flex-col text-[12px] ${embedded ? "" : "h-full"}`}
      onDragOver={(e) => {
        if (!acceptsDrop(e.dataTransfer)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
        setOver(true);
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(false)}
      onDrop={onDrop}
    >
      {/* Source toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-line-soft bg-chrome px-2.5 py-1.5">
        <select
          aria-label="Source photo"
          className="h-[24px] max-w-[220px] border border-line bg-card px-1 text-[12px]"
          value={photos.find((x) => x.file === source.src)?.id ?? ""}
          onChange={(e) => {
            const ph = photos.find((x) => x.id === e.target.value);
            if (ph) setSource({ src: ph.file, name: ph.title });
          }}
        >
          {!photos.some((x) => x.file === source.src) && <option value="">{source.name}</option>}
          {photos.map((ph) => (
            <option key={ph.id} value={ph.id}>
              {ph.title}
            </option>
          ))}
        </select>
        <button className="btn" onClick={() => fileIn.current?.click()}>
          Open file…
        </button>
        <input
          ref={fileIn}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) setSource({ src: URL.createObjectURL(f), name: f.name });
            e.target.value = "";
          }}
        />
        <span className="ml-auto truncate font-mono text-[11px] text-ink-2">
          {dims.w}×{dims.h} RGGB · {regs.ms.toFixed(1)} ms
        </span>
      </div>

      {/* Stage bar */}
      <div role="tablist" aria-label="Pipeline stage shown on the left" className="flex flex-wrap items-center gap-y-1 border-b border-line-soft px-2.5 py-1.5">
        {STAGES.map((s, i) => (
          <span key={s.id} className="flex items-center">
            {i > 0 && <span className="px-1 text-ink-2" aria-hidden>→</span>}
            <button
              role="tab"
              aria-selected={stage === s.id}
              onClick={() => setStage(s.id)}
              className={`h-[22px] border px-2 text-[11px] font-semibold ${stage === s.id ? "border-line bg-accent text-accent-ink" : "border-line-soft bg-card hover:border-line"}`}
            >
              {s.label}
            </button>
          </span>
        ))}
      </div>

      <div className={`flex min-h-0 flex-1 ${wide ? "flex-row" : "flex-col"}`}>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {/* Canvas with split wipe */}
          <div className={`relative bg-[#101010] ${wide ? "min-h-0 flex-1 p-2" : ""}`} style={wide ? { containerType: "size" } : undefined}>
            <div
              className="relative mx-auto touch-none select-none"
              style={wide ? { aspectRatio: `${ar}`, width: `min(100cqw, calc(100cqh * ${ar}))` } : { aspectRatio: `${ar}`, width: "100%" }}
              onPointerDown={(e) => {
                splitDrag.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                splitAt(e.clientX, e.currentTarget);
              }}
              onPointerMove={(e) => splitDrag.current && splitAt(e.clientX, e.currentTarget)}
              onPointerUp={() => (splitDrag.current = false)}
              onPointerCancel={() => (splitDrag.current = false)}
            >
              <canvas ref={rightC} className="absolute inset-0 h-full w-full" aria-label="Final output" />
              <canvas
                ref={leftC}
                className="absolute inset-0 h-full w-full"
                style={{ clipPath: `inset(0 ${100 - split}% 0 0)`, imageRendering: stage === "raw" || stage === "blc" ? "pixelated" : "auto" }}
                aria-label={`${stageLabel} stage`}
              />
              <div className="pointer-events-none absolute inset-y-0 w-px bg-white" style={{ left: `${split}%` }}>
                <span className="absolute left-1/2 top-1/2 flex h-7 w-4 -translate-x-1/2 -translate-y-1/2 items-center justify-center border border-black bg-white font-mono text-[10px] text-black">
                  ⇔
                </span>
              </div>
              <span className="pointer-events-none absolute left-1.5 top-1.5 bg-black/75 px-1.5 py-0.5 font-mono text-[10px] text-white">
                {stageLabel}
                {linear ? " · linear" : ""}
              </span>
              <span className="pointer-events-none absolute right-1.5 top-1.5 bg-black/75 px-1.5 py-0.5 font-mono text-[10px] text-white">Final Gamma</span>
            </div>
            {over && (
              <div className="absolute inset-2 flex items-center justify-center border-2 border-dashed border-white bg-black/50 font-mono text-[12px] text-white">
                Drop to load into the sensor model
              </div>
            )}
            {error && <div className="absolute inset-x-2 bottom-2 bg-[#b84a2e] px-2 py-1 font-mono text-[11px] text-white">{error}</div>}
          </div>
          <p className="border-t border-line-soft px-2.5 py-1 font-mono text-[10.5px] text-ink-2">
            Drag the divider. Drop a photo or image file anywhere here. Stages before Final Gamma are linear light.
          </p>

          {/* Histogram + registers */}
          <div className={`flex gap-3 border-t border-line-soft bg-chrome px-2.5 py-2 ${wide ? "" : "flex-col"}`}>
            <div className="shrink-0">
              <canvas ref={histC} width={256} height={64} className="block h-[64px] w-[256px] border border-line bg-[#101010]" aria-label="RGB histogram of final output" />
              <p className="mt-0.5 font-mono text-[10px] text-ink-2">Histogram · Final Gamma</p>
            </div>
            <pre className="min-w-0 overflow-x-auto font-mono text-[11px] leading-[1.45]">
{`BLC_REG    ${hex(p.blc)}  (${p.blc})
AWB_R      ${q88(regs.gr)}  Q8.8 = ${regs.gr.toFixed(3)}${p.awbAuto ? "  grey-world" : "  manual"}
AWB_B      ${q88(regs.gb)}  Q8.8 = ${regs.gb.toFixed(3)}
CCM_STR    ${q88(p.ccm)}  Q8.8 = ${p.ccm.toFixed(2)}
GAMMA_LUT  γ=${p.gamma.toFixed(2)}  [0x40]=${hex(lut(64), 2)} [0x80]=${hex(lut(128), 2)} [0xC0]=${hex(lut(192), 2)}`}
            </pre>
          </div>
        </div>
        {sidebar}
      </div>
    </div>
  );
}

function drawHist(c: HTMLCanvasElement | null, h: { r: Uint32Array; g: Uint32Array; b: Uint32Array }) {
  const ctx = c?.getContext("2d");
  if (!c || !ctx) return;
  const W = c.width, H = c.height;
  ctx.clearRect(0, 0, W, H);
  let max = 1;
  for (const ch of [h.r, h.g, h.b]) for (let i = 2; i < 254; i++) max = Math.max(max, ch[i]);
  ctx.globalCompositeOperation = "lighter";
  [h.r, h.g, h.b].forEach((ch, k) => {
    ctx.fillStyle = HIST_COLORS[k];
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let i = 0; i < 256; i++) ctx.lineTo(i, H - Math.min(1, ch[i] / max) * (H - 2));
    ctx.lineTo(255, H);
    ctx.closePath();
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
}

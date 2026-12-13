"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { exif, photos, type Photo } from "@/lib/photos";
import { PHOTO_MIME, useDesktop } from "@/lib/store";

function dragPhoto(e: React.DragEvent, p: Photo) {
  e.dataTransfer.effectAllowed = "copy";
  e.dataTransfer.setData(PHOTO_MIME, JSON.stringify({ src: p.file, name: p.title }));
  e.dataTransfer.setData("text/uri-list", new URL(p.file, location.href).href);
}

export function PhotosApp() {
  const d = useDesktop();
  const [i, setI] = useState(0);
  const p = photos[i];
  const sheet = useRef<HTMLDivElement>(null);
  const go = (k: number) => setI((n) => (n + k + photos.length) % photos.length);

  useEffect(() => {
    sheet.current?.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [i]);

  return (
    <div
      className="flex h-full flex-col outline-none"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
    >
      <div className="flex flex-wrap items-center gap-2 border-b border-line-soft bg-chrome px-2.5 py-1.5">
        <button className="btn btn-default" onClick={(e) => d.sendToIsp(p.file, p.title, e.currentTarget.getBoundingClientRect())}>
          Send to ISP
        </button>
        <button className="btn" onClick={() => d.setPrefs({ wallpaper: p.id })} disabled={d.wallpaper === p.id}>
          {d.wallpaper === p.id ? "Wallpaper set" : "Set as Wallpaper"}
        </button>
        <span className="ml-auto flex items-center gap-1">
          <button className="btn px-1.5" aria-label="Previous photo" onClick={() => go(-1)}>
            <ChevronLeft size={14} />
          </button>
          <span className="w-12 text-center font-mono text-[11px] tabular-nums">
            {i + 1} / {photos.length}
          </span>
          <button className="btn px-1.5" aria-label="Next photo" onClick={() => go(1)}>
            <ChevronRight size={14} />
          </button>
        </span>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center bg-[#151515] p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={p.id}
          src={p.file}
          alt={`${p.title}, ${p.location}`}
          width={p.width}
          height={p.height}
          draggable
          onDragStart={(e) => dragPhoto(e, p)}
          className="max-h-full max-w-full cursor-grab border border-black object-contain"
          title="Drag onto ISP_Pipeline.app"
        />
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-t border-line-soft px-2.5 py-1.5">
        <span className="text-[12px] font-semibold">
          {p.title} <span className="font-normal text-ink-2">· {p.location}</span>
        </span>
        <span className="font-mono text-[11px] text-ink-2">{exif(p)}</span>
      </div>

      <div ref={sheet} className="scroll flex shrink-0 gap-2 overflow-x-auto border-t border-line bg-chrome-2 p-2" role="listbox" aria-label="Contact sheet">
        {photos.map((ph, n) => (
          <button
            key={ph.id}
            data-i={n}
            role="option"
            aria-selected={n === i}
            onClick={() => setI(n)}
            onDoubleClick={(e) => d.sendToIsp(ph.file, ph.title, e.currentTarget.getBoundingClientRect())}
            draggable
            onDragStart={(e) => dragPhoto(e, ph)}
            className={`shrink-0 border bg-card p-1 ${n === i ? "border-line outline-2 outline-accent" : "border-line-soft"}`}
            title={`${ph.title}: drag onto ISP_Pipeline.app`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ph.thumb} alt="" className="h-[60px] w-auto" draggable={false} />
            <span className="mt-0.5 block font-mono text-[9.5px] text-ink-2">{ph.altitude.toLocaleString("en-US")}m</span>
          </button>
        ))}
      </div>
    </div>
  );
}

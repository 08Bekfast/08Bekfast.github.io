"use client";

import { useState } from "react";
import type { AppId } from "@/lib/apps";
import { acceptsDrop, readDrop, useDesktop } from "@/lib/store";
import { AppIcon } from "./icons";

export function DesktopIcon({ id, label, selected, onSelect }: { id: AppId; label: string; selected: boolean; onSelect: () => void }) {
  const d = useDesktop();
  const [over, setOver] = useState(false);
  const isp = id === "isp";
  const open = (el: HTMLElement) => d.open(id, el.getBoundingClientRect());

  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
        if (d.singleClick) open(e.currentTarget);
      }}
      onDoubleClick={(e) => !d.singleClick && open(e.currentTarget)}
      onKeyDown={(e) => e.key === "Enter" && open(e.currentTarget)}
      onDragOver={isp ? (e) => acceptsDrop(e.dataTransfer) && (e.preventDefault(), setOver(true)) : undefined}
      onDragLeave={isp ? () => setOver(false) : undefined}
      onDrop={
        isp
          ? async (e) => {
              e.preventDefault();
              setOver(false);
              const el = e.currentTarget;
              const p = await readDrop(e.dataTransfer);
              if (p) d.sendToIsp(p.src, p.name, el.getBoundingClientRect());
            }
          : undefined
      }
      aria-label={label}
      className="group flex w-[96px] flex-col items-center gap-1 py-1 focus:outline-none"
      title={isp ? "Drop a photo here to process it" : undefined}
    >
      <span className={`flex h-[40px] w-[40px] items-center justify-center ${selected || over ? "bg-[color-mix(in_oklab,var(--ink)_28%,transparent)]" : ""} ${over ? "outline-2 outline-dashed outline-ink" : ""}`}>
        <AppIcon id={id} />
      </span>
      <span
        className={`max-w-full px-1 text-center text-[11px] font-semibold leading-tight ${
          selected ? "bg-accent text-accent-ink" : "bg-chrome/85 text-ink"
        } ${isp ? "underline decoration-accent decoration-2 underline-offset-2" : ""}`}
      >
        {label.replace(/_/g, "_\u200b").replace(/\.(app|pdf)$/, "\u200b.$1")}
      </span>
    </button>
  );
}

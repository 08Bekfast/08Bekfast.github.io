"use client";

import { useState } from "react";
import { AppIcon } from "@/components/os/icons";
import { projects } from "@/data/projects";
import { useDesktop } from "@/lib/store";

export function Finder() {
  const d = useDesktop();
  const [sel, setSel] = useState<string | null>(null);
  const open = (slug: string, el: HTMLElement) => d.open(`project:${slug}`, el.getBoundingClientRect());

  return (
    <div className="flex h-full flex-col">
      <div className="flex justify-between border-b border-line-soft bg-chrome px-2.5 py-1 font-mono text-[11px] text-ink-2">
        <span>{projects.length} items</span>
        <span>Double-click to open</span>
      </div>
      <div className="scroll min-h-0 flex-1 overflow-auto">
        <table className="w-full border-collapse text-left text-[12px]">
          <thead className="sticky top-0 bg-chrome-2">
            <tr className="border-b border-line-soft">
              <th className="px-2.5 py-1 font-semibold">Name</th>
              <th className="px-2.5 py-1 font-semibold">Stack</th>
              <th className="px-2.5 py-1 text-right font-semibold">Year</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((p) => {
              const on = sel === p.slug;
              return (
                <tr
                  key={p.slug}
                  tabIndex={0}
                  aria-selected={on}
                  onClick={(e) => {
                    setSel(p.slug);
                    if (d.singleClick) open(p.slug, e.currentTarget);
                  }}
                  onDoubleClick={(e) => open(p.slug, e.currentTarget)}
                  onKeyDown={(e) => e.key === "Enter" && open(p.slug, e.currentTarget)}
                  className={`cursor-default border-b border-line-soft/60 outline-none ${on ? "bg-accent text-accent-ink" : "hover:bg-chrome-2 focus:bg-chrome-2"}`}
                >
                  <td className="px-2.5 py-1.5">
                    <span className="flex items-center gap-2 font-semibold">
                      <AppIcon id={`project:${p.slug}`} size={16} />
                      {p.file}
                    </span>
                  </td>
                  <td className={`px-2.5 py-1.5 font-mono text-[11px] ${on ? "" : "text-ink-2"}`}>{p.stack}</td>
                  <td className={`px-2.5 py-1.5 text-right font-mono text-[11px] ${on ? "" : "text-ink-2"}`}>{p.year}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

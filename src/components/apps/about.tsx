"use client";

import { AppIcon } from "@/components/os/icons";
import type { AppId } from "@/lib/apps";
import { site } from "@/lib/site";
import { useDesktop } from "@/lib/store";

/** The first window a visitor sees: who this is, and where the good stuff is. */
export function About() {
  const d = useDesktop();
  const open = (id: AppId) => (e: React.MouseEvent) => d.open(id, e.currentTarget.getBoundingClientRect());
  return (
    <div className="flex h-full flex-col bg-chrome">
      <div className="flex items-center gap-4 border-b border-line-soft bg-content px-5 py-4">
        <AppIcon id="about" size={64} />
        <div>
          <h1 className="text-[24px] font-bold leading-tight tracking-[-0.03em]">{site.name}</h1>
          <p className="mt-0.5 text-[13px] text-ink-2">I design boards and write the firmware and RTL that run on them.</p>
        </div>
      </div>
      <dl className="grid grid-cols-[112px_1fr] gap-x-3 gap-y-1.5 px-5 py-4 text-[12.5px]">
        {site.about.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-right font-semibold">{k}:</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-auto border-t border-line-soft px-5 py-3.5">
        <div className="flex gap-3">
          <button className="btn btn-default" onClick={open("isp")}>Run the camera pipeline</button>
          <button className="btn" onClick={open("projects")}>Projects</button>
          <button className="btn" onClick={open("photos")}>Photos</button>
          <a className="btn" href={site.github} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
        </div>
      </div>
    </div>
  );
}

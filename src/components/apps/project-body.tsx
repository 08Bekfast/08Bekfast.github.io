"use client";

import { BlockDiagram } from "@/components/block-diagram";
import { PcbViewer } from "@/components/pcb-viewer";
import { LoopCanvas } from "@/components/previews/loop-canvas";
import type { Project } from "@/data/projects";

/** Shared by project windows and Plain View. */
export function ProjectBody({ p, onLaunchIsp }: { p: Project; onLaunchIsp?: (el: HTMLElement) => void }) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[20px] font-bold tracking-[-0.02em]">{p.title}</h1>
        <p className="mt-0.5 text-[13px] text-ink-2">{p.summary}</p>
      </div>

      <table className="w-full border-collapse border border-line text-[12px]">
        <tbody>
          {(
            [
              ["Target", p.target],
              ["Interface", p.iface],
              ["Language", p.language],
              ["Repo", <a key="r" className="underline decoration-ink-2 underline-offset-2 hover:text-accent" href={p.repo} target="_blank" rel="noopener noreferrer">{p.repo.replace("https://github.com/", "")} ↗</a>],
            ] as [string, React.ReactNode][]
          ).map(([k, v]) => (
            <tr key={k} className="border-b border-line-soft last:border-b-0">
              <th className="w-[110px] border-r border-line-soft bg-chrome px-2.5 py-1.5 text-left font-mono text-[11px] font-normal text-ink-2">{k}</th>
              <td className="px-2.5 py-1.5">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {p.special === "isp" && onLaunchIsp && (
        <div className="flex flex-wrap items-center gap-3 border border-line bg-chrome px-3 py-2.5">
          <button className="btn btn-default" onClick={(e) => onLaunchIsp(e.currentTarget)}>
            Launch ISP_Pipeline.app
          </button>
          <span className="text-[12px] text-ink-2">Same stages as the RTL, running on real pixels in the browser.</span>
        </div>
      )}

      {p.special === "pcb" ? (
        <PcbViewer kicad={p.pcb?.kicad} glb={p.pcb?.glb} />
      ) : (
        <figure>
          <div className="relative aspect-[16/10] overflow-hidden border border-line bg-[#151515]">
            {p.video ? (
              <video src={p.video} muted loop playsInline autoPlay className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <div className="absolute inset-0">
                <LoopCanvas kind={p.preview} label={`${p.title} capture`} />
              </div>
            )}
          </div>
          <figcaption className="mt-1 font-mono text-[10.5px] text-ink-2">{p.video ? "Capture" : "Capture slot · placeholder animation until a clip is set in projects.ts"}</figcaption>
        </figure>
      )}

      <section>
        <h2 className="mb-1 text-[13px] font-bold">Overview</h2>
        <p className="max-w-[70ch] text-[13px] leading-relaxed">{p.overview}</p>
      </section>

      <section>
        <h2 className="mb-2 text-[13px] font-bold">Architecture</h2>
        <div className="border border-line-soft bg-card p-3">
          <BlockDiagram kind={p.preview} />
        </div>
      </section>

      <section className="border border-line bg-chrome p-3">
        <h2 className="text-[13px] font-bold">Debugging Note</h2>
        <dl className="mt-2 grid gap-2 text-[12.5px] leading-relaxed">
          {(
            [
              ["Symptom", p.debug.symptom],
              ["Root cause", p.debug.cause],
              ["Fix", p.debug.fix],
            ] as const
          ).map(([k, v], i) => (
            <div key={k} className="grid grid-cols-[86px_1fr] gap-2">
              <dt className={`font-mono text-[11px] ${k === "Fix" ? "font-medium text-accent" : "text-ink-2"}`}>
                {i > 0 ? "→ " : ""}
                {k}
              </dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}

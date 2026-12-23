"use client";

import { ControlPanel } from "@/components/apps/control-panel";
import { IspPipeline } from "@/components/apps/isp-pipeline";
import { ProjectBody } from "@/components/apps/project-body";
import { ResumeActions } from "@/components/apps/resume";
import { AppIcon } from "@/components/os/icons";
import { INSTRUMENT } from "@/lib/apps";
import { projects } from "@/data/projects";
import { exif, photos } from "@/lib/photos";
import { site } from "@/lib/site";
import { useDesktop } from "@/lib/store";

const toIsp = () => document.getElementById("plain-pipeline")?.scrollIntoView({ behavior: "smooth" });

function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-4 border-b border-line pb-1.5 text-[18px] font-bold tracking-[-0.02em]">{children}</h2>;
}

/** Same content as the desktop, as one ordinary scrolling page. Used on phones and via View › Plain View. */
export function PlainView() {
  const d = useDesktop();
  return (
    <main className="min-h-dvh bg-content pt-[28px]">
      <div className="mx-auto max-w-[880px] px-4 pb-20 sm:px-6">
        <header id="plain-about" className="py-8">
          <h1 className="text-[26px] font-bold tracking-[-0.02em]">{site.name}</h1>
          <p className="mt-1 max-w-[46ch] text-[16px] leading-snug">I design boards and write the firmware and RTL that run on them.</p>
          <p className="mt-1.5 text-[13px] text-ink-2">{site.degree} · BMS engineer, Chimera Racing Electric 2025–26</p>
          <p className="mt-3 text-[14px]">
            {[
              ["GitHub", site.github],
              ["LinkedIn", site.linkedin],
              ["Resume", site.resume],
              ["Email", `mailto:${site.email}`],
            ].filter(([, h]) => h && h !== "mailto:").map(([l, h], i) => (
              <span key={l}>
                {i > 0 && <span className="px-1.5 text-ink-2">·</span>}
                <a href={h} className="underline decoration-line-soft underline-offset-4 hover:text-accent hover:decoration-accent">
                  {l}
                </a>
              </span>
            ))}
          </p>
          <nav aria-label="On this page" className="mt-5 grid gap-px border border-line bg-line sm:grid-cols-2">
            {projects.map((p) => (
              <a key={p.slug} href={`#plain-${p.slug}`} className="flex items-center gap-3 bg-chrome px-3 py-2.5 hover:bg-content">
                <AppIcon id={INSTRUMENT[p.slug]?.id ?? `project:${p.slug}`} size={32} />
                <span>
                  <span className="block text-[14px] font-bold">{p.title}</span>
                  <span className="block text-[12px] leading-snug text-ink-2">{p.summary}</span>
                </span>
              </a>
            ))}
          </nav>
        </header>

        <section id="plain-projects" className="scroll-mt-10 pb-12">
          <H2>Projects</H2>
          <div className="space-y-12">
            {projects.map((p) => (
              <article key={p.slug} id={`plain-${p.slug}`} className="scroll-mt-10">
                <ProjectBody p={p} onLaunchIsp={toIsp} />
              </article>
            ))}
          </div>
        </section>

        <section id="plain-pipeline" className="scroll-mt-10 pb-12">
          <H2>ISP Pipeline</H2>
          <p className="mb-3 text-[13px] text-ink-2">RGGB sensor model → BLC → demosaic → AWB → CCM → gamma, on real pixels in the browser.</p>
          <div className="win">
            <div className="m-[3px] border border-line bg-content">
              <IspPipeline embedded />
            </div>
          </div>
        </section>

        <section id="plain-photos" className="scroll-mt-10 pb-12">
          <H2>Photos</H2>
          <div className="grid gap-6 sm:grid-cols-2">
            {photos.map((p) => (
              <figure key={p.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.file} alt={`${p.title}, ${p.location}`} width={p.width} height={p.height} loading="lazy" className="h-auto w-full border border-line" />
                <figcaption className="mt-1.5 flex flex-wrap items-start justify-between gap-2">
                  <span>
                    <span className="block text-[13px] font-semibold">{p.title}</span>
                    <span className="block font-mono text-[11px] text-ink-2">{exif(p)}</span>
                  </span>
                  <button
                    className="btn"
                    onClick={() => {
                      d.sendToIsp(p.file, p.title);
                      toIsp();
                    }}
                  >
                    Send to ISP
                  </button>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section id="plain-resume" className="scroll-mt-10 pb-12">
          <H2>Resume</H2>
          <div className="flex flex-wrap gap-2">
            <ResumeActions />
          </div>
        </section>

        <section id="plain-control" className="scroll-mt-10">
          <H2>Display</H2>
          <div className="win max-w-[400px]">
            <div className="m-[3px] border border-line">
              <ControlPanel />
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

"use client";

import { ControlPanel } from "@/components/apps/control-panel";
import { IspPipeline } from "@/components/apps/isp-pipeline";
import { ProjectBody } from "@/components/apps/project-body";
import { ResumeActions } from "@/components/apps/resume";
import { projects } from "@/data/projects";
import { exif, photos } from "@/lib/photos";
import { site } from "@/lib/site";
import { useDesktop } from "@/lib/store";

const toIsp = () => document.getElementById("plain-isp")?.scrollIntoView({ behavior: "smooth" });

function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-4 border-b border-line pb-1.5 text-[18px] font-bold tracking-[-0.02em]">{children}</h2>;
}

/** Same content as the desktop, as one ordinary scrolling page. Used on phones and via View › Plain View. */
export function PlainView() {
  const d = useDesktop();
  return (
    <main className="min-h-dvh bg-content pt-[28px]">
      <div className="mx-auto max-w-[880px] px-4 pb-20 sm:px-6">
        <header id="plain-readme" className="py-8">
          <h1 className="text-[26px] font-bold tracking-[-0.02em]">{site.name}</h1>
          <p className="mt-0.5 text-[14px] text-ink-2">{site.role}</p>
          <p className="mt-3 text-[14px]">
            {[
              ["GitHub", site.github],
              ["LinkedIn", site.linkedin],
              ["Resume", site.resume],
              ["Email", `mailto:${site.email}`],
            ].map(([l, h], i) => (
              <span key={l}>
                {i > 0 && <span className="px-1.5 text-ink-2">·</span>}
                <a href={h} className="underline decoration-line-soft underline-offset-4 hover:text-accent hover:decoration-accent">
                  {l}
                </a>
              </span>
            ))}
          </p>
        </header>

        <section id="plain-isp" className="scroll-mt-10 pb-12">
          <H2>ISP Pipeline</H2>
          <p className="mb-3 text-[13px] text-ink-2">RGGB sensor model → BLC → demosaic → AWB → CCM → gamma, on real pixels in the browser.</p>
          <div className="win">
            <div className="m-[3px] border border-line bg-content">
              <IspPipeline embedded />
            </div>
          </div>
        </section>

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

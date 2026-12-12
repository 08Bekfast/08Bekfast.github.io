import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProjectDiagram } from "@/components/diagram";
import { GitHubIcon } from "@/components/icons";
import { getProject, projects } from "@/lib/projects";

export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = getProject((await params).slug);
  return { title: p?.title ?? "Project", description: p?.short };
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = getProject((await params).slug);
  if (!p) notFound();
  const i = projects.indexOf(p);
  const prev = projects[(i - 1 + projects.length) % projects.length];
  const next = projects[(i + 1) % projects.length];

  return (
    <article>
      <div className="meta flex items-center justify-between border-b border-line px-4 py-3 text-muted md:px-8">
        <Link href="/work" className="flex items-center gap-2 transition-colors hover:text-fg">
          <ArrowLeft size={13} strokeWidth={1.75} /> Index
        </Link>
        <span>
          Case study {p.index} / {String(projects.length).padStart(2, "0")}
        </span>
      </div>

      <header className="grid border-b border-line md:grid-cols-12">
        <div className="px-4 pb-12 pt-10 md:col-span-8 md:border-r md:border-line md:px-8 md:pb-16 md:pt-14">
          <p className="meta mb-10 text-muted md:mb-16">
            <span className="text-accent">{p.index}</span>&nbsp;&nbsp;—&nbsp;&nbsp;{p.year}
          </p>
          <h1 className="text-[40px] font-medium leading-[1.02] md:text-[68px]">{p.title}</h1>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-muted">{p.summary}</p>
        </div>
        <dl className="md:col-span-4">
          {[
            ["Role", p.role],
            ["Year", p.year],
            ["Status", p.status],
          ].map(([k, v]) => (
            <div key={k} className="grid grid-cols-[6rem_1fr] items-baseline border-b border-line px-4 py-3.5 md:px-6">
              <dt className="meta text-muted">{k}</dt>
              <dd className="text-[14px]">{v}</dd>
            </div>
          ))}
          <div className="grid grid-cols-[6rem_1fr] items-baseline border-b border-line px-4 py-3.5 md:px-6">
            <dt className="meta text-muted">Stack</dt>
            <dd className="meta flex flex-wrap gap-x-3 gap-y-1">
              {p.tags.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </dd>
          </div>
          <a
            href={p.github}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center justify-between px-4 py-4 text-[14px] transition-colors hover:bg-surface md:px-6"
          >
            <span className="flex items-center gap-2.5">
              <GitHubIcon size={16} /> View source on GitHub
            </span>
            <ArrowUpRight size={16} strokeWidth={1.5} className="text-muted transition-transform group-hover:rotate-45 group-hover:text-accent" />
          </a>
        </dl>
      </header>

      <figure className="border-b border-line bg-surface">
        <div className="mx-auto max-w-[960px] px-4 py-10 md:px-8 md:py-16">
          <ProjectDiagram kind={p.diagram} className="h-auto w-full" />
        </div>
        <figcaption className="meta flex justify-between border-t border-line px-4 py-3 text-muted md:px-8">
          <span>Fig. {p.index} — Architecture</span>
          <span>Schematic, not to scale</span>
        </figcaption>
      </figure>

      <section className="grid border-b border-line md:grid-cols-12">
        <div className="meta px-4 pb-4 pt-10 text-muted md:col-span-4 md:px-8 md:py-12">
          <span className="text-accent">A</span>&nbsp;&nbsp;<span className="text-fg">Architecture</span>&nbsp;&nbsp;
          <span lang="ja" className="normal-case tracking-normal">
            構成
          </span>
        </div>
        <ol className="md:col-span-8 md:border-l md:border-line">
          {p.architecture.map((a, n) => (
            <li key={a.name} className="grid grid-cols-[2.5rem_1fr] gap-x-4 border-t border-line px-4 py-5 first:border-t-0 md:grid-cols-[3rem_14rem_1fr] md:px-8">
              <span className="meta pt-0.5 text-muted">{String(n + 1).padStart(2, "0")}</span>
              <span className="text-[15px] font-medium">{a.name}</span>
              <span className="col-start-2 mt-1 text-[15px] leading-relaxed text-muted md:col-start-3 md:mt-0">{a.detail}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-b border-line">
        <div className="meta px-4 py-4 text-muted md:px-8">
          <span className="text-accent">B</span>&nbsp;&nbsp;<span className="text-fg">Key metrics</span>
        </div>
        <dl className="grid grid-cols-2 border-t border-line md:grid-cols-4">
          {p.metrics.map((m, n) => (
            <div
              key={m.label}
              className={`px-4 py-8 md:px-8 md:py-12 ${n % 2 === 0 ? "border-r" : ""} ${n < 2 ? "border-b md:border-b-0" : ""} ${n === 1 ? "md:border-r" : ""} border-line`}
            >
              <dd className="text-[36px] font-medium leading-none tracking-[-0.04em] tabular-nums md:text-[48px]">{m.value}</dd>
              <dt className="meta mt-3 text-muted">{m.label}</dt>
            </div>
          ))}
        </dl>
      </section>

      <section className="grid border-b border-line md:grid-cols-12">
        <div className="meta px-4 pb-4 pt-10 text-muted md:col-span-4 md:px-8 md:py-12">
          <span className="text-accent">C</span>&nbsp;&nbsp;<span className="text-fg">Notes</span>
        </div>
        <ul className="md:col-span-8 md:border-l md:border-line">
          {p.notes.map((n) => (
            <li key={n} className="border-t border-line px-4 py-5 text-[15px] leading-relaxed first:border-t-0 md:px-8">
              {n}
            </li>
          ))}
        </ul>
      </section>

      <nav aria-label="More projects" className="grid grid-cols-2">
        {[
          ["Previous", prev],
          ["Next", next],
        ].map(([label, q], n) => {
          const proj = q as typeof p;
          return (
            <Link
              key={label as string}
              href={`/work/${proj.slug}`}
              className={`group px-4 py-8 transition-colors hover:bg-surface md:px-8 md:py-10 ${n === 0 ? "border-r border-line" : "text-right"}`}
            >
              <span className="meta text-muted">
                {label as string} · {proj.index}
              </span>
              <span className="mt-2 block text-[18px] font-medium tracking-[-0.03em] md:text-[24px]">{proj.title}</span>
            </Link>
          );
        })}
      </nav>
    </article>
  );
}

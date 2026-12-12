import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { ProjectIndex } from "@/components/project-index";
import { SectionHead } from "@/components/section-head";
import { projects } from "@/lib/projects";
import { site } from "@/lib/site";

function Cross({ className }: { className: string }) {
  return (
    <span aria-hidden className={`pointer-events-none absolute size-[9px] ${className}`}>
      <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-fg" />
      <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-fg" />
    </span>
  );
}

const facts = [
  ["Based", site.city],
  ["Position", site.coords],
  ["Focus", "Embedded systems, PCB design"],
  ["Tools", "KiCad · Altium · STM32"],
];

export default function Home() {
  return (
    <>
      <section className="relative grid border-b border-line md:grid-cols-12">
        <div className="relative px-4 pb-14 pt-10 md:col-span-8 md:border-r md:border-line md:px-8 md:pb-24 md:pt-14">
          <div className="meta mb-16 flex items-center gap-3 text-muted md:mb-28">
            <span>Index 00</span>
            <span className="h-px w-8 bg-line" />
            <span lang="ja" className="normal-case tracking-normal">
              概要
            </span>
          </div>
          <h1 className="max-w-[14ch] text-[42px] font-medium leading-[1.02] sm:text-[56px] md:text-[76px]">
            Firmware close to the metal.
            <span className="block text-muted">Hardware that ships with its docs.</span>
          </h1>
        </div>
        <div className="flex flex-col md:col-span-4">
          <div className="border-y border-line px-4 py-5 md:border-t-0 md:px-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface py-1.5 pl-2.5 pr-3 text-[13px]">
              <span className="relative flex size-1.5">
                <span className="absolute inset-0 animate-ping rounded-full bg-accent opacity-50 [animation-duration:2.4s]" />
                <span className="relative size-1.5 rounded-full bg-accent" />
              </span>
              {site.status}
            </span>
          </div>
          <dl className="flex-1">
            {facts.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[6rem_1fr] items-baseline border-b border-line px-4 py-3.5 md:px-6">
                <dt className="meta text-muted">{k}</dt>
                <dd className="text-[14px]">{v}</dd>
              </div>
            ))}
          </dl>
          <Link
            href="/about"
            className="group flex items-center justify-between px-4 py-4 text-[14px] transition-colors hover:bg-surface md:px-6"
          >
            More about me
            <ArrowUpRight size={16} strokeWidth={1.5} className="text-muted transition-transform group-hover:rotate-45 group-hover:text-accent" />
          </Link>
        </div>
        <Cross className="-bottom-[5px] -left-[5px] hidden md:block" />
        <Cross className="-bottom-[5px] -right-[5px] hidden md:block" />
        <Cross className="-bottom-[5px] left-[calc(66.666%-4.5px)] hidden md:block" />
      </section>

      <section className="pt-10 md:pt-16">
        <SectionHead index="01" label="Selected work" jp="作品" right={`${String(projects.length).padStart(2, "0")} entries`} />
        <ProjectIndex />
      </section>

      <section className="grid border-b border-line md:grid-cols-12">
        <div className="meta px-4 py-10 text-muted md:col-span-4 md:px-8">
          <span className="text-accent">02</span>&nbsp;&nbsp;<span className="text-fg">Off the bench</span>
        </div>
        <Link href="/photos" className="group flex items-center justify-between border-t border-line px-4 py-10 transition-colors hover:bg-surface md:col-span-8 md:border-l md:border-t-0 md:px-8">
          <span className="text-[22px] font-medium tracking-[-0.03em] md:text-[28px]">Photographs from the trail</span>
          <ArrowUpRight size={20} strokeWidth={1.5} className="text-muted transition-transform group-hover:rotate-45 group-hover:text-accent" />
        </Link>
      </section>
    </>
  );
}

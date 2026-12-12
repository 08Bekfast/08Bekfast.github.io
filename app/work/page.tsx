import type { Metadata } from "next";
import { ProjectIndex } from "@/components/project-index";
import { SectionHead } from "@/components/section-head";
import { projects } from "@/lib/projects";

export const metadata: Metadata = { title: "Work" };

export default function WorkPage() {
  return (
    <>
      <header className="border-b border-line px-4 pb-12 pt-10 md:px-8 md:pb-16 md:pt-14">
        <p lang="ja" className="meta mb-10 normal-case tracking-normal text-muted">
          作品
        </p>
        <h1 className="text-[44px] font-medium leading-none md:text-[72px]">Work</h1>
        <p className="mt-5 max-w-lg text-[16px] text-muted">
          Drivers, RTL and the documents around them. Each entry opens a short case study with the architecture and the numbers.
        </p>
      </header>
      <section className="pb-16 pt-10">
        <SectionHead index="01" label="Index" right={`${String(projects.length).padStart(2, "0")} entries`} />
        <ProjectIndex />
      </section>
    </>
  );
}

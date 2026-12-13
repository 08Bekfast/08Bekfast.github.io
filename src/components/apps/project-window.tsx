"use client";

import { projectBySlug } from "@/data/projects";
import { useDesktop } from "@/lib/store";
import { ProjectBody } from "./project-body";

export function ProjectWindow({ slug }: { slug: string }) {
  const d = useDesktop();
  const p = projectBySlug(slug);
  if (!p) return null;
  return (
    <div className="scroll h-full overflow-y-auto p-4">
      <ProjectBody p={p} onLaunchIsp={(el) => d.open("isp", el.getBoundingClientRect())} />
    </div>
  );
}

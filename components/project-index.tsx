"use client";

import { AnimatePresence, motion, useMotionValue, useSpring } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { projects } from "@/lib/projects";
import { ProjectDiagram } from "./diagram";

const SPRING = { stiffness: 350, damping: 28 };
const PW = 300;
const PH = 188;

export function ProjectIndex() {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, SPRING);
  const sy = useSpring(y, SPRING);

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const px = Math.min(Math.max(e.clientX - r.left + 28, 0), r.width - PW - 16);
    x.set(px);
    y.set(e.clientY - r.top - PH / 2);
  };

  return (
    <div ref={ref} className="relative" onPointerMove={onMove} onPointerLeave={() => setActive(null)}>
      <ol>
        {projects.map((p, i) => (
          <motion.li
            key={p.slug}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING, type: "spring", delay: 0.05 * i }}
            className="border-b border-line first:border-t"
          >
            <Link
              href={`/work/${p.slug}`}
              onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
              onFocus={() => setActive(null)}
              className="group grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-x-4 gap-y-2 px-4 py-6 transition-colors duration-200 hover:bg-surface md:grid-cols-[4rem_minmax(0,1fr)_minmax(0,16rem)_4rem_2rem] md:items-center md:px-8 md:py-7"
            >
              <span className="meta text-muted transition-colors group-hover:text-accent">{p.index}</span>
              <span className="min-w-0">
                <span className="block text-[22px] font-medium leading-tight tracking-[-0.03em] transition-transform duration-300 ease-out group-hover:translate-x-1.5 md:text-[28px]">
                  {p.title}
                </span>
                <span className="mt-1 block text-[14px] text-muted">{p.short}</span>
              </span>
              <span className="meta col-start-2 row-start-2 flex flex-wrap gap-x-3 gap-y-1 text-muted md:col-start-3 md:row-start-1">
                {p.tags.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </span>
              <span className="meta col-start-3 row-start-1 text-muted md:col-start-4">{p.year}</span>
              <span className="hidden justify-end md:flex">
                <ArrowUpRight
                  size={18}
                  strokeWidth={1.5}
                  className="text-muted transition-all duration-300 ease-out group-hover:rotate-45 group-hover:text-accent"
                />
              </span>
            </Link>
          </motion.li>
        ))}
      </ol>

      {/* Floating preview, pointer devices only */}
      <motion.div
        aria-hidden
        style={{ x: sx, y: sy, width: PW, height: PH }}
        className="pointer-events-none absolute left-0 top-0 z-10 hidden [@media(hover:hover)_and_(min-width:768px)]:block"
      >
        <AnimatePresence>
          {active !== null && (
            <motion.div
              initial={{ opacity: 0, scale: 0.82 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: "spring", ...SPRING }}
              className="relative h-full w-full overflow-hidden rounded-[6px] border border-fg bg-bg"
            >
              <AnimatePresence initial={false}>
                <motion.div
                  key={active}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ type: "spring", ...SPRING }}
                  className="absolute inset-0 p-2"
                >
                  <ProjectDiagram kind={projects[active].diagram} className="h-full w-full" />
                </motion.div>
              </AnimatePresence>
              <span className="meta absolute bottom-1.5 right-2 text-[9px] text-muted">Fig. {projects[active].index}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

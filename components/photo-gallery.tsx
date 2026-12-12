"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { exifLine, formatDate, type Photo } from "@/lib/photos";
import { PhotoFrame } from "./photo-frame";

const SPRING = { type: "spring" as const, stiffness: 350, damping: 28 };

function Caption({ p, n }: { p: Photo; n: number }) {
  return (
    <figcaption className="mt-4 grid grid-cols-[2.5rem_1fr] gap-x-3">
      <span className="meta pt-[3px] text-accent">{String(n + 1).padStart(2, "0")}</span>
      <span>
        <span className="block text-[15px] font-medium tracking-[-0.02em]">{p.title}</span>
        <span className="block text-[14px] text-muted">{p.location}</span>
        <span className="meta mt-2 block text-[10.5px] text-muted">{exifLine(p)}</span>
      </span>
    </figcaption>
  );
}

function Card({ p, n, onOpen, className = "" }: { p: Photo; n: number; onOpen: (n: number) => void; className?: string }) {
  return (
    <figure className={className}>
      <button onClick={() => onOpen(n)} className="group block w-full cursor-zoom-in" aria-label={`Open ${p.title}`}>
        <div className="overflow-hidden">
          <div className="transition-transform duration-700 ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-[1.02]">
            <PhotoFrame photo={p} />
          </div>
        </div>
      </button>
      <Caption p={p} n={n} />
    </figure>
  );
}

export function PhotoGallery({ photos }: { photos: Photo[] }) {
  const [open, setOpen] = useState<number | null>(null);

  // Editorial rhythm: one wide frame, then a staggered pair, repeat.
  const rows: { kind: "wide" | "pair"; items: number[] }[] = [];
  for (let i = 0; i < photos.length; ) {
    if (rows.length % 2 === 0) {
      rows.push({ kind: "wide", items: [i] });
      i += 1;
    } else {
      rows.push({ kind: "pair", items: [i, i + 1].filter((x) => x < photos.length) });
      i += 2;
    }
  }

  return (
    <>
      <div className="space-y-20 px-4 py-14 md:space-y-32 md:px-16 md:py-24">
        {rows.map((row, r) =>
          row.kind === "wide" ? (
            <Card key={r} p={photos[row.items[0]]} n={row.items[0]} onOpen={setOpen} className={`md:w-[78%] ${r % 4 === 2 ? "md:ml-auto" : ""}`} />
          ) : (
            <div key={r} className="grid gap-20 md:grid-cols-2 md:gap-16">
              {row.items.map((n, k) => (
                <Card key={n} p={photos[n]} n={n} onOpen={setOpen} className={k === 1 ? "md:mt-32" : ""} />
              ))}
            </div>
          ),
        )}
      </div>
      <AnimatePresence>{open !== null && <Lightbox photos={photos} index={open} setIndex={setOpen} onClose={() => setOpen(null)} />}</AnimatePresence>
    </>
  );
}

function Lightbox({ photos, index, setIndex, onClose }: { photos: Photo[]; index: number; setIndex: (n: number) => void; onClose: () => void }) {
  const [dir, setDir] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);
  const p = photos[index];
  const n = photos.length;

  const go = useCallback(
    (d: number) => {
      setDir(d);
      setIndex((index + d + n) % n);
    },
    [index, n, setIndex],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const o = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = o;
      prev?.focus?.();
    };
  }, []);

  const ratio = p.width / p.height;

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`${p.title}, photo ${index + 1} of ${n}`}
      className="fixed inset-0 z-[60] flex flex-col bg-bg"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: [0.2, 0.7, 0.2, 1] }}
    >
      <div className="meta flex h-14 shrink-0 items-center justify-between border-b border-line px-4 text-muted md:px-8">
        <span className="tabular-nums">
          <span className="text-fg">{String(index + 1).padStart(2, "0")}</span> / {String(n).padStart(2, "0")}
        </span>
        <span className="hidden sm:inline">← → to browse</span>
        <button ref={closeRef} onClick={onClose} className="flex items-center gap-2 transition-colors hover:text-fg" aria-label="Close">
          Esc <X size={16} strokeWidth={1.5} />
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-4 py-6 md:px-24">
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.div
            key={p.id}
            custom={dir}
            variants={{
              enter: (d: number) => ({ opacity: 0, x: d * 80, scale: d === 0 ? 0.97 : 1 }),
              center: { opacity: 1, x: 0, scale: 1 },
              exit: (d: number) => ({ opacity: 0, x: d * -80 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={SPRING}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.25}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60) go(1);
              else if (info.offset.x > 60) go(-1);
            }}
            style={{ width: `min(100%, calc((100dvh - 12rem) * ${ratio}))` }}
            className="cursor-grab active:cursor-grabbing"
          >
            <PhotoFrame photo={p} />
          </motion.div>
        </AnimatePresence>

        <button
          onClick={() => go(-1)}
          aria-label="Previous photo"
          className="absolute left-3 top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-bg text-muted transition-colors hover:border-muted hover:text-fg md:flex"
        >
          <ChevronLeft size={18} strokeWidth={1.5} />
        </button>
        <button
          onClick={() => go(1)}
          aria-label="Next photo"
          className="absolute right-3 top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-bg text-muted transition-colors hover:border-muted hover:text-fg md:flex"
        >
          <ChevronRight size={18} strokeWidth={1.5} />
        </button>
      </div>

      <div className="flex shrink-0 flex-col gap-1 border-t border-line px-4 py-4 sm:flex-row sm:items-end sm:justify-between md:px-8">
        <div>
          <p className="text-[15px] font-medium tracking-[-0.02em]">{p.title}</p>
          <p className="text-[14px] text-muted">{p.location}</p>
        </div>
        <p className="meta text-[10.5px] text-muted sm:text-right">
          {exifLine(p)}
          <br />
          {formatDate(p.date)}
        </p>
      </div>
    </motion.div>
  );
}

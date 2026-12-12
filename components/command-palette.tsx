"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Copy, CornerDownLeft, FileText, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { projects } from "@/lib/projects";
import { site } from "@/lib/site";
import { GitHubIcon } from "./icons";
import { useTheme, type Theme } from "./theme";

type Item = {
  id: string;
  group: string;
  label: string;
  meta?: string;
  keywords?: string;
  icon?: React.ReactNode;
  run: () => void;
};

const PaletteCtx = createContext<{ open: () => void; toast: (m: string) => void }>({ open: () => {}, toast: () => {} });
export const usePalette = () => useContext(PaletteCtx);

const spring = { type: "spring" as const, stiffness: 350, damping: 28 };

export function PaletteProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const toast = useCallback((m: string) => {
    setToastMsg(m);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2200);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <PaletteCtx.Provider value={{ open: () => setOpen(true), toast }}>
      {children}
      <AnimatePresence>{isOpen && <Palette onClose={() => setOpen(false)} toast={toast} />}</AnimatePresence>
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={spring}
            className="meta pointer-events-none fixed inset-x-0 bottom-24 z-[70] mx-auto w-max rounded-md bg-fg px-3 py-2 text-bg"
          >
            {toastMsg}
          </motion.div>
        )}
      </AnimatePresence>
    </PaletteCtx.Provider>
  );
}

function Palette({ onClose, toast }: { onClose: () => void; toast: (m: string) => void }) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const items: Item[] = useMemo(() => {
    const go = (href: string) => () => {
      onClose();
      router.push(href);
    };
    const ext = (href: string) => () => {
      onClose();
      window.open(href, "_blank", "noopener,noreferrer");
    };
    const th = (t: Theme) => () => {
      setTheme(t);
      onClose();
    };
    return [
      {
        id: "copy-email",
        group: "Quick",
        label: "Copy email address",
        meta: site.email,
        keywords: "mail contact",
        icon: <Copy size={15} strokeWidth={1.5} />,
        run: () => {
          navigator.clipboard?.writeText(site.email).then(
            () => toast(`Copied — ${site.email}`),
            () => toast(site.email),
          );
          onClose();
        },
      },
      ...projects.map((p) => ({
        id: p.slug,
        group: "Projects",
        label: p.title,
        meta: p.index,
        keywords: p.tags.join(" ") + " " + p.short,
        run: go(`/work/${p.slug}`),
      })),
      { id: "home", group: "Go to", label: "Home", meta: "/", run: go("/") },
      { id: "work", group: "Go to", label: "Work", meta: "/work", run: go("/work") },
      { id: "photos", group: "Go to", label: "Photos", meta: "/photos", run: go("/photos") },
      { id: "about", group: "Go to", label: "About", meta: "/about", run: go("/about") },
      ...(["paper", "dark", "lcd"] as Theme[]).map((t) => ({
        id: `theme-${t}`,
        group: "Theme",
        label: { paper: "Paper", dark: "Dark", lcd: "LCD" }[t],
        meta: theme === t ? "Active" : undefined,
        keywords: "theme mode color appearance",
        run: th(t),
      })),
      { id: "github", group: "Links", label: "GitHub", meta: "↗", icon: <GitHubIcon size={15} />, run: ext(site.github) },
      { id: "resume", group: "Links", label: "Résumé (PDF)", meta: "↗", keywords: "resume cv", icon: <FileText size={15} strokeWidth={1.5} />, run: ext(site.resume) },
    ];
  }, [onClose, router, setTheme, theme, toast]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;
    return items
      .map((it) => {
        const label = it.label.toLowerCase();
        const hay = `${label} ${it.group.toLowerCase()} ${it.keywords?.toLowerCase() ?? ""}`;
        const score = label.startsWith(s) ? 3 : label.includes(s) ? 2 : s.split(" ").every((w) => hay.includes(w)) ? 1 : 0;
        return { it, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.it);
  }, [items, q]);

  useEffect(() => setActive(0), [q]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % Math.max(filtered.length, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a - 1 + filtered.length) % Math.max(filtered.length, 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      filtered[active]?.run();
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  let lastGroup = "";

  return (
    <motion.div
      className="fixed inset-0 z-[65] flex items-start justify-center px-4 pt-[14vh]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
    >
      <div className="absolute inset-0 bg-[color-mix(in_oklab,var(--text)_22%,transparent)]" onClick={onClose} />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        initial={{ opacity: 0, scale: 0.98, y: -8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: -4, transition: { duration: 0.12 } }}
        transition={spring}
        className="relative w-full max-w-[560px] overflow-hidden rounded-xl border border-line bg-bg"
        onKeyDown={onKeyDown}
      >
        <div className="flex h-12 items-center gap-3 border-b border-line px-4">
          <Search size={15} strokeWidth={1.5} className="text-muted" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Jump to a project, page or theme…"
            className="h-full flex-1 bg-transparent text-[15px] outline-none focus-visible:outline-none placeholder:text-muted"
            aria-label="Search commands"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={filtered[active] ? `cmd-${filtered[active].id}` : undefined}
          />
          <kbd className="meta rounded border border-line px-1.5 py-0.5 text-[10px] text-muted">Esc</kbd>
        </div>
        <div ref={listRef} id="palette-list" role="listbox" className="max-h-[52vh] overflow-y-auto py-2">
          {filtered.length === 0 && <p className="meta px-4 py-8 text-center text-muted">No matches</p>}
          {filtered.map((it, i) => {
            const header = it.group !== lastGroup ? it.group : null;
            lastGroup = it.group;
            const on = i === active;
            return (
              <div key={it.id}>
                {header && <div className="meta px-4 pb-1.5 pt-3 text-[10px] text-muted first:pt-1">{header}</div>}
                <button
                  id={`cmd-${it.id}`}
                  data-index={i}
                  role="option"
                  aria-selected={on}
                  onMouseMove={() => setActive(i)}
                  onClick={() => it.run()}
                  className={`relative flex h-10 w-full items-center gap-3 px-4 text-left text-[14px] ${on ? "bg-surface" : ""}`}
                >
                  {on && <motion.span layoutId="cmd-bar" transition={spring} className="absolute inset-y-2 left-0 w-[2px] bg-accent" />}
                  <span className="flex w-4 justify-center text-muted">
                    {it.icon ?? (it.group === "Projects" ? <span className="meta text-[10px]">{it.meta}</span> : it.group === "Theme" ? <span className={`size-1.5 rounded-full ${it.meta ? "bg-accent" : "border border-muted"}`} /> : <ArrowUpRight size={14} strokeWidth={1.5} className="rotate-45" />)}
                  </span>
                  <span className="flex-1 truncate">{it.label}</span>
                  {it.group !== "Projects" && it.meta && <span className="meta truncate text-[10px] text-muted">{it.meta}</span>}
                  {on && <CornerDownLeft size={13} strokeWidth={1.5} className="text-muted" />}
                </button>
              </div>
            );
          })}
        </div>
        <div className="meta flex items-center justify-between border-t border-line px-4 py-2.5 text-[10px] text-muted">
          <span>↑↓ Move · ↵ Select</span>
          <span>⌘K to close</span>
        </div>
      </motion.div>
    </motion.div>
  );
}

"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { projects } from "@/data/projects";
import { INSTRUMENT, type AppId } from "@/lib/apps";
import { site } from "@/lib/site";
import { useDesktop, type Theme } from "@/lib/store";
import { Mark } from "./icons";

type Item = { label: string; run?: () => void; checked?: boolean; hint?: string } | "sep";

function Clock() {
  const [t, setT] = useState("--:--");
  useEffect(() => {
    const f = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false });
    const tick = () => setT(f.format(new Date()));
    tick();
    const id = window.setInterval(tick, 5000);
    return () => window.clearInterval(id);
  }, []);
  return <span className="whitespace-nowrap font-mono text-[12px] tabular-nums"><span className="max-sm:hidden">IST </span>{t}</span>;
}

export function MenuBar({ plain, small }: { plain: boolean; small: boolean }) {
  const d = useDesktop();
  const [open, setOpen] = useState<string | null>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => !bar.current?.contains(e.target as Node) && setOpen(null);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("pointerdown", off);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("pointerdown", off);
      window.removeEventListener("keydown", esc);
    };
  }, [open]);

  /** In Plain View, jump to the matching section; anything only the desktop has opens there. */
  const go = (id: AppId) => () => {
    if (!plain) return d.open(id);
    const slug = Object.keys(INSTRUMENT).find((s) => INSTRUMENT[s].id === id);
    const at = document.getElementById(`plain-${id === "isp" ? "pipeline" : (slug ?? id.replace("project:", ""))}`);
    if (at) return at.scrollIntoView();
    d.setPlain(false);
    d.open(id);
  };
  const theme = (t: Theme) => () => d.setPrefs({ theme: t });

  const menus: { key: string; label: React.ReactNode; items: Item[] }[] = [
    {
      key: "apple",
      label: (
        <span className="flex items-center gap-2">
          <Mark />
          <span className="whitespace-nowrap font-bold max-sm:hidden">{site.name}</span>
        </span>
      ),
      items: [
        { label: "About This Karthik", run: go("about") },
        ...(small ? [] : [{ label: "ReadMe", run: go("readme") } as Item]),
        "sep",
        { label: "Control Panel…", run: go("control") },
        ...(small ? [] : [{ label: "Terminal", run: go("terminal") } as Item]),
      ],
    },
    {
      key: "projects",
      label: "Projects",
      items: [...projects.map((p) => ({ label: p.file, run: go(`project:${p.slug}`) })), "sep", { label: "Open Projects Folder", run: go("projects") }],
    },
    {
      key: "apps",
      label: "Apps",
      items: [
        { label: "ISP_Pipeline.app", run: go("isp") },
        { label: "Pack_Monitor.app", run: go("pack") },
        { label: "CAN_Scope.app", run: go("canbus") },
        { label: "DMA_Ring.app", run: go("ring") },
        { label: "Pixel_Stream.app", run: go("stream") },
        "sep",
        { label: "Photos.app", run: go("photos") },
        { label: "Terminal.app", run: go("terminal") },
        { label: "Snake.app", run: go("snake") },
        { label: "Control_Panel.app", run: go("control") },
        "sep",
        { label: "Resume.pdf", run: go("resume") },
      ],
    },
    {
      key: "view",
      label: "View",
      items: [
        { label: "Platinum", checked: d.theme === "platinum", run: theme("platinum") },
        { label: "NeXTSTEP Dark", checked: d.theme === "dark", run: theme("dark") },
        { label: "Warm Paper", checked: d.theme === "paper", run: theme("paper") },
        "sep",
        { label: "CRT Scanlines", checked: d.crt, run: () => d.setPrefs({ crt: !d.crt }) },
        { label: "Sound Effects", checked: d.sound, run: () => d.setPrefs({ sound: !d.sound }) },
        "sep",
        ...(small ? [] : [{ label: plain ? "Desktop View" : "Plain View", run: () => d.setPlain(!plain) } as Item]),
        ...(plain ? [] : [{ label: "Clean Up Windows", run: d.cleanup } as Item]),
      ],
    },
    {
      key: "special",
      label: "Special",
      items: [
        { label: "Replay Intro", run: () => (window.scrollTo(0, 0), d.setPower("intro")) },
        "sep",
        { label: "Shut Down", run: () => d.setPower("off") },
      ],
    },
  ];
  const visible = small ? menus.filter((m) => m.key !== "projects" && m.key !== "apps" && m.key !== "special") : menus;

  return (
    <div ref={bar} className="fixed inset-x-0 top-0 z-[5000] flex h-[28px] select-none items-center whitespace-nowrap border-b border-line bg-chrome px-2 text-[13px] text-ink">
      <nav className="flex h-full items-center" aria-label="Menu bar">
        {visible.map((m) => (
          <div key={m.key} className="relative h-full">
            <button
              aria-haspopup="menu"
              aria-expanded={open === m.key}
              onPointerDown={(e) => {
                e.preventDefault();
                setOpen(open === m.key ? null : m.key);
              }}
              onPointerEnter={() => open && setOpen(m.key)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") && (e.preventDefault(), setOpen(m.key))}
              className={`flex h-full items-center px-2.5 ${open === m.key ? "bg-accent text-accent-ink" : ""} ${m.key === "apple" ? "" : "font-semibold"}`}
            >
              {m.label}
            </button>
            {open === m.key && (
              <ul role="menu" className="absolute left-0 top-[27px] min-w-[210px] border border-line bg-chrome py-1 shadow-[2px_2px_0_var(--shadow)]">
                {m.items.map((it, i) =>
                  it === "sep" ? (
                    <li key={i} role="separator" className="my-1 border-t border-line-soft" />
                  ) : (
                    <li key={it.label} role="none">
                      <button
                        role="menuitemcheckbox"
                        aria-checked={it.checked ?? undefined}
                        autoFocus={i === 0}
                        onClick={() => {
                          setOpen(null);
                          it.run?.();
                        }}
                        className="flex h-[22px] w-full items-center gap-2 px-3 text-left hover:bg-accent hover:text-accent-ink focus:bg-accent focus:text-accent-ink focus:outline-none"
                      >
                        <span className="w-3 text-center">{it.checked ? "✓" : ""}</span>
                        {it.label}
                      </button>
                    </li>
                  ),
                )}
              </ul>
            )}
          </div>
        ))}
      </nav>
      <div className="ml-auto flex h-full items-center gap-1">
        <button onClick={go("resume")} className="flex h-full items-center px-2 font-semibold hover:bg-accent hover:text-accent-ink">
          Resume.pdf
        </button>
        {!small && (
          <button
            onClick={() => d.setPlain(!plain)}
            aria-pressed={plain}
            className={`flex h-[20px] items-center border border-line px-2 text-[12px] font-semibold ${plain ? "bg-ink text-chrome" : "hover:bg-ink hover:text-chrome"}`}
          >
            Plain View
          </button>
        )}
        <button
          onClick={() => d.setPrefs({ sound: !d.sound })}
          aria-label={d.sound ? "Sound on" : "Sound off"}
          title={d.sound ? "Sound on" : "Sound off"}
          className="flex h-full items-center px-2 hover:bg-accent hover:text-accent-ink"
        >
          {d.sound ? <Volume2 size={15} strokeWidth={1.75} /> : <VolumeX size={15} strokeWidth={1.75} />}
        </button>
        <span className="pl-1 pr-1">
          <Clock />
        </span>
      </div>
    </div>
  );
}

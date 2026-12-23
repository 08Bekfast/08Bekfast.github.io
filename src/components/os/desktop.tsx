"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { About } from "@/components/apps/about";
import { ControlPanel } from "@/components/apps/control-panel";
import { Finder } from "@/components/apps/finder";
import { IspPipeline } from "@/components/apps/isp-pipeline";
import { PhotosApp } from "@/components/apps/photos";
import { ProjectWindow } from "@/components/apps/project-window";
import { ReadMe } from "@/components/apps/readme";
import { ResumeApp } from "@/components/apps/resume";
import { Snake } from "@/components/apps/snake";
import { Terminal } from "@/components/apps/terminal";
import { CanBus } from "@/components/instruments/can-bus";
import { DmaRing } from "@/components/instruments/dma-ring";
import { PackMonitor } from "@/components/instruments/pack-monitor";
import { PixelStream } from "@/components/instruments/pixel-stream";
import { appFromHash, DESK_ICONS, type AppId } from "@/lib/apps";
import { photoById } from "@/lib/photos";
import { DesktopProvider, useDesktop } from "@/lib/store";
import { DesktopIcon } from "./desktop-icon";
import { MenuBar } from "./menu-bar";
import { PlainView } from "./plain-view";
import { PoweredOff } from "./powered-off";
import { Window } from "./window";
import { ZoomRects } from "./zoom-rects";

const Intro = dynamic(() => import("@/components/intro/intro").then((m) => m.Intro), { ssr: false });

function Content({ id, active }: { id: AppId; active: boolean }) {
  if (id.startsWith("project:")) return <ProjectWindow slug={id.slice(8)} />;
  switch (id) {
    case "projects": return <Finder />;
    case "isp": return <IspPipeline />;
    case "photos": return <PhotosApp />;
    case "terminal": return <Terminal active={active} />;
    case "resume": return <ResumeApp />;
    case "control": return <ControlPanel />;
    case "snake": return <Snake active={active} />;
    case "readme": return <ReadMe />;
    case "about": return <About />;
    case "pack": return <PackMonitor />;
    case "canbus": return <CanBus />;
    case "ring": return <DmaRing />;
    case "stream": return <PixelStream />;
  }
  return null;
}

function Desk() {
  const d = useDesktop();
  const [selected, setSelected] = useState<AppId | null>(null);
  const [small, setSmall] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const upd = () => setSmall(mq.matches);
    upd();
    setMounted(true);
    // The inline script in layout.tsx decides whether this visitor sees the film.
    if (document.documentElement.hasAttribute("data-intro")) d.setPower("intro");
    const deep = () => {
      const id = appFromHash(location.hash);
      if (!id) return;
      const slug = id.replace("project:", "");
      if (mq.matches) document.getElementById(`plain-${slug}`)?.scrollIntoView();
      else d.open(id);
    };
    // After the provider's own start-up effect, which sets the opening windows
    const first = window.setTimeout(deep);
    window.addEventListener("hashchange", deep);
    mq.addEventListener("change", upd);
    const onResize = () => d.setDesk(window.innerWidth, window.innerHeight - 28);
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(first);
      mq.removeEventListener("change", upd);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("hashchange", deep);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!mounted) return <div className="dither fixed inset-0" />;
  const plain = small || d.plain;
  const wp = d.wallpaper ? photoById(d.wallpaper) : null;

  return (
    <>
    <div id="desk-root" className={d.power === "on" ? "boot" : undefined} inert={d.power !== "on"}>
      <MenuBar plain={plain} small={small} />
      {plain ? (
        <PlainView />
      ) : (
        <main
          className={`fixed inset-x-0 bottom-0 top-[28px] overflow-hidden ${wp ? "" : "dither"}`}
          style={wp ? { backgroundImage: `url(${wp.file})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
          onClick={() => setSelected(null)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => e.preventDefault()}
        >
          <div className="absolute right-2 top-3 flex flex-row-reverse">
            {DESK_ICONS.map((col, i) => (
              <ul key={i} className="flex flex-col gap-2" aria-label={i ? "Instruments" : "Desktop"}>
                {col.map((ic) => (
                  <li key={ic.id}>
                    <DesktopIcon id={ic.id} label={ic.label} selected={selected === ic.id} onSelect={() => setSelected(ic.id)} />
                  </li>
                ))}
              </ul>
            ))}
          </div>
          {d.windows.map((w) => (
            <Window key={w.id} win={w}>
              <Content id={w.id} active={d.focus === w.id} />
            </Window>
          ))}
          <ZoomRects />
        </main>
      )}
    </div>
    {d.power === "intro" && <Intro onDone={() => d.setPower("on")} />}
    {d.power === "off" && <PoweredOff onRestart={() => d.setPower(small || window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "on" : "intro")} />}
    </>
  );
}

export function Desktop() {
  return (
    <DesktopProvider>
      <Desk />
    </DesktopProvider>
  );
}

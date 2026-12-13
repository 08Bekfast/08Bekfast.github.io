"use client";

import { useEffect, useState } from "react";
import { ControlPanel } from "@/components/apps/control-panel";
import { Finder } from "@/components/apps/finder";
import { IspPipeline } from "@/components/apps/isp-pipeline";
import { PhotosApp } from "@/components/apps/photos";
import { ProjectWindow } from "@/components/apps/project-window";
import { ReadMe } from "@/components/apps/readme";
import { ResumeApp } from "@/components/apps/resume";
import { Snake } from "@/components/apps/snake";
import { Terminal } from "@/components/apps/terminal";
import { DESK_ICONS, type AppId } from "@/lib/apps";
import { photoById } from "@/lib/photos";
import { DesktopProvider, useDesktop } from "@/lib/store";
import { DesktopIcon } from "./desktop-icon";
import { MenuBar } from "./menu-bar";
import { PlainView } from "./plain-view";
import { Window } from "./window";
import { ZoomRects } from "./zoom-rects";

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
    mq.addEventListener("change", upd);
    const onResize = () => d.setDesk(window.innerWidth, window.innerHeight - 28);
    window.addEventListener("resize", onResize);
    return () => {
      mq.removeEventListener("change", upd);
      window.removeEventListener("resize", onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!mounted) return <div className="dither fixed inset-0" />;
  const plain = small || d.plain;
  const wp = d.wallpaper ? photoById(d.wallpaper) : null;

  return (
    <div className="boot">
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
          <ul className="absolute right-2 top-3 flex flex-col gap-2" aria-label="Desktop">
            {DESK_ICONS.map((ic) => (
              <li key={ic.id}>
                <DesktopIcon id={ic.id} label={ic.label} selected={selected === ic.id} onSelect={() => setSelected(ic.id)} />
              </li>
            ))}
          </ul>
          {d.windows.map((w) => (
            <Window key={w.id} win={w}>
              <Content id={w.id} active={d.focus === w.id} />
            </Window>
          ))}
          <ZoomRects />
        </main>
      )}
    </div>
  );
}

export function Desktop() {
  return (
    <DesktopProvider>
      <Desk />
    </DesktopProvider>
  );
}

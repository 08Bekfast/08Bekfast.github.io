import { projectBySlug } from "@/data/projects";

export type StaticApp = "projects" | "isp" | "photos" | "terminal" | "resume" | "control" | "snake" | "readme" | "about" | "pack" | "canbus" | "ring" | "stream";
export type AppId = StaticApp | `project:${string}`;

type Spec = { title: string; w: number; h: number; minW: number; minH: number; resizable?: boolean };

const SPECS: Record<StaticApp, Spec> = {
  projects: { title: "Projects", w: 560, h: 330, minW: 380, minH: 200, resizable: true },
  isp: { title: "ISP_Pipeline.app", w: 1000, h: 700, minW: 640, minH: 480, resizable: true },
  photos: { title: "Photos.app", w: 760, h: 600, minW: 480, minH: 420, resizable: true },
  terminal: { title: "Terminal.app", w: 620, h: 380, minW: 380, minH: 220, resizable: true },
  resume: { title: "Resume.pdf", w: 640, h: 720, minW: 420, minH: 360, resizable: true },
  control: { title: "Control_Panel.app", w: 400, h: 420, minW: 400, minH: 420 },
  snake: { title: "Snake.app", w: 404, h: 404, minW: 404, minH: 404 },
  about: { title: "About This Karthik", w: 500, h: 384, minW: 500, minH: 384 },
  pack: { title: "Pack_Monitor.app", w: 800, h: 600, minW: 520, minH: 440, resizable: true },
  canbus: { title: "CAN_Scope.app", w: 860, h: 610, minW: 520, minH: 440, resizable: true },
  ring: { title: "DMA_Ring.app", w: 820, h: 620, minW: 520, minH: 440, resizable: true },
  stream: { title: "Pixel_Stream.app", w: 840, h: 600, minW: 520, minH: 440, resizable: true },
  readme: { title: "ReadMe.txt", w: 380, h: 330, minW: 280, minH: 180, resizable: true },
};

export function appSpec(id: AppId): Spec {
  if (id.startsWith("project:")) {
    const p = projectBySlug(id.slice(8));
    return { title: p ? p.file : "Project", w: 760, h: 660, minW: 420, minH: 320, resizable: true };
  }
  return SPECS[id as StaticApp];
}

/** The live instrument that belongs to each project. */
export const INSTRUMENT: Record<string, { id: StaticApp; label: string }> = {
  isp: { id: "stream", label: "Pixel_Stream.app" },
  bms: { id: "pack", label: "Pack_Monitor.app" },
  same51: { id: "ring", label: "DMA_Ring.app" },
  can: { id: "canbus", label: "CAN_Scope.app" },
};

/** First column (right edge), then the second. */
export const DESK_ICONS: { id: AppId; label: string }[][] = [
  [
    { id: "projects", label: "Projects" },
    { id: "photos", label: "Photos.app" },
    { id: "terminal", label: "Terminal.app" },
    { id: "resume", label: "Resume.pdf" },
    { id: "control", label: "Control_Panel.app" },
    { id: "snake", label: "Snake.app" },
  ],
  [
    { id: "isp", label: "ISP_Pipeline.app" },
    { id: "pack", label: "Pack_Monitor.app" },
    { id: "canbus", label: "CAN_Scope.app" },
    { id: "ring", label: "DMA_Ring.app" },
    { id: "stream", label: "Pixel_Stream.app" },
    { id: "readme", label: "ReadMe.txt" },
  ],
];

/** #isp, #bms, #photos … open straight to that window. */
export function appFromHash(hash: string): AppId | null {
  const k = decodeURIComponent(hash.replace(/^#/, "")).toLowerCase();
  if (!k) return null;
  if (projectBySlug(k) && k !== "isp") return `project:${k}`;
  return k in SPECS ? (k as StaticApp) : null;
}

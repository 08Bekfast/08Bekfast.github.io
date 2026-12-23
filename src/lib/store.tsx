"use client";

import { createContext, useContext, useEffect, useMemo, useReducer, useRef } from "react";
import { appSpec, type AppId } from "./apps";
import { clickDown, clickUp, sound } from "./sound";

export type Theme = "platinum" | "dark" | "paper";
export type Win = { id: AppId; x: number; y: number; w: number; h: number; z: number; shaded: boolean };
export type IspInput = { src: string; name: string; nonce: number };
export type Zoom = { from: DOMRect; to: { x: number; y: number; w: number; h: number }; key: number };

export type Power = "on" | "intro" | "off";

type Prefs = { theme: Theme; crt: boolean; sound: boolean; wallpaper: string | null; singleClick: boolean };
type State = Prefs & {
  windows: Win[];
  focus: AppId | null;
  topZ: number;
  power: Power;
  plain: boolean; // user's Plain View toggle (small screens are always plain)
  isp: IspInput | null;
  zoom: Zoom | null;
  desk: { w: number; h: number };
};

type Action =
  | { t: "open"; id: AppId; from?: DOMRect }
  | { t: "close"; id: AppId }
  | { t: "focus"; id: AppId }
  | { t: "shade"; id: AppId }
  | { t: "rect"; id: AppId; x: number; y: number; w?: number; h?: number }
  | { t: "prefs"; p: Partial<Prefs> }
  | { t: "plain"; v: boolean }
  | { t: "power"; v: Power }
  | { t: "isp"; src: string; name: string }
  | { t: "desk"; w: number; h: number }
  | { t: "cleanup" }
  | { t: "init"; p: Partial<Prefs>; w: number; h: number };

const ICON_COL = 208; // keep windows clear of the two icon columns on the right

function place(id: AppId, s: State): Win {
  const spec = appSpec(id);
  const W = s.desk.w - (s.desk.w > 1100 ? ICON_COL : 0), H = s.desk.h;
  const w = Math.min(spec.w, Math.max(spec.minW, W - 24));
  const h = Math.min(spec.h, Math.max(spec.minH, H - 24));
  const n = s.windows.length;
  const x = Math.max(8, Math.min(Math.round((W - w) / 2) + (n % 5) * 22 - 44, W - w - 8));
  const y = Math.max(8, Math.min(Math.round((H - h) / 3) + (n % 5) * 22, H - h - 8));
  return { id, x, y, w, h, z: s.topZ + 1, shaded: false };
}

function reducer(s: State, a: Action): State {
  switch (a.t) {
    case "init": {
      const base = { ...s, ...a.p, desk: { w: a.w, h: a.h } };
      // Welcome state: who this is, with the Projects folder behind it.
      const about = place("about", base);
      const projects = place("projects", base);
      const free = a.w - ICON_COL;
      const total = about.w + projects.w - 60;
      const x0 = Math.max(16, Math.round((free - total) / 2));
      const y0 = Math.max(16, Math.round((a.h - about.h) / 2.6));
      const ab = { ...about, x: x0, y: y0, z: 2 };
      const pr = { ...projects, x: Math.min(x0 + about.w - 60, a.w - projects.w - 16), y: Math.min(y0 + 64, a.h - projects.h - 16), z: 1 };
      return { ...base, windows: [pr, ab], focus: "about", topZ: 2 };
    }
    case "desk":
      return { ...s, desk: { w: a.w, h: a.h } };
    case "open": {
      const ex = s.windows.find((w) => w.id === a.id);
      const z = s.topZ + 1;
      if (ex) return { ...s, topZ: z, focus: a.id, windows: s.windows.map((w) => (w.id === a.id ? { ...w, z, shaded: false } : w)) };
      const win = place(a.id, s);
      const zoom = a.from ? { from: a.from, to: { x: win.x, y: win.y, w: win.w, h: win.h }, key: Date.now() } : s.zoom;
      return { ...s, topZ: z, focus: a.id, windows: [...s.windows, win], zoom };
    }
    case "close": {
      const rest = s.windows.filter((w) => w.id !== a.id);
      const top = rest.reduce<Win | null>((m, w) => (!m || w.z > m.z ? w : m), null);
      return { ...s, windows: rest, focus: s.focus === a.id ? (top?.id ?? null) : s.focus };
    }
    case "focus": {
      if (s.focus === a.id) return s;
      const z = s.topZ + 1;
      return { ...s, topZ: z, focus: a.id, windows: s.windows.map((w) => (w.id === a.id ? { ...w, z } : w)) };
    }
    case "shade":
      return { ...s, windows: s.windows.map((w) => (w.id === a.id ? { ...w, shaded: !w.shaded } : w)) };
    case "rect":
      return { ...s, windows: s.windows.map((w) => (w.id === a.id ? { ...w, x: a.x, y: a.y, w: a.w ?? w.w, h: a.h ?? w.h } : w)) };
    case "prefs":
      return { ...s, ...a.p };
    case "power":
      return { ...s, power: a.v };
    case "plain":
      return { ...s, plain: a.v };
    case "isp":
      return { ...s, isp: { src: a.src, name: a.name, nonce: (s.isp?.nonce ?? 0) + 1 } };
    case "cleanup": {
      let st: State = { ...s, windows: [] };
      const wins = [...s.windows].sort((a1, b) => a1.z - b.z).map((w, i) => {
        const p = { ...place(w.id, st), x: 24 + i * 26, y: 20 + i * 26, z: i + 1 };
        st = { ...st, windows: [...st.windows, p] };
        return p;
      });
      return { ...s, windows: wins, topZ: wins.length };
    }
  }
}

const initial: State = {
  theme: "platinum",
  crt: true,
  sound: true,
  wallpaper: null,
  singleClick: false,
  windows: [],
  focus: null,
  topZ: 0,
  power: "on",
  plain: false,
  isp: null,
  zoom: null,
  desk: { w: 1280, h: 772 },
};

type Ctx = State & {
  open: (id: AppId, from?: DOMRect) => void;
  close: (id: AppId) => void;
  focusWin: (id: AppId) => void;
  shade: (id: AppId) => void;
  setRect: (id: AppId, x: number, y: number, w?: number, h?: number) => void;
  setPrefs: (p: Partial<Prefs>) => void;
  setPlain: (v: boolean) => void;
  setPower: (v: Power) => void;
  sendToIsp: (src: string, name: string, from?: DOMRect) => void;
  cleanup: () => void;
  setDesk: (w: number, h: number) => void;
  ready: boolean;
};

const C = createContext<Ctx | null>(null);
const KEY = "macos.prefs.v2"; // v2: CRT + sound default on

export function DesktopProvider({ children }: { children: React.ReactNode }) {
  const [s, d] = useReducer(reducer, initial);
  const ready = useRef(false);

  useEffect(() => {
    let p: Partial<Prefs> = {};
    try {
      p = JSON.parse(localStorage.getItem(KEY) || "{}");
    } catch {}
    d({ t: "init", p, w: window.innerWidth, h: window.innerHeight - 28 });
    ready.current = true;
  }, []);

  // Every mouse press/release on the page gets the mechanical click.
  useEffect(() => {
    const down = (e: PointerEvent) => e.isPrimary && e.button === 0 && clickDown();
    const up = (e: PointerEvent) => e.isPrimary && e.button === 0 && clickUp();
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("pointerup", up, true);
    return () => {
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointerup", up, true);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = s.theme;
    document.documentElement.classList.toggle("crt", s.crt);
    sound.enabled = s.sound;
    if (!ready.current) return;
    const p: Prefs = { theme: s.theme, crt: s.crt, sound: s.sound, wallpaper: s.wallpaper, singleClick: s.singleClick };
    try {
      localStorage.setItem(KEY, JSON.stringify(p));
    } catch {}
  }, [s.theme, s.crt, s.sound, s.wallpaper, s.singleClick]);

  const api = useMemo(
    () => ({
      open: (id: AppId, from?: DOMRect) => {
        d({ t: "open", id, from });
      },
      close: (id: AppId) => {
        d({ t: "close", id });
      },
      focusWin: (id: AppId) => d({ t: "focus", id }),
      shade: (id: AppId) => {
        d({ t: "shade", id });
      },
      setRect: (id: AppId, x: number, y: number, w?: number, h?: number) => d({ t: "rect", id, x, y, w, h }),
      setPrefs: (p: Partial<Prefs>) => {
        if (p.sound) sound.enabled = true;
        d({ t: "prefs", p });
      },
      setPlain: (v: boolean) => d({ t: "plain", v }),
      setPower: (v: Power) => d({ t: "power", v }),
      sendToIsp: (src: string, name: string, from?: DOMRect) => {
        d({ t: "isp", src, name });
        d({ t: "open", id: "isp", from });
      },
      cleanup: () => d({ t: "cleanup" }),
      setDesk: (w: number, h: number) => d({ t: "desk", w, h }),
    }),
    [],
  );

  const value = useMemo(() => ({ ...s, ...api, ready: s.windows.length > 0 || ready.current }), [s, api]);
  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useDesktop() {
  const c = useContext(C);
  if (!c) throw new Error("useDesktop outside provider");
  return c;
}

/** Drag-and-drop payload type for photos (Photos.app → ISP_Pipeline.app). */
export const PHOTO_MIME = "application/x-isp-photo";

export function readDrop(dt: DataTransfer): Promise<{ src: string; name: string } | null> {
  const custom = dt.getData(PHOTO_MIME);
  if (custom) {
    try {
      return Promise.resolve(JSON.parse(custom));
    } catch {}
  }
  const file = Array.from(dt.files).find((f) => f.type.startsWith("image/"));
  if (file) return Promise.resolve({ src: URL.createObjectURL(file), name: file.name });
  const uri = dt.getData("text/uri-list") || dt.getData("text/plain");
  if (uri && /^(https?:|\/|data:image)/.test(uri.trim())) return Promise.resolve({ src: uri.trim(), name: uri.split("/").pop() || "image" });
  return Promise.resolve(null);
}

export const acceptsDrop = (dt: DataTransfer) =>
  Array.from(dt.types).some((t) => t === PHOTO_MIME || t === "Files" || t === "text/uri-list");

export function useLatest<T>(v: T) {
  const r = useRef(v);
  r.current = v;
  return r;
}

"use client";

import { photoById } from "@/lib/photos";
import { useDesktop, type Theme } from "@/lib/store";

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border border-line-soft px-3 pb-3 pt-1">
      <legend className="px-1 text-[11px] font-bold">{title}</legend>
      <div className="space-y-1.5 text-[12px]">{children}</div>
    </fieldset>
  );
}

const THEMES: [Theme, string, string[]][] = [
  ["platinum", "Platinum", ["#c8c6be", "#e6e5e0", "#336699"]],
  ["dark", "NeXTSTEP Dark", ["#161618", "#2a2a2c", "#d2694b"]],
  ["paper", "Warm Paper", ["#f4f1ea", "#fffdf8", "#151513"]],
];

export function ControlPanel() {
  const d = useDesktop();
  const wp = d.wallpaper ? photoById(d.wallpaper) : null;
  return (
    <div className="scroll h-full space-y-3 overflow-y-auto bg-chrome p-3">
      <Box title="Appearance">
        {THEMES.map(([id, label, sw]) => (
          <label key={id} className="flex items-center gap-2">
            <input type="radio" name="theme" checked={d.theme === id} onChange={() => d.setPrefs({ theme: id })} />
            <span className="flex border border-line">
              {sw.map((c) => (
                <span key={c} className="h-3 w-3" style={{ background: c }} />
              ))}
            </span>
            {label}
          </label>
        ))}
      </Box>
      <Box title="Display & sound">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={d.crt} onChange={(e) => d.setPrefs({ crt: e.target.checked })} /> CRT scanlines
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={d.sound} onChange={(e) => d.setPrefs({ sound: e.target.checked })} /> Sound effects
        </label>
      </Box>
      <Box title="Desktop">
        <div className="flex items-center gap-3">
          <span>Open icons with</span>
          <label className="flex items-center gap-1">
            <input type="radio" name="click" checked={!d.singleClick} onChange={() => d.setPrefs({ singleClick: false })} /> Double-click
          </label>
          <label className="flex items-center gap-1">
            <input type="radio" name="click" checked={d.singleClick} onChange={() => d.setPrefs({ singleClick: true })} /> Single click
          </label>
        </div>
        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="truncate font-mono text-[11px] text-ink-2">Wallpaper: {wp ? wp.title : "Dither pattern"}</span>
          <button className="btn" disabled={!wp} onClick={() => d.setPrefs({ wallpaper: null })}>
            Reset Wallpaper
          </button>
        </div>
        <div className="pt-1">
          <button className="btn" onClick={d.cleanup}>
            Clean Up Windows
          </button>
        </div>
      </Box>
    </div>
  );
}

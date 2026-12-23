"use client";

import { useEffect, useRef, useState } from "react";
import { projects } from "@/data/projects";
import type { AppId } from "@/lib/apps";
import { site } from "@/lib/site";
import { useDesktop, type Theme } from "@/lib/store";

type Line = { kind: "in" | "out" | "err"; text: string };
const PROMPT = "karthik@ece ~ %";

const ASCII = [
  " ,-----------. ",
  " | ,-------. | ",
  " | |  >_   | | ",
  " | |       | | ",
  " | `-------' | ",
  " |  ==   ::o | ",
  " `-----------' ",
  "  /_________\\  ",
];

const OPEN: Record<string, AppId> = {
  isp: "isp",
  about: "about",
  pack: "pack",
  can: "canbus",
  ring: "ring",
  stream: "stream",
  photos: "photos",
  projects: "projects",
  resume: "resume",
  snake: "snake",
  control: "control",
  terminal: "terminal",
  readme: "readme",
};

export function Terminal({ active }: { active: boolean }) {
  const d = useDesktop();
  const [lines, setLines] = useState<Line[]>([{ kind: "out", text: "Last login: ttys000. Type 'help' for commands." }]);
  const [input, setInput] = useState("");
  const [hist, setHist] = useState<string[]>([]);
  const [hi, setHi] = useState(-1);
  const inRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const started = useRef(Date.now());

  useEffect(() => {
    if (active) inRef.current?.focus({ preventScroll: true });
  }, [active]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [lines]);

  const run = (raw: string) => {
    const cmd = raw.trim();
    const out: Line[] = [{ kind: "in", text: `${PROMPT} ${raw}` }];
    const say = (text: string, kind: Line["kind"] = "out") => out.push({ kind, text });
    const [c, ...args] = cmd.split(/\s+/);
    switch (c) {
      case "":
        break;
      case "help":
        say(
          [
            "help                 this list",
            "neofetch             system summary",
            "ls                   list projects and apps",
            "open <app>           isp | pack | can | ring | stream | photos | projects",
            "                     resume | control | snake | about",
            "cat <project>        isp | bms | same51 | can | rps",
            "reboot · shutdown    power",
            "theme <name>         platinum | dark | paper",
            "crt <on|off>         scanline overlay",
            "whoami · date · clear",
          ].join("\n"),
        );
        break;
      case "neofetch": {
        const up = Math.round((Date.now() - started.current) / 1000);
        const info = [
          `${site.name.toLowerCase().replace(/\s+/g, "")}@ece`,
          "-".repeat(16),
          `Name       ${site.name}`,
          `Degree     ${site.degree}`,
          `Focus      ${site.focus}`,
          `Toolchain  ${site.toolchain}`,
          `Location   ${site.location}`,
          `Theme      ${d.theme}`,
          `Uptime     ${up}s`,
        ];
        const n = Math.max(ASCII.length, info.length);
        say(Array.from({ length: n }, (_, i) => `${(ASCII[i] ?? "").padEnd(16)}  ${info[i] ?? ""}`).join("\n"));
        break;
      }
      case "ls":
        say(
          [
            "Projects/",
            ...projects.map((p) => `  ${p.file.padEnd(26)}${p.stack}`),
            "ISP_Pipeline.app   Pack_Monitor.app   CAN_Scope.app",
            "DMA_Ring.app   Pixel_Stream.app   Photos.app",
            "Resume.pdf   Control_Panel.app   Snake.app",
          ].join("\n"),
        );
        break;
      case "open": {
        const a = (args[0] || "").toLowerCase().replace(/\.app$|\.pdf$/, "");
        const id = OPEN[a] ?? (projects.find((p) => p.slug === a || p.file.toLowerCase() === a) ? (`project:${projects.find((p) => p.slug === a || p.file.toLowerCase() === a)!.slug}` as AppId) : undefined);
        if (!id) say(`open: ${args[0] ?? ""}: no such app. Try: ${Object.keys(OPEN).join(", ")}`, "err");
        else {
          d.open(id);
          say(`opened ${id}`);
        }
        break;
      }
      case "theme": {
        const t = args[0] as Theme;
        if (["platinum", "dark", "paper"].includes(t)) {
          d.setPrefs({ theme: t });
          say(`theme → ${t}`);
        } else say("usage: theme <platinum|dark|paper>", "err");
        break;
      }
      case "crt":
        if (args[0] === "on" || args[0] === "off") {
          d.setPrefs({ crt: args[0] === "on" });
          say(`crt ${args[0]}`);
        } else say("usage: crt <on|off>", "err");
        break;
      case "cat": {
        const p = projects.find((x) => x.slug === args[0] || x.file.toLowerCase() === args[0]?.toLowerCase());
        if (!p) say("usage: cat <isp|bms|same51|can>", "err");
        else say([p.title, p.stack, "", p.overview, ...(p.debug ? ["", `Symptom  ${p.debug.symptom}`, `Cause    ${p.debug.cause}`, `Fix      ${p.debug.fix}`] : [])].join("\n"));
        break;
      }
      case "reboot":
        d.setPower("intro");
        break;
      case "shutdown":
        d.setPower("off");
        break;
      case "whoami":
        say(`${site.name} · ${site.role}`);
        break;
      case "date":
        say(new Date().toLocaleString("en-GB", { timeZone: "Asia/Kolkata" }) + " IST");
        break;
      case "clear":
        setLines([]);
        return;
      default:
        say(`zsh: command not found: ${c}`, "err");
    }
    setLines((l) => [...l, ...out]);
  };

  return (
    <div className="flex h-full cursor-text flex-col bg-[#141414] font-mono text-[12px] leading-[1.5] text-[#dcd9d0]" onClick={() => inRef.current?.focus()}>
      <div className="scroll min-h-0 flex-1 overflow-y-auto px-3 py-2">
        {lines.map((l, i) => (
          <pre key={i} className={`whitespace-pre-wrap ${l.kind === "in" ? "text-[#f4f1ea]" : l.kind === "err" ? "text-[#e0866a]" : "text-[#bdb9ae]"}`}>
            {l.text}
          </pre>
        ))}
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(input);
            if (input.trim()) setHist((h) => [input, ...h].slice(0, 50));
            setHi(-1);
            setInput("");
          }}
        >
          <label htmlFor="term-in" className="shrink-0 text-[#7fd08a]">
            {PROMPT}
          </label>
          <input
            id="term-in"
            ref={inRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowUp" && hist.length) {
                e.preventDefault();
                const n = Math.min(hi + 1, hist.length - 1);
                setHi(n);
                setInput(hist[n]);
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                const n = hi - 1;
                setHi(n);
                setInput(n >= 0 ? hist[n] : "");
              }
            }}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent text-[#f4f1ea] caret-[#7fd08a] outline-none"
          />
        </form>
        <div ref={endRef} />
      </div>
    </div>
  );
}

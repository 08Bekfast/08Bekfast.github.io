"use client";

import { motion } from "framer-motion";
import { useRef } from "react";
import { THEMES, useTheme, type Theme } from "./theme";

const LABEL: Record<Theme, string> = { paper: "PPR", dark: "DRK", lcd: "LCD" };
const NAME: Record<Theme, string> = { paper: "Paper", dark: "Dark", lcd: "LCD" };

export function ThemeToggle() {
  const { theme, setTheme, ready } = useTheme();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const i = THEMES.indexOf(theme);
    let n = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (i + 1) % THEMES.length;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (i - 1 + THEMES.length) % THEMES.length;
    if (n < 0) return;
    e.preventDefault();
    setTheme(THEMES[n]);
    refs.current[n]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label="Color theme"
      onKeyDown={onKeyDown}
      className="relative flex h-8 items-stretch rounded-[7px] border border-line bg-surface p-[2px] shadow-[inset_0_1px_1.5px_rgba(0,0,0,0.07)]"
    >
      {THEMES.map((t, i) => {
        const on = theme === t;
        return (
          <motion.button
            key={t}
            ref={(el) => {
              refs.current[i] = el;
            }}
            role="radio"
            aria-checked={on}
            aria-label={`${NAME[t]} theme`}
            title={`${NAME[t]} theme`}
            tabIndex={on ? 0 : -1}
            onClick={() => setTheme(t)}
            whileTap={{ scale: 0.94 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
            className={`meta relative w-9 text-[9.5px] sm:w-11 sm:text-[10px] ${on ? "text-fg" : "text-muted hover:text-fg"}`}
          >
            {on && (
              <motion.span
                layoutId="theme-knob"
                initial={false}
                transition={ready ? { type: "spring", stiffness: 350, damping: 28 } : { duration: 0 }}
                className="absolute inset-0 rounded-[5px] border border-line bg-bg shadow-[0_1px_0_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,0.35)]"
              >
                {/* grip ridges */}
                <span className="absolute bottom-[3px] left-1/2 flex -translate-x-1/2 gap-[2px]">
                  <span className="h-[2px] w-px bg-line" />
                  <span className="h-[2px] w-px bg-line" />
                  <span className="h-[2px] w-px bg-line" />
                </span>
              </motion.span>
            )}
            <span className="relative flex items-center justify-center gap-1 pb-[1px]">
              <span
                className={`size-[4px] rounded-full transition-colors ${on ? "bg-accent shadow-[0_0_4px_var(--accent)]" : "bg-muted/40"}`}
              />
              {LABEL[t]}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

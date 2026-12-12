"use client";

import { MotionConfig } from "framer-motion";
import { PaletteProvider } from "./command-palette";
import { ThemeProvider } from "./theme";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <PaletteProvider>{children}</PaletteProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}

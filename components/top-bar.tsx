"use client";

import { motion } from "framer-motion";
import { Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { site } from "@/lib/site";
import { Clock } from "./clock";
import { usePalette } from "./command-palette";
import { ThemeToggle } from "./theme-toggle";

const links = [
  { href: "/work", label: "Work" },
  { href: "/photos", label: "Photos" },
  { href: "/about", label: "About" },
];

export function TopBar() {
  const pathname = usePathname();
  const { open } = usePalette();
  const [mod, setMod] = useState("⌘");

  useEffect(() => {
    if (!/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) setMod("Ctrl ");
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-3 border-x border-line px-4 md:px-8">
        <div className="flex min-w-0 items-baseline gap-3 md:gap-4">
          <Link href="/" className="text-[15px] font-semibold tracking-[-0.02em]">
            {site.name}
          </Link>
          <Clock />
        </div>
        <div className="flex items-center gap-2 md:gap-5">
          <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
            {links.map((l) => {
              const on = pathname === l.href || pathname.startsWith(l.href + "/");
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={on ? "page" : undefined}
                  className={`relative flex h-14 items-center text-[14px] transition-colors ${on ? "text-fg" : "text-muted hover:text-fg"}`}
                >
                  {l.label}
                  {on && (
                    <motion.span
                      layoutId="nav-underline"
                      transition={{ type: "spring", stiffness: 350, damping: 28 }}
                      className="absolute inset-x-0 -bottom-px h-px bg-accent"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
          <button
            onClick={open}
            aria-label="Open command palette"
            className="meta flex h-8 items-center gap-1.5 rounded-[7px] border border-line px-2 text-[10px] text-muted transition-colors hover:border-muted hover:text-fg"
          >
            <Search size={13} strokeWidth={1.75} />
            <span className="hidden sm:inline" suppressHydrationWarning>
              {mod}K
            </span>
          </button>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

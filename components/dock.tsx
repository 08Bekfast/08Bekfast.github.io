"use client";

import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, type MotionValue } from "framer-motion";
import { Aperture, FileText, House, LayoutList, Mail } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { site } from "@/lib/site";
import { GitHubIcon } from "./icons";

type DockLink = { label: string; href: string; icon: React.ComponentType<{ size?: number | string; strokeWidth?: number }>; external?: boolean };

const primary: DockLink[] = [
  { label: "Home", href: "/", icon: House },
  { label: "Work", href: "/work", icon: LayoutList },
  { label: "Photos", href: "/photos", icon: Aperture },
];
const secondary: DockLink[] = [
  { label: "GitHub", href: site.github, icon: GitHubIcon, external: true },
  { label: "Resume", href: site.resume, icon: FileText, external: true },
  { label: "Mail", href: `mailto:${site.email}`, icon: Mail, external: true },
];

const SPRING = { stiffness: 350, damping: 28, mass: 0.5 };

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

function DockItem({ item, mouseX, active }: { item: DockLink; mouseX: MotionValue<number>; active: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState(false);

  const distance = useTransform(mouseX, (x) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || !Number.isFinite(x)) return 999;
    return x - (r.left + r.width / 2);
  });
  const size = useSpring(useTransform(distance, [-130, 0, 130], [40, 58, 40]), SPRING);
  const icon = useSpring(useTransform(distance, [-130, 0, 130], [17, 23, 17]), SPRING);
  const Icon = item.icon;

  const body = (
    <motion.div
      ref={ref}
      style={{ width: size, height: size }}
      onHoverStart={() => setHover(true)}
      onHoverEnd={() => setHover(false)}
      whileTap={{ scale: 0.92 }}
      className={`relative flex items-center justify-center rounded-[11px] border transition-colors ${
        active ? "border-muted/50 bg-bg text-fg" : "border-line bg-surface text-muted hover:text-fg"
      }`}
    >
      <motion.span style={{ width: icon, height: icon }} className="flex items-center justify-center [&>svg]:h-full [&>svg]:w-full">
        <Icon strokeWidth={1.5} />
      </motion.span>
      <AnimatePresence>
        {hover && (
          <motion.span
            initial={{ opacity: 0, y: 4, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 2, x: "-50%" }}
            transition={{ duration: 0.14 }}
            className="meta pointer-events-none absolute -top-8 left-1/2 whitespace-nowrap rounded-[5px] bg-fg px-2 py-1 text-[10px] text-bg"
          >
            {item.label}
          </motion.span>
        )}
      </AnimatePresence>
      {active && <span className="absolute -bottom-[7px] size-[3px] rounded-full bg-accent" />}
    </motion.div>
  );

  return item.external ? (
    <a href={item.href} aria-label={item.label} target={item.href.startsWith("mailto") ? undefined : "_blank"} rel="noopener noreferrer" className="rounded-[11px]">
      {body}
    </a>
  ) : (
    <Link href={item.href} aria-label={item.label} aria-current={active ? "page" : undefined} className="rounded-[11px]">
      {body}
    </Link>
  );
}

export function Dock() {
  const pathname = usePathname();
  const mouseX = useMotionValue(Infinity);

  return (
    <>
      {/* Desktop / pointer devices: magnifying dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-30 hidden justify-center [@media(hover:hover)_and_(min-width:640px)]:flex">
        <nav
          aria-label="Dock"
          onMouseMove={(e) => mouseX.set(e.clientX)}
          onMouseLeave={() => mouseX.set(Infinity)}
          className="pointer-events-auto flex h-[58px] items-end gap-2 rounded-[16px] border border-line bg-bg/80 px-2 pb-[8px] backdrop-blur-xl"
        >
          {primary.map((it) => (
            <DockItem key={it.label} item={it} mouseX={mouseX} active={isActive(pathname, it.href)} />
          ))}
          <span aria-hidden className="mx-1 mb-1 h-8 w-px self-end bg-line" />
          {secondary.map((it) => (
            <DockItem key={it.label} item={it} mouseX={mouseX} active={false} />
          ))}
        </nav>
      </div>

      {/* Touch / small screens: plain bottom bar */}
      <nav
        aria-label="Bottom navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-line bg-bg/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl [@media(hover:hover)_and_(min-width:640px)]:hidden"
      >
        {[...primary, ...secondary].map((it) => {
          const on = !it.external && isActive(pathname, it.href);
          const Icon = it.icon;
          const cls = `relative flex h-14 flex-col items-center justify-center gap-1 ${on ? "text-fg" : "text-muted"}`;
          const inner = (
            <>
              {on && <span className="absolute inset-x-4 top-0 h-px bg-accent" />}
              <Icon size={18} strokeWidth={1.5} />
              <span className="meta text-[9px]">{it.label}</span>
            </>
          );
          return it.external ? (
            <a key={it.label} href={it.href} target={it.href.startsWith("mailto") ? undefined : "_blank"} rel="noopener noreferrer" className={cls}>
              {inner}
            </a>
          ) : (
            <Link key={it.label} href={it.href} aria-current={on ? "page" : undefined} className={cls}>
              {inner}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

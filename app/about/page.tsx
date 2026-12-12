import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "About" };

const rows: [string, React.ReactNode][] = [
  ["Now", "B.E. in Electronics & Communication at RV College of Engineering, Bengaluru (2024–2028). Battery electronics and sensing PCBs for the Chimera Racing Formula Student EV."],
  ["Interests", "Battery management, CAN networks, Cortex-M firmware and board design, plus the documentation that keeps a system maintainable."],
  ["Tools", "KiCad, Altium Designer, LTSpice, STM32CubeMX, Keil, MPLAB X, MATLAB and Simulink."],
  ["Outside", "Event Photography Head at the F/6.3 Photography Club. High-altitude treks, with a camera that comes back with more frames than it should."],
  [
    "Contact",
    <span key="c" className="flex flex-col gap-1">
      <a className="underline decoration-line underline-offset-4 transition-colors hover:decoration-accent" href={`mailto:${site.email}`}>
        {site.email}
      </a>
      <a className="underline decoration-line underline-offset-4 transition-colors hover:decoration-accent" href={site.github} target="_blank" rel="noopener noreferrer">
        GitHub
      </a>
      <a className="underline decoration-line underline-offset-4 transition-colors hover:decoration-accent" href={site.resume} target="_blank" rel="noopener noreferrer">
        Résumé (PDF)
      </a>
    </span>,
  ],
];

export default function AboutPage() {
  return (
    <>
      <header className="border-b border-line px-4 pb-12 pt-10 md:px-8 md:pb-16 md:pt-14">
        <p lang="ja" className="meta mb-10 normal-case tracking-normal text-muted">
          紹介
        </p>
        <h1 className="max-w-[18ch] text-[40px] font-medium leading-[1.04] md:text-[64px]">
          I like the layer where software meets the pins.
        </h1>
      </header>
      <dl>
        {rows.map(([k, v], i) => (
          <div key={k} className="grid border-b border-line md:grid-cols-12">
            <dt className="meta px-4 pb-1 pt-6 text-muted md:col-span-4 md:px-8 md:py-7">
              <span className="text-accent">{String(i + 1).padStart(2, "0")}</span>&nbsp;&nbsp;{k}
            </dt>
            <dd className="px-4 pb-6 text-[16px] leading-relaxed md:col-span-8 md:border-l md:border-line md:px-8 md:py-7">{v}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

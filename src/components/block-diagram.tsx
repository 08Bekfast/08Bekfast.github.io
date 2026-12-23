/** Minimal two-row system block diagram: top row firmware, bottom row hardware. */
type Block = { name: string; sub?: string; accent?: boolean };

export type DiagramKind = "isp" | "bms" | "eth" | "can" | "rps";
export const diagrams: Record<DiagramKind, { rows: { label: string; items: Block[] }[] }> = {
  isp: {
    rows: [
      { label: "Sensor", items: [{ name: "CSI-2 RX", sub: "RAW10 unpack" }, { name: "BLC", sub: "per-channel offset" }, { name: "Demosaic", sub: "5×5 bilinear, 4 LB", accent: true }] },
      { label: "Colour", items: [{ name: "AWB", sub: "grey-world gains" }, { name: "CCM", sub: "3×3 Q4.12" }, { name: "Gamma LUT", sub: "1024 × 8b → AXIS" }] },
    ],
  },
  bms: {
    rows: [
      { label: "HV side", items: [{ name: "Cell stack", sub: "16S, 2 NTC/module" }, { name: "BQ76952", sub: "AFE + balancing", accent: true }, { name: "Isolator", sub: "I²C, 5 kV" }] },
      { label: "LV side", items: [{ name: "MCU", sub: "protection FSM, SoC" }, { name: "CAN", sub: "500 kbit/s" }, { name: "Contactors", sub: "pre-charge + main" }] },
    ],
  },
  eth: {
    rows: [
      { label: "Firmware", items: [{ name: "Application", sub: "UDP telemetry" }, { name: "lwIP netif", sub: "zero-copy pbufs" }, { name: "GMAC driver", sub: "16 RX / 8 TX desc", accent: true }] },
      { label: "Hardware", items: [{ name: "GMAC + DMA", sub: "ATSAME51" }, { name: "RMII", sub: "50 MHz ref clk" }, { name: "KSZ8081 PHY", sub: "100BASE-TX" }] },
    ],
  },
  rps: {
    rows: [
      { label: "AC side", items: [{ name: "AC input", sub: "9–12 VAC" }, { name: "TVS + MOV", sub: "surge clamp", accent: true }, { name: "Bridge", sub: "4 × Schottky" }] },
      { label: "DC side", items: [{ name: "CLC filter", sub: "1000µ 670µ 100µ" }, { name: "L7805", sub: "linear regulator" }, { name: "5 V out", sub: "LED, test header" }] },
    ],
  },
  can: {
    rows: [
      { label: "Firmware", items: [{ name: "Sampling task", sub: "100 Hz, I²C" }, { name: "DBC packer", sub: "signals → frames" }, { name: "bxCAN driver", sub: "filters, TX mailboxes", accent: true }] },
      { label: "Hardware", items: [{ name: "bxCAN", sub: "STM32F4" }, { name: "TJA1051", sub: "transceiver" }, { name: "CAN bus", sub: "500 kbit/s, 120 Ω" }] },
    ],
  },
};

export function BlockDiagram({ kind }: { kind: DiagramKind }) {
  const { rows } = diagrams[kind];
  const W = 640, bw = 150, bh = 56, gx = 40, x0 = 100, rowY = [36, 172];
  const font = "var(--font-plex), monospace";
  return (
    <>
      {/* Phones: the same blocks as a vertical flow, so labels stay readable */}
      <div className="@container">
      <ol className="space-y-5 @[540px]:hidden" aria-label={`${kind} block diagram`}>
        {rows.map((row, r) => (
          <li key={row.label}>
            <p className="mb-2 font-mono text-[11px] text-ink-2">{row.label}</p>
            <ol>
              {row.items.map((b, i) => (
                <li key={b.name}>
                  {(i > 0 || r > 0) && (
                    <span aria-hidden className="block py-1 pl-4 font-mono text-[12px] leading-none text-ink-2">
                      ↓
                    </span>
                  )}
                  <div className={`rounded-[3px] border px-3 py-2 ${b.accent ? "border-accent" : "border-ink"}`}>
                    <span className="block text-[14px] font-semibold">{b.name}</span>
                    {b.sub && <span className="block font-mono text-[11px] text-ink-2">{b.sub}</span>}
                  </div>
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ol>
    <svg viewBox={`0 0 ${W} 264`} className="diagram hidden h-auto w-full @[540px]:block" role="img" aria-label={`${kind} block diagram`}>
      {rows.map((row, r) => (
        <g key={row.label}>
          <text x={0} y={rowY[r] + bh / 2 + 4} fontFamily={font} fontSize={11} fill="var(--ink-2)">
            {row.label}
          </text>
          {row.items.map((b, i) => {
            const x = x0 + i * (bw + gx);
            const y = rowY[r];
            return (
              <g key={b.name}>
                <rect x={x} y={y} width={bw} height={bh} rx={3} fill="var(--card)" stroke={b.accent ? "var(--accent)" : "var(--ink)"} strokeWidth={1} />
                <text x={x + 12} y={y + 23} fontFamily="var(--font-jakarta), sans-serif" fontSize={13} fontWeight={600} fill="var(--ink)">
                  {b.name}
                </text>
                {b.sub && (
                  <text x={x + 12} y={y + 41} fontFamily={font} fontSize={10.5} fill="var(--ink-2)">
                    {b.sub}
                  </text>
                )}
                {i < row.items.length - 1 && (
                  <g stroke="var(--ink)" fill="none">
                    <line x1={x + bw} y1={y + bh / 2} x2={x + bw + gx - 2} y2={y + bh / 2} />
                    <path d={`M${x + bw + gx - 7} ${y + bh / 2 - 4} L${x + bw + gx - 2} ${y + bh / 2} L${x + bw + gx - 7} ${y + bh / 2 + 4}`} />
                  </g>
                )}
              </g>
            );
          })}
        </g>
      ))}
      {/* firmware driver ↔ hardware peripheral, drawn from last top box down to first bottom box */}
      <g stroke="var(--ink)" fill="none">
        <path d={`M${x0 + 2 * (bw + gx) + bw / 2} ${rowY[0] + bh} V${(rowY[0] + bh + rowY[1]) / 2} H${x0 + bw / 2} V${rowY[1] - 2}`} />
        <path d={`M${x0 + bw / 2 - 4} ${rowY[1] - 7} L${x0 + bw / 2} ${rowY[1] - 2} L${x0 + bw / 2 + 4} ${rowY[1] - 7}`} />
      </g>
      <line x1={0} y1={(rowY[0] + bh + rowY[1]) / 2} x2={x0 - 16} y2={(rowY[0] + bh + rowY[1]) / 2} stroke="var(--line)" />
    </svg>
    </div>
    </>
  );
}

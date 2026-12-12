import type { DiagramKind } from "@/lib/projects";

const T = "var(--text)";
const M = "var(--muted)";
const A = "var(--accent)";
const BG = "var(--bg)";

function Label({ x, y, children, anchor = "middle", color = M, size = 9 }: { x: number; y: number; children: React.ReactNode; anchor?: "start" | "middle" | "end"; color?: string; size?: number }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fill={color} fontFamily="var(--font-mono)" fontSize={size} letterSpacing="0.06em">
      {children}
    </text>
  );
}

function Box({ x, y, w, h, label, accent, sub }: { x: number; y: number; w: number; h: number; label: string; accent?: boolean; sub?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={BG} stroke={accent ? A : T} strokeWidth={1} />
      {accent && <rect x={x + 4} y={y + 4} width={4} height={4} fill={A} />}
      <Label x={x + w / 2} y={y + h / 2 + (sub ? -1 : 3)} color={T}>{label}</Label>
      {sub && <Label x={x + w / 2} y={y + h / 2 + 11} size={7.5}>{sub}</Label>}
    </g>
  );
}

const Arrow = ({ x1, y, x2 }: { x1: number; y: number; x2: number }) => (
  <g stroke={T} strokeWidth={1}>
    <line x1={x1} y1={y} x2={x2 - 1} y2={y} />
    <path d={`M${x2 - 5} ${y - 3} L${x2} ${y} L${x2 - 5} ${y + 3}`} fill="none" />
  </g>
);

function ISP() {
  const stages = ["BLC", "DMS", "AWB", "CCM", "γ"];
  return (
    <>
      <line x1={24} y1={72} x2={456} y2={72} stroke={M} strokeDasharray="2 4" />
      {Array.from({ length: 28 }).map((_, i) => (
        <line key={i} x1={24 + i * 16} y1={68} x2={24 + i * 16} y2={i % 4 === 0 ? 62 : 66} stroke={M} />
      ))}
      <Label x={24} y={54} anchor="start">PCLK 148.5 MHZ</Label>
      <Label x={60} y={108}>RAW10</Label>
      {Array.from({ length: 16 }).map((_, i) => {
        const r = Math.floor(i / 4), c = i % 4;
        const g = (r + c) % 2 === 1;
        const op = g ? 0.42 : r % 2 === 0 ? 0.16 : 0.7;
        return <rect key={i} x={24 + c * 18} y={118 + r * 18} width={17} height={17} fill={T} fillOpacity={op} />;
      })}
      {stages.map((s, i) => {
        const x = 120 + i * 66;
        return (
          <g key={s}>
            <Arrow x1={x - 22 + (i === 0 ? 0 : 8)} y={154} x2={x} />
            <Box x={x} y={134} w={52} h={40} label={s} accent={s === "DMS"} />
          </g>
        );
      })}
      <Arrow x1={436} y={154} x2={466} />
      <Label x={452} y={140}>RGB</Label>
      {Array.from({ length: 4 }).map((_, i) => (
        <rect key={i} x={188 + i * 13} y={194} width={10} height={14} fill="none" stroke={A} />
      ))}
      <line x1={212} y1={174} x2={212} y2={194} stroke={A} strokeDasharray="2 2" />
      <Label x={212} y={224}>LINE BUF ×4</Label>
      <line x1={120} y1={252} x2={436} y2={252} stroke={T} />
      <Label x={120} y={270} anchor="start">AXI-LITE CONFIG</Label>
      <Label x={436} y={270} anchor="end">AXI-STREAM OUT</Label>
      {stages.map((s, i) => (
        <line key={s} x1={146 + i * 66} y1={174} x2={146 + i * 66} y2={252} stroke={M} strokeDasharray="1 3" />
      ))}
    </>
  );
}

function ETH() {
  const layers = ["APPLICATION", "LWIP NETIF", "DRIVER", "GMAC · DMA", "RMII", "PHY KSZ8081"];
  const cx = 368, cy = 150, r = 74;
  return (
    <>
      {layers.map((l, i) => (
        <Box key={l} x={36} y={42 + i * 36} w={200} h={28} label={l} accent={l === "DRIVER"} />
      ))}
      {layers.slice(1).map((_, i) => (
        <line key={i} x1={136} y1={70 + i * 36} x2={136} y2={78 + i * 36} stroke={T} />
      ))}
      <line x1={236} y1={128} x2={cx - r - 10} y2={128} stroke={A} strokeDasharray="2 3" />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={M} strokeDasharray="1 3" />
      {Array.from({ length: 16 }).map((_, i) => {
        const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        const owned = i >= 3 && i <= 10;
        return (
          <rect
            key={i}
            x={-7}
            y={-4.5}
            width={14}
            height={9}
            transform={`translate(${x} ${y}) rotate(${(a * 180) / Math.PI + 90})`}
            fill={i === 3 ? A : owned ? T : BG}
            fillOpacity={i === 3 ? 1 : owned ? 0.75 : 1}
            stroke={i === 3 ? A : T}
          />
        );
      })}
      <Label x={cx} y={cy - 4} color={T}>RX RING</Label>
      <Label x={cx} y={cy + 10}>16 × DESC</Label>
      <rect x={cx - 38} y={262} width={8} height={8} fill={T} fillOpacity={0.75} />
      <Label x={cx - 26} y={269} anchor="start">OWNED BY DMA</Label>
    </>
  );
}

function CAN() {
  const nodes = [60, 170, 280, 390];
  const bits = [1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 0, 1, 1, 0, 1, 1];
  const w = 420 / bits.length;
  let h = "M30 240", l = "M30 240";
  bits.forEach((b, i) => {
    const x0 = 30 + i * w, x1 = x0 + w;
    const yh = b ? 240 : 226, yl = b ? 240 : 254;
    h += ` L${x0} ${yh} L${x1} ${yh}`;
    l += ` L${x0} ${yl} L${x1} ${yl}`;
  });
  return (
    <>
      <line x1={30} y1={70} x2={450} y2={70} stroke={T} />
      <line x1={30} y1={84} x2={450} y2={84} stroke={T} strokeDasharray="5 3" />
      <Label x={456} y={73} anchor="start">H</Label>
      <Label x={456} y={87} anchor="start">L</Label>
      {[30, 450].map((x) => (
        <g key={x}>
          <rect x={x - 4} y={64} width={8} height={26} fill={BG} stroke={T} />
        </g>
      ))}
      <Label x={30} y={52}>120Ω</Label>
      <Label x={450} y={52}>120Ω</Label>
      {nodes.map((x, i) => (
        <g key={x}>
          <line x1={x + 34} y1={70} x2={x + 34} y2={124} stroke={i === 1 ? A : T} />
          <line x1={x + 46} y1={84} x2={x + 46} y2={124} stroke={i === 1 ? A : T} strokeDasharray="3 2" />
          <Box x={x} y={124} w={80} h={44} label={`NODE ${i + 1}`} sub={i === 1 ? "STM32G4" : i === 0 ? "GATEWAY" : "SENSOR"} accent={i === 1} />
        </g>
      ))}
      <line x1={30} y1={240} x2={450} y2={240} stroke={M} strokeDasharray="1 3" />
      <path d={h} fill="none" stroke={T} />
      <path d={l} fill="none" stroke={M} />
      <Label x={30} y={212} anchor="start">500 KBIT/S · DOMINANT = 0</Label>
    </>
  );
}

function BMS() {
  const charge = [0.82, 0.8, 0.84, 0.79, 0.81, 0.83, 0.62, 0.8];
  return (
    <>
      <Label x={64} y={30}>16S STACK</Label>
      {charge.map((c, i) => (
        <g key={i}>
          <rect x={40} y={42 + i * 28} width={48} height={20} fill={BG} stroke={T} />
          <rect x={43} y={45 + i * 28} width={42 * c} height={14} fill={i === 6 ? A : T} fillOpacity={i === 6 ? 0.9 : 0.28} />
          <rect x={88} y={48 + i * 28} width={3} height={8} fill={T} />
          <path d={`M91 ${52 + i * 28} H${120} V${110 + i * 8} H150`} fill="none" stroke={M} />
        </g>
      ))}
      <Label x={64} y={278}>×2</Label>
      <Box x={150} y={96} w={84} h={84} label="AFE" sub="BQ76952" />
      <line x1={258} y1={40} x2={258} y2={260} stroke={T} strokeDasharray="3 3" />
      <line x1={264} y1={40} x2={264} y2={260} stroke={T} strokeDasharray="3 3" />
      <Label x={261} y={278}>ISO</Label>
      <Arrow x1={234} y={138} x2={300} />
      <Box x={300} y={110} w={80} h={56} label="MCU" sub="PROTECT · SOC" accent />
      {[["CAN", 60], ["CONTACTOR", 128], ["PRECHG", 196]].map(([l, y]) => (
        <g key={l as string}>
          <path d={`M380 138 H394 V${(y as number) + 14} H404`} fill="none" stroke={T} />
          <Box x={404} y={y as number} w={62} h={28} label={l as string} />
        </g>
      ))}
    </>
  );
}

const map = { isp: ISP, eth: ETH, can: CAN, bms: BMS };

export function ProjectDiagram({ kind, className }: { kind: DiagramKind; className?: string }) {
  const C = map[kind];
  return (
    <svg viewBox="0 0 480 300" className={`diagram ${className ?? ""}`} role="img" aria-label={`${kind} architecture diagram`} style={{ shapeRendering: "geometricPrecision" }}>
      <g>
        <C />
      </g>
    </svg>
  );
}

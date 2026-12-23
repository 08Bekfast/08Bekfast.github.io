// 32×32 desktop icons drawn on a pixel grid (crispEdges), coloured from the theme.
import type { AppId } from "@/lib/apps";

const S = { shapeRendering: "crispEdges" as const };
const ink = "var(--ink)";
const paper = "var(--card)";

function Folder() {
  return (
    <g {...S}>
      <path d="M3 8h10l2 3h14v16H3z" fill="#e8c46a" stroke={ink} />
      <path d="M3 13h26" stroke={ink} />
      <path d="M4 12h24" stroke="#f6dc94" />
    </g>
  );
}
function Isp() {
  // RGGB sensor die on a package, the flagship app
  return (
    <g {...S}>
      <rect x="3" y="3" width="26" height="26" fill="#2a2a2a" stroke={ink} />
      {[6, 10, 14, 18, 22].map((p) => (
        <g key={p}>
          <rect x={p} y="1" width="2" height="2" fill="#c9a25d" />
          <rect x={p} y="29" width="2" height="2" fill="#c9a25d" />
          <rect x="1" y={p} width="2" height="2" fill="#c9a25d" />
          <rect x="29" y={p} width="2" height="2" fill="#c9a25d" />
        </g>
      ))}
      <rect x="7" y="7" width="18" height="18" fill="#111" />
      {Array.from({ length: 16 }, (_, i) => {
        const r = Math.floor(i / 4), c = i % 4;
        const col = r % 2 === 0 ? (c % 2 === 0 ? "#d2463a" : "#3fa34d") : c % 2 === 0 ? "#3fa34d" : "#3a6ec8";
        return <rect key={i} x={8 + c * 4} y={8 + r * 4} width="3" height="3" fill={col} />;
      })}
    </g>
  );
}
function Photos() {
  return (
    <g {...S}>
      <rect x="3" y="6" width="26" height="20" fill={paper} stroke={ink} />
      <rect x="5" y="8" width="22" height="16" fill="#8fb3d9" />
      <path d="M5 24l7-9 4 5 3-3 8 7z" fill="#5b6b5a" />
      <path d="M10 17.5l2-2.5 2 2.5z" fill="#fff" />
      <rect x="21" y="10" width="3" height="3" fill="#f3d36b" />
    </g>
  );
}
function Terminal() {
  return (
    <g {...S}>
      <rect x="3" y="5" width="26" height="20" fill="#d6d4cd" stroke={ink} />
      <rect x="5" y="7" width="22" height="16" fill="#141414" />
      <path d="M8 11l3 2.5-3 2.5" stroke="#7fd08a" fill="none" />
      <rect x="13" y="16" width="6" height="1" fill="#7fd08a" />
      <rect x="10" y="25" width="12" height="2" fill="#d6d4cd" stroke={ink} />
    </g>
  );
}
function Pdf() {
  return (
    <g {...S}>
      <path d="M7 3h13l6 6v20H7z" fill={paper} stroke={ink} />
      <path d="M20 3v6h6" fill="none" stroke={ink} />
      {[13, 16, 19].map((y) => (
        <rect key={y} x="10" y={y} width="13" height="1" fill="var(--ink-2)" />
      ))}
      <rect x="9" y="22" width="15" height="5" fill="#b84a2e" />
      <text x="16.5" y="26.2" fontSize="4.6" fontFamily="var(--font-plex), monospace" fill="#fff" textAnchor="middle" fontWeight="600">
        PDF
      </text>
    </g>
  );
}
function Control() {
  return (
    <g {...S}>
      <rect x="3" y="4" width="26" height="24" fill="#d6d4cd" stroke={ink} />
      {[9, 16, 23].map((x, i) => (
        <g key={x}>
          <rect x={x} y="8" width="1" height="16" fill={ink} />
          <rect x={x - 2} y={[11, 18, 14][i]} width="5" height="3" fill={paper} stroke={ink} />
        </g>
      ))}
    </g>
  );
}
function Snake() {
  return (
    <g {...S}>
      <rect x="3" y="3" width="26" height="26" fill="#c6d0a7" stroke={ink} />
      {[
        [7, 21], [10, 21], [13, 21], [13, 18], [13, 15], [16, 15], [19, 15], [19, 12], [19, 9],
      ].map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="3" height="3" fill="#182115" />
      ))}
      <rect x="24" y="9" width="3" height="3" fill="#182115" opacity="0.6" />
    </g>
  );
}
function Text() {
  return (
    <g {...S}>
      <path d="M7 3h13l6 6v20H7z" fill={paper} stroke={ink} />
      <path d="M20 3v6h6" fill="none" stroke={ink} />
      {[12, 15, 18, 21, 24].map((y, i) => (
        <rect key={y} x="10" y={y} width={i === 4 ? 8 : 13} height="1" fill="var(--ink-2)" />
      ))}
    </g>
  );
}
function Doc() {
  return (
    <g {...S}>
      <path d="M7 3h13l6 6v20H7z" fill={paper} stroke={ink} />
      <path d="M20 3v6h6" fill="none" stroke={ink} />
      <rect x="10" y="13" width="13" height="9" fill="none" stroke="var(--ink-2)" />
      <path d="M10 22l4-4 3 2 6-5" stroke="var(--ink-2)" fill="none" />
    </g>
  );
}

function Pack() {
  return (
    <g {...S}>
      <rect x="3" y="7" width="26" height="20" fill="#d6d4cd" stroke={ink} />
      <rect x="7" y="4" width="5" height="3" fill="#b84a2e" stroke={ink} />
      <rect x="20" y="4" width="5" height="3" fill="#2a2a2a" stroke={ink} />
      {[14, 18, 11, 16, 13].map((h, i) => (
        <rect key={i} x={6 + i * 4} y={25 - h} width="3" height={h} fill={i === 1 ? "#b84a2e" : "#3f7d58"} />
      ))}
    </g>
  );
}
function Can() {
  return (
    <g {...S}>
      <rect x="3" y="5" width="26" height="22" fill="#141414" stroke={ink} />
      <path d="M5 13h4v-4h3v4h5v-4h5v4h5" stroke="#e8c46a" fill="none" />
      <path d="M5 18h4v4h3v-4h5v4h5v-4h5" stroke="#6fb3c9" fill="none" />
    </g>
  );
}
function Ring() {
  return (
    <g {...S}>
      <rect x="3" y="3" width="26" height="26" fill={paper} stroke={ink} />
      {[[14, 5], [20, 8], [23, 14], [20, 20], [14, 23], [8, 20], [5, 14], [8, 8]].map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="4" height="4" fill={i < 3 ? "#b84a2e" : "#336699"} stroke={ink} strokeWidth="0.5" />
      ))}
    </g>
  );
}
function Stream() {
  return (
    <g {...S}>
      <rect x="3" y="5" width="26" height="22" fill={paper} stroke={ink} />
      <path d="M5 11h3V8h3v3h3V8h3v3h3V8h3v3h3" stroke={ink} fill="none" />
      <path d="M5 17h5v-3h11v3h6" stroke="#336699" fill="none" />
      {["#d2463a", "#3fa34d", "#d2463a", "#3fa34d", "#d2463a"].map((c, i) => (
        <rect key={i} x={6 + i * 4} y="21" width="3" height="3" fill={c} />
      ))}
    </g>
  );
}
function Supply() {
  return (
    <g {...S}>
      <rect x="2" y="15" width="28" height="12" fill="#3f6b4c" stroke={ink} />
      <rect x="20" y="4" width="8" height="5" fill="#d6d4cd" stroke={ink} />
      <rect x="20" y="9" width="8" height="9" fill="#2a2a2a" stroke={ink} />
      <rect x="11" y="9" width="6" height="10" fill="#3a6ec8" stroke={ink} />
      <rect x="5" y="19" width="4" height="4" fill="#d2463a" />
      <path d="M21 21v2M24 21v2M27 21v2" stroke="#e8c46a" />
    </g>
  );
}
function Me() {
  return (
    <g {...S}>
      <rect x="4" y="4" width="24" height="24" fill="#8fb3d9" stroke={ink} />
      <rect x="11" y="9" width="10" height="11" fill="#9a6a49" />
      <path d="M10 8h12v5h-1v-2H11v2h-1z" fill="#17120e" />
      <path d="M6 28v-5h4v-2h12v2h4v5z" fill="#a9603c" />
    </g>
  );
}

export function AppIcon({ id, size = 32 }: { id: AppId; size?: number }) {
  const body =
    id === "projects" ? <Folder /> :
    id === "isp" ? <Isp /> :
    id === "photos" ? <Photos /> :
    id === "terminal" ? <Terminal /> :
    id === "resume" ? <Pdf /> :
    id === "control" ? <Control /> :
    id === "snake" ? <Snake /> :
    id === "readme" ? <Text /> :
    id === "about" ? <Me /> :
    id === "pack" ? <Pack /> :
    id === "canbus" ? <Can /> :
    id === "ring" ? <Ring /> :
    id === "stream" ? <Stream /> :
    id === "project:rps" ? <Supply /> : <Doc />;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      {body}
    </svg>
  );
}

/** Menu-bar mark: a 4×4 patch of RGGB Bayer mosaic. */
export function Mark() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden style={{ shapeRendering: "crispEdges" }}>
      <rect width="14" height="14" fill="#141414" />
      {Array.from({ length: 16 }, (_, i) => {
        const x = i % 4, y = i >> 2;
        return <rect key={i} x={1 + x * 3} y={1 + y * 3} width="3" height="3" fill={y % 2 ? (x % 2 ? "#3a6ec8" : "#3fa34d") : x % 2 ? "#3fa34d" : "#d2463a"} />;
      })}
    </svg>
  );
}

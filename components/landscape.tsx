// Deterministic placeholder landscape, drawn in the current theme's colors.
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);

export function Landscape({ seed, ratio }: { seed: string; ratio: number }) {
  const W = 300;
  const H = Math.round(W / ratio);
  const r = rng(hash(seed));
  const layers = [0.08, 0.14, 0.24, 0.42];
  const sun = { x: 40 + r() * (W - 80), y: H * (0.16 + r() * 0.14), r: 5 + r() * 4 };

  const ridge = (k: number) => {
    const base = H * (0.42 + k * 0.13);
    const amp = H * (0.16 - k * 0.025);
    let y = base - r() * amp;
    let d = `M0 ${H} L0 ${y.toFixed(1)}`;
    const steps = 18 + k * 4;
    for (let i = 1; i <= steps; i++) {
      y = Math.min(Math.max(y + (r() - 0.5) * amp * 0.9, base - amp), base + amp * 0.4);
      d += ` L${((W / steps) * i).toFixed(1)} ${y.toFixed(1)}`;
    }
    return d + ` L${W} ${H} Z`;
  };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden>
      <rect width={W} height={H} fill="var(--surface)" />
      <circle cx={sun.x} cy={sun.y} r={sun.r} fill="var(--accent)" />
      {layers.map((op, k) => (
        <path key={k} d={ridge(k)} fill="var(--text)" fillOpacity={op} />
      ))}
    </svg>
  );
}

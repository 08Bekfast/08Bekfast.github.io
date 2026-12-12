"use client";

import { useEffect, useState } from "react";

const fmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function Clock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const parts = now ? fmt.formatToParts(now) : null;
  const hh = parts?.find((p) => p.type === "hour")?.value ?? "--";
  const mm = parts?.find((p) => p.type === "minute")?.value ?? "--";
  const tick = now ? now.getSeconds() % 2 === 0 : true;

  return (
    <time className="meta tabular-nums text-muted" aria-label={`Bengaluru time ${hh}:${mm} IST`} suppressHydrationWarning>
      BLR {hh}
      <span className="transition-opacity duration-300" style={{ opacity: tick ? 1 : 0.3 }}>
        :
      </span>
      {mm} IST
    </time>
  );
}

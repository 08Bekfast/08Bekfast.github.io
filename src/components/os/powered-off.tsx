"use client";

import { useEffect } from "react";
import { foley } from "@/lib/sound";
import { useLatest } from "@/lib/store";

/** Special › Shut Down: the picture collapses to a dot, then a restart prompt. */
export function PoweredOff({ onRestart }: { onRestart: () => void }) {
  const go = useLatest(onRestart);
  useEffect(() => {
    foley("off");
    const root = document.getElementById("desk-root");
    root?.classList.add("crt-off");
    const key = () => go.current();
    window.addEventListener("keydown", key);
    return () => {
      root?.classList.remove("crt-off");
      window.removeEventListener("keydown", key);
    };
  }, [go]);
  return (
    <>
      <div className="fixed inset-0 -z-10 bg-black" />
      <button onClick={onRestart} className="powered-off fixed inset-0 z-[9997] flex flex-col items-center justify-center gap-4 text-[#e6e5e0] focus-visible:outline-none">
        <span className="text-[17px] font-semibold">It is now safe to close this tab.</span>
        <span className="border border-[#e6e5e0] px-3 py-1 text-[13px] font-semibold">Restart</span>
      </button>
    </>
  );
}

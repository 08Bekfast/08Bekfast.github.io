"use client";

import { useState } from "react";
import { site } from "@/lib/site";

export function ResumeActions() {
  const [copied, setCopied] = useState(false);
  return (
    <>
      <a className="btn btn-default" href={site.resume} download>
        Download PDF
      </a>
      {site.email && <button
        className="btn"
        onClick={() =>
          navigator.clipboard?.writeText(site.email).then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1600);
          })
        }
      >
        <span className="inline-block min-w-[70px] text-center">{copied ? "Copied" : "Copy Email"}</span>
      </button>}
    </>
  );
}

export function ResumeApp() {
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-line-soft bg-chrome px-2.5 py-1.5">
        <ResumeActions />
        <span className="ml-auto font-mono text-[11px] text-ink-2">{site.email}</span>
      </div>
      {/* Replace public/resume.pdf with your own file. */}
      <object data={`${site.resume}#view=FitH`} type="application/pdf" aria-label="Resume PDF" className="min-h-0 w-full flex-1 bg-[#525252]">
        <div className="flex h-full items-center justify-center p-6 text-center text-[12px]">
          <a className="underline" href={site.resume}>
            Open resume.pdf
          </a>
        </div>
      </object>
    </div>
  );
}

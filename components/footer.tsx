import { site } from "@/lib/site";

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="meta mx-auto flex max-w-[1280px] flex-col gap-2 border-x border-line px-4 pb-28 pt-6 text-muted sm:flex-row sm:items-center sm:justify-between md:px-8">
        <span>© {new Date().getFullYear()} {site.name}</span>
        <span>Set in Plus Jakarta Sans &amp; IBM Plex Mono</span>
        <span>{site.coords}</span>
      </div>
    </footer>
  );
}

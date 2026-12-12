import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import { Dock } from "@/components/dock";
import { Footer } from "@/components/footer";
import { Providers } from "@/components/providers";
import { TopBar } from "@/components/top-bar";
import { site } from "@/lib/site";
import "./globals.css";


export const metadata: Metadata = {
  title: { default: `${site.name} — Embedded & Silicon`, template: `%s — ${site.name}` },
  description: "Embedded systems and PCB design by an ECE student at RVCE, Bengaluru.",
};

export const viewport: Viewport = {
  themeColor: [{ color: "#F5F4EF" }],
};

// Runs before paint so the saved theme never flashes.
const themeScript = `(function(){try{var t=localStorage.getItem('theme');if(['paper','dark','lcd'].indexOf(t)<0)t='paper';document.documentElement.dataset.theme=t}catch(e){}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="paper" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh bg-bg text-fg">
        <Providers>
          <TopBar />
          <main className="mx-auto min-h-[calc(100dvh-3.5rem)] max-w-[1280px] border-x border-line">{children}</main>
          <Footer />
          <Dock />
        </Providers>
      </body>
    </html>
  );
}

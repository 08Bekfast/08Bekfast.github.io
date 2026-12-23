import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { site } from "@/lib/site";
import "./globals.css";

const jakarta = localFont({
  src: "../fonts/plus-jakarta-sans-latin-wght-normal.woff2",
  variable: "--font-jakarta",
  weight: "200 800",
  display: "swap",
  adjustFontFallback: "Arial",
});
const plex = localFont({
  src: [
    { path: "../fonts/ibm-plex-mono-latin-400-normal.woff2", weight: "400" },
    { path: "../fonts/ibm-plex-mono-latin-500-normal.woff2", weight: "500" },
  ],
  variable: "--font-plex",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

export const metadata: Metadata = {
  title: `${site.name} — ECE · Embedded & RTL`,
  description: site.role,
  metadataBase: new URL("https://08bekfast.github.io"),
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    title: site.name,
    description: "I design boards and write the firmware and RTL that run on them.",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Someone at a desk in front of a beige computer, lit by a lamp" }],
  },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

// Apply the saved theme before first paint.
const boot = `try{var p=JSON.parse(localStorage.getItem('macos.prefs.v2')||'{}');var t=p.theme;if(['platinum','dark','paper'].indexOf(t)>-1)document.documentElement.dataset.theme=t;document.documentElement.classList.toggle('crt',p.crt!==false)}catch(e){}try{if(!localStorage.getItem('macos.intro')&&!location.hash&&innerWidth>767&&!matchMedia('(prefers-reduced-motion: reduce)').matches){var r=document.documentElement;r.setAttribute('data-intro','');setTimeout(function(){r.removeAttribute('data-intro')},6000)}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="platinum" suppressHydrationWarning className={`crt ${jakarta.variable} ${plex.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import "./globals.css";
import { profile } from "@/content/profile";
import { meta, SITE } from "@/lib/site";

const imbue = localFont({ src: "./fonts/imbue.woff2", variable: "--font-imbue", weight: "100 900", display: "swap", preload: true, adjustFontFallback: false });
const hanken = localFont({ src: "./fonts/hanken.woff2", variable: "--font-hanken", weight: "100 900", display: "swap", preload: true });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  ...meta("/", SITE.title, SITE.description),
  title: { default: SITE.title, template: `%s | ${profile.name}` },
  applicationName: SITE.name,
  authors: [{ name: profile.name, url: profile.github }],
};
export const viewport: Viewport = { themeColor: "#000000", colorScheme: "dark light" };

// Decides before the first paint whether this visitor flies or reads, so that nothing jumps later.
const MODE = `(function(){try{var s=localStorage.getItem("nly-mode"),r=matchMedia("(prefers-reduced-motion: reduce)").matches,g=!!document.createElement("canvas").getContext("webgl2");document.documentElement.dataset.gl=g?"yes":"no";document.documentElement.dataset.mode=g&&(s?s==="fly":!r)?"fly":"still"}catch(e){document.documentElement.dataset.mode="still"}})()`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={`${imbue.variable} ${hanken.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: MODE }} /></head>
      <body>
        <a className="skip" href="#main">Skip to the content</a>
        {children}
      </body>
    </html>
  );
}

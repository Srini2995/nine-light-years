import type { Metadata } from "next";
import { profile } from "@/content/profile";

const host = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
export const SITE = {
  url: host.replace(/\/$/, ""),
  name: "Nine Light Years",
  title: `Nine Light Years. ${profile.name}, senior frontend engineer`,
  description: "Light is slow. From Sirius, Bengaluru is still in 2018 and I'm in my first job. Fly home from a black hole through nine years of my work as a frontend engineer.",
};

/** Title, description, address and share picture for a page, in one place so that none can be forgotten. */
export function meta(path: string, title: string, description: string): Metadata {
  return {
    title, description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: SITE.name, type: "website", locale: "en_IN", images: [{ url: "/social.jpg", width: 1200, height: 630, alt: "A black hole with a glowing disc, and the words Nine Light Years" }] },
    twitter: { card: "summary_large_image", title, description, images: ["/social.jpg"] },
  };
}

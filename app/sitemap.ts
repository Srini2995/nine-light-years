import type { MetadataRoute } from "next";
import { builds, jobs } from "@/content/profile";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", "/work", "/about", "/atlas", "/lab", "/notes", ...[...jobs, ...builds].map((x) => `/work/${x.slug}`)];
  return paths.map((p) => ({ url: `${SITE.url}${p === "/" ? "" : p}`, lastModified: new Date(), priority: p === "/" ? 1 : p === "/work" || p === "/about" ? 0.9 : 0.7 }));
}

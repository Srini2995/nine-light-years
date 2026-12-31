import { builds, jobs, profile, skills } from "@/content/profile";
import { SITE } from "@/lib/site";
import { monthYear } from "@/lib/time";

export const dynamic = "force-static";

export function GET() {
  const text = [
    `# ${profile.name}, ${profile.role}`, "", `> ${profile.summary}`, "", `Based in ${profile.city}. Email: ${profile.email}. LinkedIn: ${profile.linkedin}. GitHub: ${profile.github}.`, "",
    "## Jobs", ...[...jobs].reverse().map((j) => `- [${j.project}](${SITE.url}/work/${j.slug}): ${j.title} at ${j.employer}${j.client ? ` for ${j.client}` : ""}, ${monthYear(j.from)} to ${monthYear(j.to)}. ${j.line}`), "",
    "## Projects", ...builds.map((b) => `- [${b.name}](${SITE.url}/work/${b.slug}): ${b.line}`), "",
    "## Skills", ...skills.map((s) => `- ${s.group}: ${s.items.join(", ")}`), "",
    "## Pages", `- [Atlas](${SITE.url}/atlas): the astronomy, with sources, and what is invented`, `- [Lab](${SITE.url}/lab): a black hole and a wormhole to play with`, `- [How it's made](${SITE.url}/notes): the techniques, with code`, "",
  ].join("\n");
  return new Response(text, { headers: { "content-type": "text/plain; charset=utf-8" } });
}

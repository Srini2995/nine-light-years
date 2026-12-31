import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Foot } from "@/components/Foot";
import { JsonLd } from "@/components/JsonLd";
import { Pairing, When } from "@/components/Pairing";
import { Field } from "@/components/Plate";
import { Top } from "@/components/Top";
import { builds, jobs, profile } from "@/content/profile";
import { meta, SITE } from "@/lib/site";
import { monthYear } from "@/lib/time";

const built = Date.now();
type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => [...jobs, ...builds].map(({ slug }) => ({ slug }));

const ORDER = [...[...jobs].reverse(), ...builds].map((x) => ({ slug: x.slug, name: "project" in x ? x.client ?? x.employer : x.name }));
const CAPTION = {
  sirius: "Sirius, the darkest dot, because on a negative the brightest star is the blackest",
  luhman: "Luhman 16 is here, but too dim to show at this brightness",
  barnard: "Barnard's Star, dim and close",
  centauri: "Alpha Centauri. The bright one beside it is Hadar, about 90 times further away",
  oort: "Nothing to see. The Oort Cloud is all around us, and nobody has ever photographed it",
} as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const j = jobs.find((x) => x.slug === slug), b = builds.find((x) => x.slug === slug);
  if (j) return meta(`/work/${slug}`, `${j.project}, ${j.client && j.employer === "Nous Infosystems" ? j.client : j.employer}`, j.line);
  if (b) return meta(`/work/${slug}`, b.name, b.line);
  return {};
}

function Neighbours({ slug }: { slug: string }) {
  const i = ORDER.findIndex((x) => x.slug === slug), prev = ORDER[i - 1], next = ORDER[i + 1];
  return (
    <nav className="cols" aria-label="Other work" style={{ gridTemplateColumns: "1fr 1fr" }}>
      <div>{prev && <a className="back" href={`/work/${prev.slug}`}>Previous: {prev.name}</a>}</div>
      <div style={{ textAlign: "right" }}>{next && <a className="back" href={`/work/${next.slug}`}>Next: {next.name}</a>}</div>
    </nav>
  );
}

export default async function Project({ params }: Props) {
  const { slug } = await params;
  const j = jobs.find((x) => x.slug === slug), b = builds.find((x) => x.slug === slug);
  if (!j && !b) notFound();
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Work", item: `${SITE.url}/work` }, { "@type": "ListItem", position: 2, name: j?.project ?? b!.name, item: `${SITE.url}/work/${slug}` }] };

  if (j) {
    const who = j.client && j.employer === "Nous Infosystems" ? j.client : j.employer;
    return (
      <div className="plate">
        <JsonLd data={crumbs} />
        <Top here="/work" />
        <main id="main">
          <div className="plate-head">
            <h1>{j.project}</h1>
            <p className="lede">{j.line}</p>
          </div>
          <Field name={j.star} label={CAPTION[j.star]} circle={j.star !== "oort"} tall />
          <section className="cols">
            <dl className="facts">
              <div><dt>Company</dt><dd>{j.employer}</dd></div>
              {j.client && <div><dt>Client</dt><dd>{j.client}</dd></div>}
              <div><dt>Role</dt><dd>{j.title}</dd></div>
              <div><dt>Dates</dt><dd>{monthYear(j.from)} to {monthYear(j.to)}</dd></div>
              <div><dt>Industry</dt><dd>{j.field}</dd></div>
            </dl>
            <div className="prose">
              <h2>What I did</h2>
              <ul>{j.points.map((p) => <li key={p}>{p}</li>)}</ul>
              {j.demo && <p><a className="btn" href={j.demo.href}>{j.demo.label}</a></p>}
              {j.demo && <p>That opens a small working version on my other portfolio, with invented data.</p>}
              {j.notes.map((n) => <div key={n.title} className="prose"><h2>{n.title}</h2><p>{n.text}</p></div>)}
              <h2>Why {j.starName}</h2>
              <p>{j.link}</p>
              <p>Seen from there tonight, it is <b><When lightYears={j.lightYears} built={built} /></b> in Bengaluru, and I am at {who}.</p>
              <p className="pencil"><Pairing lightYears={j.lightYears} from={j.from} to={j.to} star={j.starName.replace("The ", "the ")} employer={who} built={built} /></p>
            </div>
          </section>
          <Neighbours slug={slug} />
        </main>
        <Foot />
      </div>
    );
  }
  return (
    <div className="plate">
      <JsonLd data={{ ...crumbs }} />
      <Top here="/work" />
      <main id="main">
        <div className="plate-head">
          <h1>{b!.name}</h1>
          <p className="lede">{b!.line}</p>
        </div>
        <Field name={slug === "nine-light-years" ? "cygnus" : slug === "kumbara" ? "geminga" : "orion"} label={slug === "nine-light-years" ? "Cygnus X-1 is here. The black hole can't be seen, and its companion star just about can" : undefined} circle={slug === "nine-light-years"} tall />
        <section className="cols">
          <dl className="facts">
            <div><dt>What it is</dt><dd>{b!.kind}</dd></div>
            <div><dt>Made with</dt><dd>{b!.made}</dd></div>
            <div><dt>Made by</dt><dd>{profile.name}</dd></div>
          </dl>
          <div className="prose">
            {b!.text.map((t) => <p key={t}>{t}</p>)}
            <p className="row">
              {b!.live && <a className="btn" href={b!.live}>Open it</a>}
              {b!.code && <a className="btn" href={b!.code}>Read the code</a>}
              {slug === "nine-light-years" && <a className="btn" href="/notes">How it&apos;s made</a>}
            </p>
          </div>
        </section>
        <Neighbours slug={slug} />
      </main>
      <Foot />
    </div>
  );
}

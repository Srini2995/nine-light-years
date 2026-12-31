import { Foot } from "@/components/Foot";
import { When } from "@/components/Pairing";
import { Field } from "@/components/Plate";
import { Top } from "@/components/Top";
import { builds, jobs, smaller } from "@/content/profile";
import { meta } from "@/lib/site";
import { monthYear } from "@/lib/time";

const built = Date.now();
export const metadata = meta("/work", "Work", "Five jobs in nine years, each paired with the star whose light left while I was in it. Plus three things I've launched myself.");

export default function Work() {
  return (
    <div className="plate">
      <Top here="/work" />
      <main id="main">
        <div className="plate-head">
          <h1>Nine years of work</h1>
          <p className="lede">Each job is paired with a real star, at just the right distance: the light reaching us from it tonight set out while I was there. The date is what you would see on Earth, looking back from that star.</p>
        </div>
        <div className="jobs">
          {[...jobs].reverse().map((j) => (
            <article className="job" key={j.slug}>
              <div className="job-side">
                <p><b>{j.starName}</b></p>
                <p>{j.star === "oort" ? "About one light year" : `${j.lightYears.toFixed(2)} light years`}</p>
                <p><When lightYears={j.lightYears} built={built} /></p>
              </div>
              <div>
                <h2><a href={`/work/${j.slug}`}>{j.project}</a></h2>
                <p>{j.line}</p>
              </div>
              <div className="job-side">
                <p>{j.employer}{j.client ? `, for ${j.client}` : ""}</p>
                <p>{j.title}</p>
                <p>{monthYear(j.from)} to {monthYear(j.to)}</p>
              </div>
            </article>
          ))}
        </div>
        <Field name="orion" circle={false} tall />
        <div className="plate-head">
          <h2 style={{ fontSize: "clamp(3rem, 7vw, 6.5rem)" }}>Things I launched myself</h2>
        </div>
        <div className="jobs">
          {builds.map((b) => (
            <article className="job" key={b.slug}>
              <div className="job-side"><p>{b.kind}</p></div>
              <div>
                <h2><a href={`/work/${b.slug}`}>{b.name}</a></h2>
                <p>{b.line}</p>
              </div>
              <div className="job-side"><p>{b.made}</p></div>
            </article>
          ))}
        </div>
        <section className="cols">
          <h2>Smaller ones</h2>
          <dl className="facts">{smaller.map((s) => <div key={s.name}><dd>{s.name}</dd><dt>{s.what}</dt></div>)}</dl>
        </section>
      </main>
      <Foot />
    </div>
  );
}

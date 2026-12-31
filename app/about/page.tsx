import { Foot } from "@/components/Foot";
import { Field } from "@/components/Plate";
import { Top } from "@/components/Top";
import { awards, education, jobs, profile, skills } from "@/content/profile";
import { meta } from "@/lib/site";
import { monthYear } from "@/lib/time";

export const metadata = meta("/about", "About", `${profile.name} is a senior frontend engineer in Bengaluru with nine years of experience in React, Next.js and TypeScript.`);

export default function About() {
  return (
    <div className="plate">
      <Top here="/about" />
      <main id="main">
        <div className="plate-head">
          <h1>I&apos;m Srini</h1>
          <p className="lede">{profile.summary}</p>
          <p className="lede">I live in Bengaluru, and I&apos;ve worked on insurance, consumer rewards, logistics, and software that reads other software.</p>
          <p className="row"><a className="btn" href={`mailto:${profile.email}`}>Email me</a><a className="btn" href={profile.resume}>Read my resume</a></p>
        </div>
        <Field name="orion" label="Orion, as it looks from Bengaluru. This is the nebula, where stars are being born" circle down={0.201} tall />
        <section className="cols">
          <h2>Jobs</h2>
          <ol className="awards">
            {[...jobs].reverse().map((j) => <li key={j.slug}><span>{monthYear(j.from)} to {monthYear(j.to)}</span><span><b><a href={`/work/${j.slug}`}>{j.project}</a></b>{j.title} at {j.employer}{j.client ? `, for ${j.client}` : ""}</span></li>)}
          </ol>
        </section>
        <section className="cols">
          <h2>Recognition</h2>
          <ul className="awards">{awards.map((a) => <li key={a.title}><span>{a.when}</span><span><b>{a.title}</b>{a.by}. {a.story}</span></li>)}</ul>
        </section>
        <section className="cols">
          <h2>What I work with</h2>
          <dl className="facts" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(15rem, 1fr))" }}>{skills.map((s) => <div key={s.group}><dd>{s.group}</dd><dt>{s.items.join(", ")}</dt></div>)}</dl>
        </section>
        <section className="cols">
          <h2>Education</h2>
          <div className="prose"><p>{education.degree}, {education.school}, {education.years}.</p></div>
        </section>
      </main>
      <Foot />
    </div>
  );
}

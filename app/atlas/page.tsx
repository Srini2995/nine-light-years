/* eslint-disable @next/next/no-img-element -- stills are already sized and compressed */
import { Foot } from "@/components/Foot";
import { Top } from "@/components/Top";
import { atlas } from "@/content/atlas";
import { meta } from "@/lib/site";

export const metadata = meta("/atlas", "Atlas", "Every object on the trip: what it is, how far away it is, which parts of the picture are real, and which parts are invented.");

export default function Atlas() {
  return (
    <div className="plate">
      <Top here="/atlas" />
      <main id="main">
        <div className="plate-head">
          <h1>What&apos;s real</h1>
          <p className="lede">Space pictures are often half invention, and rarely say which half. Here is every object on the trip, with what is true in the picture, what I made up, and where the facts come from.</p>
        </div>
        {atlas.map((e, i) => (
          <article className="entry" key={e.id} id={e.id}>
            <div className="entry-pic"><img src={`/stills/${e.id}.webp`} alt="" width={1600} height={900} loading={i < 2 ? "eager" : "lazy"} style={{ objectPosition: ["hole", "worm", "orion", "earth"].includes(e.id) ? "64% 50%" : "74% 50%" }} /></div>
            <div className="entry-text">
              <h2>{e.name}</h2>
              <p><b>{e.kind}.</b> {e.distance}.</p>
              <p>{e.text}</p>
              <dl className="entry-facts">{e.facts.map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
              <p><b>Real:</b> {e.real}</p>
              <p className="pencil"><b>Invented:</b> {e.invented}</p>
              <p className="src">{e.sources.map((s) => <a key={s.href} href={s.href} rel="noopener">{s.label}</a>)}<a href={`/#${e.id}`}>Fly there</a></p>
            </div>
          </article>
        ))}
      </main>
      <Foot />
    </div>
  );
}

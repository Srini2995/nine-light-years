import { Journey } from "@/components/Journey";
import { JsonLd } from "@/components/JsonLd";
import { Beat, Leg } from "@/components/Leg";
import { Pairing, When } from "@/components/Pairing";
import { Explode, Race } from "@/components/Toys";
import { awards, builds, jobs, profile, skills } from "@/content/profile";
import { lookBack } from "@/lib/time";
import { saturnLightMinutes } from "@/lib/planets";
import { SITE } from "@/lib/site";
import figures from "@/public/data/figures.json";

const built = Date.now();
const ORION = (figures as unknown as Record<string, [number, number][][]>).Ori!.flatMap((line) => line.slice(1).map((b, i) => [...line[i]!, ...b].join(",")));
const HEADS = {
  sirius: "My first job, and the brightest star in the night sky",
  luhman: "Two small stars that travel as a pair",
  barnard: "The fastest star in our sky",
  centauri: "Our nearest neighbours",
  oort: "Where comets come from",
} as const;
const ALTS = {
  sirius: "A blazing white star with a tiny companion, and the Milky Way behind it", luhman: "Two dull red brown dwarfs with bands of glowing cloud", barnard: "A deep orange star with dark spots. The constellation Orion is visible to its left",
  centauri: "Two suns side by side, one larger than the other", oort: "A dark two-lobed comet drifting in front of the stars",
} as const;

function Seen({ place, out, children }: { place: string; out: string; children?: React.ReactNode }) {
  return <p className="seen">That&apos;s the Bengaluru you would see from <b>{place}</b>, {out} out. {children}</p>;
}

export default function Home() {
  const before = 1537 - lookBack(548, built).year;
  return (
    <Journey>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "ProfilePage", url: SITE.url, mainEntity: { "@type": "Person", name: profile.name, alternateName: profile.short, jobTitle: profile.role, description: profile.summary, url: SITE.url, email: `mailto:${profile.email}`, address: { "@type": "PostalAddress", addressLocality: "Bengaluru", addressCountry: "IN" }, sameAs: [profile.linkedin, profile.github, profile.demos], knowsAbout: ["React", "Next.js", "TypeScript", "WebGL", "Web performance", "Accessibility"] } }} />

      <Leg id="hole" hero length={430} alt="A black hole. Its glowing disc is bent into a ring, and a blue star shines behind it">
        <Beat from={0} to={0.21} first>
          <h1 aria-label="Nine light years">
            {["Nine", "light", "years"].map((w) => <span className="w" key={w} aria-hidden="true">{[...w].map((c, i) => <span className="l" key={i}>{c}</span>)}</span>)}
          </h1>
          <div className="hero-text">
            <p>I&apos;m {profile.short}, a senior frontend engineer from Bengaluru. I&apos;ve built for the web for nine years, and in that time light has travelled nine light years.</p>
            <p>So there are stars where my first day at work is only just arriving. Scroll, and come home through all of it.</p>
            <p className="row"><a className="btn" href="/work">Skip to my work</a><a href="#earth">Contact me</a></p>
          </div>
        </Beat>
        <Beat from={0.24} to={0.41}>
          <h2>You&apos;re 7,240 light years out</h2>
          <p>This is Cygnus X-1, the first black hole anyone identified. Its gravity bends light so far that you can see the back of the glowing disc, lifted over the top.</p>
        </Beat>
        <Beat from={0.47} to={0.605} at="mid">
          <h2>Past the edge, nothing comes back</h2>
          <p>Not even light. The thin bright ring around you is light that circled the hole and only just got away.</p>
        </Beat>
        <Beat from={0.79} to={0.95} at="low">
          <h2>Look behind you</h2>
          <p>This close, the whole universe shrinks to a circle above your head. Then it closes.</p>
        </Beat>
      </Leg>

      <Leg id="worm" length={230} alt="A wormhole: a round window among the stars, with a bright nebula inside it">
        <Beat from={0.10} to={0.50}>
          <h2>Luckily, there&apos;s a shortcut</h2>
          <p>Einstein&apos;s equations allow wormholes. Nobody has ever found one. It&apos;s the only thing on this trip that may not exist.</p>
          <p>What you see inside is the sky at the other end.</p>
        </Beat>
      </Leg>

      <Leg id="orion" length={220} alt="The Orion Nebula: glowing red and gold clouds around four bright young stars">
        <Beat from={0.12} to={0.74}>
          <span className="when"><When lightYears={1344} built={built} /></span>
          <Seen place="the Orion Nebula" out="1,344 light years">New stars are made here, from gas and dust. This is what I make things from.</Seen>
          <h2 className="sr">What I work with</h2>
          <dl className="tools">
            {skills.map((s) => <div key={s.group}><dt>{s.group}</dt><dd>{s.items.join(", ")}</dd></div>)}
          </dl>
        </Beat>
      </Leg>

      <Leg id="geminga" alt="A pulsar: a small bright star with loops of blue magnetic field and two beams of light">
        <Beat from={0.30} to={0.74}>
          <span className="when"><When lightYears={815} built={built} /></span>
          <Seen place="Geminga" out="815 light years" />
          <h2>This star turns once every 237 milliseconds</h2>
          <p>Google&apos;s mark for a page that feels quick is 200 milliseconds from tap to response. So a good page answers before a dead star the width of a city can turn around once.</p>
          <Race />
          <p className="small">It&apos;s shown 16 times slower than it really turns, because flashing that fast isn&apos;t safe to watch.</p>
        </Beat>
      </Leg>

      <Leg id="betelgeuse" length={210} alt="Betelgeuse, a huge orange star with a boiling surface">
        <Beat from={0.28} to={0.74}>
          <span className="when"><When lightYears={548} built={built} /></span>
          <Seen place="Betelgeuse" out="about 548 light years">The city won&apos;t be founded for another {before} years.</Seen>
          <h2>It could explode any time in the next 100,000 years</h2>
          <p className="row"><Explode /></p>
          <p>It may already have, and the light isn&apos;t here yet. In the meantime, these are things I&apos;ve launched myself.</p>
          <ul className="list">
            {builds.map((b) => <li key={b.slug}><a href={`/work/${b.slug}`}>{b.name}</a><span>{b.line}</span></li>)}
          </ul>
        </Beat>
      </Leg>

      {jobs.map((j) => (
        <Leg key={j.slug} id={j.star} alt={ALTS[j.star]}>
          <Beat from={0.28} to={0.74}>
            <span className="when"><When lightYears={j.lightYears} built={built} /></span>
            <Seen place={j.star === "oort" ? "the Oort Cloud" : j.starName} out={j.star === "oort" ? "about one light year" : `${j.lightYears.toFixed(2)} light years`}>
              I&apos;m at {j.employer}{j.client ? `, working for ${j.client}` : ""}.
            </Seen>
            <h2>{HEADS[j.star]}</h2>
            {j.star === "luhman" && <p>Nobody noticed them until 2013. My next two jobs were a pair as well: the same P&amp;G website, first from one company and then from another.</p>}
            {j.star === "oort" && <p>In 1950 Jan Oort traced comets back along their paths, and found they all began out here. Data lineage is that same job, for numbers.</p>}
            <p>{j.line}</p>
            <p className="row"><a className="btn" href={`/work/${j.slug}`}>What I did at {j.client && j.employer === "Nous Infosystems" ? j.client : j.employer}</a></p>
            <p className="small"><Pairing lightYears={j.lightYears} from={j.from} to={j.to} star={j.starName.replace("The ", "the ")} employer={j.client && j.employer === "Nous Infosystems" ? j.client : j.employer} built={built} /></p>
          </Beat>
        </Leg>
      ))}

      <Leg id="voyager" alt="The Voyager 1 spacecraft, with its white dish and golden record">
        <Beat from={0.30} to={0.74}>
          <span className="when">Yesterday</span>
          <Seen place="Voyager 1" out="one light day">It got this far on 18 November 2026. Nothing we&apos;ve made has gone further.</Seen>
          <h2>It carries a golden record. Mine is shorter.</h2>
          <ul className="list">
            {awards.slice(0, 3).map((a) => <li key={a.title}><b>{a.title}</b><span>{a.by}, {a.when}</span></li>)}
          </ul>
        </Beat>
      </Leg>

      <Leg id="saturn" alt="Saturn and its rings, lit from the left">
        <Beat from={0.30} to={0.74}>
          <span className="when"><When lightYears={saturnLightMinutes(built) / 525960} built={built} /></span>
          <Seen place="Saturn" out="a little over a light hour">Nearly home.</Seen>
          <h2>Billions of pieces of ice, all going the same way</h2>
          <p>That&apos;s what a good team feels like. At Bosch I mentored new developers, reviewed code, wrote the documentation and ran knowledge-sharing sessions, so that a large product could keep moving.</p>
          <p className="row"><a className="btn" href="/about">More about me</a></p>
        </Beat>
      </Leg>

      <Leg id="earth" length={300} alt="Earth at night from above India. Bengaluru glows near the horizon, and Orion stands over it">
        <div className="named" data-from={0.70} data-to={2}>
          <svg aria-hidden="true">{ORION.map((l) => <line key={l} data-line={l} />)}</svg>
          <span data-ra="83.822" data-dec="-5.391" hidden>Orion Nebula</span>
          <span data-ra="88.793" data-dec="7.407" hidden>Betelgeuse</span>
          <span data-ra="101.287" data-dec="-16.716" hidden>Sirius</span>
          <span data-ra="98.476" data-dec="17.77" hidden>Geminga</span>
        </div>
        <Beat from={0.66} to={2}>
          <span className="when">Right now</span>
          <h2>You&apos;re in Bengaluru. Tell me what you&apos;re building.</h2>
          <p>Orion only looks like Orion from here. From anywhere else, its stars slide out of place. On a winter evening you can stand on a roof and see most of this trip in one patch of sky.</p>
          <p className="row"><a className="btn" href={`mailto:${profile.email}`}>{profile.email}</a></p>
          <p className="row"><a href={profile.linkedin} rel="me noopener">LinkedIn</a><a href={profile.github} rel="me noopener">GitHub</a><a href={profile.resume}>Resume</a><a href="/work">My work</a></p>
        </Beat>
      </Leg>
    </Journey>
  );
}

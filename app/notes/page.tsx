import { Foot } from "@/components/Foot";
import { Field } from "@/components/Plate";
import { Top } from "@/components/Top";
import { meta } from "@/lib/site";

export const metadata = meta("/notes", "How it's made", "How this site bends light, places real stars, and stays readable without any of it. With short pieces of code to type out yourself.");

function Code({ children }: { children: string }) {
  return <pre tabIndex={0}><code>{children.trim()}</code></pre>;
}

export default function Notes() {
  return (
    <div className="plate">
      <Top here="/notes" />
      <main id="main">
        <div className="plate-head">
          <h1>How it&apos;s made</h1>
          <p className="lede">Next.js for the pages, three.js to talk to the graphics card, and shaders written for this site. Each part below ends with something small to type, because typing it is how it sticks.</p>
        </div>
        <Field name="cygnus" label="Cygnus X-1, where the trip begins" tall />

        <section className="cols" id="light">
          <h2>Bending light</h2>
          <div className="prose">
            <p>Normally a graphics card draws triangles. There are none here. For every pixel, on every frame, the site follows a ray of light backwards from your eye into the scene, in up to 190 small steps, and lets gravity turn it a little at each one.</p>
            <p>For a black hole that doesn&apos;t spin, all of Einstein&apos;s curved space boils down to one extra pull on an ordinary straight line. That is the whole secret of the picture.</p>
            <Code>{`
// position and velocity of one ray. The horizon is at distance 1.
vec3 h  = cross(x, v);
float h2 = dot(h, h);

for (int i = 0; i < 190; i++) {
  float r = length(x);
  if (r < 1.0) return vec3(0.0);        // fell in: black
  vec3 pull = -1.5 * h2 * x / pow(r, 5.0);
  v += pull * step;
  x += v * step;
}
// got away: draw that bit of sky
return starsInDirection(normalize(v));
`}</Code>
            <div className="type"><strong>Type it</strong><p>Open a new shader on shadertoy.com and type this loop in by hand. Change 1.5 to 0 and the hole stops bending anything. Change it to 3 and see how much further away the ring appears.</p></div>
          </div>
        </section>

        <section className="cols" id="wormhole">
          <h2>Seeing through the wormhole</h2>
          <div className="prose">
            <p>A wormhole has two skies. A ray that misses the mouth ends up in ours. A ray that goes in comes out under the other one. So each ray only needs two numbers: how far along the tunnel it is, and how far round.</p>
            <p>The sky inside isn&apos;t a photo. Before you arrive, the site renders the whole nebula from the far mouth, in every direction, into six square pictures. That is why the two scenes meet without a cut when you go through.</p>
            <Code>{`
// l is how far along the tunnel the ray is.
// Below zero, it has come out on the far side.
float turn = b * b * slope / (r * r * r);
pl += turn * step;
l  += pl * step;
angle += b / (r * r) * step;

return l > 0.0 ? ourSky(direction) : theirSky(direction);
`}</Code>
            <div className="type"><strong>Type it</strong><p>In the <a href="/lab">lab</a>, drag &ldquo;length of the tunnel&rdquo; up while watching the edge. Then write one sentence on why the same view repeats in rings.</p></div>
          </div>
        </section>

        <section className="cols" id="stars">
          <h2>Putting real stars in their places</h2>
          <div className="prose">
            <p>The background is 16,027 real stars, each with a position in space. When the camera is at Alpha Centauri, the site measures the distance from there to each one, and works out how bright it would look. Nearby stars slide past, and distant ones hardly move.</p>
            <p>That&apos;s why Orion only takes shape when you get home. It was never drawn as Orion. It just is, from here.</p>
            <Code>{`
// How bright is this star from here? Distances in parsecs.
float d    = length(starPosition - cameraPosition);
float mag  = absoluteMagnitude + 5.0 * (log10(d) - 1.0);
// A smaller magnitude means a brighter star.
float flux = pow(10.0, -0.4 * mag);
`}</Code>
            <div className="type"><strong>Type it</strong><p>In your browser&apos;s console, work out how bright the Sun looks from Alpha Centauri. Its absolute magnitude is 4.83 and the distance is 1.33 parsecs. You should get about 0.4, one of the brighter stars in that sky.</p></div>
          </div>
        </section>

        <section className="cols" id="time">
          <h2>Turning distance into a date</h2>
          <div className="prose">
            <p>Light covers one light year in one year. So a distance in light years is also a number of years ago. This is the entire idea of the site, in one line.</p>
            <Code>{`
const YEAR = 365.25 * 24 * 60 * 60 * 1000;
const seen = (lightYears) => new Date(Date.now() - lightYears * YEAR);

seen(8.7094).toDateString();  // what Sirius is seeing right now
`}</Code>
            <p>Because it uses today&apos;s date, the pairings between jobs and stars slowly run out. Each stop says when. After June 2027, the light arriving from Luhman 16 belongs to my next job.</p>
            <div className="type"><strong>Type it</strong><p>Run that in the console with your own age in place of 8.7094. Then look up which star is that far away. That&apos;s your birthday star.</p></div>
          </div>
        </section>

        <section className="cols" id="speed">
          <h2>Staying smooth on slow machines</h2>
          <div className="prose">
            <p>Tracing light is heavy, and I can&apos;t know what machine you have. So the site times its own frames. If they run late, it draws fewer pixels and takes fewer steps along each ray. It only climbs back up after a calm spell, so it doesn&apos;t flicker between two levels.</p>
            <Code>{`
// Running late: ease off now.
if (typicalFrame > 24 && level < worst) level++;
// Calm for a while: try harder.
else if (typicalFrame < 17.6 && ++calm > 14) level--;
`}</Code>
            <p>The graphics code is only downloaded after the page is already readable. Nothing is a video or a 3D model. There are three maps, of Earth and the Moon, and one file of star positions.</p>
            <div className="type"><strong>Type it</strong><p>Write a ten-line <code>requestAnimationFrame</code> loop that logs the time between frames. Then keep the browser busy with a slow <code>for</code> loop and watch the number jump.</p></div>
            <p>Phones have the hardest job: about three million tiny pixels, held close to your eye. So while you scroll, each scene is drawn smaller and enlarged. When you stop to read, the site draws the same view again with every pixel your screen has. It does that one strip at a time, so no single frame takes long, and then fades from each finished picture to the next.</p>
          </div>
        </section>

        <section className="cols" id="without">
          <h2>Working without any of it</h2>
          <div className="prose">
            <p>If you&apos;ve asked your device for less motion, or your browser can&apos;t do 3D, this is a normal page: pictures with words on them. You can also switch by hand, at the top of the trip. That choice is made before anything is drawn, so the page never jumps from one to the other.</p>
            <p>Every word is in the HTML. Search engines and screen readers get the full story, and pressing Tab flies you to whatever you land on.</p>
            <p>The pulsar really turns four times a second. It is shown 16 times slower, because light that flashes more than three times a second can cause seizures. Turn the sound on to hear its real speed.</p>
            <Code>{`
<html data-mode="fly">  <!-- set by a line of script in the head -->

[data-mode="fly"] .beat           { opacity: 0 }
[data-mode="fly"] .beat[data-on]  { opacity: 1 }
/* without data-mode, everything is simply visible */
`}</Code>
            <div className="type"><strong>Type it</strong><p>Build a tiny page with one animation, then add <code>@media (prefers-reduced-motion: reduce)</code> and make it still good without the movement, not just stopped.</p></div>
          </div>
        </section>
      </main>
      <Foot />
    </div>
  );
}

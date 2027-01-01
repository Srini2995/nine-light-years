# Nine Light Years

![A black hole with a glowing disc beside the words Nine Light Years](docs/cover.jpg)

**Live: [nine-light-years.vercel.app](https://nine-light-years.vercel.app)**

I'm [Srinivasa KG](https://github.com/Srini2995), a senior frontend engineer in Bengaluru. This is my portfolio, as a trip you fly by scrolling.

Light is slow. Seen from Sirius, 8.7 light years away, Earth is still in 2018, and I'm in my first job. Every job I've had matches a real star at just the right distance. You start at a black hole 7,240 light years out, and come home through all of them.

## What's inside

| Page | What it is |
| --- | --- |
| `/` | The trip: a black hole, a wormhole, the Orion Nebula, a pulsar, a star you can blow up, five jobs, Voyager 1, Saturn, the Moon, Bengaluru |
| `/work` | Every job and project, each with its own page |
| `/about` | Skills, recognition, education |
| `/atlas` | Every object on the trip: what is real in the picture, what is invented, and the sources |
| `/lab` | A black hole and a wormhole with the controls exposed |
| `/notes` | How it's made, with short pieces of code to type out |

## How it works

- **No triangles, videos or 3D models.** Each scene is a shader that follows light for every pixel. Around the black hole it bends by Einstein's equations.
- **16,027 real stars** in their real positions. Brightness is worked out from wherever the camera is, so Orion only looks like Orion once you're home.
- **It adjusts itself.** The site times its own frames, and has five quality levels on computers and six on phones.
- **Phones get every pixel.** While you scroll, scenes are drawn smaller and enlarged. When you stop, `engine/rest.ts` draws the same scene at the screen's full resolution, one strip per frame, so it costs no more.
- **Phones get their own pictures.** With motion off, every stop has a portrait picture drawn for a tall screen. Each comes in several sizes as AVIF, with WebP for older browsers, so a phone downloads only the one it needs.
- **It works without any of that.** With less motion, no WebGL, or no JavaScript, it is an illustrated page with every word in the HTML.

`engine/` holds the graphics, `content/` every fact and every word about me, `app/` the pages, and `scripts/` the tools that made the star file and every picture. `npm run pictures` draws them again.

## Run it

Needs Node.js 22 or newer.

```bash
npm install
npm run dev
```

## Check it

```bash
npm run typecheck && npm run lint
npm test            # dates, distances, and whether each job still matches its star
npm run build && npm run test:e2e
```

The browser tests cover the trip, the lab, accessibility on nine pages, every link, search tags, and phones: picture sharpness, downloads and layout. GitHub runs all of it on every push.

## Credits

- Star positions: [HYG database](https://codeberg.org/astronexus/hyg), CC BY-SA 4.0. `public/data/stars.bin` and the `plate-` pictures in `public/pictures/` are made from it and carry the same licence.
- Constellation lines: [d3-celestial](https://github.com/ofrohn/d3-celestial), BSD 3-Clause.
- Earth by day and the Moon: NASA imagery. City lights: [Solar System Scope](https://www.solarsystemscope.com/textures/), CC BY 4.0.
- Black hole and wormhole: James, von Tunzelmann, Franklin and Thorne, [2015](https://arxiv.org/abs/1502.03808) and [2015](https://arxiv.org/abs/1502.03809).
- Type: Imbue and Hanken Grotesk, SIL Open Font License.

The code is MIT.

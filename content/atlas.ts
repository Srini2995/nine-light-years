export interface Entry {
  id: string;
  name: string;
  kind: string;
  distance: string;
  text: string;
  facts: readonly (readonly [string, string])[];
  real: string;
  invented: string;
  sources: readonly { label: string; href: string }[];
}

const wiki = { label: "List of nearest stars, Wikipedia", href: "https://en.wikipedia.org/wiki/List_of_nearest_stars" };

export const atlas: readonly Entry[] = [
  {
    id: "hole", name: "Cygnus X-1", kind: "Black hole", distance: "7,240 light years",
    text: "The first black hole anyone identified. It is pulling gas off a huge blue star that circles it, and the gas glows as it spirals in.",
    facts: [["Mass", "About 21 Suns"], ["Width of the horizon", "About 125 km"], ["Its companion", "A blue supergiant, HDE 226868"]],
    real: "How light bends, how the disc's far side appears above and below, the thin ring of light at 1.5 radii, and why one side is brighter: that gas is coming towards you.",
    invented: "The disc really shines mostly in X-rays, so its colours are a translation. The companion star is drawn smaller than it would look. The real hole spins very fast, and this one doesn't.",
    sources: [{ label: "Miller-Jones and others, 2021", href: "https://arxiv.org/abs/2102.09091" }, { label: "James, von Tunzelmann, Franklin and Thorne, 2015", href: "https://arxiv.org/abs/1502.03808" }],
  },
  {
    id: "worm", name: "The wormhole", kind: "Allowed, never found", distance: "Nowhere we know of",
    text: "A tunnel between two places. Einstein's equations allow it. Nobody has ever seen one, and nobody knows how to hold one open.",
    facts: [["Evidence", "None"], ["What you see in it", "The sky at the other end"], ["Where this one goes", "The Orion Nebula"]],
    real: "The way both skies bend around the mouth follows the equations physicists worked out for the film Interstellar. The view inside is the nebula, really drawn from the other end.",
    invented: "Its existence.",
    sources: [{ label: "Visualizing Interstellar's Wormhole, 2015", href: "https://arxiv.org/abs/1502.03809" }],
  },
  {
    id: "orion", name: "The Orion Nebula", kind: "Star nursery", distance: "1,344 light years",
    text: "The closest place to us where massive stars are being born. You can see it without a telescope, as the fuzzy star in Orion's sword.",
    facts: [["Width", "About 24 light years"], ["Lit by", "Four young stars, the Trapezium"], ["Its mass", "About 2,000 Suns"]],
    real: "The shape: a bowl hollowed out by four hot stars, open on our side. The colours: green-blue from oxygen near the stars, red from hydrogen further out.",
    invented: "The individual clouds. They follow the pattern of the real thing, not a map of it.",
    sources: [{ label: "Orion Nebula, Wikipedia", href: "https://en.wikipedia.org/wiki/Orion_Nebula" }, { label: "Menten and others, 2007", href: "https://arxiv.org/abs/0709.0485" }],
  },
  {
    id: "geminga", name: "Geminga", kind: "Pulsar", distance: "About 815 light years",
    text: "What is left of a star that exploded around 300,000 years ago: more mass than the Sun in a ball the width of a city, turning four times a second.",
    facts: [["One turn", "237 milliseconds"], ["Age", "About 340,000 years"], ["Its beams", "Seen in gamma rays and X-rays"]],
    real: "The magnetic field follows the true shape of a dipole, and the magnetic poles are tilted from the axis it spins around.",
    invented: "You couldn't see the field or the beams. It is also shown 16 times slower than it turns, because flashing that fast isn't safe to watch.",
    sources: [{ label: "Geminga, Wikipedia", href: "https://en.wikipedia.org/wiki/Geminga" }, { label: "Fermi LAT observations", href: "https://arxiv.org/abs/0912.5442" }],
  },
  {
    id: "betelgeuse", name: "Betelgeuse", kind: "Red supergiant", distance: "About 548 light years",
    text: "Orion's shoulder. If it replaced the Sun, it would swallow Mercury, Venus, Earth and Mars. It will end in a supernova, probably within 100,000 years.",
    facts: [["Width", "About 760 Suns"], ["Surface", "About 3,500 °C"], ["Distance", "Still argued over: 400 to 600 light years"]],
    real: "The huge convection cells, the lumpy outline and the smoky surroundings are all things telescopes and models show.",
    invented: "The explosion. The threads follow what remnants look like after centuries, squeezed into a few seconds.",
    sources: [{ label: "Joyce and others, 2020", href: "https://arxiv.org/abs/2006.09837" }, { label: "Betelgeuse, Wikipedia", href: "https://en.wikipedia.org/wiki/Betelgeuse" }],
  },
  {
    id: "sirius", name: "Sirius", kind: "White star, with a white dwarf", distance: "8.71 light years",
    text: "The brightest star in the night sky. The tiny point beside it is Sirius B: a dead star with the mass of the Sun in a body the size of Earth.",
    facts: [["Mass", "2.06 Suns, and 1.02 for its companion"], ["Colour", "White, slightly blue"], ["Job", "Infosys"]],
    real: "Position, distance and colour. The stars behind it are where they would be from there.",
    invented: "The two are drawn much closer together than they are.",
    sources: [wiki],
  },
  {
    id: "luhman", name: "Luhman 16", kind: "Two brown dwarfs", distance: "6.51 light years",
    text: "Too small to be stars, too big to be planets. They glow like embers, and have weather made of hot minerals. Nobody noticed them until 2013.",
    facts: [["Mass", "0.032 and 0.027 Suns"], ["One orbit", "26.6 years"], ["Job", "Macropace"]],
    real: "Their size against each other, their dull red glow, and patchy clouds in bands.",
    invented: "The pattern of the clouds, and how close together they are.",
    sources: [{ label: "Luhman 16, Wikipedia", href: "https://en.wikipedia.org/wiki/Luhman_16" }, { label: "NASA JPL, 2013", href: "https://www.jpl.nasa.gov/news/closest-star-system-found-in-a-century" }],
  },
  {
    id: "barnard", name: "Barnard's Star", kind: "Red dwarf", distance: "5.96 light years",
    text: "Small, dim and very old. It crosses our sky faster than any other star, about the width of the Moon every 180 years.",
    facts: [["Mass", "0.144 Suns"], ["To the naked eye", "Invisible"], ["Job", "Mindtree"]],
    real: "Its place, its colour, and the sky around it. Look to its left: that is Orion, because from here the way home points straight at it.",
    invented: "The spots.",
    sources: [wiki],
  },
  {
    id: "centauri", name: "Alpha Centauri", kind: "Two suns, and a third", distance: "4.34 light years",
    text: "Our nearest neighbours. The larger is almost a twin of the Sun. A third, Proxima, is so small and far out that it isn't in the picture.",
    facts: [["Masses", "1.08 and 0.91 Suns"], ["Proxima", "4.25 light years, the closest star of all"], ["Job", "Bosch"]],
    real: "Sizes against each other, colours, and the sky behind them. The Sun is in that sky, marked as home.",
    invented: "They are never this close together.",
    sources: [wiki],
  },
  {
    id: "oort", name: "The Oort Cloud", kind: "Where comets begin", distance: "Up to about 1.5 light years",
    text: "A vast shell of icy bodies around the Sun. No one has ever seen it. Jan Oort worked out that it must exist by following comets back along their paths.",
    facts: [["Starts at", "2,000 to 5,000 times the Earth's distance from the Sun"], ["Proposed", "1950"], ["Job", "Zengines"]],
    real: "The two-lobed shape is borrowed from a comet a spacecraft has visited. There is no tail, because it is far too cold for one.",
    invented: "This particular comet, and enough light to see it by.",
    sources: [{ label: "Oort Cloud facts, NASA", href: "https://science.nasa.gov/solar-system/oort-cloud/facts" }],
  },
  {
    id: "voyager", name: "Voyager 1", kind: "The furthest thing we have made", distance: "One light day",
    text: "Launched in 1977 and still going. On 18 November 2026 it became the first machine to be a full light day from Earth.",
    facts: [["Launched", "5 September 1977"], ["One light day", "25.9 billion km"], ["On board", "A golden record of sounds and pictures"]],
    real: "The dish, the booms, the power units and the record are in the right places, at about the right sizes.",
    invented: "The sunlight is far too bright for so far out.",
    sources: [{ label: "NASA, November 2026", href: "https://nasa.gov/news-release/nasas-voyager-1-makes-history-reaching-one-light-day-from-earth" }],
  },
  {
    id: "saturn", name: "Saturn", kind: "Planet", distance: "67 to 92 light minutes",
    text: "The rings are mostly water ice, in pieces from dust to house-sized. From edge to edge the main rings span about 270,000 km, but in most places they are only around ten metres thick.",
    facts: [["Widest gap", "The Cassini Division"], ["Narrow gap near the edge", "The Encke Gap"], ["Distance today", "Worked out live from its orbit"]],
    real: "Every ring and gap is at its measured radius. The planet is flattened by the right amount, and the shadows are cast properly.",
    invented: "The fine grooves within each ring.",
    sources: [{ label: "Saturnian rings fact sheet, NASA", href: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/satringfact.html" }],
  },
  {
    id: "earth", name: "Earth, from above India", kind: "Home", distance: "Nothing at all",
    text: "The Moon, 1.3 light seconds away, then the night side of Earth. The brightest dot in the south of India is Bengaluru.",
    facts: [["The Moon", "1.3 light seconds"], ["City lights", "From NASA satellite pictures"], ["The stars", "The winter sky, as you would see it"]],
    real: "Coastlines, city lights, the Moon's surface, and every star above the horizon.",
    invented: "The clouds. The ring around Bengaluru is only there to say hello.",
    sources: [{ label: "Textures from Solar System Scope, CC BY 4.0", href: "https://www.solarsystemscope.com/textures/" }, { label: "HYG star database, CC BY-SA 4.0", href: "https://codeberg.org/astronexus/hyg" }],
  },
];

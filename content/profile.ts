/** Every fact about Srini on this site comes from this file. */

export const profile = {
  name: "Srinivasa KG",
  short: "Srini",
  role: "Senior Frontend Engineer",
  city: "Bengaluru, India",
  email: "srinivaskg296@gmail.com",
  linkedin: "https://www.linkedin.com/in/srinivasa-kg-647362140",
  github: "https://github.com/Srini2995",
  resume: "https://srini-portfolio-ochre.vercel.app/resume",
  demos: "https://srini-portfolio-ochre.vercel.app",
  summary: "I build large web applications in React, Next.js and TypeScript: reusable components, data-heavy screens, fast pages, and interfaces that work for everyone. I also mentor newer developers.",
} as const;

export type StarId = "sirius" | "luhman" | "barnard" | "centauri" | "oort";

export interface Job {
  slug: string;
  star: StarId;
  starName: string;
  lightYears: number;
  employer: string;
  client?: string;
  title: string;
  project: string;
  field: string;
  from: string;
  to: string;
  line: string;
  points: readonly string[];
  notes: readonly { title: string; text: string }[];
  link: string;
  demo?: { label: string; href: string };
}

export const jobs: readonly Job[] = [
  {
    slug: "infosys", star: "sirius", starName: "Sirius", lightYears: 8.7094, employer: "Infosys", title: "System Engineer", project: "Rebuilding a Swedish insurer's website", field: "Insurance", from: "2018-01", to: "2020-01",
    line: "I moved a Swedish insurer's website from plain HTML, CSS and JavaScript to React, one page at a time.",
    points: ["Moved website pages from HTML, CSS and JavaScript to React, mainly for animal insurance.", "Started on minor fixes and worked up to migrating major pages."],
    notes: [
      { title: "Rebuilding a site that has to stay open", text: "People buy insurance every day, so a site like this can't close while it is rebuilt. It moves a page at a time. The old page stays up until the new one does everything it did, and then they swap." },
      { title: "What a first job teaches", text: "Reading other people's code comes before writing your own. A migration is mostly reading: what does this page do, who relies on it, and which odd behaviour is there on purpose?" },
    ],
    link: "The brightest star in the night sky, and the start of everything here. It has a small companion that nobody saw until 1862.",
    demo: { label: "Migrate an old form yourself", href: "https://srini-portfolio-ochre.vercel.app/#insurance" },
  },
  {
    slug: "macropace", star: "luhman", starName: "Luhman 16", lightYears: 6.5102, employer: "Macropace Technologies", client: "P&G, through Mindtree", title: "Associate", project: "A rewards website in three countries", field: "Consumer goods", from: "2020-01", to: "2020-11",
    line: "I built React and Next.js pages for a P&G rewards website, and took it to the US, Canada and France.",
    points: ["Built React and Next.js pages and reusable components, and made pages faster.", "Added internationalisation, and adapted the sites for the US, Canada and France."],
    notes: [
      { title: "One website, three countries", text: "French usually runs longer than English. Dates and prices are written differently, and Canada needs both languages. So a button can't assume how wide its words are, and a component can't assume what a date looks like." },
      { title: "Components that travel", text: "The trick is to keep everything that changes between countries outside the component: words, formats, links, legal text. What is left works anywhere." },
    ],
    link: "Two brown dwarfs that circle each other, unnoticed until 2013. This job was one of a pair too. The next one was the same website, from the other side.",
    demo: { label: "Switch a page between countries", href: "https://srini-portfolio-ochre.vercel.app/#rewards" },
  },
  {
    slug: "mindtree", star: "barnard", starName: "Barnard's Star", lightYears: 5.9629, employer: "Mindtree", client: "P&G", title: "Senior Software Engineer", project: "The same rewards website, faster", field: "Consumer goods", from: "2020-11", to: "2021-09",
    line: "I built the coupon, points, survey and sweepstakes screens for P&G's rewards site, and worked on making it quicker.",
    points: ["Built progressive web app screens for coupons, loyalty points, surveys and sweepstakes in React and Next.js.", "Built hero cards, carousels, banners and campaign content that the client manages through a CMS.", "Connected data with React Query and Apollo Client, and improved images, delivery, PageSpeed and SEO."],
    notes: [
      { title: "Where the seconds go", text: "On a page full of campaigns, most of the weight is pictures. Serving each one at the size it is shown, from somewhere close to the visitor, does more than any clever code." },
      { title: "Handing over the keys", text: "The client's team changes campaigns all the time. Building the banners and cards around a CMS means they can do it without waiting for a developer." },
    ],
    link: "It moves across our sky faster than any other star. A good match for a job about speed.",
    demo: { label: "See the rewards demo", href: "https://srini-portfolio-ochre.vercel.app/#rewards" },
  },
  {
    slug: "bosch", star: "centauri", starName: "Alpha Centauri", lightYears: 4.3441, employer: "Nous Infosystems", client: "Bosch", title: "Senior Software Engineer", project: "Logistics Operating System (L.OS)", field: "Logistics and transport", from: "2021-09", to: "2024-12",
    line: "More than three years on Bosch's Logistics Operating System, from early development to its launch in Europe, India and the US.",
    points: ["Built and maintained the web platform in React and Next.js, from early development to launch in Europe, India and the US.", "Built the login, payment integration, service orchestration and partner infrastructure screens.", "Delivered several full rebrands and frequent design changes, on desktop and mobile web.", "Mentored new developers, reviewed code, wrote documentation and led knowledge-sharing sessions."],
    notes: [
      { title: "Service orchestration", text: "Logistics companies don't all need the same tools. These screens let a company put together its own set of services, within limits, or take a ready-made one." },
      { title: "Surviving a rebrand", text: "The product changed its look completely, more than once. That is only bearable when colours, type and spacing live in one place, and every screen takes them from there." },
    ],
    link: "Our nearest neighbour: two suns that circle each other, and a small red one further out. The longest job here, on a platform built for partners.",
    demo: { label: "Put a shipment together", href: "https://srini-portfolio-ochre.vercel.app/#logistics" },
  },
  {
    slug: "zengines", star: "oort", starName: "The Oort Cloud", lightYears: 1, employer: "Nous Infosystems", client: "Zengines", title: "Senior Software Engineer", project: "Tracing data back to its source", field: "Enterprise software", from: "2025-01", to: "2026-12",
    line: "I built most of the interface that traces a number through old mainframe programs, back to where it began.",
    points: ["Built most of the data lineage interface in React, Next.js and TypeScript, with virtualised multi-level grids for exploring large mainframe codebases.", "Created the Data Lineage Visualization feature during a company hackathon. It won an award and was later released.", "Redesigned the program-logic diagram with React Flow and ELK.js, and added a trace mode for large programs.", "Helped build AI assistant features for code summaries and plain-language questions, with links to the things they mention.", "Improved load time with dynamic imports, and wrote component tests with Jest and React Testing Library."],
    notes: [
      { title: "Too many rows to draw", text: "Old mainframe programs are enormous. Ask a browser to draw every line and it stops responding. A virtualised grid draws only the rows you can see, and swaps them as you scroll, so ten thousand rows cost about the same as fifty." },
      { title: "A diagram you can follow", text: "A large program drawn all at once is a ball of string. Trace mode fades everything except the path you asked about." },
    ],
    link: "In 1950 the astronomer Jan Oort followed comets back along their paths, and worked out that they come from here. Data lineage is the same job, for numbers.",
    demo: { label: "Trace a number to its source", href: "https://srini-portfolio-ochre.vercel.app/#lineage" },
  },
];

export interface Build {
  slug: string;
  name: string;
  kind: string;
  line: string;
  text: readonly string[];
  made: string;
  live?: string;
  code?: string;
}

export const builds: readonly Build[] = [
  {
    slug: "kumbara", name: "Kumbara", kind: "A full-stack shop", line: "A complete online shop with a Python back end, and a shop assistant that runs without any AI service.",
    text: [
      "Search, cart, checkout, order tracking, accounts, wishlists, reviews and an admin panel, all on a live database. It is a portfolio shop, so nothing is shipped and no money is taken.",
      "The assistant finds answers by meaning, using a small model on the shop's own server. When it can't find one, it says so and saves the question for the owner.",
      "Every way Next.js can render a page is used somewhere in it, and a button shows which part of a page used which.",
    ],
    made: "Next.js, Material UI, TypeScript, Python, FastAPI, Postgres with vector search", live: "https://kumbara-web.vercel.app",
  },
  {
    slug: "working-portfolio", name: "Nine years of work you can use", kind: "The other portfolio", line: "Every industry I've built for, as a small working product you can try.",
    text: ["Migrate an old insurance form, switch a rewards page between countries, send a shipment, and trace a number to its source. There is also a coffee shop, a payments desk and a clinic you can book with only a keyboard.", "All of its data is invented. No client code, screens or data are used anywhere."],
    made: "Next.js, TypeScript, Tailwind CSS, React Flow", live: "https://srini-portfolio-ochre.vercel.app", code: "https://github.com/Srini2995/srini-portfolio",
  },
  {
    slug: "nine-light-years", name: "Nine Light Years", kind: "This site", line: "A real-time trip from a black hole to Bengaluru, in a browser.",
    text: ["Light bends around the black hole by Einstein's equations, worked out for every pixel, on every frame. The stars you fly past are 16,000 real ones, in their real places.", "It lowers its own quality on slow machines, and becomes an ordinary illustrated page for anyone who prefers less motion."],
    made: "Next.js, TypeScript, three.js, GLSL", code: "https://github.com/Srini2995/nine-light-years",
  },
];

export const smaller = [
  { name: "PaperFlow", what: "Edit PDFs without the file ever leaving your browser." },
  { name: "Echoes of the Ancients", what: "A turn-based mobile game with powers borrowed from old board games." },
  { name: "Trading Simulator", what: "Practise trading with pretend money." },
  { name: "Stock Analysis", what: "Technical indicators for 30 Indian stocks, in plain words." },
  { name: "Kalyani Bake & Juice", what: "A fast website for a neighbourhood bakery in Bengaluru." },
] as const;

export const skills = [
  { group: "Languages", items: ["TypeScript", "JavaScript", "HTML", "CSS", "Python"] },
  { group: "Frameworks", items: ["React", "Next.js", "FastAPI"] },
  { group: "State and data", items: ["Redux", "Zustand", "TanStack Query", "Apollo Client", "GraphQL", "REST"] },
  { group: "Interfaces", items: ["Tailwind CSS", "SCSS Modules", "Mantine", "Material UI", "Storybook"] },
  { group: "Heavy data", items: ["TanStack Table", "TanStack Virtual", "React Flow", "ELK.js"] },
  { group: "Speed", items: ["Core Web Vitals", "Code splitting", "Virtualisation", "Images", "SEO"] },
  { group: "Testing", items: ["Jest", "React Testing Library", "Playwright", "SonarQube"] },
  { group: "Tools", items: ["GitLab CI/CD", "Nx", "Sentry", "LaunchDarkly", "Cursor", "Claude Code"] },
] as const;

export const awards = [
  { title: "Wow Factor award", by: "Zengines hackathon", when: "September 2026", story: "For Data Lineage Visualization, which was later released in the product." },
  { title: "Best of Show", by: "FinovateSpring, as part of the Zengines team", when: "May 2026", story: "I worked on the product behind the demo." },
  { title: "Claude Certified Architect, Foundations", by: "Certification", when: "September 2026", story: "Valid until September 2027." },
  { title: "Recognised by the client, several times", by: "Bosch", when: "2021 to 2024", story: "For code quality, delivery and adaptability." },
  { title: "Recognised by client and manager", by: "Mindtree", when: "2020 to 2021", story: "For performance and delivery on the rewards website." },
] as const;

export const education = { degree: "B.E., Computer Science and Engineering", school: "RNS Institute of Technology, Bengaluru", years: "2013 to 2017" } as const;

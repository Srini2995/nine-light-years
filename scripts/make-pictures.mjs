/**
 * Makes every still picture on the site, in the sizes that phones, tablets and computers need.
 *
 *     node scripts/make-pictures.mjs            draw everything again, then compress
 *     node scripts/make-pictures.mjs --encode   only compress the masters in .masters/
 *     node scripts/make-pictures.mjs hole earth draw just these again, then compress everything
 *
 * Phones get their own portrait pictures, not a slice cut from a wide one. AVIF is saved with 10 bits per colour,
 * because 8 show steps in a dark sky. WebP is the fallback for browsers that cannot read AVIF.
 * The folder is named after its contents, so browsers may keep a picture for ever and still get new ones at once.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import { chromium } from "@playwright/test";
import { build } from "esbuild";
import sharp from "sharp";

const STOPS = { hole: 0, worm: 0.3, orion: 0.45, geminga: 0.5, betelgeuse: 0.5, sirius: 0.5, luhman: 0.5, barnard: 0.5, centauri: 0.5, oort: 0.5, voyager: 0.5, saturn: 0.5, earth: 0.9 };
const SHAPES = {
  phone: { size: [1320, 2400], avif: [720, 1080, 1320], webp: [1080] },
  tall: { size: [1536, 2048], avif: [1024, 1536], webp: [1024] },
  wide: { size: [2560, 1440], avif: [1280, 1920, 2560], webp: [1600] },
};
const PLATES = ["sirius", "luhman", "barnard", "centauri", "oort", "orion", "geminga", "cygnus"];
const PLATE = { size: [2560, 1600], avif: [1280, 1920, 2560], webp: [1600] };

const args = process.argv.slice(2), only = args.filter((a) => !a.startsWith("--"));
mkdirSync(".masters", { recursive: true });

if (!args.includes("--encode")) {
  await build({ entryPoints: ["scripts/stills-page.ts"], bundle: true, outfile: ".masters/page.js", format: "iife", define: { "process.env.NODE_ENV": '"production"' }, tsconfig: "tsconfig.json", logLevel: "error" });
  const server = http.createServer((q, r) => {
    if (q.url === "/") return r.setHeader("content-type", "text/html").end("<!doctype html><script src=/page.js></script>");
    const path = q.url === "/page.js" ? ".masters/page.js" : `public${q.url}`;
    if (existsSync(path)) r.end(readFileSync(path));
    else r.writeHead(404).end();
  }).listen(4998);
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  for (const id of only.length ? only : Object.keys(STOPS)) {
    for (const [shape, { size: [w, h] }] of Object.entries(SHAPES)) {
      const page = await browser.newPage(), start = Date.now();
      page.on("pageerror", (e) => console.error(String(e)));
      page.setDefaultTimeout(0);
      await page.goto("http://localhost:4998/");
      const png = await page.evaluate(([i, p, x, y, n]) => window.still(i, p, x, y, n), [id, STOPS[id], w, h, id === "orion" || id === "worm" ? 10 : 6]);
      writeFileSync(`.masters/${id}-${shape}.png`, Buffer.from(png, "base64"));
      await page.close();
      console.log(`${id} ${shape} ${((Date.now() - start) / 1000).toFixed(0)}s`);
    }
  }
  await browser.close();
  server.close();
}

const files = new Map();
async function encode(master, name, { avif, webp }) {
  for (const w of avif) files.set(`${name}-${w}.avif`, await sharp(master).resize({ width: w }).avif({ quality: 62, effort: 3, bitdepth: 10, chromaSubsampling: "4:4:4" }).toBuffer());
  for (const w of webp) files.set(`${name}-${w}.webp`, await sharp(master).resize({ width: w }).webp({ quality: 82, effort: 6, smartSubsample: true }).toBuffer());
  console.log(`${name} ${[...files].filter(([k]) => k.startsWith(`${name}-`)).map(([k, v]) => `${k.slice(name.length + 1)} ${Math.round(v.length / 1024)}K`).join(", ")}`);
}
for (const id of Object.keys(STOPS)) for (const [shape, s] of Object.entries(SHAPES)) await encode(`.masters/${id}-${shape}.png`, `${id}-${shape}`, s);
for (const id of PLATES) await encode(`.masters/plate-${id}.png`, `plate-${id}`, PLATE);

const hash = createHash("sha256");
for (const k of [...files.keys()].sort()) hash.update(k).update(files.get(k));
const edition = hash.digest("hex").slice(0, 8);
rmSync("public/pictures", { recursive: true, force: true });
mkdirSync(`public/pictures/${edition}`, { recursive: true });
for (const [name, data] of files) writeFileSync(`public/pictures/${edition}/${name}`, data);
writeFileSync("content/pictures.json", `${JSON.stringify({ folder: `/pictures/${edition}`, shapes: { ...SHAPES, plate: PLATE } }, null, 2)}\n`);
console.log(`${files.size} files, ${(([...files.values()].reduce((a, b) => a + b.length, 0)) / 1e6).toFixed(1)} MB, in public/pictures/${edition}`);

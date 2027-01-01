/** Runs inside the browser that make-stills.mjs opens. Draws one stop with the site's own engine and hands back a PNG. */
import { buildScenes, type SceneId } from "../engine/scenes";
import { Shared } from "../engine/scenes/shared";
import { Stage } from "../engine/stage";

const halton = (i: number, base: number) => {
  let f = 1, r = 0;
  for (; i > 0; i = Math.floor(i / base)) r += (f /= base) * (i % base);
  return r;
};

async function still(id: SceneId, p: number, w: number, h: number, samples: number): Promise<string> {
  const canvas = document.createElement("canvas"), sum = document.createElement("canvas");
  canvas.width = sum.width = w;
  canvas.height = sum.height = h;
  const ink = sum.getContext("2d")!, stage = new Stage(canvas), shared = new Shared(location.origin), scene = buildScenes(shared)[id];
  stage.time = 12;
  stage.resize(w, h, 1);
  scene.prepare(stage);
  await shared.load(stage);
  if (id === "earth") await new Promise((r) => setTimeout(r, 2500)); // its maps
  const t = stage.targets![0];
  for (let k = 0; k < samples; k++) {
    // Each sample looks through a slightly different point of every pixel. Their average has smooth edges and no speckle.
    if (k) stage.jitter.set(halton(k, 2) - 0.5, halton(k, 3) - 0.5, (k * 0.618034) % 1);
    scene.draw(stage, t, p, w / h < 0.85);
    stage.compose(t.texture, t.texture, { cross: 0, warp: 0, negative: 0, flash: 0, centre: [0.5, 0.5], grade: { ...scene.grade, grain: 0.012 } });
    ink.globalAlpha = 1 / (k + 1);
    ink.drawImage(canvas, 0, 0);
  }
  const url = sum.toDataURL("image/png");
  stage.dispose();
  return url.slice(url.indexOf(",") + 1);
}
Object.assign(window, { still });

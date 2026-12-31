import { Matrix3, Vector2, Vector3, type RawShaderMaterial } from "three";
import { buildScenes, Earth, type SceneId } from "./scenes";
import { PLACES, Shared } from "./scenes/shared";
import type { Scene } from "./scenes/types";
import { saturnLightMinutes } from "@/lib/planets";
import { clamp01, mix, smooth, Stage, type View } from "./stage";

export interface Frame {
  scene: SceneId;
  /** Progress through the current scene, 0 to 1. */
  p: number;
  /** Progress through the whole trip, 0 to 1. */
  trip: number;
  lightYears: number;
  home: { x: number; y: number; on: boolean };
}

export interface Leg {
  scene: SceneId;
  element: HTMLElement;
}

interface Placed extends Leg {
  top: number;
  height: number;
}

/** Quality steps, best first: pixels per CSS pixel, and how carefully each ray is followed. */
const LEVELS = [
  { scale: 1.25, steps: 1 },
  { scale: 1, steps: 0.8 },
  { scale: 0.8, steps: 0.55 },
  { scale: 0.62, steps: 0.35 },
  { scale: 0.46, steps: 0.2 },
] as const;

const PC = 3.261563777;
const LY: Partial<Record<SceneId, number>> = {};
for (const [k, v] of Object.entries(PLACES)) LY[k as SceneId] = v.length() * PC;
const HOLE_LY = 7240;
LY.saturn = saturnLightMinutes(Date.now()) / 525_960;

/** Turns scrolling into travelling. Draws one scene, or two while you pass between them. */
export class Voyage {
  private readonly stage: Stage;
  private readonly shared = new Shared();
  private readonly scenes: Record<SceneId, Scene>;
  private legs: Placed[] = [];
  private pos = -1;
  private raf = 0;
  private before = 0;
  private level: number;
  private readonly best: number;
  private samples: number[] = [];
  private calm = 0;
  private narrow = false;
  private compiled = new Set<SceneId>();
  private stopped = false;
  private boomAt = -1;
  readonly frame: Frame = { scene: "hole", p: 0, trip: 0, lightYears: HOLE_LY, home: { x: 0, y: 0, on: false } };

  constructor(private readonly canvas: HTMLCanvasElement, legs: Leg[], private readonly onFrame: (f: Frame) => void, private readonly onReady: () => void) {
    this.stage = new Stage(canvas);
    this.scenes = buildScenes(this.shared);
    this.legs = legs.map((l) => ({ ...l, top: 0, height: 1 }));
    const touch = matchMedia("(pointer: coarse)").matches;
    this.best = touch ? 2 : 0;
    this.level = touch ? 3 : 1;
    this.resize();
    void this.warmUp();
  }

  /**
   * Gets every shader ready in travel order, starting where the visitor is, so that nothing stalls on arrival.
   * The black hole comes first because it starts the clock.
   */
  private async warmUp() {
    const here = Math.max(0, this.legs.findLastIndex((l) => window.scrollY >= l.top));
    const order = [...new Set([this.legs[0]!, ...this.legs.slice(here), ...this.legs])];
    const done = new Set<RawShaderMaterial>();
    let starsReady = false;
    for (const { scene } of order) {
      const materials = this.scenes[scene].prepare(this.stage);
      await this.stage.compile(materials);
      if (this.stopped) return;
      for (const m of materials) {
        if (done.has(m)) continue;
        done.add(m);
        this.stage.warm((hidden) => this.stage.pass(m, hidden));
      }
      if (!starsReady && this.shared.field) {
        starsReady = true;
        await this.shared.field.warm(this.stage);
        if (this.stopped) return;
      }
      this.compiled.add(scene);
      if (scene === "hole") {
        this.before = performance.now();
        this.raf = requestAnimationFrame(this.tick);
        this.onReady();
      }
      else void this.shared.load(this.stage);
      await new Promise((r) => setTimeout(r, 90)); // one short pause at a time, while the first scene is on screen
    }
  }

  readonly resize = () => {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    const { scale, steps } = LEVELS[this.level]!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.narrow = w / h < 0.85;
    this.stage.steps = steps;
    this.stage.resize(w * dpr, h * dpr, Math.min(scale, dpr) / dpr);
    this.measure();
  };

  measure() {
    for (const l of this.legs) {
      const r = l.element.getBoundingClientRect();
      l.top = r.top + window.scrollY;
      l.height = Math.max(1, r.height);
    }
  }

  /** Blows Betelgeuse up, or puts it back. */
  explode(on: boolean) {
    this.boomAt = on ? this.stage.time : -1;
    if (!on) this.shared.boom = -1;
  }

  private readonly tick = (now: number) => {
    if (this.stopped) return;
    this.raf = requestAnimationFrame(this.tick);
    if (document.hidden) {
      this.before = now;
      return;
    }
    const ms = now - this.before, dt = Math.min(ms, 80) / 1000;
    this.before = now;
    this.stage.time += dt;
    this.adapt(ms);
    if (this.boomAt >= 0) this.shared.boom = this.stage.time - this.boomAt;

    const y = window.scrollY;
    // Ease towards the real scroll position. Long jumps (a link, the End key) go straight there.
    if (this.pos < 0 || Math.abs(y - this.pos) > innerHeight * 3) this.pos = y;
    else this.pos += (y - this.pos) * (1 - Math.exp(-dt * 7.5));
    this.render(this.pos);
  };

  private render(pos: number) {
    const { legs, stage } = this;
    const vh = innerHeight, last = legs.length - 1;
    let i = 0;
    while (i < last && pos >= legs[i + 1]!.top) i++;
    const at = (k: number) => {
      const l = legs[k]!;
      return clamp01((pos - l.top) / (k === last ? Math.max(1, l.height - vh) : l.height));
    };
    const half = vh * 0.16;
    const toNext = i < last ? legs[i + 1]!.top - pos : Infinity, fromPrev = i > 0 ? pos - legs[i]!.top : Infinity;
    let a = i, b = i, cross = 0;
    if (toNext < half) { b = i + 1; cross = 0.5 - 0.5 * (toNext / half); }
    else if (fromPrev < half) { a = i - 1; cross = 0.5 + 0.5 * (fromPrev / half); }
    cross = smooth(0, 1, cross);

    const [ta, tb] = stage.targets!;
    const A = legs[a]!, B = legs[b]!;
    const ready = (id: SceneId) => this.compiled.has(id);
    if (!ready(A.scene) && !ready(B.scene)) return;
    const both = a !== b && ready(A.scene) && ready(B.scene);
    const main = cross > 0.5 && ready(B.scene) ? b : ready(A.scene) ? a : b;
    if (both) {
      // Draw the lesser one first so that shared state (the home marker) belongs to the one you mostly see.
      const order = cross > 0.5 ? [[a, ta], [b, tb]] as const : [[b, tb], [a, ta]] as const;
      for (const [k, t] of order) this.scenes[legs[k]!.scene].draw(stage, t, at(k), this.narrow);
    } else this.scenes[legs[main]!.scene].draw(stage, ta, at(main), this.narrow);

    const gA = this.scenes[A.scene].grade, gB = this.scenes[B.scene].grade, c = both ? cross : main === b ? 1 : 0;
    const jump = both && (A.scene === "hole" || A.scene === "orion" || B.scene === "earth") ? Math.sin(c * Math.PI) * 0.22 : 0;
    stage.compose(ta.texture, both ? tb.texture : ta.texture, {
      cross: both ? cross : 0, warp: jump, negative: 0, flash: this.flash(), centre: [0.5, 0.5],
      grade: { exposure: mix(gA.exposure, gB.exposure, c), bloom: mix(gA.bloom, gB.bloom, c), grain: mix(gA.grain, gB.grain, c) },
    });

    const f = this.frame, p = at(i);
    f.scene = legs[i]!.scene;
    f.p = p;
    f.trip = clamp01(pos / Math.max(1, legs[last]!.top + legs[last]!.height - vh));
    f.lightYears = this.distance(f.scene, p);
    const h = this.shared.home, star = f.scene !== "hole" && f.scene !== "worm" && f.scene !== "orion" && f.scene !== "earth";
    f.home.on = star && h.on && p > 0.3 && p < 0.74;
    f.home.x = h.x;
    f.home.y = h.y;
    this.onFrame(f);
  }

  private flash() {
    const t = this.shared.boom;
    return t > 0.9 && t < 3 && this.frame.scene === "betelgeuse" ? 0.35 * smooth(0.9, 1.15, t) * (1 - smooth(1.15, 3, t)) : 0;
  }

  /** How far from home, in light years. The same easing as the camera, so the date and the picture agree. */
  private distance(id: SceneId, p: number): number {
    if (id === "hole") return HOLE_LY;
    if (id === "worm") return p < 0.6 ? HOLE_LY : Math.exp(mix(Math.log(HOLE_LY), Math.log(LY.orion!), smooth(0.6, 0.74, p)));
    const order: SceneId[] = ["orion", "geminga", "betelgeuse", "sirius", "luhman", "barnard", "centauri", "oort", "voyager", "saturn", "earth"];
    const k = order.indexOf(id), here = LY[id]!;
    if (id === "earth") {
      const from = Math.sqrt(LY.saturn! * MOON_LY);
      return p < 0.42 ? Math.exp(mix(Math.log(from), Math.log(MOON_LY), smooth(0, 0.3, p))) : MOON_LY * (1 - smooth(0.42, 0.62, p));
    }
    const next = id === "saturn" ? MOON_LY : LY[order[k + 1]!]!, prev = k ? LY[order[k - 1]!]! : here;
    const half = (x: number, y: number) => Math.sqrt(x * y);
    if (id !== "orion" && p < 0.3) return Math.exp(mix(Math.log(half(prev, here)), Math.log(here), smooth(0, 0.3, p)));
    if (p > 0.74) return Math.exp(mix(Math.log(here), Math.log(half(here, next)), smooth(0.74, 1, p)));
    return here;
  }

  /** Lowers quality as soon as frames run late. Raises it only after a long calm spell. */
  private adapt(ms: number) {
    if (ms > 400) return;
    this.samples.push(ms);
    if (this.samples.length < 36) return;
    const sorted = this.samples.sort((x, y) => x - y), typical = sorted[Math.floor(sorted.length * 0.6)]!;
    this.samples = [];
    if (typical > 24 && this.level < LEVELS.length - 1) {
      this.level++;
      this.calm = -30;
      this.resize();
    } else if (typical < 17.6) {
      if (++this.calm > 14 && this.level > this.best) {
        this.level--;
        this.calm = -40;
        this.resize();
      }
    } else this.calm = Math.min(this.calm, 0);
  }

  get quality() { return this.level; }

  dispose() {
    this.stopped = true;
    cancelAnimationFrame(this.raf);
    this.stage.dispose();
  }
}

const MOON_LY = 1.282 / 31557600;

/** Where a direction in the sky lands on screen in the last scene, as fractions of its width and height. */
export function skyPoint(ra: number, dec: number, width: number, height: number): { x: number; y: number } | null {
  const a = (ra * Math.PI) / 180, d = (dec * Math.PI) / 180;
  const v: View = { cam: new Vector3(), look: new Matrix3(), fov: 0.5, shift: new Vector2() };
  Earth.aim(v, width / height < 0.85);
  const q = new Vector3(Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)).applyMatrix3(v.look.transpose());
  if (q.z > -0.05) return null;
  return { x: 0.5 + ((q.x / -q.z / v.fov) * height) / width / 2, y: 0.5 - q.y / -q.z / v.fov / 2 };
}

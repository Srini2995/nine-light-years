import { UnsignedByteType, type WebGLRenderTarget } from "three";
import { smooth, type Grade, type Stage } from "./stage";

/** One picture: a scene, or two while you pass between them. */
export interface Shot {
  layers: ((target: WebGLRenderTarget) => void)[];
  cross: number;
  warp: number;
  /** Nothing in it moves, so pictures can be averaged. */
  frozen: boolean;
  grade: Grade;
}

/** How carefully rays are followed in a full-resolution picture. */
const CARE = 0.8;
const FEWEST = 2, MOST = 40;
/** How many pictures of a scene that does not move are averaged. */
const ENOUGH = 8;

/**
 * Full resolution for phones.
 *
 * A phone has three or four million pixels, far too many to trace sixty times a second, so scenes are drawn smaller and
 * enlarged while you scroll. When you stop, this draws the same scene at the screen's own resolution, one strip per frame,
 * and fades each finished picture into the next. A strip costs about as much as a small frame, so the phone works no harder,
 * and the gas keeps turning.
 */
export class Rest {
  private big: WebGLRenderTarget[] = [];
  private film: [WebGLRenderTarget, WebGLRenderTarget] | null = null;
  private blank: WebGLRenderTarget | null = null;
  private newest: 0 | 1 = 0;
  private strip = 0;
  private strips = 0;
  private fade = 1;
  private clock = 0;
  private late = 0;
  /** Grows when strips run late, so that the next ones are thinner. */
  private slack = 1;
  /** Pictures finished since the page came to rest. */
  pictures = 0;

  constructor(private readonly stage: Stage) {}

  /** Back to live drawing. */
  end() {
    this.pictures = -1;
  }

  /** How many frames one full picture takes, at the current quality. */
  get frames() {
    const { output, size, steps } = this.stage;
    return Math.min(MOST, Math.max(FEWEST, Math.ceil(((output.x * output.y * CARE) / (size.x * size.y * steps)) * this.slack)));
  }

  draw(shot: Shot, ms: number) {
    const { stage } = this, two = shot.layers.length > 1;
    if (this.pictures < 0 || !this.film) this.begin(shot);
    const film = this.film!, n = this.strips * shot.layers.length;

    // Passing between two scenes takes twice the work, so that picture is drawn once and held. So is everything on a very slow phone.
    // A scene where nothing moves needs no more once its noise has been averaged away.
    const hold = this.pictures > 0 && (two || (shot.frozen ? this.pictures >= ENOUGH : this.strips > 30));
    if (!hold && (this.pictures !== 1 || this.fade >= 1)) {
      if (ms > 30) this.late++;
      if (!this.strip) this.clock = stage.time;
      const now = stage.time, steps = stage.steps, layer = Math.floor(this.strip / this.strips), s = this.strip % this.strips;
      const t = (this.big[layer] ??= stage.target(stage.output.x, stage.output.y));
      const from = Math.round((s * t.height) / this.strips), to = Math.round(((s + 1) * t.height) / this.strips);
      stage.time = this.clock;
      stage.steps = CARE;
      if (shot.frozen && this.pictures) stage.jitter.set(halton(this.pictures, 2) - 0.5, halton(this.pictures, 3) - 0.5, (this.pictures * 0.618034) % 1);
      t.scissor.set(0, from, t.width, to - from);
      t.scissorTest = true;
      shot.layers[layer]!(t);
      t.scissorTest = false;
      stage.time = now;
      stage.steps = steps;
      stage.jitter.set(0, 0, 0);

      if (++this.strip >= n) {
        this.newest = this.newest ? 0 : 1;
        const fresh = film[this.newest], last = film[this.newest ? 0 : 1];
        if (shot.frozen && this.pictures) {
          this.blank ??= stage.target(stage.output.x, stage.output.y, UnsignedByteType);
          this.develop(shot, this.big[0]!, this.big[0]!, this.blank);
          stage.present(last.texture, this.blank.texture, 1 / (this.pictures + 1), 0.004, fresh);
        } else this.develop(shot, this.big[0]!, this.big[two ? 1 : 0]!, fresh);
        this.pictures++;
        this.fade = 0;
        this.strip = 0;
        // Find the number of strips this phone can keep up with.
        if (this.late > n / 3) this.slack = Math.min(4, this.slack * 1.4);
        else if (!this.late) this.slack = Math.max(0.5, this.slack * 0.92);
        this.strips = this.frames;
        this.late = 0;
      }
    }
    // The first picture comes into focus. After that each one takes exactly as long to appear as the next takes to draw.
    const first = this.pictures === 1;
    this.fade = Math.min(1, this.fade + 1 / (first ? Math.max(10, n) : this.strips));
    stage.present(film[this.newest ? 0 : 1].texture, film[this.newest].texture, first ? smooth(0, 1, this.fade) : this.fade, shot.grade.grain);
  }

  /** Starts from the picture already on screen, so that it comes into focus instead of jumping. */
  private begin(shot: Shot) {
    const { stage } = this, { x, y } = stage.output, [a, b] = stage.targets!;
    this.film ??= [stage.target(x, y, UnsignedByteType), stage.target(x, y, UnsignedByteType)];
    this.strips = this.frames;
    this.newest = 0;
    this.develop(shot, a, shot.layers.length > 1 ? b : a, this.film[0]);
    this.develop(shot, a, shot.layers.length > 1 ? b : a, this.film[1]);
    this.pictures = 0;
    this.strip = 0;
    this.fade = 1;
    this.late = 0;
  }

  private develop(shot: Shot, a: WebGLRenderTarget, b: WebGLRenderTarget, to: WebGLRenderTarget) {
    // Just enough grain to stop dark gradients from showing steps. The rest is added on screen.
    this.stage.compose(a.texture, b.texture, { cross: shot.cross, warp: shot.warp, negative: 0, flash: 0, centre: [0.5, 0.5], grade: { ...shot.grade, grain: 0.006 } }, to);
  }

  /** After the screen changes size. */
  reset() {
    for (const t of [...this.big, ...(this.film ?? []), this.blank]) t?.dispose();
    this.blank = null;
    this.big = [];
    this.film = null;
    this.pictures = -1;
  }
}

/** Evenly scattered numbers between 0 and 1: where to put each extra sample inside a pixel. */
function halton(i: number, base: number) {
  let f = 1, r = 0;
  for (; i > 0; i = Math.floor(i / base)) r += (f /= base) * (i % base);
  return r;
}

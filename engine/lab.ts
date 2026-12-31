import { Matrix3, Vector2, Vector3, type RawShaderMaterial } from "three";
import { BLACK_HOLE } from "./glsl/black-hole";
import { WORMHOLE } from "./glsl/wormhole";
import { Nebula } from "./scenes/nebula";
import { lookAt, Stage, type View } from "./stage";

export interface Settings {
  object: "hole" | "worm";
  distance: number;   // black hole: in horizon radii. Wormhole: along the tunnel, negative on the far side
  tilt: number;       // degrees above the disc
  disc: boolean;
  doppler: number;    // 0 to 1
  length: number;     // of the wormhole's throat
  gentle: number;     // how gradually its mouth opens
}

/** The two hardest objects on the site, with the controls exposed. */
export class Lab {
  private readonly stage: Stage;
  private hole: RawShaderMaterial | null = null;
  private worm: RawShaderMaterial | null = null;
  private readonly nebula = new Nebula();
  private readonly v: View = { cam: new Vector3(), look: new Matrix3(), fov: 0.7, shift: new Vector2() };
  private readonly now = { distance: 14, tilt: 9, around: 0.6, doppler: 0.6, disc: 1, length: 0.3, gentle: 0.9 };
  around = 0.6;
  private raf = 0;
  private before = performance.now();
  private late: number[] = [];
  private scale = matchMedia("(pointer: coarse)").matches ? 0.6 : 1;
  private stopped = false;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly get: () => Settings) {
    this.stage = new Stage(canvas);
    this.stage.steps = this.scale > 0.8 ? 0.9 : 0.4;
    this.resize();
    this.raf = requestAnimationFrame(this.tick);
  }

  readonly resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    this.stage.resize(this.canvas.clientWidth * dpr, this.canvas.clientHeight * dpr, Math.min(this.scale, dpr) / dpr);
  };

  private readonly tick = (t: number) => {
    if (this.stopped) return;
    this.raf = requestAnimationFrame(this.tick);
    const ms = t - this.before;
    this.before = t;
    if (document.hidden) return;
    const dt = Math.min(ms, 80) / 1000;
    this.stage.time += matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : dt;
    this.late.push(ms);
    if (this.late.length > 40) {
      const typical = this.late.sort((a, b) => a - b)[24]!;
      this.late = [];
      if (typical > 26 && this.scale > 0.4) { this.scale *= 0.78; this.stage.steps = Math.max(0.2, this.stage.steps * 0.75); this.resize(); }
    }
    this.draw(1 - Math.exp(-dt * 8));
  };

  private draw(k: number) {
    const s = this.get(), n = this.now, { stage, v } = this;
    const ease = (a: number, b: number) => a + (b - a) * k;
    n.distance = ease(n.distance, s.distance); n.tilt = ease(n.tilt, s.tilt); n.around = ease(n.around, this.around);
    n.doppler = ease(n.doppler, s.doppler); n.disc = ease(n.disc, s.disc ? 1 : 0); n.length = ease(n.length, s.length); n.gentle = ease(n.gentle, s.gentle);
    const wide = stage.output.x / stage.output.y, target = stage.targets![0];
    v.shift.set(wide > 1.1 ? 0.42 : 0, 0);
    let m: RawShaderMaterial;
    if (s.object === "hole") {
      m = this.hole ??= stage.material(BLACK_HOLE, { uSky: { value: stage.sky() }, uDisk: { value: 1 }, uDoppler: { value: 0.6 }, uCompanion: { value: new Vector3(-58, 13, -50) }, uCompanionR: { value: 11 }, uFade: { value: 1 } });
      m.uniforms.uDisk!.value = n.disc < 0.01 ? 0 : n.disc;
      m.uniforms.uDoppler!.value = n.doppler;
      const t = (n.tilt * Math.PI) / 180;
      v.cam.set(Math.sin(n.around) * Math.cos(t), Math.sin(t), Math.cos(n.around) * Math.cos(t)).multiplyScalar(Math.max(1.0012, n.distance));
      v.fov = 0.72;
      lookAt(v.look, v.cam, ORIGIN);
    } else {
      m = this.worm ??= stage.material(WORMHOLE, { uSky: { value: stage.sky() }, uBeyond: { value: this.nebula.bake(stage) }, uTurn: { value: new Matrix3() }, uL: { value: 6 }, uOut: { value: new Vector3() }, uHalf: { value: 0.3 }, uLens: { value: 0.9 }, uGlow: { value: 0.25 } });
      const t = (n.tilt * Math.PI) / 180, out = m.uniforms.uOut!.value as Vector3;
      out.set(Math.sin(n.around) * Math.cos(t), Math.sin(t), Math.cos(n.around) * Math.cos(t));
      m.uniforms.uL!.value = Math.min(9, n.distance);
      m.uniforms.uHalf!.value = n.length;
      m.uniforms.uLens!.value = n.gentle;
      v.cam.copy(out);
      v.fov = 0.76;
      lookAt(v.look, out, ORIGIN);
    }
    stage.view(m, v, target);
    stage.pass(m, target);
    stage.compose(target.texture, target.texture, { cross: 0, warp: 0, negative: 0, flash: 0, centre: [0.5, 0.5], grade: { exposure: s.object === "hole" ? (n.distance < 5 ? 0.6 + n.distance * 0.08 : 1) : 1.1, bloom: 0.11, grain: 0.03 } });
  }

  photo(): string {
    this.draw(1);
    return this.canvas.toDataURL("image/png");
  }

  dispose() {
    this.stopped = true;
    cancelAnimationFrame(this.raf);
    this.stage.dispose();
  }
}
const ORIGIN = new Vector3();

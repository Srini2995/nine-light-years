import { Matrix3, Vector2, Vector3, Vector4, type RawShaderMaterial, type WebGLRenderTarget } from "three";
import { lookAt, mix, smooth, UP_Z, type Grade, type Stage, type View } from "../stage";
import { blendLook, type Shared } from "./shared";
import type { Scene } from "./types";

/** One star in camera space: x right, y up, z ahead, then its radius. */
export interface Body {
  at: [number, number, number];
  r: number;
  heat: number;
  kind: 0 | 1 | 2;
  power: number;
}

export interface StopOptions {
  place: Vector3;
  from: Vector3;
  to: Vector3;
  a: Body;
  b?: Body;
  /** Where the camera ends up looking, relative to the direction of home, in radians: right, up. */
  aside?: [number, number];
  orbit?: number;
  exposure?: number;
  bloom?: number;
  fill?: number;
  gain?: number;
  nova?: boolean;
  /** Something other than a star to draw here. Gets how close we are, from 0 to 1. */
  extra?: (stage: Stage, target: WebGLRenderTarget, v: View, near: number, p: number, narrow: boolean) => void;
  warm?: (stage: Stage) => RawShaderMaterial[];
}

const FACE = new Vector3(), TMP = new Vector3(), HERE = new Vector3(), BEFORE = new Vector3(), ZERO = new Vector3();
const LA = new Matrix3(), LB = new Matrix3(), LC = new Matrix3();

/**
 * A stop on the way home. The camera arrives from the last star, turns to face the Sun, and leaves for the next one.
 * Both ends of the scene are halfway points, so two neighbouring stops always meet on the same frame.
 */
export class StarStop implements Scene {
  readonly grade: Grade;
  private readonly v: View = { cam: new Vector3(), look: new Matrix3(), fov: 0.6, shift: new Vector2() };
  private readonly A = new Vector4();
  private readonly B = new Vector4();
  private last = -1;
  private readonly lastPlace = new Vector3();

  constructor(private readonly shared: Shared, private readonly o: StopOptions) {
    this.grade = { exposure: o.exposure ?? 1, bloom: o.bloom ?? 0.12, grain: 0.03 };
  }

  prepare(stage: Stage) {
    void this.shared.load(stage);
    return [this.shared.body(stage), ...(this.o.nova ? [this.shared.supernova(stage)] : []), ...(this.o.warm?.(stage) ?? [])];
  }

  draw(stage: Stage, target: WebGLRenderTarget, p: number, narrow: boolean) {
    const { o, v, shared } = this;
    const arrive = smooth(0, 0.30, p), leave = smooth(0.74, 1, p);

    // Position among the stars, in parsecs.
    HERE.copy(o.place);
    if (arrive < 1) HERE.lerpVectors(TMP.addVectors(o.from, o.place).multiplyScalar(0.5), o.place, arrive);
    if (leave > 0) HERE.lerpVectors(o.place, TMP.addVectors(o.to, o.place).multiplyScalar(0.5), leave);

    // Three directions to look: along the way in, towards home, along the way out.
    lookAt(LA, ZERO, TMP.subVectors(o.place, o.from), 0, UP_Z);
    lookAt(LC, ZERO, TMP.subVectors(o.to, o.place), 0, UP_Z);
    FACE.copy(o.place).negate().normalize();
    lookAt(LB, ZERO, FACE, 0, UP_Z);
    const [ax, ay] = o.aside ?? [0, 0];
    FACE.set(Math.sin(ax), Math.sin(ay), -Math.cos(ax)).applyMatrix3(LB);
    lookAt(LB, ZERO, FACE, 0, UP_Z);
    if (leave > 0) blendLook(v.look, LB, LC, smooth(0.70, 0.97, p));
    else blendLook(v.look, LA, LB, smooth(0.03, 0.34, p));

    v.fov = narrow ? 0.80 : 0.58;
    v.shift.set(0, 0);

    // Streaks: compare with where the camera was on the previous frame.
    if (this.last < 0 || Math.abs(stage.time - this.last) > 0.4) this.lastPlace.copy(HERE);
    BEFORE.copy(HERE).lerp(this.lastPlace, 1.6);
    this.last = stage.time;
    this.lastPlace.copy(HERE);
    shared.field?.draw(stage, target, v, HERE, BEFORE, { gain: o.gain ?? 1, fill: o.fill ?? 0, hide: 0.03 });
    shared.mark(HERE, v, target.width / target.height);

    // The star comes up from a point as we get close, and falls behind as we go.
    const near = arrive * (1 - leave);
    const orbit = (o.orbit ?? 0.35) * (p - 0.5) + Math.sin(stage.time * 0.05) * 0.015;
    if (o.a.r > 0 && near > 0.001) {
      const m = shared.body(stage), u = m.uniforms;
      this.place(this.A, o.a, near, orbit, leave, narrow);
      if (o.b) this.place(this.B, o.b, near, orbit * 1.5, leave, narrow);
      else this.B.set(0, 0, 1, 0);
      u.uA!.value = this.A;
      u.uB!.value = this.B;
      (u.uHeat!.value as Vector2).set(o.a.heat, o.b?.heat ?? 5000);
      (u.uKind!.value as Vector2).set(o.a.kind, o.b?.kind ?? 0);
      const boom = o.nova ? shared.boom : -1;
      const swell = boom < 0 ? 1 : boom < 1.1 ? mix(1, 0.55, smooth(0, 1.1, boom)) : 0;
      this.A.w *= boom < 0 ? 1 : mix(1, 0.72, smooth(0, 1.1, boom));
      (u.uPower!.value as Vector2).set(o.a.power * (boom < 0 ? 1 : 1 + 2.5 * smooth(0.4, 1.1, boom)), o.b?.power ?? 1);
      u.uShade!.value = Math.min(1, near * 3) * (swell > 0 ? 1 : 0);
      stage.view(m, v, target);
      if (swell > 0) stage.pass(m, target);
      if (boom >= 1) {
        const n = shared.supernova(stage), q = n.uniforms;
        (q.uAt!.value as Vector3).set(this.A.x, this.A.y, this.A.z);
        q.uSize!.value = this.A.w / 0.72;
        q.uBoom!.value = boom - 1;
        stage.view(n, v, target);
        stage.pass(n, target);
      }
    }
    o.extra?.(stage, target, v, near, p, narrow);
  }

  /** Turns a position in front of the camera into one the shader understands (relative to the camera, world axes). */
  private place(out: Vector4, b: Body, near: number, orbit: number, leave: number, narrow: boolean) {
    const [x, y, z] = b.at;
    // On tall screens the star moves to the top so that the words below stay readable.
    const middle = this.o.b && this.o.b.r > 0.5 ? (this.o.a.at[0] + this.o.b.at[0]) / 2 : this.o.a.at[0];
    const px = narrow ? (x - middle) * (x < middle ? 1.55 : 0.75) + 0.2 : x, py = narrow ? y * 0.4 + z * 0.30 : y;
    const c = Math.cos(orbit), s = Math.sin(orbit);
    const far = 1 / Math.max(near, 0.02) - 1;                       // 0 when close, large when distant
    TMP.set(px * c + 0.12 * z * s, py, -(z * c - px * s * 0.4)).multiplyScalar(1 + far * 1.6);
    TMP.x += leave * leave * z * 1.8;                                // slides past as we leave
    TMP.applyMatrix3(this.v.look);
    out.set(TMP.x, TMP.y, TMP.z, b.r);
  }
}

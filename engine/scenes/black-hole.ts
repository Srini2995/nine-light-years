import { Matrix3, Vector2, Vector3, type RawShaderMaterial, type WebGLRenderTarget } from "three";
import { BLACK_HOLE } from "../glsl/black-hole";
import { lookAt, mix, smooth, type Grade, type Stage, type View } from "../stage";
import type { Scene } from "./types";

/** Cygnus X-1. Scrolling takes you from a wide view, round the disc, and through the horizon. */
export class BlackHole implements Scene {
  readonly grade: Grade = { exposure: 1.05, bloom: 0.11, grain: 0.035 };
  private material: RawShaderMaterial | null = null;
  private readonly v: View = { cam: new Vector3(), look: new Matrix3(), fov: 0.5, shift: new Vector2() };
  private readonly aim = new Vector3();
  private readonly side = new Vector3();
  private readonly over = new Vector3();

  prepare(stage: Stage) {
    this.material ??= stage.material(BLACK_HOLE, {
      uSky: { value: stage.sky() }, uDisk: { value: 1 }, uDoppler: { value: 0.62 }, uCompanion: { value: new Vector3(-58, 13, -50) }, uCompanionR: { value: 11 }, uFade: { value: 1 },
    });
    return [this.material];
  }

  draw(stage: Stage, target: WebGLRenderTarget, p: number, narrow: boolean) {
    const m = this.prepare(stage)[0]!;
    // Distance falls slowly at first, then all at once. The last stretch creeps, so there is time to look back.
    const near = mix(17.5, 11.5, smooth(0, 0.34, p));
    const r = p < 0.7 ? mix(near, 1.9, Math.pow(smooth(0.24, 0.70, p), 0.8)) : 1 + 0.9 * Math.pow(1 - smooth(0.68, 0.99, p), 2.6) + 0.0012;
    const around = 0.55 + p * 1.15 + Math.sin(stage.time * 0.05) * 0.03;
    const tilt = mix(0.135, 0.34, smooth(0.1, 0.7, p)) + Math.sin(stage.time * 0.037) * 0.008;
    this.v.cam.set(Math.sin(around) * Math.cos(tilt), Math.sin(tilt), Math.cos(around) * Math.cos(tilt)).multiplyScalar(r);

    // With the hole filling the view, turn round and watch the sky close behind you.
    const turn = smooth(0.62, 0.82, p) * Math.PI;
    this.side.set(-this.v.cam.z, 0, this.v.cam.x).normalize();
    this.over.crossVectors(this.side, this.v.cam).normalize();
    this.aim.copy(this.v.cam).normalize().multiplyScalar(-Math.cos(turn)).addScaledVector(this.over, Math.sin(turn)).add(this.v.cam);
    lookAt(this.v.look, this.v.cam, this.aim, mix(-0.22, 0.12, p), this.over);
    this.v.fov = mix(0.62, 0.95, smooth(0.4, 0.8, p)) * (narrow ? 1.35 : 1);
    this.v.shift.set(narrow ? 0 : mix(0.62, 0, smooth(0.2, 0.6, p)), narrow ? mix(0.42, 0, smooth(0.2, 0.6, p)) : mix(0.14, 0, smooth(0.05, 0.6, p)));
    this.grade.exposure = mix(1.05, 0.5, smooth(0.35, 0.65, p)) + 0.35 * smooth(0.7, 0.85, p);
    if (narrow) this.grade.exposure *= mix(0.55, 1, smooth(0.06, 0.24, p)); // on a phone the title sits right on top of the disc
    m.uniforms.uFade!.value = 1 - smooth(0.955, 1, p);
    stage.view(m, this.v, target);
    stage.pass(m, target);
  }
}

import { Matrix3, Vector2, Vector3, type RawShaderMaterial, type WebGLRenderTarget } from "three";
import { NEBULA } from "../glsl/nebula";
import { lookAt, mix, smooth, type Grade, type Stage, type View } from "../stage";
import type { Scene } from "./types";

/** The Orion Nebula. You come out of the wormhole at its edge and drift past the stars that light it. */
export class Nebula implements Scene {
  readonly grade: Grade = { exposure: 1.05, bloom: 0.12, grain: 0.03 };
  readonly frozen = true;
  private material: RawShaderMaterial | null = null;
  readonly v: View = { cam: new Vector3(), look: new Matrix3(), fov: 0.62, shift: new Vector2() };
  private readonly aim = new Vector3();

  prepare(stage: Stage) {
    this.material ??= stage.material(NEBULA, { uGain: { value: 1 } });
    return [this.material];
  }

  draw(stage: Stage, target: WebGLRenderTarget, p: number, narrow: boolean) {
    const m = this.prepare(stage)[0]!;
    const drift = stage.time * 0.012;
    this.v.cam.set(mix(-2.3, 2.4, p) + Math.sin(drift) * 0.12, mix(1.0, -0.5, p), mix(6.6, 3.3, smooth(0, 1, p)));
    lookAt(this.v.look, this.v.cam, this.aim.set(mix(0.2, -1.2, p), mix(0, 0.5, p), mix(0, -2, p)), mix(0.18, -0.10, p));
    this.v.fov = narrow ? 0.86 : 0.66;
    this.v.shift.set(narrow ? 0 : mix(0.35, 0.5, p), narrow ? 0.3 : 0);
    stage.view(m, this.v, target);
    stage.pass(m, target);
  }

  /** What the nebula looks like from the far mouth of the wormhole, in every direction at once. */
  bake(stage: Stage) {
    const m = this.prepare(stage)[0]!;
    const keep = stage.steps;
    stage.steps = 0.35;
    const cube = stage.bakeCube(keep > 0.4 ? 512 : 320, (look, target, face) => {
      this.v.cam.set(-2.3, 1.0, 6.6);
      this.v.shift.set(0, 0);
      this.v.fov = 1;
      this.v.look.copy(look);
      // The full-screen shader looks down -z, a cube face down +z.
      const e = this.v.look.elements;
      e[6] = -e[6]!; e[7] = -e[7]!; e[8] = -e[8]!;
      stage.view(m, this.v, target);
      stage.pass(m, target, face);
    });
    stage.steps = keep;
    return cube;
  }
}

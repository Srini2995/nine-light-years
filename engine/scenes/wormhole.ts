import { Matrix3, Vector2, Vector3, type RawShaderMaterial, type WebGLRenderTarget } from "three";
import { WORMHOLE } from "../glsl/wormhole";
import { lookAt, mix, smooth, type Grade, type Stage, type View } from "../stage";
import type { Nebula } from "./nebula";
import type { Scene } from "./types";

/** The shortcut. What you see inside it is the next scene, really rendered from the other end. */
export class Wormhole implements Scene {
  readonly grade: Grade = { exposure: 1.1, bloom: 0.10, grain: 0.03 };
  readonly frozen = true;
  private material: RawShaderMaterial | null = null;
  private readonly v: View = { cam: new Vector3(), look: new Matrix3(), fov: 0.7, shift: new Vector2() };
  private readonly origin = new Vector3();

  constructor(private readonly beyond: Nebula) {}

  prepare(stage: Stage) {
    this.material ??= stage.material(WORMHOLE, {
      uSky: { value: stage.sky() }, uBeyond: { value: null }, uTurn: { value: new Matrix3() }, uL: { value: 8 }, uOut: { value: new Vector3(0, 0, 1) },
      uHalf: { value: 0.12 }, uLens: { value: 0.9 }, uGlow: { value: 0.35 },
    });
    return [this.material];
  }

  draw(stage: Stage, target: WebGLRenderTarget, p: number, narrow: boolean) {
    const m = this.prepare(stage)[0]!;
    const u = m.uniforms;
    // The view through the hole. Made on arrival, when the screen is still black.
    u.uBeyond!.value ??= this.beyond.bake(stage);
    const approach = smooth(0, 0.62, p), cross = smooth(0.55, 1, p);
    const l = mix(8.5, 1.5, approach) - cross * 9;
    const swing = mix(0.5, 0, smooth(0.1, 0.7, p));
    const out = u.uOut!.value as Vector3;
    out.set(Math.sin(swing), Math.sin(swing * 0.35), Math.cos(swing)).normalize();
    // Look at the hole while outside it; once through, look straight out of the far side.
    this.origin.set(0, 0, 0);
    this.v.cam.copy(out);
    lookAt(this.v.look, this.v.cam, this.origin, mix(0.25, 0, approach) + Math.sin(stage.time * 0.06) * 0.02);
    this.v.fov = mix(mix(0.6, 0.8, approach), 0.66, smooth(0.7, 1, p)) * (narrow ? 1.3 : 1);
    const centred = smooth(0.15, 0.6, p) - smooth(0.75, 1, p) * 0.999; // back off centre in time for the nebula
    this.v.shift.set(narrow ? 0 : mix(p < 0.6 ? 0.42 : 0.35, 0, centred), narrow ? mix(0.3, 0, centred) : 0);
    u.uL!.value = l;
    u.uGlow!.value = 0.35 * (1 - smooth(0.3, 0.55, p));
    // On the far side the ray leaves along -uOut, so turn that direction into the nebula's own view.
    (u.uTurn!.value as Matrix3).copy(TURN);
    stage.view(m, this.v, target);
    stage.pass(m, target);
  }
}

/** Lines up "straight on through" with the first view of the nebula scene. */
const TURN = (() => {
  const from = new Vector3(-2.3, 1.0, 6.6), to = new Vector3(0.2, 0, 0);
  const nebula = lookAt(new Matrix3(), from, to, 0.18);
  const here = lookAt(new Matrix3(), new Vector3(0, 0, 1), new Vector3(0, 0, 0), 0);
  return nebula.multiply(here.transpose());
})();

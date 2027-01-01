import type { RawShaderMaterial, WebGLRenderTarget } from "three";
import type { Grade, Stage } from "../stage";

export interface Scene {
  readonly grade: Grade;
  /** Nothing in it moves on its own, so pictures taken at rest can be averaged into a cleaner one. */
  readonly frozen?: boolean;
  /** Creates the shaders, so that they can be compiled before they are needed. */
  prepare(stage: Stage): RawShaderMaterial[];
  /** Draws the scene at `p`, from 0 (arriving) to 1 (leaving). `narrow` is true on tall, phone-like screens. */
  draw(stage: Stage, target: WebGLRenderTarget, p: number, narrow: boolean): void;
  dispose?(): void;
}

import {
  BufferAttribute, CustomBlending, DoubleSide, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Matrix3, Mesh, OneFactor, OneMinusSrcAlphaFactor,
  OrthographicCamera, RawShaderMaterial, Scene as ThreeScene, Vector2, Vector3, type WebGLRenderTarget,
} from "three";
import { BACKDROP, FIELD_FRAG, FIELD_VERT } from "./glsl/stars";
import type { Stage, View } from "./stage";

export interface Catalogue {
  count: number;
  place: Float32Array;
  light: Float32Array;
}

export function readCatalogue(buffer: ArrayBuffer): Catalogue {
  const view = new DataView(buffer);
  const count = view.getUint32(0, true);
  const place = new Float32Array(count * 3), light = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const o = 4 + i * 16;
    for (let k = 0; k < 3; k++) place[i * 3 + k] = view.getFloat32(o + k * 4, true);
    light[i * 2] = view.getInt16(o + 12, true) / 1000;
    light[i * 2 + 1] = view.getInt16(o + 14, true) / 1000;
  }
  return { count, place, light };
}

/** Lets a full-screen pass be laid over what is already drawn, using premultiplied alpha. */
export function over(material: RawShaderMaterial): RawShaderMaterial {
  material.blending = CustomBlending;
  material.blendSrc = material.blendSrcAlpha = OneFactor;
  material.blendDst = material.blendDstAlpha = OneMinusSrcAlphaFactor;
  material.transparent = true;
  return material;
}

/** The sky as seen from any point near the Sun, from real star positions. */
export class StarField {
  private readonly material: RawShaderMaterial;
  private readonly backdrop: RawShaderMaterial;
  private readonly scene = new ThreeScene();
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  constructor(stage: Stage, catalogue: Catalogue) {
    const g = new InstancedBufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute("aPlace", new InstancedBufferAttribute(catalogue.place, 3));
    g.setAttribute("aLight", new InstancedBufferAttribute(catalogue.light, 2));
    g.instanceCount = catalogue.count;
    this.material = new RawShaderMaterial({
      glslVersion: GLSL3, vertexShader: FIELD_VERT, fragmentShader: FIELD_FRAG, depthTest: false, depthWrite: false, transparent: true, side: DoubleSide,
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor,
      uniforms: { uCam: { value: new Vector3() }, uBefore: { value: new Vector3() }, uView: { value: new Matrix3() }, uFov: { value: 0.5 }, uShift: { value: new Vector2() }, uRes: { value: new Vector2() }, uGain: { value: 1 }, uHide: { value: 0.02 } },
    });
    const mesh = new Mesh(g, this.material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    this.backdrop = stage.material(BACKDROP, { uSky: { value: stage.sky() }, uFill: { value: 0 } });
  }

  async warm(stage: Stage) {
    await stage.renderer.compileAsync(this.scene, this.camera);
    await stage.compile([this.backdrop]);
    const v: View = { cam: new Vector3(), look: new Matrix3(), fov: 0.6, shift: new Vector2() };
    stage.warm((hidden) => this.draw(stage, hidden, v, v.cam, v.cam));
  }

  /** `v.cam` is ignored; `place` and `before` are in parsecs. */
  draw(stage: Stage, target: WebGLRenderTarget, v: View, place: Vector3, before: Vector3, o: { gain?: number; fill?: number; hide?: number; milky?: number } = {}) {
    this.backdrop.uniforms.uFill!.value = o.fill ?? 0;
    stage.view(this.backdrop, v, target);
    stage.pass(this.backdrop, target);
    const u = this.material.uniforms;
    (u.uCam!.value as Vector3).copy(place);
    (u.uBefore!.value as Vector3).copy(before);
    (u.uView!.value as Matrix3).copy(v.look);
    u.uFov!.value = v.fov;
    (u.uShift!.value as Vector2).copy(v.shift);
    (u.uRes!.value as Vector2).set(target.width, target.height);
    u.uGain!.value = o.gain ?? 1;
    u.uHide!.value = o.hide ?? 0.02;
    stage.renderer.setRenderTarget(target);
    stage.renderer.render(this.scene, this.camera);
  }
}

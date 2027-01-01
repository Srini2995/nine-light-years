import {
  BufferAttribute, BufferGeometry, ClampToEdgeWrapping, Data3DTexture, GLSL3, HalfFloatType, LinearFilter, Matrix3, Mesh, NoBlending,
  OrthographicCamera, RawShaderMaterial, RepeatWrapping, RGBAFormat, Scene as ThreeScene, UnsignedByteType, Vector2, Vector3,
  WebGLCubeRenderTarget, WebGLRenderer, WebGLRenderTarget, type IUniform, type Texture,
} from "three";
import { SKY_BAKE } from "./glsl/black-hole";
import { VERT } from "./glsl/common";
import { DOWN, FINAL, PRESENT, UP } from "./glsl/post";


export type Uniforms = Record<string, IUniform>;

/** What a scene needs to know to draw itself. */
export interface View {
  cam: Vector3;
  look: Matrix3;
  fov: number;
  shift: Vector2;
}

export interface Grade {
  exposure: number;
  bloom: number;
  grain: number;
}

const LEVELS = 6;

/** Owns the WebGL renderer and the few passes every scene shares. */
export class Stage {
  readonly renderer: WebGLRenderer;
  readonly noise: Data3DTexture;
  readonly size = new Vector2(1, 1);
  readonly output = new Vector2(1, 1);
  steps = 1;
  time = 0;
  /** Shared by every scene: see uJitter. */
  readonly jitter = new Vector3();
  private readonly quad: Mesh;
  private readonly quadScene = new ThreeScene();
  private readonly quadCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly down: RawShaderMaterial;
  private readonly up: RawShaderMaterial;
  private readonly final: RawShaderMaterial;
  private readonly shown: RawShaderMaterial;
  /** Enlarge small pictures with a sharper filter. Worth it where they are enlarged a lot. */
  crisp = false;
  private chain: WebGLRenderTarget[] = [];
  private back: WebGLRenderTarget[] = [];
  private mixed: WebGLRenderTarget | null = null;
  targets: [WebGLRenderTarget, WebGLRenderTarget] | null = null;
  private skyTarget: WebGLCubeRenderTarget | null = null;
  private hidden: WebGLRenderTarget | null = null;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance" });
    this.renderer.autoClear = false;
    this.renderer.setPixelRatio(1);
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";

    const bytes = new Uint8Array(32 * 32 * 32 * 4);
    let seed = 0x2f6e2b1;
    for (let i = 0; i < bytes.length; i++) {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      bytes[i] = (t ^ (t >>> 14)) & 255;
    }
    this.noise = new Data3DTexture(bytes, 32, 32, 32);
    this.noise.format = RGBAFormat;
    this.noise.type = UnsignedByteType;
    this.noise.minFilter = this.noise.magFilter = LinearFilter;
    this.noise.wrapS = this.noise.wrapT = this.noise.wrapR = RepeatWrapping;
    this.noise.unpackAlignment = 4;
    this.noise.needsUpdate = true;

    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.quad = new Mesh(geometry);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);

    this.down = this.material(DOWN, { uTex: { value: null }, uTexel: { value: new Vector2() }, uFirst: { value: 0 } }, false);
    this.up = this.material(UP, { uTex: { value: null }, uAdd: { value: null }, uTexel: { value: new Vector2() }, uSrc: { value: new Vector2() }, uMix: { value: 0.6 } }, false);
    this.final = this.material(FINAL, {
      uA: { value: null }, uB: { value: null }, uBloom: { value: null }, uRes: { value: new Vector2() }, uCross: { value: 0 }, uWarp: { value: 0 },
      uCentre: { value: new Vector2(0.5, 0.5) }, uExposure: { value: 1 }, uBloomAmount: { value: 0.1 }, uNegative: { value: 0 }, uFlash: { value: 0 }, uGrain: { value: 0.03 }, uSeed: { value: 0 }, uSmall: { value: new Vector2() },
    }, false);
    this.shown = this.material(PRESENT, { uA: { value: null }, uB: { value: null }, uRes: { value: new Vector2() }, uCross: { value: 0 }, uGrain: { value: 0 }, uSeed: { value: 0 } }, false);
  }

  /** Builds a material for a full-screen pass. The common uniforms are shared, so they only need setting once. */
  material(fragmentShader: string, uniforms: Uniforms = {}, common = true): RawShaderMaterial {
    const base: Uniforms = common
      ? { uRes: { value: new Vector2() }, uTime: { value: 0 }, uCam: { value: new Vector3() }, uView: { value: new Matrix3() }, uFov: { value: 0.5 }, uShift: { value: new Vector2() }, uNoise: { value: this.noise }, uSteps: { value: 1 }, uJitter: { value: this.jitter } }
      : {};
    return new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT, fragmentShader, uniforms: { ...base, ...uniforms }, depthTest: false, depthWrite: false, blending: NoBlending });
  }

  view(material: RawShaderMaterial, v: View, target: WebGLRenderTarget | null) {
    const u = material.uniforms;
    (u.uRes!.value as Vector2).set(target?.width ?? this.output.x, target?.height ?? this.output.y);
    u.uTime!.value = this.time;
    (u.uCam!.value as Vector3).copy(v.cam);
    (u.uView!.value as Matrix3).copy(v.look);
    u.uFov!.value = v.fov;
    (u.uShift!.value as Vector2).copy(v.shift);
    u.uSteps!.value = this.steps;
  }

  pass(material: RawShaderMaterial, target: WebGLRenderTarget | null, face?: number) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target, face);
    this.renderer.render(this.quadScene, this.quadCamera);
  }

  /** Compiles shaders in the background where the browser can, so that the first use does not stutter. */
  async compile(materials: RawShaderMaterial[]) {
    for (const m of materials) {
      this.quad.material = m;
      await this.renderer.compileAsync(this.quadScene, this.quadCamera);
    }
  }

  /** Draws once into a few hidden pixels. Graphics cards finish preparing a shader on its first real draw, and that can take 200 ms. */
  warm(draw: (hidden: WebGLRenderTarget) => void) {
    this.hidden ??= this.target(4, 4);
    draw(this.hidden);
  }

  target(w: number, h: number, type: typeof HalfFloatType | typeof UnsignedByteType = HalfFloatType): WebGLRenderTarget {
    return new WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), {
      type, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, depthBuffer: false, generateMipmaps: false,
    });
  }

  /** `scale` is how many rendered pixels there are per screen pixel. */
  resize(width: number, height: number, scale: number) {
    this.output.set(Math.round(width), Math.round(height));
    this.size.set(Math.max(2, Math.round(width * scale)), Math.max(2, Math.round(height * scale)));
    this.renderer.setSize(this.output.x, this.output.y, false);
    for (const t of [...(this.targets ?? []), ...this.chain, ...this.back, this.mixed]) t?.dispose();
    this.targets = [this.target(this.size.x, this.size.y), this.target(this.size.x, this.size.y)];
    this.chain = [];
    this.back = [];
    let w = this.size.x / 2, h = this.size.y / 2;
    for (let i = 0; i < LEVELS && Math.min(w, h) > 4; i++) {
      this.chain.push(this.target(w, h));
      if (i) this.back.push(this.target(w * 2, h * 2));
      w /= 2;
      h /= 2;
    }
  }

  /** The Milky Way as a cube map, drawn the first time it is needed. */
  sky(): Texture {
    if (!this.skyTarget) {
      const n = this.steps > 0.4 ? 640 : 384;
      this.skyTarget = new WebGLCubeRenderTarget(n, { type: HalfFloatType, format: RGBAFormat, generateMipmaps: false, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
      const m = this.material(SKY_BAKE, { uFace: { value: new Matrix3() }, uGalactic: { value: GALACTIC } });
      (m.uniforms.uRes!.value as Vector2).set(n, n);
      CUBE_FACES.forEach((f, i) => {
        (m.uniforms.uFace!.value as Matrix3).copy(f);
        this.pass(m, this.skyTarget as unknown as WebGLRenderTarget, i);
      });
      m.dispose();
    }
    return this.skyTarget.texture;
  }

  /** Bakes any view-from-a-point shader into a cube map. Used for what you see through the wormhole. */
  bakeCube(size: number, draw: (look: Matrix3, target: WebGLRenderTarget, face: number) => void): Texture {
    const t = new WebGLCubeRenderTarget(size, { type: HalfFloatType, format: RGBAFormat, generateMipmaps: false, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
    CUBE_FACES.forEach((f, i) => draw(f, t as unknown as WebGLRenderTarget, i));
    return t.texture;
  }

  compose(a: Texture, b: Texture, o: { cross: number; warp: number; negative: number; flash: number; centre: [number, number]; grade: Grade }, to: WebGLRenderTarget | null = null) {
    const f = this.final.uniforms;
    // Bloom works on whichever picture is dominant, or on a mix of both during a crossing.
    let src = o.cross > 0.5 ? b : a;
    if (o.cross > 0.02 && o.cross < 0.98) {
      this.mixed ??= this.target(this.size.x / 2, this.size.y / 2);
      this.up.uniforms.uTex!.value = b;
      this.up.uniforms.uAdd!.value = a;
      this.up.uniforms.uMix!.value = o.cross;
      (this.up.uniforms.uTexel!.value as Vector2).set(1 / this.mixed.width, 1 / this.mixed.height);
      (this.up.uniforms.uSrc!.value as Vector2).set(1 / this.size.x, 1 / this.size.y);
      this.pass(this.up, this.mixed);
      src = this.mixed.texture;
    }
    this.chain.forEach((t, i) => {
      this.down.uniforms.uTex!.value = src;
      this.down.uniforms.uFirst!.value = i ? 0 : 1;
      (this.down.uniforms.uTexel!.value as Vector2).set(1 / t.width, 1 / t.height);
      this.pass(this.down, t);
      src = t.texture;
    });
    this.up.uniforms.uMix!.value = 0.58;
    for (let i = this.chain.length - 1; i > 0; i--) {
      const small = src, big = this.chain[i - 1]!, out = this.back[i - 1]!;
      this.up.uniforms.uTex!.value = small;
      this.up.uniforms.uAdd!.value = big.texture;
      (this.up.uniforms.uTexel!.value as Vector2).set(1 / out.width, 1 / out.height);
      (this.up.uniforms.uSrc!.value as Vector2).set(1 / this.chain[i]!.width, 1 / this.chain[i]!.height);
      this.pass(this.up, out);
      src = out.texture;
    }
    f.uA!.value = a;
    f.uB!.value = b;
    f.uBloom!.value = src;
    (f.uRes!.value as Vector2).copy(this.output);
    f.uCross!.value = o.cross;
    f.uWarp!.value = o.warp;
    (f.uCentre!.value as Vector2).set(...o.centre);
    f.uExposure!.value = o.grade.exposure;
    f.uBloomAmount!.value = o.grade.bloom;
    f.uNegative!.value = o.negative;
    f.uFlash!.value = o.flash;
    f.uGrain!.value = o.grade.grain;
    f.uSeed!.value = (this.time * 61.7) % 97;
    const from = a.image as { width: number; height: number }, small = this.crisp && from.width < this.output.x * 0.9;
    (f.uSmall!.value as Vector2).set(small ? from.width : 0, small ? from.height : 0);
    this.pass(this.final, to);
  }

  /** Puts finished pictures on screen, part way from one to the next. */
  present(a: Texture, b: Texture, cross: number, grain: number, to: WebGLRenderTarget | null = null) {
    const u = this.shown.uniforms;
    u.uA!.value = a;
    u.uB!.value = b;
    (u.uRes!.value as Vector2).copy(this.output);
    u.uCross!.value = cross;
    u.uGrain!.value = grain;
    u.uSeed!.value = (this.time * 61.7) % 97;
    this.pass(this.shown, to);
  }

  dispose() {
    for (const t of [...(this.targets ?? []), ...this.chain, ...this.back, this.mixed]) t?.dispose();
    this.skyTarget?.dispose();
    this.hidden?.dispose();
    this.noise.dispose();
    this.renderer.dispose();
  }
}

/** Row-major helper: columns are right, up and forward for each cube face, in the order WebGL wants them. */
const face = (r: number[], u: number[], f: number[]) => new Matrix3().set(r[0]!, u[0]!, f[0]!, r[1]!, u[1]!, f[1]!, r[2]!, u[2]!, f[2]!);
const CUBE_FACES = [
  face([0, 0, -1], [0, -1, 0], [1, 0, 0]), face([0, 0, 1], [0, -1, 0], [-1, 0, 0]),
  face([1, 0, 0], [0, 0, 1], [0, 1, 0]), face([1, 0, 0], [0, 0, -1], [0, -1, 0]),
  face([1, 0, 0], [0, -1, 0], [0, 0, 1]), face([-1, 0, 0], [0, -1, 0], [0, 0, -1]),
];

/** Rotates equatorial directions (how star catalogues measure) into galactic ones (how the Milky Way lies). */
export const GALACTIC = new Matrix3().set(
  -0.0548755604, -0.8734370902, -0.4838350155,
  0.4941094279, -0.4448296300, 0.7469822445,
  -0.8676661490, -0.1980763734, 0.4559837762,
);

const F = new Vector3(), R = new Vector3(), U = new Vector3();
/** A camera matrix from a position, a point to look at, and a roll in radians. */
export function lookAt(out: Matrix3, from: Vector3, to: Vector3, roll = 0, worldUp = UP_Y): Matrix3 {
  F.subVectors(to, from).normalize();
  R.crossVectors(F, worldUp).normalize();
  U.crossVectors(R, F);
  const c = Math.cos(roll), s = Math.sin(roll);
  const rx = R.x * c + U.x * s, ry = R.y * c + U.y * s, rz = R.z * c + U.z * s;
  const ux = U.x * c - R.x * s, uy = U.y * c - R.y * s, uz = U.z * c - R.z * s;
  return out.set(rx, ux, -F.x, ry, uy, -F.y, rz, uz, -F.z);
}
const UP_Y = new Vector3(0, 1, 0);
export const UP_Z = new Vector3(0, 0, 1);

/** The sharpest useful canvas: every pixel the screen has, up to three per CSS pixel on a phone, and never more than its memory can take. */
export function screen(w: number, h: number, touch: boolean): number {
  const dpr = window.devicePixelRatio || 1;
  return touch ? Math.min(dpr, 3, Math.sqrt(4.2e6 / (w * h))) : Math.min(dpr, 2);
}

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

import { Matrix3, Vector2, Vector3, type RawShaderMaterial, type WebGLRenderTarget } from "three";
import { over } from "../field";
import { COMET } from "../glsl/comet";
import { HOME } from "../glsl/earth";
import { PULSAR } from "../glsl/pulsar";
import { SATURN } from "../glsl/saturn";
import { VOYAGER } from "../glsl/voyager";
import { lookAt, mix, smooth, UP_Z, type Stage, type View } from "../stage";
import { BlackHole } from "./black-hole";
import { Nebula } from "./nebula";
import { PLACES, type Shared } from "./shared";
import { StarStop, type Body } from "./star-stop";
import type { Scene } from "./types";
import { Wormhole } from "./wormhole";

export type SceneId = "hole" | "worm" | "orion" | "geminga" | "betelgeuse" | "sirius" | "luhman" | "barnard" | "centauri" | "oort" | "voyager" | "saturn" | "earth";

const V = new Vector3(), W = new Vector3();
/** Puts something in front of the camera: right, up and ahead, in the same units as its size. */
function ahead(out: Vector3, v: View, x: number, y: number, z: number) {
  return out.set(x, y, -z).applyMatrix3(v.look);
}
const spin = (axis: Vector3, angle: number) => {
  const { x, y, z } = axis, c = Math.cos(angle), s = Math.sin(angle), t = 1 - c;
  return new Matrix3().set(t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c);
};

export function buildScenes(shared: Shared): Record<SceneId, Scene> {
  const P = PLACES, orion = new Nebula();
  const none: Body = { at: [0, 0, 1], r: 0, heat: 5000, kind: 0, power: 0 };

  let pulsar: RawShaderMaterial | null = null;
  const pulsarMaterial = (s: Stage) => (pulsar ??= over(s.material(PULSAR, { uAt: { value: new Vector3() }, uR: { value: 0.5 }, uAxis: { value: new Vector3(0, 0, 1) }, uSpin: { value: new Vector3(0, 0, 1) }, uBeam: { value: 1 } })));
  const geminga = new StarStop(shared, {
    place: P.geminga, from: P.orion, to: P.betelgeuse, a: none, aside: [0.06, -0.10], fill: 0.55, gain: 0.8, bloom: 0.14,
    warm: (s) => [pulsarMaterial(s)],
    extra(stage, target, v, near, _p, narrow) {
      if (near < 0.01) return;
      const m = pulsarMaterial(stage), u = m.uniforms;
      const far = 1 / Math.max(near, 0.02);
      ahead(u.uAt!.value as Vector3, v, (narrow ? 0 : 3.1) * far, (narrow ? 2.6 : 0.15) * far, 10.5 * far);
      u.uR!.value = 0.62;
      // It really turns 4.2 times a second. Shown sixteen times slower, because flashing that fast is not safe to watch.
      const angle = (stage.time * Math.PI * 2 * 4.2175) / 16;
      ahead(W, v, 0.34, 0.90, 0.26).normalize();
      (u.uSpin!.value as Vector3).copy(W);
      const side = ahead(new Vector3(), v, 1, -0.2, -0.3);
      side.addScaledVector(W, -side.dot(W)).normalize();
      const up = new Vector3().crossVectors(W, side);
      (u.uAxis!.value as Vector3).copy(W).multiplyScalar(0.55).addScaledVector(side, Math.cos(angle) * 0.835).addScaledVector(up, Math.sin(angle) * 0.835).normalize();
      u.uBeam!.value = near;
      stage.view(m, v, target);
      stage.pass(m, target);
    },
  });

  const betelgeuse = new StarStop(shared, {
    place: P.betelgeuse, from: P.geminga, to: P.sirius, a: { at: [4.6, -0.2, 8.0], r: 3.7, heat: 3500, kind: 1, power: 1.9 }, aside: [0.11, -0.14], orbit: 0.3, fill: 0.45, gain: 0.8, nova: true, exposure: 0.95, bloom: 0.16,
  });
  const sirius = new StarStop(shared, {
    place: P.sirius, from: P.betelgeuse, to: P.luhman, a: { at: [2.7, 0.55, 7.2], r: 1.15, heat: 9900, kind: 0, power: 5.2 }, b: { at: [-0.35, -1.15, 6.6], r: 0.035, heat: 25000, kind: 0, power: 9 }, aside: [0.06, -0.16], exposure: 0.8, bloom: 0.20,
  });
  const luhman = new StarStop(shared, {
    place: P.luhman, from: P.sirius, to: P.barnard, a: { at: [2.5, 0.35, 6.4], r: 1.42, heat: 1300, kind: 2, power: 1.7 }, b: { at: [0.35, -0.75, 9.2], r: 1.12, heat: 1220, kind: 2, power: 1.4 }, aside: [0.07, -0.20], orbit: 0.5, bloom: 0.10,
  });
  const barnard = new StarStop(shared, {
    place: P.barnard, from: P.luhman, to: P.centauri, a: { at: [2.6, -0.25, 6.2], r: 1.7, heat: 2950, kind: 0, power: 2.1 }, aside: [0.05, -0.16], orbit: 0.7, bloom: 0.12,
  });
  const centauri = new StarStop(shared, {
    place: P.centauri, from: P.barnard, to: P.oort, a: { at: [3.3, 0.55, 7.0], r: 1.55, heat: 5790, kind: 0, power: 3.6 }, b: { at: [0.75, -0.95, 10.5], r: 1.1, heat: 5100, kind: 0, power: 2.8 }, aside: [0.06, -0.18], orbit: 0.55, exposure: 0.9, bloom: 0.15,
  });

  let comet: RawShaderMaterial | null = null;
  const cometMaterial = (s: Stage) => (comet ??= over(s.material(COMET, { uAt: { value: new Vector3() }, uR: { value: 1 }, uSun: { value: new Vector3() }, uSpin: { value: new Matrix3() } })));
  const oort = new StarStop(shared, {
    place: P.oort, from: P.centauri, to: P.voyager, a: none, aside: [0.05, -0.16], bloom: 0.08, exposure: 1.15,
    warm: (s) => [cometMaterial(s)],
    extra(stage, target, v, near, p, narrow) {
      if (near < 0.01) return;
      const m = cometMaterial(stage), u = m.uniforms, far = 1 / Math.max(near, 0.02);
      ahead(u.uAt!.value as Vector3, v, (narrow ? 0.1 : 1.9) * far + (p > 0.74 ? smooth(0.74, 1, p) * 6 : 0), (narrow ? 1.35 : -0.05) * far, 4.6 * far);
      u.uR!.value = 1.3;
      // Lit from the side a little, or it would be a black shape against black.
      (u.uSun!.value as Vector3).copy(ahead(W, v, -0.82, 0.50, -0.34)).normalize();
      (u.uSpin!.value as Matrix3).copy(spin(new Vector3(0.36, 0.48, 0.8), stage.time * 0.05 + p * 1.4 + 0.6));
      stage.view(m, v, target);
      stage.pass(m, target);
    },
  });

  let probe: RawShaderMaterial | null = null;
  const probeMaterial = (s: Stage) => (probe ??= over(s.material(VOYAGER, { uAt: { value: new Vector3() }, uScale: { value: 1 }, uSun: { value: new Vector3() }, uSpin: { value: new Matrix3() } })));
  const voyager = new StarStop(shared, {
    place: P.voyager, from: P.oort, to: P.saturn, a: none, aside: [0.07, -0.18], bloom: 0.09, exposure: 1.1,
    warm: (s) => [probeMaterial(s)],
    extra(stage, target, v, near, p, narrow) {
      if (near < 0.01) return;
      const m = probeMaterial(stage), u = m.uniforms, far = 1 / Math.max(near, 0.02);
      ahead(u.uAt!.value as Vector3, v, (narrow ? 0.4 : 2.5) * far, (narrow ? 2.6 : 0.2) * far, 9.4 * far);
      u.uScale!.value = 1;
      (u.uSun!.value as Vector3).copy(ahead(W, v, -0.70, 0.42, -0.55)).normalize();
      // The dish keeps pointing home, across the picture.
      const yaw = mix(0.95, 1.45, p) + Math.sin(stage.time * 0.07) * 0.03, frame = new Matrix3();
      const z = ahead(new Vector3(), v, -Math.sin(yaw), 0.26, -Math.cos(yaw) * 0.55).normalize(), y = ahead(new Vector3(), v, 0.34, 1, 0.55);
      y.addScaledVector(z, -y.dot(z)).normalize();
      const x = new Vector3().crossVectors(y, z);
      frame.set(x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z);
      (u.uSpin!.value as Matrix3).copy(frame);
      stage.view(m, v, target);
      stage.pass(m, target);
    },
  });

  let ringed: RawShaderMaterial | null = null;
  const ringedMaterial = (s: Stage) => (ringed ??= over(s.material(SATURN, { uAt: { value: new Vector3() }, uR: { value: 1 }, uSun: { value: new Vector3() }, uTilt: { value: new Matrix3() } })));
  const saturn = new StarStop(shared, {
    place: P.saturn, from: P.voyager, to: P.earth, a: none, aside: [0.05, -0.20], bloom: 0.09, exposure: 1.05,
    warm: (s) => [ringedMaterial(s)],
    extra(stage, target, v, near, p, narrow) {
      if (near < 0.01) return;
      const m = ringedMaterial(stage), u = m.uniforms, far = 1 / Math.max(near, 0.02);
      const pass = smooth(0.2, 0.95, p);
      ahead(u.uAt!.value as Vector3, v, mix(narrow ? 0 : 3.1, narrow ? 0.2 : 2.3, pass) * far, mix(narrow ? 1.9 : 0.35, narrow ? 1.7 : -0.15, pass) * far, mix(7.4, 4.3, pass) * far);
      u.uR!.value = 1.5;
      (u.uSun!.value as Vector3).copy(ahead(W, v, -0.86, 0.36, -0.30)).normalize();
      const z = ahead(new Vector3(), v, mix(-0.30, -0.12, pass), 1, mix(-0.34, -0.12, pass)).normalize(), x = ahead(new Vector3(), v, 1, 0, 0);
      x.addScaledVector(z, -x.dot(z)).normalize();
      const y = new Vector3().crossVectors(z, x);
      (u.uTilt!.value as Matrix3).set(x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z);
      stage.view(m, v, target);
      stage.pass(m, target);
    },
  });

  return { hole: new BlackHole(), worm: new Wormhole(orion), orion, geminga, betelgeuse, sirius, luhman, barnard, centauri, oort, voyager, saturn, earth: new Earth(shared) };
}

/** The last scene: past the Moon, down to the night side of Earth, with Orion standing over Bengaluru. */
export class Earth implements Scene {
  readonly grade = { exposure: 1.05, bloom: 0.12, grain: 0.028 };
  private material: RawShaderMaterial | null = null;
  private readonly v: View = { cam: new Vector3(), look: new Matrix3(), fov: 0.62, shift: new Vector2() };

  constructor(private readonly shared: Shared) {}

  prepare(stage: Stage) {
    void this.shared.load(stage);
    this.material ??= over(stage.material(HOME, {
      uDay: { value: this.shared.map(stage, "earth-day") }, uNight: { value: this.shared.map(stage, "earth-night") }, uMoonMap: { value: this.shared.map(stage, "moon") },
      uEarth: { value: new Vector3() }, uGlobe: { value: new Matrix3() }, uSun: { value: new Vector3() }, uMoon: { value: { x: 0, y: 0, z: 1, w: 0 } }, uLights: { value: 1 }, uCity: { value: CITY }, uPing: { value: 0 },
    }));
    return [this.material];
  }

  /** The view never turns in this scene, so the page can work out once where each named star will be. */
  static aim(v: View, narrow: boolean) {
    const ra = narrow ? 1.605 : 1.655, dec = narrow ? -0.40 : -0.165;
    lookAt(v.look, new Vector3(), V.set(Math.cos(ra) * Math.cos(dec), Math.sin(ra) * Math.cos(dec), Math.sin(dec)), 0, UP_Z);
    v.fov = narrow ? 0.80 : 0.66;
  }

  draw(stage: Stage, target: WebGLRenderTarget, p: number, narrow: boolean) {
    const m = this.prepare(stage)[0]!, u = m.uniforms, v = this.v;
    u.uDay!.value = this.shared.map(stage, "earth-day");
    u.uNight!.value = this.shared.map(stage, "earth-night");
    u.uMoonMap!.value = this.shared.map(stage, "moon");

    // Face Orion: the direction we came from. From Bengaluru on a January night it stands high in the sky.
    Earth.aim(v, narrow);
    this.shared.field?.draw(stage, target, v, new Vector3(0, 0, 1e-7), new Vector3(0, 0, 1e-7), { gain: mix(1, 1.35, smooth(0.4, 0.8, p)), hide: 1e-6 });

    const arrive = smooth(0, 0.62, p), settle = smooth(0.45, 0.9, p);
    // Earth rises from a small disc to a horizon across the bottom of the screen.
    const dist = mix(26, 1.42, Math.pow(arrive, 0.42)) - settle * 0.10;
    const drop = mix(0.02, narrow ? 1.08 : 1.42, smooth(0.12, 0.72, p));
    ahead(u.uEarth!.value as Vector3, v, mix(narrow ? 0 : 0.10, 0, arrive) * dist, -Math.sin(drop * 0.82) * dist, Math.cos(drop * 0.82) * dist);
    // Turn the globe so that Bengaluru sits near the top of the visible cap, facing us.
    const e = V.copy(u.uEarth!.value as Vector3).negate().normalize();
    const tip = ahead(new Vector3(), v, 0, 1, 0);
    tip.addScaledVector(e, -tip.dot(e)).normalize();
    const lift = mix(0.05, narrow ? 0.44 : 0.38, arrive), right = new Vector3().crossVectors(tip, e).normalize();
    const zen = e.clone().multiplyScalar(Math.cos(lift)).addScaledVector(tip, Math.sin(lift));      // straight up from Bengaluru
    zen.addScaledVector(right, mix(0.35, narrow ? 0 : -0.10, arrive)).normalize();
    const north = tip.clone().addScaledVector(zen, -tip.dot(zen)).normalize();
    const east = new Vector3().crossVectors(north, zen).normalize();
    // Local axes in Earth's frame, then line the two sets up.
    const up = CITY, n = new Vector3(0, 0, 1).addScaledVector(up, -up.z).normalize(), ee = new Vector3().crossVectors(n, up).normalize();
    const world = new Matrix3().set(east.x, north.x, zen.x, east.y, north.y, zen.y, east.z, north.z, zen.z);
    const local = new Matrix3().set(ee.x, n.x, up.x, ee.y, n.y, up.y, ee.z, n.z, up.z);
    (u.uGlobe!.value as Matrix3).copy(world.multiply(local.transpose()));
    // The Sun waits behind the limb, and starts to rise at the very end.
    const dawn = mix(-0.62, narrow ? -0.03 : -0.33, smooth(0.5, 1, p));
    (u.uSun!.value as Vector3).copy(ahead(new Vector3(), v, mix(-0.95, -0.62, arrive), mix(0.20, dawn - 0.10, arrive), 1)).normalize();
    // The Moon slides past close by.
    const by = smooth(0, 0.42, p), moon = ahead(new Vector3(), v, mix(narrow ? 0.5 : 1.35, narrow ? 3.4 : 5.2, by * by), mix(narrow ? 1.2 : 0.30, 1.9, by), mix(6.2, 2.0, by));
    Object.assign(u.uMoon!.value as object, { x: moon.x, y: moon.y, z: moon.z, w: 0.98 });
    u.uLights!.value = smooth(0.1, 0.5, p);
    u.uPing!.value = (stage.time * 0.28) % 1;
    stage.view(m, v, target);
    stage.pass(m, target);
  }
}
const CITY = (() => {
  const lat = (12.9716 * Math.PI) / 180, lon = (77.5946 * Math.PI) / 180;
  return new Vector3(Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat));
})();

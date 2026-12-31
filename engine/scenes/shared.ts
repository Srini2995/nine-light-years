import { DataTexture, LinearFilter, LinearMipmapLinearFilter, Matrix3, Quaternion, Matrix4, RepeatWrapping, Texture, TextureLoader, Vector2, Vector3, Vector4, ClampToEdgeWrapping, type RawShaderMaterial } from "three";
import { over, readCatalogue, StarField } from "../field";
import { BODIES, SUPERNOVA } from "../glsl/stars";
import type { Stage, View } from "../stage";

/** Things several scenes share: the star field, the star-surface shader, and the picture maps of Earth and the Moon. */
export class Shared {
  field: StarField | null = null;
  bodies: RawShaderMaterial | null = null;
  nova: RawShaderMaterial | null = null;
  private readonly blank = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  private readonly maps = new Map<string, Texture>();
  private catalogue: Promise<void> | null = null;
  /** Seconds since the visitor blew Betelgeuse up, or -1. */
  boom = -1;
  /** Where the Sun is on screen, for the "home" marker: x and y from 0 to 1, or null when it is out of view. */
  readonly home = { x: 0, y: 0, on: false };

  constructor(private readonly base = "") {
    this.blank.needsUpdate = true;
  }

  load(stage: Stage): Promise<void> {
    this.catalogue ??= fetch(`${this.base}/data/stars.bin`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`stars.bin: ${r.status}`))))
      .then((b) => {
        this.field = new StarField(stage, readCatalogue(b));
      });
    return this.catalogue;
  }

  body(stage: Stage) {
    return (this.bodies ??= over(stage.material(BODIES, { uA: { value: new Vector4(0, 0, 1, 0) }, uB: { value: new Vector4(0, 0, 1, 0) }, uHeat: { value: new Vector2() }, uKind: { value: new Vector2() }, uPower: { value: new Vector2(1, 1) }, uShade: { value: 1 } })));
  }

  supernova(stage: Stage) {
    return (this.nova ??= over(stage.material(SUPERNOVA, { uAt: { value: new Vector3() }, uSize: { value: 1 }, uBoom: { value: 0 } })));
  }

  map(stage: Stage, name: string): Texture {
    let t = this.maps.get(name);
    if (!t) {
      t = this.blank as Texture;
      this.maps.set(name, t);
      new TextureLoader().load(`${this.base}/textures/${name}.webp`, (loaded) => {
        loaded.wrapS = RepeatWrapping;
        loaded.wrapT = ClampToEdgeWrapping;
        loaded.minFilter = LinearMipmapLinearFilter;
        loaded.magFilter = LinearFilter;
        loaded.anisotropy = 4;
        loaded.flipY = true;
        // Unpack and upload it now, away from the moment it first appears.
        const show = () => {
          stage.renderer.initTexture(loaded);
          this.maps.set(name, loaded);
        };
        (loaded.image as HTMLImageElement).decode().then(show, show);
      });
    }
    return t;
  }

  /** Works out where the Sun would be on screen, looking from `place` (in parsecs). */
  mark(place: Vector3, v: View, aspect: number) {
    HOME.copy(place).negate().applyMatrix3(INV.copy(v.look).transpose());
    this.home.on = HOME.z < 0;
    if (this.home.on) {
      this.home.x = ((HOME.x / -HOME.z / v.fov + v.shift.x) / aspect) * 0.5 + 0.5;
      this.home.y = 0.5 - (HOME.y / -HOME.z / v.fov + v.shift.y) * 0.5;
      this.home.on = this.home.x > 0.02 && this.home.x < 0.98 && this.home.y > 0.06 && this.home.y < 0.94;
    }
  }
}
const HOME = new Vector3(), INV = new Matrix3();

const QA = new Quaternion(), QB = new Quaternion(), M4 = new Matrix4();
/** Turns smoothly from one camera direction to another, the short way round. */
export function blendLook(out: Matrix3, a: Matrix3, b: Matrix3, t: number): Matrix3 {
  if (t <= 0) return out.copy(a);
  if (t >= 1) return out.copy(b);
  QA.setFromRotationMatrix(M4.setFromMatrix3(a));
  QB.setFromRotationMatrix(M4.setFromMatrix3(b));
  return out.setFromMatrix4(M4.makeRotationFromQuaternion(QA.slerp(QB, t)));
}

/** Right ascension and declination in degrees, and light years, to parsecs from the Sun. */
export function position(ra: number, dec: number, ly: number): Vector3 {
  const a = (ra * Math.PI) / 180, d = (dec * Math.PI) / 180, r = ly / 3.261563777;
  return new Vector3(r * Math.cos(d) * Math.cos(a), r * Math.cos(d) * Math.sin(a), r * Math.sin(d));
}

export const PLACES = {
  orion: position(83.822, -5.391, 1344),
  geminga: position(98.476, 17.77, 815),
  betelgeuse: position(88.793, 7.407, 548),
  sirius: position(101.287, -16.716, 8.7094),
  luhman: position(162.329, -53.319, 6.5102),
  barnard: position(269.452, 4.693, 5.9629),
  centauri: position(219.902, -60.834, 4.3441),
  oort: position(200, -35, 1.0),
  voyager: position(258.6, 12.4, 0.00274),
  saturn: position(0, 0, 0.00015),
  earth: position(0, 0, 0.0000001),
} as const;

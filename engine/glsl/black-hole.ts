import { HEAD } from "./common";

/**
 * A black hole that does not spin, ray traced per pixel.
 *
 * Lengths are in Schwarzschild radii, so the horizon is at r = 1, light can circle at 1.5 and the disc starts at 3.
 * For a light ray with angular momentum h, Schwarzschild's geometry reduces to one extra pull in flat space:
 *     acceleration = -1.5 h² r̂ / r⁴
 */
export const BLACK_HOLE = /* glsl */ `${HEAD}
uniform samplerCube uSky;
uniform float uDisk;      // 0 hides the disc
uniform float uDoppler;   // 1 is what physics says, 0 is what most films do
uniform vec3 uCompanion;  // where the blue supergiant sits
uniform float uCompanionR;
uniform float uFade;

const float R_IN = 3.0, R_OUT = 13.0;

vec2 diskNoise(float r, float phi, float t) {
  // Gas orbits faster near the hole, so a pattern would wind up for ever. Two copies take turns instead.
  float spin = sqrt(0.5 / (r * r * r));
  float T = 46.0;
  vec2 acc = vec2(0.0);
  for (int i = 0; i < 2; i++) {
    float k = fract(t / T + float(i) * 0.5);
    float w = 1.0 - abs(2.0 * k - 1.0);
    float a = phi - spin * k * T * 1.0 + float(i) * 2.1;
    vec3 q = vec3(r * 2.1, cos(a) * r * 0.42, sin(a) * r * 0.42);
    vec3 warp = noise4(q * 0.55 + 4.0).xyz - 0.5;
    float broad = fbm(q * vec3(1.0, 1.4, 1.4) + warp * 2.4, 5);
    float thread = fbm(vec3(r * 9.0, cos(a) * r * 0.55, sin(a) * r * 0.55) + warp * 2.0, 4);
    acc += w * vec2(broad, thread);
  }
  return acc;
}

vec4 diskColor(vec3 p, vec3 v, float r) {
  float phi = atan(p.z, p.x);
  vec2 n = diskNoise(r, phi, uTime);
  float edge = smoothstep(R_IN, R_IN + 0.35, r) * smoothstep(R_OUT, R_OUT - 6.5, r);
  float rings = 0.5 + 0.5 * sin(r * 5.3 + n.x * 5.0);
  float density = edge * smoothstep(0.30, 0.74, n.x * 0.72 + n.y * 0.42) * (0.25 + 1.35 * smoothstep(0.28, 0.75, n.y)) * mix(0.7, 1.15, rings);

  // Redshift: the pull of the hole, and the speed of the gas towards or away from you.
  float omega = sqrt(0.5 / (r * r * r));
  float lz = -(p.z * v.x - p.x * v.z);
  float g = sqrt(max(1.0 - 1.5 / r, 0.02)) / max(1.0 + omega * lz, 0.15);
  g /= sqrt(max(1.0 - 1.0 / max(length(uCam), 1.02), 0.3));
  float seen = mix(1.0, g, uDoppler);

  float x = R_IN / r;
  float T = 6300.0 * pow(x, 0.80) * pow(max(1.0 - sqrt(x) * 0.985, 0.0), 0.25) * 1.55;
  vec3 c = blackbody(T * mix(1.0, seen, 0.9));
  c = mix(vec3(dot(c, vec3(0.3, 0.6, 0.1))), c, 1.25);
  float power = pow(T / 5200.0, 3.0) * pow(seen, 3.6) * 7.0;
  return vec4(max(c, 0.0) * power * (0.12 + 1.9 * density * density + 0.7 * density), clamp(density * 1.5, 0.0, 0.97) * edge);
}

void main() {
  vec3 rd = lookRay();
  vec3 x = uCam;
  float r = length(x);
  if (r <= 1.0008) { outColor = vec4(0.0, 0.0, 0.0, 1.0); return; }

  // A camera hovering this close sees angles differently from flat space: sideways parts of a ray are stretched.
  vec3 up = x / r;
  float cosA = dot(rd, up);
  vec3 v = cosA * up + (rd - cosA * up) / sqrt(1.0 - 1.0 / r);
  vec3 hv = cross(x, v);
  float h2 = dot(hv, hv);

  vec3 col = vec3(0.0);
  float through = 1.0;
  bool caught = false;
  float jitter = mix(0.85, 1.0, dither());
  float far = max(26.0, r + 2.0);
  int steps = int(mix(80.0, 190.0, uSteps));
  float minR = 1e3;

  for (int i = 0; i < steps; i++) {
    float r2 = dot(x, x);
    r = sqrt(r2);
    minR = min(minR, r);
    if (r < 1.0005) { caught = true; break; }
    if (r > far && dot(x, v) > 0.0) break;
    float dt = clamp(r * 0.11 * mix(1.5, 1.0, uSteps), 0.03, 2.2) * jitter;
    if (r < 2.6) dt *= 0.62;
    dt /= max(1.0, length(v));
    vec3 a = -1.5 * h2 * x / (r2 * r2 * r);
    vec3 vh = v + a * dt * 0.5;
    vec3 xn = x + vh * dt;
    float n2 = dot(xn, xn);
    v = vh - 1.5 * h2 * xn / (n2 * n2 * sqrt(n2)) * dt * 0.5;

    if (uDisk > 0.0) {
      if (x.y * xn.y < 0.0) {
        vec3 p = mix(x, xn, x.y / (x.y - xn.y));
        float pr = length(p.xz);
        if (pr > R_IN && pr < R_OUT) {
          vec4 d = diskColor(p, v, pr);
          col += through * d.rgb * d.a * uDisk;
          through *= 1.0 - d.a * uDisk;
        }
      }
      // A thin haze above and below the disc, so that it has a body when seen from the side.
      vec3 m = 0.5 * (x + xn);
      float mr = length(m.xz);
      float haze = exp(-abs(m.y) / (0.045 * mr)) * smoothstep(R_IN - 0.3, R_IN + 1.2, mr) * smoothstep(R_OUT, 4.5, mr);
      if (haze > 0.002) {
        float lz = -(m.z * v.x - m.x * v.z);
        float g = mix(1.0, sqrt(max(1.0 - 1.5 / mr, 0.02)) / max(1.0 + sqrt(0.5 / (mr * mr * mr)) * lz, 0.2), uDoppler);
        col += through * blackbody(3900.0 * g) * haze * dt * 0.075 * pow(g, 3.0) * uDisk;
      }
    }
    x = xn;
    if (through < 0.01) break;
  }

  if (!caught && through > 0.01) {
    vec3 d = normalize(v);
    float spread = clamp(length(fwidth(d)) * 0.5, 0.0004, 0.02);
    vec3 sky = texture(uSky, d).rgb + inventedStars(d, spread);

    // The companion star, met by the last straight part of the ray.
    vec3 oc = x - uCompanion;
    float b = dot(oc, d), c = dot(oc, oc) - uCompanionR * uCompanionR, q = b * b - c;
    float miss = length(oc - b * d) / uCompanionR;
    vec3 blue = vec3(0.42, 0.60, 1.0);
    if (q > 0.0 && b < 0.0) {
      vec3 n = (oc + d * (-b - sqrt(q))) / uCompanionR;
      float mu = max(-dot(n, d), 0.0);
      float grain = fbm(n * 7.0 + uTime * 0.02, 4);
      sky = mix(blue * vec3(0.55, 0.75, 1.0), vec3(0.62, 0.78, 1.0), mu) * (0.30 + 0.75 * mu) * (0.35 + 1.25 * grain) * 1.9;
    } else if (b < 0.0) {
      sky += blue * (0.34 * exp(-(miss - 1.0) * 6.0) + 0.045 / (miss * miss * miss));
    }
    col += through * sky;
  }
  outColor = vec4(col * uFade, 1.0);
}
`;

/** Bakes the Milky Way once into a cube map, because looking it up is far cheaper than working it out per ray. */
export const SKY_BAKE = /* glsl */ `${HEAD}
uniform mat3 uFace;
uniform mat3 uGalactic;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes * 2.0 - 1.0;
  outColor = vec4(milkyWay(normalize(uGalactic * (uFace * vec3(uv, 1.0)))), 1.0);
}
`;

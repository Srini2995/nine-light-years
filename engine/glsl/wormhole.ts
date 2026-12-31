import { HEAD } from "./common";

/**
 * A wormhole, following "Visualizing Interstellar's Wormhole" (James, von Tunzelmann, Franklin and Thorne, 2015).
 *
 * `l` is the distance through the hole: positive on our side, negative on the other. shape() is the radius there.
 * Each ray stays in one plane, so two numbers are enough to follow it: l, and the angle around the hole.
 */
export const WORMHOLE = /* glsl */ `${HEAD}
uniform samplerCube uSky;
uniform samplerCube uBeyond;
uniform mat3 uTurn;      // how the far side is rotated against ours
uniform float uL;        // where the camera is, along the hole
uniform vec3 uOut;       // direction from the hole to the camera
uniform float uHalf;     // half the length of the tunnel
uniform float uLens;     // how gently space opens out
uniform float uGlow;

float shape(float l, out float slope) {
  float x = 2.0 * (abs(l) - uHalf) / (PI * uLens);
  if (x <= 0.0) { slope = 0.0; return 1.0; }
  slope = sign(l) * 2.0 / PI * atan(x);
  return 1.0 + uLens * (x * atan(x) - 0.5 * log(1.0 + x * x));
}

void main() {
  vec3 rd = lookRay();
  float slope;
  float r = shape(uL, slope);
  // uOut points away from the hole on our side; on the far side "outwards" is the direction of falling l.
  float c = dot(rd, uOut);
  vec3 t = rd - c * uOut;
  float s = length(t);
  t = s > 1e-5 ? t / s : vec3(0.0);
  float b = r * s, l = uL, pl = c, phi = 0.0;
  int steps = int(mix(70.0, 150.0, uSteps));
  float rim = 0.0;
  for (int i = 0; i < steps; i++) {
    float dt = clamp(0.055 * r * r, 0.012, 1.6);
    float f0 = b * b * slope / (r * r * r);
    float mid = pl + f0 * dt * 0.5;
    float ln = l + mid * dt;
    float rn = shape(ln, slope);
    phi += b * dt / (0.5 * (r * r + rn * rn));
    pl = mid + b * b * slope / (rn * rn * rn) * dt * 0.5;
    l = ln; r = rn;
    rim += dt * exp(-(r - 1.0) * 9.0);
    if (abs(l) > 34.0) break;
  }
  vec3 e = cos(phi) * uOut + sin(phi) * t;
  vec3 q = -sin(phi) * uOut + cos(phi) * t;
  vec3 col;
  float spread;
  if (l > 0.0) {
    vec3 d = normalize(pl * e + b / r * q);
    spread = clamp(length(fwidth(d)) * 0.5, 0.0004, 0.02);
    col = texture(uSky, d).rgb * 1.6 + inventedStars(d, spread);
  } else {
    // Going straight through should mean straight ahead, so the outward direction is flipped into "forwards".
    vec3 d = normalize(-pl * e + b / r * q);
    d = uTurn * (d - 2.0 * dot(d, uOut) * uOut);
    spread = clamp(length(fwidth(d)) * 0.5, 0.0004, 0.02);
    col = texture(uBeyond, d).rgb + inventedStars(d, spread) * 0.5;
  }
  // Light that lingers in the throat. Artistic: a real one would show nothing but the view.
  col += vec3(0.55, 0.72, 1.0) * uGlow * 0.012 * min(rim, 9.0);
  outColor = vec4(col, 1.0);
}
`;

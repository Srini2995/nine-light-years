import { HEAD } from "./common";

/** A sleeping comet in the Oort Cloud. No tail: out here the Sun is only a bright star, and nothing melts. */
export const COMET = /* glsl */ `${HEAD}
uniform vec3 uAt;
uniform float uR;
uniform vec3 uSun;
uniform mat3 uSpin;

float map(vec3 p) {
  vec3 q = p;
  // Two lobes that touched long ago and stuck, like comet 67P.
  float a = length((q - vec3(-0.42, 0.0, 0.0)) * vec3(0.92, 1.06, 1.12)) - 0.66;
  float b = length((q - vec3(0.56, 0.12, 0.05)) * vec3(1.0, 1.14, 1.05)) - 0.46;
  float k = 0.22, h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  float d = mix(b, a, h) - k * h * (1.0 - h);
  d += (fbm(q * 2.6 + 4.0, 3) - 0.45) * 0.26;
  return d;
}
float fine(vec3 p) {
  float d = map(p);
  vec3 c = floor(p * 3.1), f = fract(p * 3.1);
  // Pits, scattered.
  vec4 n = noise4(c * 0.37 + 1.3);
  float pit = length(f - 0.3 - 0.4 * n.xyz);
  d += 0.045 * smoothstep(0.42, 0.18, pit) * step(0.5, n.w);
  return d + (1.0 - abs(2.0 * fbm(p * 7.0, 4) - 1.0)) * 0.045 - fbm(p * 23.0, 3) * 0.022;
}

void main() {
  vec3 rd = lookRay();
  vec3 ro = -uAt / uR * 1.0;
  ro = ro * uSpin; vec3 d = rd * uSpin; vec3 sun = uSun * uSpin;
  float b = dot(ro, d), h = b * b - dot(ro, ro) + 1.9;
  if (h < 0.0) { outColor = vec4(0.0); return; }
  float t = max(-b - sqrt(h), 0.0), end = -b + sqrt(h);
  bool hit = false;
  for (int i = 0; i < 90; i++) {
    float m = fine(ro + d * t);
    if (m < 0.0015) { hit = true; break; }
    t += m * 0.72;
    if (t > end) break;
  }
  if (!hit) { outColor = vec4(0.0); return; }
  vec3 p = ro + d * t;
  vec2 e = vec2(0.009, 0.0);
  vec3 n = normalize(vec3(fine(p + e.xyy) - fine(p - e.xyy), fine(p + e.yxy) - fine(p - e.yxy), fine(p + e.yyx) - fine(p - e.yyx)));
  float shadow = 1.0, s = 0.14;
  for (int i = 0; i < 26; i++) { float m = map(p + n * 0.05 + sun * s); shadow = min(shadow, 0.35 + 9.0 * m / s); s += clamp(m, 0.03, 0.16); if (shadow < 0.01 || s > 2.4) break; }
  float lit = max(dot(n, sun), 0.0) * clamp(shadow, 0.0, 1.0);
  float ice = smoothstep(0.55, 0.75, fbm(p * 3.7 + 8.0, 4)) * smoothstep(0.2, 0.8, n.z * 0.5 + 0.5);
  vec3 skin = mix(vec3(0.16, 0.135, 0.125), vec3(0.62, 0.72, 0.84), ice * 0.65);
  float occ = clamp(0.5 + 6.0 * map(p + n * 0.09), 0.25, 1.0);
  vec3 col = skin * (vec3(1.0, 0.94, 0.86) * lit * 3.4 + vec3(0.07, 0.095, 0.15) * occ);
  col += vec3(0.10, 0.14, 0.24) * pow(1.0 - max(-dot(n, d), 0.0), 3.0) * 0.30 * occ;
  outColor = vec4(col, 1.0);
}
`;

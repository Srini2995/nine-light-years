import { HEAD } from "./common";

/** Voyager 1, built from simple solids. Lengths are roughly in metres, so the dish is 3.7 across. */
export const VOYAGER = /* glsl */ `${HEAD}
uniform vec3 uAt;
uniform float uScale;
uniform vec3 uSun;
uniform mat3 uSpin;

float box(vec3 p, vec3 b) { vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
float rod(vec3 p, vec3 a, vec3 b, float r) { vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - r; }
float disc(vec3 p, float r, float h) { vec2 d = abs(vec2(length(p.xy), p.z)) - vec2(r, h); return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)); }

// Returns distance and material: 1 white paint, 2 dark parts, 3 gold, 4 bare metal.
vec2 near(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
float truss(vec3 p, vec3 a, vec3 b, float w) {
  vec3 ab = b - a; float L = length(ab); vec3 z = ab / L;
  vec3 x = normalize(cross(z, vec3(0.13, 0.98, 0.21))), y = cross(z, x);
  vec3 q = p - a; q = vec3(dot(q, x), dot(q, y), dot(q, z));
  float outside = box(q - vec3(0.0, 0.0, L * 0.5), vec3(w * 1.4, w * 1.4, L * 0.5));
  if (outside > 0.25) return outside;
  float cell = w * 2.2, zc = mod(q.z, cell) - cell * 0.5;
  float d = 1e3;
  for (int i = 0; i < 3; i++) {
    float an = float(i) * 2.0944; vec2 c = vec2(cos(an), sin(an)) * w, c2 = vec2(cos(an + 2.0944), sin(an + 2.0944)) * w;
    d = min(d, length(q.xy - c) - 0.011);
    d = min(d, rod(vec3(q.xy, zc), vec3(c, -cell * 0.5), vec3(c2, cell * 0.5), 0.007));
  }
  return max(d, abs(q.z - L * 0.5) - L * 0.5);
}
vec2 map(vec3 p) {
  vec2 r = vec2(1e3, 0.0);
  // The dish: a shallow bowl facing +z, towards Earth.
  float rr = length(p.xy);
  float bowl = p.z - (0.55 + rr * rr * 0.155);
  float dish = max(abs(bowl) * 0.80 - 0.014, rr - 1.83);
  r = near(r, vec2(dish, 1.0));
  // Feed and sub-reflector on three struts.
  r = near(r, vec2(disc(p - vec3(0.0, 0.0, 1.88), 0.27, 0.035), 1.0));
  for (int i = 0; i < 3; i++) { float a = float(i) * 2.0944 + 0.5; r = near(r, vec2(rod(p, vec3(cos(a) * 1.02, sin(a) * 1.02, 0.72), vec3(cos(a) * 0.2, sin(a) * 0.2, 1.88), 0.016), 4.0)); }
  r = near(r, vec2(rod(p, vec3(0.0, 0.0, 0.5), vec3(0.0, 0.0, 0.92), 0.13), 1.0));
  // The ten-sided body behind it.
  float an = atan(p.y, p.x), seg = 6.28318 / 10.0; an = mod(an + seg * 0.5, seg) - seg * 0.5;
  vec2 q = vec2(cos(an), sin(an)) * rr;
  float bus = max(q.x - 0.89, abs(p.z - 0.22) - 0.235);
  r = near(r, vec2(bus, 2.0));
  r = near(r, vec2(length(p - vec3(0.0, 0.0, 0.05)) - 0.36, 4.0));
  // The Golden Record, bolted to one side.
  vec3 g = p - vec3(0.905, 0.0, 0.22); r = near(r, vec2(disc(g.yzx, 0.205, 0.012), 3.0));
  // Science boom, power boom, and the long magnetometer boom.
  r = near(r, vec2(truss(p, vec3(0.0, 0.85, 0.2), vec3(0.0, 3.2, 0.05), 0.075), 4.0));
  r = near(r, vec2(box(p - vec3(0.0, 3.38, 0.0), vec3(0.22, 0.24, 0.26)), 2.0));
  r = near(r, vec2(rod(p, vec3(0.16, 3.4, -0.3), vec3(0.16, 3.4, 0.36), 0.12), 1.0));
  r = near(r, vec2(truss(p, vec3(0.0, -0.85, 0.2), vec3(0.0, -2.1, 0.1), 0.07), 4.0));
  float rtg = rod(p, vec3(0.0, -2.1, 0.1), vec3(0.0, -3.75, 0.0), 0.17);
  rtg = min(rtg, max(abs(fract(p.y * 1.83) - 0.5) / 1.83 - 0.02, length(p.xz - vec2(0.0, 0.05)) - 0.26) + step(-2.1, p.y) * 9.0 + step(p.y, -3.75) * 9.0);
  r = near(r, vec2(rtg, 2.0));
  r = near(r, vec2(truss(p, vec3(-0.75, -0.3, 0.1), vec3(-8.6, -2.2, -2.0), 0.10), 4.0));
  // Two whip antennas.
  r = near(r, vec2(rod(p, vec3(-0.5, 0.6, 0.0), vec3(-5.2, 5.4, -3.6), 0.012), 4.0));
  r = near(r, vec2(rod(p, vec3(0.5, 0.6, 0.0), vec3(5.2, 5.4, -3.6), 0.012), 4.0));
  return r;
}

void main() {
  vec3 rd = lookRay() * uSpin;
  vec3 ro = (-uAt / uScale) * uSpin;
  vec3 sun = uSun * uSpin;
  float b = dot(ro, rd), h = b * b - dot(ro, ro) + 90.0;
  if (h < 0.0) { outColor = vec4(0.0); return; }
  float t = max(-b - sqrt(h), 0.0), end = -b + sqrt(h), pix = uFov / uRes.y * 1.4;
  vec2 m = vec2(1.0, 0.0);
  float best = 1e3;
  bool hit = false;
  for (int i = 0; i < 120; i++) {
    m = map(ro + rd * t);
    best = min(best, m.x / (t * pix));
    if (m.x < t * pix * 0.6) { hit = true; break; }
    t += m.x * 0.86;
    if (t > end) break;
  }
  if (!hit) { outColor = vec4(0.0); return; }
  vec3 p = ro + rd * t;
  vec2 e = vec2(0.003, 0.0);
  vec3 n = normalize(vec3(map(p + e.xyy).x - map(p - e.xyy).x, map(p + e.yxy).x - map(p - e.yxy).x, map(p + e.yyx).x - map(p - e.yyx).x));
  if (dot(n, rd) > 0.0) n = -n;
  float shadow = 1.0, s = 0.05;
  for (int i = 0; i < 30; i++) { float k = map(p + n * 0.02 + sun * s).x; shadow = min(shadow, 14.0 * k / s); s += clamp(k, 0.04, 0.5); if (shadow < 0.01 || s > 7.0) break; }
  shadow = clamp(shadow, 0.0, 1.0);
  vec3 base = vec3(0.86, 0.87, 0.86); float shine = 0.25, metal = 0.0;
  if (m.y > 1.5) { base = vec3(0.10, 0.10, 0.115); shine = 0.6; }
  if (m.y > 2.5) { base = vec3(1.0, 0.70, 0.26); shine = 2.6; metal = 1.0;
    vec2 g = p.yz - vec2(0.0, 0.22); float rr = length(g);
    base *= 0.72 + 0.28 * smoothstep(0.3, 0.7, 0.5 + 0.5 * sin(rr * 420.0)) * step(0.07, rr); }
  if (m.y > 3.5) { base = vec3(0.52, 0.54, 0.57); shine = 1.0; metal = 0.4; }
  if (m.y < 1.5) base *= 0.93 + 0.10 * noise(p * 5.0) - 0.05 * smoothstep(0.46, 0.5, abs(fract(atan(p.y, p.x) * 3.8197) - 0.5));
  float lit = max(dot(n, sun), 0.0) * shadow;
  vec3 hv = normalize(sun - rd);
  vec3 col = base * (lit * vec3(1.0, 0.95, 0.88) * 1.7 * (1.0 - 0.6 * metal) + vec3(0.030, 0.042, 0.075));
  col += mix(vec3(1.0), base, metal) * pow(max(dot(n, hv), 0.0), 42.0) * shine * shadow * 1.6;
  col += base * vec3(0.16, 0.22, 0.38) * pow(1.0 - abs(dot(n, rd)), 3.0) * 0.55;
  if (m.y > 2.5 && m.y < 3.5) col += base * 0.16;
  outColor = vec4(col, 1.0);
}
`;

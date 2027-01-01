/** Shared shader code. Every scene is one full-screen fragment shader, so the vertex shader never changes. */

export const VERT = /* glsl */ `
in vec3 position;
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const HEAD = /* glsl */ `
precision highp float;
precision highp sampler3D;
out vec4 outColor;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uCam;
uniform mat3 uView;
uniform float uFov;   // tangent of half the vertical field of view
uniform vec2 uShift;  // moves the subject off centre, in half-heights
uniform sampler3D uNoise;
uniform float uSteps; // 0..1, set by the quality controller
uniform vec3 uJitter; // a shift of less than a pixel, and of the dither pattern, so that several pictures can be averaged

#define PI 3.14159265359

vec3 lookRay() {
  vec2 uv = ((gl_FragCoord.xy + uJitter.xy) * 2.0 - uRes) / uRes.y - uShift;
  return normalize(uView * vec3(uv * uFov, -1.0));
}

float hash12(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
vec4 hash42(vec2 p) {
  vec4 q = fract(vec4(p.xyxy) * vec4(0.1031, 0.1030, 0.0973, 0.1099));
  q += dot(q, q.wzxy + 33.33);
  return fract((q.xxyz + q.yzzw) * q.zywx);
}
// Interleaved gradient noise: hides the steps of a ray march without looking like static.
float dither() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + uJitter.z); }

vec4 noise4(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return texture(uNoise, (i + f + 0.5) / 32.0);
}
float noise(vec3 p) { return noise4(p).x; }
float fbm(vec3 p, int octaves) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < octaves; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return s;
}

// Colour of a glowing body at T kelvin, normalised to its brightest channel. Fit by Tanner Helland, in linear light.
vec3 blackbody(float T) {
  float t = clamp(T, 1000.0, 40000.0) / 100.0;
  vec3 c;
  c.r = t <= 66.0 ? 1.0 : clamp(1.292936 * pow(t - 60.0, -0.1332047), 0.0, 1.0);
  c.g = t <= 66.0 ? clamp(0.3900816 * log(t) - 0.6318414, 0.0, 1.0) : clamp(1.1298909 * pow(t - 60.0, -0.0755148), 0.0, 1.0);
  c.b = t >= 66.0 ? 1.0 : (t <= 19.0 ? 0.0 : clamp(0.5432068 * log(t - 10.0) - 1.1962541, 0.0, 1.0));
  return pow(c, vec3(2.2));
}

// ---- Invented stars, used only where no real catalogue reaches ----
vec3 starLayer(vec3 d, float cells, float density, float footprint) {
  vec3 a = abs(d);
  vec2 uv; float face;
  if (a.x > a.y && a.x > a.z) { uv = d.yz / a.x; face = d.x > 0.0 ? 1.0 : 2.0; }
  else if (a.y > a.z) { uv = d.xz / a.y; face = d.y > 0.0 ? 3.0 : 4.0; }
  else { uv = d.xy / a.z; face = d.z > 0.0 ? 5.0 : 6.0; }
  vec2 g = (uv * 0.5 + 0.5) * cells, id = floor(g), f = fract(g) - 0.5;
  vec4 h = hash42(id + face * 91.7);
  if (h.x > density) return vec3(0.0);
  vec2 off = (h.yz - 0.5) * 0.6;
  float size = max(0.018 * cells / 60.0, footprint * cells);
  float r = length(f - off) / size;
  float m = pow(h.w, 11.0) * 16.0 + 0.09;
  float glow = exp(-r * r * 1.4) * min(1.0, pow(0.018 * cells / 60.0 / size, 2.0) * 1.6 + 0.12);
  return mix(vec3(1.0), blackbody(mix(3400.0, 14000.0, pow(fract(h.w * 37.0 + h.y), 1.2))), 0.75) * m * glow;
}
vec3 inventedStars(vec3 d, float footprint) {
  // Real skies are patchy: rich fields, then gaps.
  float rich = mix(0.35, 1.5, smoothstep(0.32, 0.68, fbm(d * 2.6 + 5.0, 3)));
  return starLayer(d, 22.0, 0.10, footprint) * 1.7 + starLayer(d, 64.0, 0.15 * rich, footprint) * 0.55 + starLayer(d, 170.0, 0.26 * rich, footprint) * 0.24;
}

// The band of the Milky Way: a bulge, a disc and the dust in front of them. x points to the centre of the galaxy.
vec3 milkyWay(vec3 d) {
  float lat = asin(clamp(d.z, -1.0, 1.0));
  float toCentre = d.x * 0.5 + 0.5;
  vec3 warp = noise4(d * 3.1 + 1.7).xyz - 0.5;
  float cloud = fbm(d * 4.2 + warp * 0.9 + 3.0, 6);
  float grain = noise(d * 90.0) * noise(d * 47.0);
  float width = mix(0.10, 0.20, pow(toCentre, 3.0));
  float band = exp(-pow((lat + warp.x * 0.05) / width, 2.0)) * mix(0.22, 1.0, pow(toCentre, 2.0));
  vec3 o = d - vec3(1.0, 0.0, 0.0);
  float bulge = exp(-dot(o, o * vec3(1.0, 1.0, 3.4)) * 6.5);
  // Dust hugs the middle of the band and splits it, as the Great Rift does.
  float lanes = 1.0 - abs(2.0 * fbm(d * vec3(5.0, 5.0, 10.0) + warp * 1.3 + 9.0, 6) - 1.0);
  float dust = smoothstep(0.60, 0.94, lanes) * exp(-pow((lat - warp.y * 0.06) / (width * 0.75), 2.0));
  float light = band * smoothstep(0.26, 0.86, cloud) * 1.7 + bulge * (0.55 + 0.7 * cloud);
  light *= 0.65 + 2.2 * grain;
  vec3 c = mix(vec3(0.50, 0.60, 0.92), vec3(1.0, 0.76, 0.50), clamp(bulge * 1.3 + toCentre * 0.45 - 0.1, 0.0, 1.0));
  vec3 rose = vec3(1.0, 0.28, 0.32) * smoothstep(0.70, 0.86, noise(d * 13.0 + 2.0)) * band * 0.5;  // small red nebulae
  return (c * light * (1.0 - 0.93 * dust) + rose * (1.0 - dust)) * 0.115;
}
`;

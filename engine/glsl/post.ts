/** Bloom, exposure and film grain. `uNegative` turns the picture into a photographic plate. */

export const DOWN = /* glsl */ `
precision highp float;
out vec4 outColor;
uniform sampler2D uTex;
uniform vec2 uTexel;
uniform float uFirst;
vec3 tap(vec2 uv) { vec3 c = texture(uTex, uv).rgb; return uFirst > 0.5 ? c / (1.0 + max(c.r, max(c.g, c.b)) * 0.08) : c; }
void main() {
  vec2 uv = gl_FragCoord.xy * uTexel;
  vec2 h = uTexel * 0.5;
  outColor = vec4(tap(uv) * 0.25 + (tap(uv + h) + tap(uv - h) + tap(uv + vec2(h.x, -h.y)) + tap(uv + vec2(-h.x, h.y))) * 0.1875, 1.0);
}
`;

export const UP = /* glsl */ `
precision highp float;
out vec4 outColor;
uniform sampler2D uTex;
uniform sampler2D uAdd;
uniform vec2 uTexel;
uniform vec2 uSrc;
uniform float uMix;
void main() {
  vec2 uv = gl_FragCoord.xy * uTexel;
  vec2 d = uSrc;
  vec3 c = texture(uTex, uv).rgb * 4.0;
  c += (texture(uTex, uv + vec2(d.x, 0.0)).rgb + texture(uTex, uv - vec2(d.x, 0.0)).rgb + texture(uTex, uv + vec2(0.0, d.y)).rgb + texture(uTex, uv - vec2(0.0, d.y)).rgb) * 2.0;
  c += texture(uTex, uv + d).rgb + texture(uTex, uv - d).rgb + texture(uTex, uv + vec2(d.x, -d.y)).rgb + texture(uTex, uv + vec2(-d.x, d.y)).rgb;
  outColor = vec4(mix(texture(uAdd, uv).rgb, c / 16.0, uMix), 1.0);
}
`;

export const FINAL = /* glsl */ `
precision highp float;
out vec4 outColor;
uniform sampler2D uA;
uniform sampler2D uB;
uniform sampler2D uBloom;
uniform vec2 uRes;
uniform float uCross;    // 0 shows scene A, 1 shows scene B
uniform float uWarp;     // streaks from the centre while travelling
uniform vec2 uCentre;
uniform float uExposure;
uniform float uBloomAmount;
uniform float uNegative;
uniform float uFlash;
uniform float uGrain;
uniform float uSeed;
uniform vec2 uSmall;     // size of the picture when it has to be enlarged, or zero

// Catmull-Rom enlargement in five reads. Plain stretching turns stars into squares and thin rings into dots.
// Bright values are squeezed first, or every star would get a dark halo.
vec3 squeeze(vec3 c) { return c / (1.0 + max(c.r, max(c.g, c.b))); }
vec3 enlarge(sampler2D t, vec2 uv) {
  vec2 p = uv * uSmall, c = floor(p - 0.5) + 0.5, f = p - c;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f);
  vec2 w = w1 + w2, a = (c - 1.0) / uSmall, m = (c + w2 / w) / uSmall, b = (c + 2.0) / uSmall;
  vec3 mid = squeeze(texture(t, m).rgb), l = squeeze(texture(t, vec2(a.x, m.y)).rgb), r = squeeze(texture(t, vec2(b.x, m.y)).rgb);
  vec3 d = squeeze(texture(t, vec2(m.x, a.y)).rgb), u = squeeze(texture(t, vec2(m.x, b.y)).rgb);
  float wm = w.x * w.y, wl = w0.x * w.y, wr = w3.x * w.y, wd = w.x * w0.y, wu = w.x * w3.y;
  vec3 s = (mid * wm + l * wl + r * wr + d * wd + u * wu) / (wm + wl + wr + wd + wu);
  s = clamp(s, min(mid, min(min(l, r), min(d, u))), max(mid, max(max(l, r), max(d, u))));
  return s / max(1.0 - max(s.r, max(s.g, s.b)), 1e-4);
}
vec3 pull(sampler2D t, vec2 uv, float amount) {
  if (amount < 0.002) return uSmall.x > 0.0 ? enlarge(t, uv) : texture(t, uv).rgb;
  vec3 c = vec3(0.0);
  vec2 d = (uv - uCentre) * amount;
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  for (int i = 0; i < 8; i++) c += texture(t, uv - d * (float(i) + j) / 8.0).rgb;
  return c / 8.0;
}
// AgX, the tone curve used by Blender: bright things go white instead of a cartoon colour.
vec3 agx(vec3 c) {
  const mat3 i = mat3(0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104);
  const mat3 o = mat3(1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116);
  c = i * max(c, vec3(1e-10));
  c = clamp((log2(c) + 12.47393) / 16.5, 0.0, 1.0);
  vec3 a = c * c, b = a * a;
  c = 15.5 * b * a - 40.14 * b * c + 31.96 * b - 6.868 * a * c + 0.4298 * a + 0.1191 * c - 0.00232;
  c = pow(max(c, 0.0), vec3(1.22)) ;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = l + (c - l) * 1.32;
  return clamp(pow(max(o * c, 0.0), vec3(1.0)), 0.0, 1.0);
}
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 c = mix(pull(uA, uv, uWarp), pull(uB, uv, uWarp), uCross);
  c = mix(c, texture(uBloom, uv).rgb, uBloomAmount);
  c = c * uExposure + uFlash;
  c = agx(c);
  float g = hash(gl_FragCoord.xy + uSeed) - 0.5;
  c += g * uGrain * (1.0 - 0.6 * dot(c, vec3(0.333)));
  if (uNegative > 0.0) {
    float l = dot(c, vec3(0.3, 0.59, 0.11));
    c = mix(c, vec3(0.80, 0.826, 0.83) * (1.0 - pow(l, 0.75)) + vec3(0.03, 0.045, 0.06), uNegative);
  }
  outColor = vec4(c, 1.0);
}
`;

/** Shows two finished pictures, one fading into the other. */
export const PRESENT = /* glsl */ `
precision highp float;
out vec4 outColor;
uniform sampler2D uA;
uniform sampler2D uB;
uniform vec2 uRes;
uniform float uCross;
uniform float uGrain;
uniform float uSeed;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 c = mix(texture(uA, uv).rgb, texture(uB, uv).rgb, uCross);
  c += (hash(gl_FragCoord.xy + uSeed) - 0.5) * uGrain * (1.0 - 0.6 * dot(c, vec3(0.333)));
  outColor = vec4(c, 1.0);
}
`;

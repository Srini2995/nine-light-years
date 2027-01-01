import { HEAD } from "./common";

/** Real catalogue stars, one small quad each. Brightness is worked out from the camera's own position in space. */
export const FIELD_VERT = /* glsl */ `
precision highp float;
in vec3 position;
in vec3 aPlace;        // parsecs from the Sun
in vec2 aLight;        // absolute magnitude, B-V colour
uniform vec3 uCam;
uniform vec3 uBefore;  // where the camera was a moment ago: stars smear into lines when you fly
uniform mat3 uView;
uniform float uFov;
uniform vec2 uShift;
uniform vec2 uRes;
uniform float uGain;
uniform float uHide;   // stars closer than this are drawn by another shader
out vec2 vUv;
out vec3 vColor;

vec3 tint(float bv) {
  float t = 4600.0 * (1.0 / (0.92 * bv + 1.7) + 1.0 / (0.92 * bv + 0.62)) / 100.0; // Ballesteros, 2012
  vec3 c;
  c.r = t <= 66.0 ? 1.0 : clamp(1.292936 * pow(t - 60.0, -0.1332047), 0.0, 1.0);
  c.g = t <= 66.0 ? clamp(0.3900816 * log(t) - 0.6318414, 0.0, 1.0) : clamp(1.1298909 * pow(t - 60.0, -0.0755148), 0.0, 1.0);
  c.b = t >= 66.0 ? 1.0 : clamp(0.5432068 * log(max(t - 10.0, 1.0)) - 1.1962541, 0.0, 1.0);
  return pow(c, vec3(1.9));
}
vec2 project(vec3 q) { return q.xy / (-q.z * uFov); }

void main() {
  vec3 rel = aPlace - uCam;
  float d = length(rel);
  vec3 q = rel * uView;                       // row-vector product: the transpose, so world to camera
  float mag = aLight.x + 5.0 * (log(max(d, 1e-6)) / 2.302585 - 1.0);
  float flux = pow(10.0, -0.4 * (mag - 3.2)) * uGain;
  if (d < uHide || q.z > -1e-6 || flux < 0.004) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }

  float px = 2.0 / uRes.y;
  float size = px * (1.15 + 1.4 * pow(min(flux, 60.0), 0.34)) * clamp(uRes.y / 900.0, 0.6, 1.7);
  vec2 here = project(q);
  vec3 qb = (aPlace - uBefore) * uView;
  vec2 trail = qb.z < -1e-6 ? here - project(qb) : vec2(0.0);
  float len = min(length(trail), 0.9);
  vec2 along = len > 1e-5 ? trail / max(length(trail), 1e-6) : vec2(1.0, 0.0);
  vec2 across = vec2(-along.y, along.x);
  vec2 corner = along * position.x * (size + len * 0.5) + across * position.y * size - along * len * 0.5;
  vUv = position.xy;
  float spread = size / (size + len * 0.5);
  vColor = tint(clamp(aLight.y, -0.35, 2.2)) * min(flux, 40.0) * (0.35 + 0.65 * min(1.0, 3.0 * px / size)) * spread;
  vec2 ndc = here + corner + uShift;
  gl_Position = vec4(ndc.x * uRes.y / uRes.x, ndc.y, 0.0, 1.0);
}
`;

export const FIELD_FRAG = /* glsl */ `
precision highp float;
in vec2 vUv;
in vec3 vColor;
out vec4 outColor;
void main() {
  float r2 = dot(vUv, vUv);
  outColor = vec4(vColor * (exp(-r2 * 5.5) - 0.004), 0.0);
}
`;

/** The Milky Way behind the real stars. `uFill` adds invented ones where the catalogue thins out. */
export const BACKDROP = /* glsl */ `${HEAD}
uniform samplerCube uSky;
uniform float uFill;
void main() {
  vec3 d = lookRay();
  vec3 c = texture(uSky, d).rgb;
  if (uFill > 0.0) c += inventedStars(d, clamp(length(fwidth(d)) * 0.5, 0.0004, 0.02)) * uFill;
  outColor = vec4(c, 1.0);
}
`;

/**
 * Up to two stars, close enough to have a surface.
 * uKind: 0 a sun-like or hot star, 1 a red supergiant, 2 a brown dwarf.
 */
export const BODIES = /* glsl */ `${HEAD}
uniform vec4 uA;       // centre (relative to the camera) and radius
uniform vec4 uB;
uniform vec2 uHeat;    // surface temperatures
uniform vec2 uKind;
uniform vec2 uPower;
uniform float uShade;  // fades the pair out, for the supernova

vec2 sphere(vec3 rd, vec3 c, float R) {
  float b = dot(rd, c), h = b * b - dot(c, c) + R * R;
  return h < 0.0 ? vec2(-1.0) : vec2(b - sqrt(h), b + sqrt(h));
}

// Convection cells: distance to the nearest cell centre, and to the border with the next cell.
vec2 cells(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  float a = 9.0, b = 9.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 g = vec3(x, y, z);
    vec3 o = texture(uNoise, (i + g + 0.5) / 32.0).xyz;
    o = 0.5 + 0.38 * sin(uTime * 0.10 + 6.2831 * o);
    vec3 r = g + o - f;
    float d = dot(r, r);
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  return vec2(sqrt(a), sqrt(b) - sqrt(a));
}

vec4 body(vec3 rd, vec4 S, float T, float kind, float power, float seed) {
  if (S.w <= 0.0) return vec4(0.0);
  vec3 c = S.xyz;
  float R = S.w, along = dot(rd, c);
  float miss = length(c - rd * along) / R;
  if (along < 0.0) miss = 1e3;
  vec3 hue = blackbody(T);
  vec3 col = vec3(0.0);
  float alpha = 0.0;
  float rim = R;
  vec3 edge = normalize(rd * along - c);
  if (kind > 0.5 && kind < 1.5) rim = R * (1.0 + 0.10 * (fbm(edge * 1.9 + seed + uTime * 0.012, 4) - 0.47)); // a supergiant is not round

  vec2 hit = sphere(rd, c, rim);
  if (hit.x > 0.0) {
    vec3 n = (rd * hit.x - c) / rim;
    float mu = clamp(-dot(n, rd), 0.0, 1.0);
    float turn = uTime * 0.012;
    vec3 s = vec3(n.x * cos(turn) - n.y * sin(turn), n.x * sin(turn) + n.y * cos(turn), n.z);
    if (kind < 0.5) {
      vec3 w = noise4(s * 5.0 + seed + uTime * 0.02).xyz - 0.5;
      float cool0 = 9000.0 - T;
      float grain = cool0 > 0.0 ? 0.34 + 0.40 * smoothstep(0.0, 0.7, cells(s * 34.0 + w * 3.0).y) + 0.50 * (fbm(s * 60.0 + uTime * 0.09, 3) - 0.47) : 0.5;
      float plage = fbm(s * 4.5 + w * 1.1 + seed, 4);
      float cool = smoothstep(9000.0, 5000.0, T);                       // hot stars have calm faces
      float spot = smoothstep(0.66, 0.76, plage) * cool;
      float dark = mix(0.30, 0.62, smoothstep(3000.0, 6500.0, T));
      float I = (1.0 - dark * (1.0 - mu)) * mix(1.0, 0.45 + 1.1 * grain, 0.35 + 0.6 * cool) * (1.0 - 0.72 * spot);
      I += cool * smoothstep(0.5, 0.7, plage) * (1.0 - spot) * (1.0 - mu) * 0.6;
      vec3 k = blackbody(T * (0.80 + 0.22 * I));
      col = pow(k, vec3(mix(1.0, 1.45, cool))) * I * power;
    } else if (kind < 1.5) {
      // Convection cells so large that only a few fit across the star.
      vec3 w = noise4(s * 1.6 + seed + uTime * 0.016).xyz - 0.5;
      vec3 w2 = noise4(s * 5.0 + w * 2.0 + 4.0).xyz - 0.5;
      vec2 big = cells(s * 1.8 + w * 0.8 + w2 * 0.30 + seed);
      vec2 small = cells(s * 5.6 + w * 1.2 + w2 * 0.55 + seed);
      vec2 tiny = cells(s * 14.0 + w * 2.0 + w2 * 1.2);
      float froth = fbm(s * 9.0 + w2 * 1.2 + uTime * 0.05, 5) - 0.47;
      // Each cell wells up hot in the middle and sinks, cooler, at its edges.
      float well = smoothstep(1.02, 0.10, big.x) * (0.55 + 0.45 * smoothstep(0.0, 0.75, big.y));
      float heat = well * (0.55 + 0.40 * smoothstep(1.0, 0.2, small.x) + 0.18 * smoothstep(0.0, 0.8, small.y)) + 0.10 * smoothstep(0.9, 0.2, tiny.x);
      if (uSteps > 0.55) {
        // Fine grain and threads of gas, for screens that can show them.
        vec2 fine = cells(s * 40.0 + w2 * 5.0 + froth * 2.5);
        float threads = fbm(s * 62.0 + w2 * 9.0 + froth * 6.0, 4) - 0.47;
        heat += (smoothstep(0.0, 0.5, fine.y) * (0.55 + 0.45 * smoothstep(0.9, 0.1, fine.x)) - 0.55) * 0.15 + threads * 0.42;
      }
      heat = clamp(heat * 0.98 + froth * 0.62 + w.x * 0.30, 0.0, 1.0);
      float I = (0.30 + 1.05 * heat * heat + 0.45 * heat) * (0.20 + 0.90 * pow(mu, 0.75));
      col = mix(vec3(0.92, 0.10, 0.018), vec3(1.0, 0.44, 0.12), smoothstep(0.0, 0.6, heat));
      col = mix(col, vec3(1.0, 0.80, 0.50), smoothstep(0.55, 1.0, heat) * 0.85) * I * power;
    } else {
      // Clouds of hot sand and iron in bands, with gaps where the warmer inside glows through.
      vec3 pole = normalize(uView * vec3(0.22 + 0.2 * sin(seed), 1.0, 0.25));
      vec3 px = normalize(cross(pole, vec3(0.31, 0.2, 0.93))), py = cross(pole, px);
      float lat = dot(n, pole), lon = atan(dot(n, py), dot(n, px)) + uTime * 0.045;
      vec3 q = vec3(cos(lon), sin(lon), 0.0) * sqrt(1.0 - lat * lat);
      vec3 w = noise4(vec3(q.xy * 2.4, lat * 7.0) + seed).xyz - 0.5;
      float shear = lat * 11.0 + w.x * 1.7 + sin(lat * 23.0) * 0.4;
      float band = 0.46 + 0.15 * sin(shear) + 1.25 * (fbm(vec3(q.xy * 3.2 + w.xy * 1.4, shear * 0.9) + seed, 5) - 0.47);
      float storm = fbm(vec3(q.xy * 9.0, lat * 30.0) + w * 2.6, 4) - 0.47;
      float gap = clamp(smoothstep(0.26, 0.98, band) + storm * 0.75, 0.0, 1.0);
      float I = (0.13 + 0.80 * gap * gap) * (0.18 + 0.86 * pow(mu, 0.7));
      col = mix(vec3(0.46, 0.05, 0.10), vec3(1.0, 0.30, 0.13), gap);
      col = mix(col, vec3(1.0, 0.66, 0.36), smoothstep(0.8, 1.0, gap) * 0.6) * I * power;
    }
    alpha = smoothstep(0.0, kind > 0.5 && kind < 1.5 ? 0.16 : 0.04, mu);
    col *= alpha;
  }
  // The glow around it: tight for small cool stars, broad for bright hot ones.
  float out1 = max(miss * R / rim - 1.0, 0.0);
  vec3 glow = vec3(0.0);
  if (kind < 0.5) {
    float rays = fbm(vec3(edge * 2.2 + seed) + uTime * 0.01, 4);
    glow = pow(hue, vec3(T < 7000.0 ? 1.5 : 1.0)) * power * (0.55 * exp(-out1 * 13.0) + (0.10 + 0.20 * rays * rays) / (1.0 + out1 * out1 * 14.0 + out1 * 5.0) * 0.55);
    // Arches of gas along the edge of cooler stars.
    if (T < 6500.0 && out1 < 0.22) {
      float arch = fbm(edge * 9.0 + vec3(0.0, 0.0, out1 * 9.0 - uTime * 0.03) + seed, 4);
      glow += vec3(1.0, 0.25, 0.16) * smoothstep(0.58, 0.80, arch) * exp(-out1 * 24.0) * power * 0.65;
    }
  } else if (kind < 1.5) {
    float smoke = fbm(edge * 2.4 + vec3(0.0, 0.0, uTime * 0.006) + noise4(edge * 1.7 + seed).xyz, 5);
    glow = vec3(1.0, 0.20, 0.06) * power * (0.34 * exp(-out1 * 7.0) + 0.16 * smoothstep(0.30, 0.85, smoke) * exp(-out1 * 2.4));
  } else {
    glow = vec3(0.62, 0.10, 0.09) * power * 0.30 * exp(-out1 * 7.0);
  }
  return vec4(col + glow * (1.0 - alpha), alpha);
}

void main() {
  vec3 rd = lookRay();
  vec4 a = body(rd, uA, uHeat.x, uKind.x, uPower.x, 1.7);
  vec4 b = body(rd, uB, uHeat.y, uKind.y, uPower.y, 8.3);
  bool aFirst = dot(uA.xyz, uA.xyz) < dot(uB.xyz, uB.xyz) || uB.w <= 0.0;
  vec4 front = aFirst ? a : b, back = aFirst ? b : a;
  outColor = vec4(front.rgb + back.rgb * (1.0 - front.a), 1.0 - (1.0 - front.a) * (1.0 - back.a)) * uShade;
}
`;

/** What is left when a supergiant dies. uBoom counts seconds from the moment the core gives way. */
export const SUPERNOVA = /* glsl */ `${HEAD}
uniform vec3 uAt;
uniform float uSize;
uniform float uBoom;

void main() {
  vec3 rd = lookRay();
  float grow = 1.0 - exp(-uBoom * 0.30);
  float R = uSize * (0.60 + 1.45 * grow + min(uBoom, 60.0) * 0.004);
  float b = dot(rd, uAt), h = b * b - dot(uAt, uAt) + R * R;
  float miss = length(uAt - rd * b);
  vec3 col = vec3(0.0);
  float through = 1.0;
  float hot = exp(-uBoom * 0.95);
  if (h > 0.0) {
    float t0 = max(b - sqrt(h), 0.02), t1 = b + sqrt(h);
    int steps = int(mix(26.0, 56.0, uSteps));
    float dt = (t1 - t0) / float(steps), t = t0 + dt * dither();
    float age = smoothstep(0.0, 9.0, uBoom);
    for (int i = 0; i < steps; i++) {
      vec3 p = (rd * t - uAt) / R;
      float r = length(p);
      vec3 w = noise4(p * 2.0 + 3.0).xyz - 0.5;
      vec3 w2 = noise4(p * 6.0 + w * 2.0).xyz - 0.5;
      float n = fbm(p * 2.8 + w * 1.4, 4);
      // Threads: thin sheets where two folds of noise cross, all dragged outwards.
      vec3 q = p * (2.6 / (0.35 + r)) + w * 1.5 + w2 * 0.45;
      float a = abs(noise(q * 1.7) - 0.5), b1 = abs(noise(q * 3.3 + 5.0) - 0.5), c1 = abs(noise(q * 6.7 + 11.0) - 0.5);
      float threads = smoothstep(0.17, 0.0, a) * 0.55 + smoothstep(0.13, 0.0, b1) * 0.55 + smoothstep(0.12, 0.0, c1) * 0.35;
      float shell = smoothstep(mix(0.0, 0.34, age), 0.90, r + (n - 0.5) * 0.7) * smoothstep(1.0, 0.86, r + (n - 0.5) * 0.45);
      float fila = pow(threads, 3.3);
      float d = shell * mix(0.8, fila, smoothstep(0.0, 0.45, age));
      vec3 hue = mix(vec3(1.0, 0.13, 0.05), vec3(0.03, 0.42, 0.62), smoothstep(0.44, 0.60, w.y + 0.5));
      hue = mix(hue, vec3(1.0, 0.62, 0.26), smoothstep(0.7, 1.25, threads) * 0.8);
      vec3 rim = vec3(0.10, 0.22, 0.55) * smoothstep(0.80, 0.93, r) * smoothstep(1.0, 0.95, r) * 0.30;   // the blast wave
      vec3 e = mix(hue * 2.6, vec3(1.0, 0.86, 0.72) * 5.0, hot) * d + rim * age;
      col += through * e * dt / R * mix(3.6, 2.7, age);
      through *= exp(-d * dt / R * mix(5.0, 2.2, age));
      t += dt;
    }
  }
  // The ember it leaves behind: a neutron star, like Geminga.
  float m = miss / uSize;
  col += vec3(0.72, 0.85, 1.0) * (0.004 / (m * m + 0.0006) + 0.02 / (m + 0.12)) * smoothstep(1.5, 6.0, uBoom) * step(0.0, b);
  col += vec3(1.0, 0.88, 0.76) * hot * 3.2 / (1.0 + m * m * 4.0);
  outColor = vec4(col, 1.0 - through);
}
`;

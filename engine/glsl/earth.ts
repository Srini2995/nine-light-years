import { HEAD } from "./common";

/** The Moon, then Earth at night with the Sun about to rise. City lights and coastlines are NASA's. */
export const HOME = /* glsl */ `${HEAD}
uniform sampler2D uDay;
uniform sampler2D uNight;
uniform sampler2D uMoonMap;
uniform vec3 uEarth;      // centre relative to the camera, in Earth radii
uniform mat3 uGlobe;      // Earth's own frame: z is the north pole, x is longitude 0
uniform vec3 uSun;
uniform vec4 uMoon;       // centre and radius
uniform float uLights;
uniform vec3 uCity;       // Bengaluru, as a direction in Earth's frame
uniform float uPing;

vec2 sphere(vec3 rd, vec3 c, float R) {
  float b = dot(rd, c), h = b * b - dot(c, c) + R * R;
  return h < 0.0 ? vec2(-1.0) : vec2(b - sqrt(h), b + sqrt(h));
}
vec2 lonlat(vec3 n) { return vec2(atan(n.y, n.x) / (2.0 * PI) + 0.5, asin(clamp(n.z, -1.0, 1.0)) / PI + 0.5); }
vec4 atlas(sampler2D t, vec2 uv) {
  // The seam at 180 degrees would confuse automatic blurring, so measure the footprint on both wrappings.
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  if (abs(dx.x) > 0.5) dx.x = 0.0;
  if (abs(dy.x) > 0.5) dy.x = 0.0;
  return textureGrad(t, uv, dx, dy);
}

const float TOP = 1.0165;

// Single scattering through a thin shell: blue where light passes, orange where it has travelled a long way.
vec3 air(vec3 ro, vec3 rd, float t0, float t1, out float haze) {
  const int N = 12;
  float dt = (t1 - t0) / float(N), t = t0 + dt * 0.5;
  vec3 sum = vec3(0.0);
  float depth = 0.0;
  const vec3 beta = vec3(5.8, 13.5, 33.1) * 2.1;
  for (int i = 0; i < N; i++) {
    vec3 p = ro + rd * t;
    float r = length(p), alt = max(r - 1.0, 0.0);
    float d = exp(-alt / 0.0032) * dt;
    depth += d;
    float c = dot(p / r, uSun);
    float low = r * sqrt(max(1.0 - c * c, 0.0));
    float dark = c < 0.0 ? smoothstep(1.0035, 0.9985, low) : 0.0;                    // the planet's own shadow
    float slant = exp(-alt / 0.0032) * 0.0032 / max(c + 0.15 * pow(max(93.9 - degrees(acos(clamp(c, -1.0, 1.0))), 0.6), -1.253), 0.012);
    sum += d * (1.0 - dark) * exp(-beta * (depth + slant));
    t += dt;
  }
  haze = depth;
  float mu = dot(rd, uSun);
  float mie = 0.055 * pow(max(1.0 + 0.76 * 0.76 - 2.0 * 0.76 * mu, 1e-3), -1.5);
  return sum * (beta * 0.0597 * (1.0 + mu * mu) * 1.7 + 9.0 * mie) * 11.0;
}

void main() {
  vec3 rd = lookRay();
  vec3 col = vec3(0.0);
  float alpha = 0.0;

  vec2 m = sphere(rd, uMoon.xyz, uMoon.w);
  if (m.x > 0.0) {
    vec3 n = (rd * m.x - uMoon.xyz) / uMoon.w;
    vec3 q = vec3(dot(n, normalize(-uMoon.xyz)), dot(n, normalize(cross(vec3(0.0, 0.0, 1.0), -uMoon.xyz))), n.z);
    vec2 uv = lonlat(q);
    float map = atlas(uMoonMap, uv).r;
    vec2 px = vec2(1.0 / 1024.0, 1.0 / 512.0);
    float gx = texture(uMoonMap, uv + vec2(px.x, 0.0)).r - texture(uMoonMap, uv - vec2(px.x, 0.0)).r;
    float gy = texture(uMoonMap, uv + vec2(0.0, px.y)).r - texture(uMoonMap, uv - vec2(0.0, px.y)).r;
    vec3 east = normalize(cross(vec3(0.0, 0.0, 1.0), n)), north = cross(n, east);
    vec3 bumped = normalize(n - (east * gx + north * gy) * 1.5);
    float lit = max(dot(bumped, uSun), 0.0) * smoothstep(-0.02, 0.06, dot(n, uSun));
    float grain = 0.9 + 0.2 * fbm(n * 60.0, 3);
    col = vec3(0.98, 0.95, 0.90) * pow(map, 1.35) * lit * 1.9 * grain + vec3(0.10, 0.14, 0.22) * map * 0.06;
    alpha = smoothstep(0.0, 0.03, -dot(n, rd));
    col *= alpha;
  }

  vec3 ro = -uEarth;
  vec2 g = sphere(rd, uEarth, 1.0), s = sphere(rd, uEarth, TOP);
  vec3 earth = vec3(0.0); float ea = 0.0;
  if (g.x > 0.0) {
    vec3 n = rd * g.x - uEarth, q = n * uGlobe;
    vec2 uv = lonlat(q);
    vec3 day = pow(atlas(uDay, uv).rgb, vec3(2.2));
    float lights = atlas(uNight, uv).r;
    float c = dot(n, uSun), mu = max(-dot(n, rd), 0.0);
    float sea = smoothstep(0.02, 0.10, day.b - day.r * 1.1);
    vec3 w = noise4(q * 3.0 + 5.0).xyz - 0.5;
    float cloud = smoothstep(0.50, 0.80, fbm(q * vec3(5.0, 5.0, 8.0) + w * 1.6 + vec3(uTime * 0.002), 6) + 0.09 * w.y);
    vec3 surface = day * 1.5;
    float lit = smoothstep(-0.10, 0.18, c) * max(c + 0.08, 0.0);
    vec3 hv = normalize(uSun - rd);
    earth = surface * lit * 2.2;
    earth += vec3(1.0, 0.72, 0.45) * pow(max(dot(n, hv), 0.0), 90.0) * sea * smoothstep(-0.02, 0.1, c) * 2.6;
    earth = mix(earth, vec3(1.0, 0.90, 0.80) * lit * 2.6, cloud * 0.85);
    float night = smoothstep(0.08, -0.14, c);
    // Moonlight, so that the land has a shape in the dark.
    earth += (day * vec3(0.55, 0.72, 1.2) * 0.05 + vec3(0.30, 0.42, 0.72) * cloud * 0.028) * night * (0.4 + 0.6 * mu);
    float glow = pow(lights, 1.7);
    earth += mix(vec3(1.0, 0.52, 0.20), vec3(1.0, 0.86, 0.66), glow) * glow * 5.2 * night * uLights * (1.0 - 0.72 * cloud) * (0.35 + 0.65 * mu);
    // Home.
    float away = acos(clamp(dot(q, uCity), -1.0, 1.0));
    float ring = uPing * 0.055;
    earth += vec3(1.0, 0.80, 0.52) * (exp(-away * away * 90000.0) * 5.0 + exp(-pow((away - ring) * 420.0, 2.0)) * (1.0 - uPing) * 0.7) * uLights;
    ea = 1.0;
  }
  float haze = 0.0;
  if (s.y > 0.0) {
    float t1 = g.x > 0.0 ? g.x : s.y;
    vec3 scatter = air(ro, rd, max(s.x, 0.0), t1, haze);
    earth = earth * exp(-vec3(5.8, 13.5, 33.1) * haze * 2.2) + scatter;
    // Airglow: a faint green line above the night side, visible from orbit.
    float low = length(cross(ro, rd));
    earth += vec3(0.16, 0.62, 0.30) * exp(-pow((low - 1.0145) / 0.0016, 2.0)) * 0.050;
    if (g.x < 0.0) ea = clamp(dot(scatter, vec3(0.3)) + haze * 6.0, 0.0, 1.0);
  }
  // The Sun, just over the edge.
  float sun = max(dot(rd, uSun), 0.0);
  float hidden = g.x > 0.0 ? 0.0 : 1.0;
  vec3 glare = vec3(1.0, 0.78, 0.52) * (smoothstep(0.99993, 0.99997, sun) * 120.0 + pow(sun, 9000.0) * 9.0 + pow(sun, 900.0) * 0.8 + pow(sun, 90.0) * 0.10) * hidden ;
  vec3 under = col * (1.0 - ea);
  outColor = vec4(earth + under + glare * uLights, max(ea, alpha));
}
`;

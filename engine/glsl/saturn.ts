import { HEAD } from "./common";

/** Saturn. The gaps in the rings are at their real radii, and planet and rings shade each other. */
export const SATURN = /* glsl */ `${HEAD}
uniform vec3 uAt;
uniform float uR;
uniform vec3 uSun;
uniform mat3 uTilt;   // Saturn's own frame: z is its axis

const float FLAT = 0.902;  // it spins so fast that it is squashed

// Ring brightness and thickness by distance, in Saturn radii.
vec2 ring(float r) {
  float fine = fbm(vec3(r * 64.0, 3.0, 7.0), 5), grain = noise(vec3(r * 420.0, 1.0, 2.0));
  float d = 0.0;
  d += smoothstep(1.235, 1.27, r) * smoothstep(1.53, 1.50, r) * (0.10 + 0.22 * fine);                       // C ring
  d += smoothstep(1.525, 1.55, r) * smoothstep(1.952, 1.945, r) * (0.30 + 1.05 * fine); // B ring
  d += smoothstep(1.95, 1.96, r) * smoothstep(2.03, 2.02, r) * (0.05 + 0.07 * fine);                         // Cassini Division
  d += smoothstep(2.022, 2.03, r) * smoothstep(2.271, 2.265, r) * (0.26 + 0.55 * fine) * (1.0 - 0.93 * smoothstep(0.0036, 0.0016, abs(r - 2.214))); // A ring, Encke Gap
  d += 0.28 * exp(-pow((r - 2.326) / 0.0045, 2.0));                                                          // F ring
  return vec2(d * (0.82 + 0.3 * grain), clamp(d * 1.25, 0.0, 0.97));
}

void main() {
  vec3 rd = lookRay() * uTilt;
  vec3 ro = (-uAt / uR) * uTilt;
  vec3 sun = uSun * uTilt;
  vec3 k = vec3(1.0, 1.0, 1.0 / FLAT);
  vec3 o = ro * k, d = rd * k;
  float a = dot(d, d), b = dot(o, d), c = dot(o, o) - 1.0, h = b * b - a * c;
  float tp = h > 0.0 ? (-b - sqrt(h)) / a : -1.0;
  vec4 globe = vec4(0.0);
  if (tp > 0.0) {
    vec3 p = ro + rd * tp;
    vec3 n = normalize(p * k * k);
    float mu = max(-dot(n, rd), 0.0), ml = dot(n, sun);
    float lat = asin(clamp(p.z / FLAT, -1.0, 1.0));
    float lon = atan(p.y, p.x) + uTime * 0.01;
    vec3 w = noise4(vec3(cos(lon) * 2.4, sin(lon) * 2.4, lat * 16.0)).xyz - 0.5;
    float y = lat + w.x * 0.012 + w.y * 0.006;
    float bands = 0.55 + 0.10 * sin(y * 17.0 + 0.6) + 0.72 * (fbm(vec3(y * 15.0, 0.3, 0.7), 5) - 0.47) + 0.26 * (noise(vec3(y * 68.0, 2.0, 1.0)) - 0.5);
    float wisps = fbm(vec3(cos(lon) * 5.0, sin(lon) * 5.0, lat * 62.0) + w * 1.2, 5);
    bands += (wisps - 0.47) * 0.16;
    vec3 tan1 = vec3(0.70, 0.46, 0.22), cream = vec3(1.0, 0.86, 0.58), grey = vec3(0.45, 0.47, 0.42);
    vec3 skin = mix(tan1, cream, smoothstep(0.2, 0.85, bands));
    skin = mix(skin, grey, smoothstep(1.02, 1.32, abs(lat)) * 0.75);
    // Shadow of the rings on the globe.
    float shade = 1.0;
    float ts = -p.z / sun.z;
    if (ts > 0.0) { float rr = length((p + sun * ts).xy); if (rr > 1.2 && rr < 2.35) shade = 1.0 - 0.94 * ring(rr).y; }
    float day = smoothstep(-0.05, 0.22, ml) * pow(max(ml, 0.0), 0.8);
    vec3 col = skin * day * shade * pow(mu, 0.32) * 1.75;
    col += skin * vec3(0.55, 0.62, 0.85) * 0.010;                                                             // ringshine
    float edge = smoothstep(0.0, 0.05, sqrt(h) / a);
    globe = vec4(col * edge, edge);
  }
  vec4 rings = vec4(0.0);
  float tr = -ro.z / rd.z;
  if (tr > 0.0) {
    vec3 p = ro + rd * tr;
    float r = length(p.xy);
    if (r > 1.2 && r < 2.36) {
      vec2 q = ring(r);
      // Shadow of the globe across the rings, with the Sun's soft edge.
      float bb = dot(p * k, sun * k), aa = dot(sun * k, sun * k), cc = dot(p * k, p * k) - 1.0;
      float hh = bb * bb - aa * cc;
      float dark = bb < 0.0 ? smoothstep(-0.02, 0.05, hh) : 0.0;
      bool sameSide = sign(sun.z) == sign(ro.z);
      float through = sameSide ? 1.0 : 0.42 * (1.0 - q.y) + 0.10;
      vec3 ice = mix(vec3(0.72, 0.56, 0.42), vec3(1.0, 0.86, 0.68), smoothstep(1.5, 1.9, r) * smoothstep(2.3, 2.0, r));
      float glint = 1.0 + 0.7 * pow(max(dot(rd, sun), 0.0), 6.0);
      rings = vec4(ice * q.x * (1.0 - 0.97 * dark) * through * glint * 1.55 * q.y, q.y);
    }
  }
  vec4 front = globe, back = rings;
  if (tr > 0.0 && (tp < 0.0 || tr < tp)) { front = rings; back = globe; }
  outColor = vec4(front.rgb + back.rgb * (1.0 - front.a), 1.0 - (1.0 - front.a) * (1.0 - back.a));
}
`;

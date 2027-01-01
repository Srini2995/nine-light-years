import { HEAD } from "./common";

/** The Orion Nebula as a cloud you can fly into: a cavity blown open by four hot young stars, lit from inside. */
export const NEBULA = /* glsl */ `${HEAD}
uniform float uGain;

// The Trapezium: the four stars that light everything here.
const vec3 S0 = vec3(0.0, 0.0, 0.0), S1 = vec3(0.34, 0.16, -0.10), S2 = vec3(-0.26, 0.24, 0.12), S3 = vec3(0.10, -0.28, 0.06);

float cloud(vec3 p, int octaves) {
  vec3 w = noise4(p * 0.33 + 2.7).xyz - 0.5;
  vec3 q = p * 0.55 + w * 1.9;
  float a = 0.5, s = 0.0;
  for (int i = 0; i < octaves; i++) {
    float n = noise(q);
    s += a * (i < 1 ? n : 1.0 - abs(2.0 * n - 1.0));  // one smooth billow, then sharp folds
    q = q * 2.09 + vec3(11.3, 5.1, 7.7) + w * 0.5;
    a *= 0.5;
  }
  // A bowl blown out by the hot stars: empty inside, thick behind, torn open towards us.
  float r = length(p * vec3(0.92, 1.08, 1.0) + w * 1.3);
  float bowl = smoothstep(1.5, 3.4, r) * smoothstep(8.2, 4.6, r);
  float open = smoothstep(-0.6, 2.6, p.z - 0.32 * length(p.xy));
  bowl *= 1.0 - 0.80 * open;
  return clamp((s - mix(1.02, 0.56, bowl)) * 3.6, 0.0, 1.0);
}

vec3 star(vec3 ro, vec3 rd, vec3 s, float power, vec3 tint) {
  vec3 o = s - ro;
  float along = dot(o, rd);
  float d = length(o - rd * along) / max(along, 0.05);
  float core = exp(-d * d * 260000.0) * 26.0;
  float glow = 0.00016 / (d * d + 0.00006) + 0.0022 / (d + 0.02);
  return along > 0.0 ? tint * power * (core + glow) : vec3(0.0);
}

void main() {
  vec3 ro = uCam, rd = lookRay();
  int steps = int(mix(34.0, 84.0, uSteps));
  float tMax = 21.0, dt = tMax / float(steps);
  float t = dt * dither();
  vec3 col = vec3(0.0);
  float through = 1.0;
  for (int i = 0; i < steps; i++) {
    vec3 p = ro + rd * t;
    float d = cloud(p, 5);
    float r2 = dot(p, p);
    float r = sqrt(r2);
    if (d > 0.004) {
      // How much cloud lies between here and the hot stars. This is what gives the folds their shape.
      vec3 to = -p / r;
      float shade = cloud(p + to * 0.22, 4) * 0.7 + cloud(p + to * 0.7, 3) * 1.0 + cloud(p + to * 1.5, 2) * 0.8;
      float light = exp(-shade * 3.6) * 21.0 / (0.6 + r2 * 0.72);
      // Close in, oxygen glows green-blue. Further out hydrogen glows red. Past that, only dust.
      float hot = smoothstep(4.9, 1.6, r + (noise(p * 0.8) - 0.5) * 2.8);
      float tone = noise(p * 0.55 + 31.0);
      vec3 oxygen = vec3(0.10, 0.62, 0.74), hydrogen = mix(vec3(1.0, 0.13, 0.24), vec3(1.0, 0.36, 0.13), smoothstep(0.35, 0.7, tone)), dust = vec3(0.95, 0.50, 0.20);
      vec3 emit = mix(hydrogen, oxygen, hot * 0.8);
      emit = mix(emit, vec3(1.0, 0.80, 0.62), 0.45 * smoothstep(2.6, 1.0, r));
      emit = mix(emit, dust, smoothstep(0.35, 1.0, d) * 0.65);
      col += through * emit * light * (0.25 + d) * min(d * 2.0, 1.0) * dt * 1.7;
      col += through * vec3(0.16, 0.07, 0.10) * d * dt * 0.05;    // starlight from everywhere else
      through *= exp(-d * dt * 4.2);
    }
    // Thin glowing gas between the walls.
    col += through * mix(vec3(0.70, 0.10, 0.16), vec3(0.06, 0.40, 0.52), smoothstep(4.0, 1.0, r)) * dt * 0.034 * exp(-r2 * 0.075) * smoothstep(0.2, 0.8, noise(p * 0.7));
    t += dt * (0.75 + 0.5 * noise(vec3(gl_FragCoord.xy * 0.37, float(i) + uJitter.z * 19.0)));
    if (through < 0.015 || t > tMax) break;
  }
  float spread = clamp(length(fwidth(rd)) * 0.5, 0.0004, 0.02);
  // The rest of the Orion cloud, far behind: too distant to need depth, so it is painted on the sky.
  vec3 w = noise4(rd * 2.1 + 6.0).xyz - 0.5;
  float veil = fbm(rd * 2.4 + w * 1.6, 5), knots = 1.0 - abs(2.0 * fbm(rd * 5.2 + w * 2.0 + 3.0, 5) - 1.0);
  float towards = smoothstep(-0.4, 1.0, dot(rd, normalize(-ro)));
  vec3 behind = mix(vec3(0.42, 0.05, 0.10), vec3(0.05, 0.13, 0.24), smoothstep(0.35, 0.7, w.x + 0.5)) * pow(veil, 2.8) * 1.45 * (0.25 + towards);
  behind *= 1.0 - 0.85 * smoothstep(0.66, 0.95, knots);
  col += through * (behind + inventedStars(rd, spread) * 0.9);
  vec3 young = vec3(0.72, 0.84, 1.0);
  col += (star(ro, rd, S0, 1.0, young) + star(ro, rd, S1, 0.42, young) + star(ro, rd, S2, 0.36, vec3(0.8, 0.88, 1.0)) + star(ro, rd, S3, 0.30, young)) * mix(0.35, 1.0, through);
  outColor = vec4(col * uGain, 1.0);
}
`;

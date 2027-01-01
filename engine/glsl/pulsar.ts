import { HEAD } from "./common";

/** A neutron star about 20 km across, its magnetic field, and the two beams it sweeps around the sky. */
export const PULSAR = /* glsl */ `${HEAD}
uniform vec3 uAt;
uniform float uR;
uniform vec3 uAxis;    // magnetic axis, turning
uniform vec3 uSpin;    // the axis it turns around
uniform float uBeam;

void main() {
  vec3 rd = lookRay();
  float b = dot(rd, uAt);
  vec3 near = rd * b - uAt;
  float miss = length(near) / uR;
  vec3 col = vec3(0.0);
  float alpha = 0.0;

  // The star itself.
  float h = 1.0 - miss * miss;
  float tStop = 1e4;
  if (h > 0.0 && b > 0.0) {
    float t = b - sqrt(h) * uR;
    tStop = t;
    vec3 n = (rd * t - uAt) / uR;
    float mu = max(-dot(n, rd), 0.0);
    float cap = smoothstep(0.90, 0.985, abs(dot(n, uAxis)));      // hot spots at the magnetic poles
    float crust = fbm(n * 6.0, 4);
    col = mix(vec3(0.42, 0.60, 1.0) * (0.30 + 0.75 * mu) * (0.65 + 0.6 * crust), vec3(0.95, 0.97, 1.0) * 7.0, cap);
    alpha = 1.0;
  }

  // Field lines. They lie in nine flat sheets through the magnetic axis, and a ray crosses each sheet once.
  // Working out those nine points is exact, so the lines stay sharp at any size, and it costs less than feeling along the ray.
  vec3 side = normalize(cross(uAxis, vec3(0.31, 0.77, 0.56))), other = cross(uAxis, side);
  for (int k = 0; k < 9; k++) {
    float a = float(k) * 0.34906585;
    vec3 across = other * cos(a) - side * sin(a);
    float slope = dot(rd, across), t = dot(uAt, across) / (abs(slope) < 1e-4 ? 1e-4 : slope);
    vec3 p = (rd * t - uAt) / uR;
    float r = max(length(p), 0.5), c = dot(p, uAxis) / r, s2 = max(1.0 - c * c, 1e-4);
    // Along one dipole field line r / sin² stays constant. That number names the line.
    float L = r / s2, name = log2(L) * 1.5;
    float soft = length(vec2(1.0 / 15.0, fwidth(name) * 0.7));       // never thinner than a pixel
    float shell = exp(-pow((fract(name) - 0.5) / soft, 2.0)) / (15.0 * soft);
    float through = r * sqrt(s2 * (1.0 + r * 0.5)) * 0.0173 / max(abs(slope), 0.10);
    float seen = step(1.0, r) * step(0.0, t) * step(t, tStop) * smoothstep(13.0, 6.0, L) * smoothstep(0.0, 0.03, s2);
    col += vec3(0.22, 0.46, 1.0) * shell * through * seen * 2.6 / (1.0 + r * 0.10);
  }

  // Two beams leave from the poles in narrow cones. Only the part of the ray that passes close to the axis can see them.
  vec3 o = -uAt / uR;
  float along = dot(rd, uAxis), e = dot(uAxis, o), d = dot(rd, o), turn = max(1.0 - along * along, 0.02);
  float tc = (along * e - d) / turn, up = (e - along * d) / turn;
  float wide = (0.045 * abs(up) + 0.03) / sqrt(turn);
  for (int i = -3; i <= 3; i++) {
    float t = tc + float(i) * wide * 0.8;
    vec3 p = o + rd * t;
    float r = max(length(p), 0.5), c = dot(p, uAxis) / r;
    float cone = acos(clamp(abs(c), 0.0, 1.0)), width = 0.045 + 0.03 / r;
    float beam = exp(-cone * cone / (width * width)) * smoothstep(0.98, 1.06, r) * step(0.0, t) * step(t * uR, tStop);
    float mist = 0.55 + 0.75 * noise(p * vec3(1.4) - uAxis * sign(c) * uTime * 1.5);
    col += mix(vec3(0.62, 0.78, 1.0), vec3(0.78, 0.62, 1.0), smoothstep(2.0, 14.0, r)) * beam * mist * min(wide, 2.0) * 0.8 * uBeam * 1.5 * smoothstep(15.0, 9.0, r) / (0.5 + r * 0.16);
  }
  if (b > 0.0) col += vec3(0.40, 0.58, 1.0) * (0.26 / (miss * miss + 0.6) + 0.05 / (miss + 0.5));
  outColor = vec4(col, alpha);
}
`;

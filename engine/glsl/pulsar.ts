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

  // Field lines and beams, gathered along the ray.
  float reach = 15.0 * uR;
  float hh = reach * reach - dot(near, near);
  if (hh > 0.0) {
    float t0 = max(b - sqrt(hh), 0.0), t1 = min(b + sqrt(hh), tStop);
    int steps = int(mix(40.0, 96.0, uSteps));
    float dt = (t1 - t0) / float(steps), t = t0 + dt * dither();
    vec3 side = normalize(cross(uAxis, vec3(0.31, 0.77, 0.56)));
    vec3 other = cross(uAxis, side);
    for (int i = 0; i < steps; i++) {
      vec3 p = (rd * t - uAt) / uR;
      float r = length(p);
      if (r > 1.0) {
        float c = dot(p, uAxis) / r, s2 = max(1.0 - c * c, 1e-4);
        // Along one dipole field line r / sin² stays constant. That number names the line.
        float L = r / s2;
        float around = atan(dot(p, other), dot(p, side));
        float k = L < 13.0 ? L : 1e3;
        float shell = exp(-pow((fract(log2(k) * 1.5) - 0.5) * 15.0, 2.0));
        float lane = pow(abs(cos(around * 9.0)), 260.0 / (1.0 + r * 0.5));
        col += vec3(0.22, 0.46, 1.0) * shell * lane * smoothstep(13.0, 6.0, k) * dt / uR * 2.6 / (1.0 + r * 0.10);
        // Beams leave from the poles in narrow cones.
        float cone = acos(clamp(abs(c), 0.0, 1.0));
        float width = 0.045 + 0.03 / r;
        float beam = exp(-cone * cone / (width * width));
        float mist = 0.55 + 0.75 * noise(p * vec3(1.4) - uAxis * sign(c) * uTime * 1.5);
        col += mix(vec3(0.62, 0.78, 1.0), vec3(0.78, 0.62, 1.0), smoothstep(2.0, 14.0, r)) * beam * mist * dt / uR * uBeam * 1.5 * smoothstep(15.0, 9.0, r) / (0.5 + r * 0.16);
      }
      t += dt;
    }
  }
  if (b > 0.0) col += vec3(0.40, 0.58, 1.0) * (0.26 / (miss * miss + 0.6) + 0.05 / (miss + 0.5));
  outColor = vec4(col, alpha);
}
`;

/** Where Earth and Saturn are today, from NASA/JPL's approximate orbits (good for 1800 to 2050). */

interface Orbit { a: number; e: number; i: number; L: number; w: number; o: number; rate: number }
const EARTH: Orbit = { a: 1.00000261, e: 0.01671123, i: -0.00001531, L: 100.46457166, w: 102.93768193, o: 0, rate: 35999.37244981 };
const SATURN: Orbit = { a: 9.53667594, e: 0.05386179, i: 2.48599187, L: 49.95424423, w: 92.59887831, o: 113.66242448, rate: 1222.49362201 };
const RAD = Math.PI / 180;

function place(p: Orbit, centuries: number): [number, number, number] {
  const M = ((p.L + p.rate * centuries - p.w) % 360) * RAD;
  let E = M;
  for (let k = 0; k < 8; k++) E -= (E - p.e * Math.sin(E) - M) / (1 - p.e * Math.cos(E));
  const x = p.a * (Math.cos(E) - p.e), y = p.a * Math.sqrt(1 - p.e * p.e) * Math.sin(E);
  const w = (p.w - p.o) * RAD, o = p.o * RAD, i = p.i * RAD;
  const cw = Math.cos(w), sw = Math.sin(w), co = Math.cos(o), so = Math.sin(o), ci = Math.cos(i), si = Math.sin(i);
  return [(cw * co - sw * so * ci) * x + (-sw * co - cw * so * ci) * y, (cw * so + sw * co * ci) * x + (-sw * so + cw * co * ci) * y, sw * si * x + cw * si * y];
}

/** Minutes for light to cross from Saturn to Earth right now. Between about 67 and 92. */
export function saturnLightMinutes(now: number): number {
  const T = (now - Date.UTC(2000, 0, 1, 12)) / (36525 * 86_400_000);
  const e = place(EARTH, T), s = place(SATURN, T);
  return (Math.hypot(s[0] - e[0], s[1] - e[1], s[2] - e[2]) * 499.004784) / 60;
}

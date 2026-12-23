// Qumran: the marl terrace with its cliffs, and where the caves are. Metres; +x east, +z SOUTH; origin 35.4592 E, 31.7414 N, just north of the ruins.
// [S] cliff edges and walls: OpenStreetMap (ODbL). Slopes and the great cliff to the west: measured terrain    [C] depth of the gullies near the ruins (the free height data smooth them away), and the exact spots of caves 1, 4 and 11
import { EAST, SPUR, NORTH, NORTH2 } from './plan.js';
import { smooth, mix, noise, inside } from '../corinth/kit.js';
import { R, toLine, rect, into } from '../delphi/kit.js';
export * from '../delphi/kit.js';
export { inside };
const LOW = [...EAST, [80, 420], [-420, 420], [-420, -54], ...SPUR], LOWN = [...NORTH.filter(([x, z]) => z > -132 && x < 10 && x > -130), [60, -146], [60, -112], ...NORTH2.filter(([x, z]) => x > -36 && z < -42), [-72, -46], [-112, -62], [-128, -120]];
export const POOLS = [[[[10.9, 59.5], [14.1, 62.1], [4.7, 76.2], [0.2, 74]], 9], [[[-57.6, -18.5], [-55.2, -14.9], [-57.9, -12.2], [-60.8, -16]], 5], [[[4.9, 36], [9.3, 37.4], [5.1, 49.2], [1.1, 47.8]], 9]];
export function land(ground) {
  const plane = (x, z) => x < -78 ? -4.6 - z * 0.020 : -1.0 - Math.max(0, z - 25) * 0.045 - Math.max(0, x - 5) * 0.10;
  const cut = (x, z, d, low, top) => { const fl = noise(x * 0.21 + 3, z * 0.21) * 5 + noise(x * 0.6, z * 0.6 + 4) * 1.7 - 2.2, e = Math.max(0, d - Math.max(0, fl) * smooth(0, 3, d)), drop = Math.max(0, top - low); return Math.max(low, top - drop * 0.46 * smooth(0, 3.2, e) - Math.max(0, e - 2.4) * 0.66 - noise(x * 0.35, z * 0.35) * 1.6 * smooth(1, 5, e)); };
  const height = (x, z) => {
    const raw = ground(x, z), rim = Math.hypot(x, z); if (rim > R - 2) return raw; let h;
    const w = inside(LOW, x, z), n = !w && inside(LOWN, x, z), dA = Math.min(toLine(EAST, x, z)[0], toLine(SPUR, x, z)[0]), high = mix(raw, plane(x, z), smooth(100, 60, Math.hypot((x + 45) * 0.8, z - 40)));
    if (w) { const top = plane(x, z), low = Math.min(raw, mix(raw - 9.5, raw, smooth(38, 95, dA))) + (noise(x * 0.12, z * 0.12) - 0.5) * 1.4; h = mix(cut(x, z, dA, low, top), raw, smooth(45, 110, dA)); }
    else if (n) { const d = Math.min(toLine(NORTH, x, z)[0], toLine(NORTH2, x, z)[0]); h = cut(x, z, d, raw - 8, high); }
    else h = high + (noise(x * 0.3, z * 0.3) - 0.5) * 0.22 + (noise(x * 0.05, z * 0.05) - 0.5) * 0.5;
    return mix(h, raw, smooth(R - 90, R - 12, rim)); };
  const pools = POOLS.map(([p, n]) => { const o = rect(p); return { o, n, y: height(o.x, o.z) }; });
  const dug = (x, z) => { let h = height(x, z); for (const { o, y } of pools) if (Math.hypot(x - o.x, z - o.z) < 14) { const [u, v] = into(o, x, z), e = Math.max(Math.abs(u) - o.u / 2, Math.abs(v) - o.v / 2); h = Math.min(mix(y, h, smooth(1, 4, e)), e < 0.75 ? y - 2.6 : 99); } return h; };
  return { height: dug, pools };
}
/** go from inside the rock toward the way out until the face is reached */
export function face(H, x, y, z, out, far = 40) { const e = [Math.cos(out), Math.sin(out)]; for (let d = 0; d < far; d += 0.1) if (H(x + e[0] * d, z + e[1] * d) < y) return d; return far; }

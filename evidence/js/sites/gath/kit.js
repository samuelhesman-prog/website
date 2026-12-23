// Tell es-Safi (Gath): the shape of the ground round Area A, and where things stand. Metres; +x east, +z SOUTH; origin 34.85081 E, 31.70377 N on the northeast ridge.
// [S] the lie of the mound: measured elevation. Dig areas: a visitors' aerial map of the site read against the contours, good to perhaps 20 m.
// [C] the exact squares, their number, depth and direction
import { smooth, mix, noise, inside } from './../corinth/kit.js';
export * from '../delphi/kit.js';
export { inside };
/** one dig: a grid of square trenches with earth banks left between. o: middle, turn; depths by row, 0 = not dug */
export const DIGS = {
  A: { x: 0, z: 0, ry: -0.42, s: 5, bank: 0.8, y: 0, deep: [[1.2, 1.5, 1.7, 1.2], [1.5, 1.9, 1.75, 1.6], [0, 1.6, 1.9, 1.4]] },
  E: { x: 37, z: 27, ry: -0.30, s: 5, bank: 0.8, y: 0, deep: [[1.3, 1.8, 0], [1.7, 2.1, 1.5], [1.4, 1.8, 1.6]] },
  P: { x: -66, z: -52, ry: 0.10, s: 5, bank: 0.8, y: 0, deep: [[1.1, 1.3, 0.9]] },
  F: { x: -338, z: 118, ry: 0.5, s: 5, bank: 0.8, y: 0, deep: [[1.2, 1.6, 1.4], [1.0, 1.5, 0]] },
};
export const size = g => ({ u: g.deep[0].length * (g.s + g.bank) + g.bank, v: g.deep.length * (g.s + g.bank) + g.bank });
export const local = (o, u, v) => [o.x + Math.cos(o.ry) * u + Math.sin(o.ry) * v, o.z - Math.sin(o.ry) * u + Math.cos(o.ry) * v];
export const into = (o, x, z) => { const a = x - o.x, b = z - o.z, c = Math.cos(o.ry), s = Math.sin(o.ry); return [a * c - b * s, a * s + b * c]; };
/** middle of one square, in the dig's own directions */
export const square = (g, i, j) => { const { u, v } = size(g), p = g.s + g.bank; return [-u / 2 + g.bank + g.s / 2 + i * p, -v / 2 + g.bank + g.s / 2 + j * p]; };
export function land(ground) {
  // the elevation data smooth the mound: gentle lumps are added, and the north side is broken into the ledges it really has [C]
  const lumps = (x, z) => (noise(x * 0.045 + 3, z * 0.045 + 8) - 0.5) * 1.5 + (noise(x * 0.17, z * 0.17 + 5) - 0.5) * 0.45 + (noise(x * 0.7 + 2, z * 0.7) - 0.5) * 0.10, R = 400;
  const cliff = (x, z) => smooth(-385, -340, x) * smooth(-95, -135, x) * smooth(-185, -165, z) * smooth(-70, -92, z);
  const ledge = (x, z, h) => { const s = 8.5, w = noise(x * 0.05 + 9, z * 0.05) * 7 + noise(x * 0.21, z * 0.21) * 2.2, q = (h + w) / s, i = Math.floor(q); return (i + smooth(0.40, 0.62, q - i)) * s - w; };
  for (const g of Object.values(DIGS)) g.y = ground(g.x, g.z) - 0.1;
  const natural = (x, z) => { const h = ground(x, z), c = cliff(x, z); return (c > 0.01 ? mix(h, ledge(x, z, h), c * 0.92) : h) + lumps(x, z) * smooth(R, R - 80, Math.hypot(x, z)); };
  const height = (x, z) => {
    if (Math.hypot(x, z) > R - 2) return ground(x, z); let h = natural(x, z);
    for (const g of Object.values(DIGS)) { if (Math.abs(x - g.x) > 34 || Math.abs(z - g.z) > 34) continue; const { u, v } = size(g), [a, b] = into(g, x, z), d = Math.hypot(Math.max(0, Math.abs(a) - u / 2), Math.max(0, Math.abs(b) - v / 2)); h = mix(h, g.y, 1 - smooth(1.2, 11, d)); if (Math.abs(a) < u / 2 && Math.abs(b) < v / 2) h = g.y - 3.2; }   // the cut sides themselves are built separately
    return h; };
  return { height, natural, cliff, floor: (n, i, j) => DIGS[n].y - DIGS[n].deep[j][i] };
}
export const TRACK = [[-330, 70], [-280, 98], [-215, 84], [-165, 40], [-120, 12], [-80, -8], [-45, -14], [-18, -17], [14, -13], [40, 6], [62, 30], [92, 48], [140, 70], [190, 120]];   // the visitors' path along the ridge [C, after the aerial map]

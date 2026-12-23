// Corinth: the lie of the land and where the buildings stood, shared by the ancient and the modern view. Building parts come from Delphi's kit.
//
// [S] outlines: plan of the excavations by Tomisti (CC BY-SA 4.0), laid over OpenStreetMap (ODbL); round the forum they agree to about 3-5 m, at the edges to about 10 m
// [S] forum on two levels, the speaker's platform between them    [C] exact heights: the free height data is coarse, so levels are set by hand
import * as D from '../delphi/kit.js';
export const { K, lin, local, rect, into, toLine, Kit, doric, steps, roof, treasury, stoa, wallAlong, seats, groundMesh, smooth, mix, noise, R } = D;
/** plan drawing -> metres */
export const px = (u, v) => [0.205948 * u + 0.003751 * v - 318.727, 0.205948 * v - 0.003751 * u - 200.146];
const P = L => L.map(p => px(...p));
export const LOW = 1.0, UP = 3.1, ROSTRA = 4.0, WEST = 2.4, HILL = 7.4, ROAD = -2.2;
export const TURN = 0.3527;                                           // the forum's own direction (about 20 degrees off east)
export const RECT = {
  apollo: P([[1138, 717], [1389, 618], [1434, 725], [1182, 824]]), julian: P([[2003, 895], [2114, 871], [2152, 1053], [2042, 1078]]), southStoa: P([[1368, 1477], [2087, 1203], [2110, 1260], [1391, 1534]]), southRear: P([[1391, 1534], [2110, 1260], [2130, 1310], [1411, 1584]]),
  nwStoa: P([[1113, 968], [1567, 830], [1581, 877], [1127, 1014]]), precinctC: P([[855, 899], [1033, 855], [1079, 1040], [897, 1084]]), templeC: P([[918, 947], [1013, 935], [1021, 988], [926, 1001]]), glauke: P([[790, 920], [841, 900], [868, 968], [815, 985]]),
  templeE: P([[649, 1321], [848, 1281], [865, 1360], [668, 1408]]), templeD: P([[1131, 1050], [1197, 1032], [1208, 1074], [1143, 1092]]), templeG: P([[1228, 1262], [1309, 1242], [1320, 1284], [1237, 1304]]), templeF: P([[1255, 1303], [1320, 1287], [1327, 1316], [1262, 1333]]), poseidon: P([[1222, 1152], [1300, 1130], [1318, 1202], [1236, 1222]]),
  bema: P([[1689, 1211], [1757, 1185], [1771, 1218], [1703, 1244]]), shopsW: P([[1417, 1313], [1645, 1230], [1652, 1251], [1424, 1339]]), shopsE: P([[1796, 1170], [1985, 1098], [1993, 1119], [1803, 1191]]),
  basilica: P([[1558, 567], [1634, 547], [1687, 772], [1616, 787]]), court: P([[1797, 628], [1946, 615], [1961, 800], [1810, 813]]), scene: P([[180, 160], [470, 163], [470, 232], [180, 229]]), square: P([[500, 67], [590, 67], [590, 145], [500, 145]]),
  altar: P([[1558, 1125], [1596, 1112], [1606, 1140], [1567, 1153]]), base: P([[1658, 1090], [1698, 1076], [1712, 1111], [1673, 1128]]), odeion: P([[325, 560], [625, 510], [632, 915], [330, 915]]), southBasilica: P([[1826, 1445], [1998, 1383], [2035, 1494], [1864, 1556]]), museum: P([[600, 1130], [700, 1108], [722, 1200], [622, 1224]]),
};
export const BEMA = { ...rect(RECT.bema, px(1985, 1098)), u: 15.6, v: 7.2 }, APOLLO = { ...rect(RECT.apollo, px(1138, 717)), u: 53.8, v: 21.5 };
export const ARCH = { x: px(1746, 935)[0], z: px(1746, 935)[1], ry: 0.035 }, BABBIUS = px(1250, 1111), PEIRENE = (([x, z]) => ({ x, z, ry: 0.31, u: 15, v: 13 }))(px(1862, 872));
export const THEATRE = { x: px(322, 275)[0], z: px(322, 275)[1], y: -12, up: Math.PI / 2, r0: 11.5, rows: 44, tread: 0.98, rise: 0.36, gap: 24, half: 92, drop: 16 };
export const SQUARE = { ...rect(RECT.square), y: -9.2 };
/** the great north road, from the foot of the stairs under the arch toward the harbour of Lechaion */
export const WAY = [px(1744, 900), px(1734, 700), px(1722, 480), px(1712, 335), px(1702, 0), px(1690, -340), px(1680, -900)];
export const EAST = [px(604, 1000), px(655, 690), px(652, 420), px(628, 200), px(608, 0), px(590, -300)];       // the street beside the theatre
const LOWER = P([[1322, 1350], [1236, 1055], [1566, 955], [1700, 948], [1792, 975], [1995, 885], [2046, 1090], [2010, 1128], [1336, 1384]]), UPPER = P([[1336, 1384], [2010, 1128], [2052, 1112], [2140, 1320], [1405, 1610]]), WESTEND = P([[1100, 1010], [1236, 1015], [1336, 1384], [1390, 1540], [1170, 1500]]), HILLTOP = P([[1052, 722], [1395, 588], [1470, 740], [1127, 874]]);
export { LOWER, UPPER, WESTEND, HILLTOP };
export const inside = (Q, x, z) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const [a, b] = Q[i], [d, e] = Q[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
export const away = (Q, x, z) => inside(Q, x, z) ? 0 : toLine([...Q, Q[0]], x, z)[0];

export function land(ground) {
  const areas = [], add = (Q, y, soft) => { const xs = Q.map(p => p[0]), zs = Q.map(p => p[1]); areas.push({ Q, y, soft, b: [Math.min(...xs) - soft, Math.max(...xs) + soft, Math.min(...zs) - soft, Math.max(...zs) + soft] }); };
  const grow = (q, m) => { const o = rect(q); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => local(o, a * (o.u / 2 + m), b * (o.v / 2 + m))); };
  add(grow(RECT.templeE, 7), 5.4, 12); add(grow(RECT.precinctC, 1), 3.4, 9); add(grow(RECT.glauke, 3), 2.6, 7); add(WESTEND, WEST, 11); add(HILLTOP, HILL, 13); add(UPPER, UP, 20); add(grow(RECT.julian, 2), LOW, 10); add(grow(RECT.court, 1), -3.6, 6); add(grow(RECT.basilica, 1), -1.2, 5); add(grow(RECT.nwStoa, 0.6), LOW + 0.5, 5);
  add(LOWER, LOW, 7); add(WESTEND, WEST, 2.5); add(UPPER, UP, 0.35); add(LOWER, LOW, 0.3); add(grow([local(PEIRENE, -7.5, -6.5), local(PEIRENE, 7.5, -6.5), local(PEIRENE, 7.5, 6.5), local(PEIRENE, -7.5, 6.5)], 0.6), -4.6, 1.2); add(grow(RECT.scene, 6), THEATRE.y, 9); add(grow(RECT.square, 1), SQUARE.y, 5);
  const base = (x, z) => { let h = ground(x, z); for (const a of areas) { if (x < a.b[0] || x > a.b[1] || z < a.b[2] || z > a.b[3]) continue; h = mix(h, a.y, 1 - smooth(0, a.soft, away(a.Q, x, z))); } return h; };
  const wayY = WAY.map(([x, z], i) => i < 4 ? ROAD - i * 0.55 : ground(x, z));
  function height(x, z) {
    if (Math.hypot(x, z) > R - 2) return ground(x, z); let h = base(x, z);
    const [d, s] = toLine(WAY, x, z); if (d < 13 && z < WAY[0][1] + 1) { const i = Math.min(WAY.length - 2, s | 0); h = mix(h, mix(wayY[i], wayY[i + 1], s - i), 1 - smooth(7.2, 11.5, d)); }
    { const [u, v] = into(ARCH, x, z); if (Math.abs(u) < 9 && v < 0 && v > -9) h = mix(LOW, ROAD, smooth(0.5, 8, -v)); }
    const a = x - THEATRE.x, b = z - THEATRE.z, r = Math.hypot(a, b); if (r < 72) { const up = Math.cos(Math.atan2(b, a) - THEATRE.up), bowl = THEATRE.y + Math.max(0, r - THEATRE.r0) * (THEATRE.rise / THEATRE.tread) * smooth(-0.1, 0.02, up) - 0.8; if (up > -0.12) h = mix(Math.min(h, bowl), h, smooth(57, 62, r)); else if (r < 20) h = THEATRE.y; }
    return mix(h, ground(x, z), smooth(R - 40, R - 4, Math.hypot(x, z)));
  }
  return { height };
}
const box8 = Object.entries(RECT).map(([n, q]) => ({ n, o: rect(q) }));
/** is this spot taken by a known building, square or road (with a margin)? */
export const taken = (x, z, m = 2, skip = []) => box8.some(({ n, o }) => { if (skip.includes(n)) return false; const [u, v] = into(o, x, z); return Math.abs(u) < o.u / 2 + m && Math.abs(v) < o.v / 2 + m; }) || [LOWER, UPPER, WESTEND, HILLTOP].some(Q => away(Q, x, z) < m + 1) || toLine(WAY, x, z)[0] < 8 + m || toLine(EAST, x, z)[0] < 3 + m || Math.hypot(x - THEATRE.x, z - THEATRE.z) < 64 + m || Math.hypot(x - PEIRENE.x, z - PEIRENE.z) < 12 + m;
/** a Greek temple with columns all round, n by m */
export function temple(k, o, y, { n = 6, m = 15, h = 7.2, t = 1.7, c, tile, trim = c, paint, door = -1, fluted = true, rise = 0.36 }) {
  const U = o.u - 1.9, V = o.v - 1.9; steps(k, o, o.u, o.v, y, 4, rise, 0.36, c, 4);
  for (let i = 0; i < m; i++) for (const e of [-1, 1]) doric(k, o, -U / 2 + t * 0.62 + (U - t * 1.24) * i / (m - 1), y, e * (V / 2 - t * 0.62), t, h, c, fluted); for (let i = 1; i < n - 1; i++) for (const e of [-1, 1]) doric(k, o, e * (U / 2 - t * 0.62), y, -V / 2 + t * 0.62 + (V - t * 1.24) * i / (n - 1), t, h, c, fluted);
  const cl = U * 0.74, cw = V * 0.5; for (const e of [-1, 1]) k.at(o, 'box', 0, y, e * (cw / 2 - 0.4), cl, h, 0.8, c, K.ASHLAR); for (const e of [-1, 1]) k.at(o, 'box', e * (cl / 2 - 3), y, 0, 0.8, h, cw - 0.8, c, K.ASHLAR); k.at(o, 'box', door * (cl / 2 - 2.52), y, 0, 0.12, h * 0.7, cw * 0.36, lin('#4a2e18'), K.DOOR);
  k.at(o, 'box', 0, y + h, 0, U, h * 0.14, V, trim, 0); k.at(o, 'box', 0, y + h * 1.14, 0, U - 0.06, h * 0.14, V - 0.06, trim, K.FRIEZE); roof(k, o, U, V, y + h * 1.28, 0.26, tile, trim, paint);
}
/** a small Roman temple on a high base: stairs and four columns in front, facing "to" */
export function podium(k, q, y, to, c, { base = 1.6, h = 5.2, tile, paint, cols = 4, grow = 1 }) {
  const a = rect(q), [u, v] = into(a, ...to), turn = Math.abs(u) > Math.abs(v) ? (u > 0 ? 0 : Math.PI) : (v > 0 ? -Math.PI / 2 : Math.PI / 2), swap = Math.abs(v) > Math.abs(u), o = { x: a.x, z: a.z, ry: a.ry + turn }, L = (swap ? a.v : a.u) * grow, B = (swap ? a.u : a.v) * grow, n = Math.round(base / 0.22), st = n * 0.3;
  k.at(o, 'box', -st / 2, y - 2, 0, L - st, base + 2, B, c, K.ASHLAR); for (let i = 0; i < n; i++) k.at(o, 'box', L / 2 - st + 0.3 * i + 0.15, y - 1, 0, 0.32, 1 + base * (1 - (i + 1) / n) + 0.02, B * 0.82, c); for (const e of [-1, 1]) k.at(o, 'box', L / 2 - st / 2, y - 1, e * B * 0.455, st, base + 1, B * 0.09, c);
  const f = y + base, U = L - st - 0.5, m = -st / 2, por = Math.min(3, U * 0.34), w = 0.4; for (const e of [-1, 1]) k.at(o, 'box', m - por / 2, f, e * (B / 2 - 0.5), U - por, h, w, c, K.ASHLAR); k.at(o, 'box', m - U / 2 + w / 2, f, 0, w, h, B - 1, c, K.ASHLAR); k.at(o, 'box', m + U / 2 - por, f, 0, w, h, B - 1, c, K.ASHLAR); k.at(o, 'box', m + U / 2 - por + w * 0.55, f, 0, 0.08, h * 0.66, B * 0.24, lin('#4a2e18'), K.DOOR);
  for (let i = 0; i < cols; i++) doric(k, o, m + U / 2 - 0.35, f, (B - 1.2) * (i / (cols - 1) - 0.5), Math.min(0.62, B * 0.085), h, c, false); const [x, z] = local(o, m, 0); k.at(o, 'box', m, f + h, 0, U + 0.2, h * 0.13, B - 0.4, c); k.at(o, 'box', m, f + h * 1.13, 0, U + 0.16, h * 0.11, B - 0.44, c); roof(k, { x, z, ry: o.ry }, U + 0.2, B - 0.4, f + h * 1.24, 0.3, tile, c, paint); return { o, f, L, B };
}

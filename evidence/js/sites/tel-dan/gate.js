// The Iron Age gate plaza at Tel Dan as an excavated ruin, roughly as in 1993, when the
// largest piece of the "House of David" stele was found re-used in a wall.
//
//   const { group, update, clearRadius, stand, hotspot } = buildSite({ ground });
//
// Units are metres. +x east, +y up, +z SOUTH. Origin = middle of the paved plaza, y = 0 = paving.
// ground(x, z) gives the height of the host's terrain; this module draws everything inside
// clearRadius, including the ground, and blends into the host's terrain at that distance.
// Seeded PRNG only; update(t) is a pure function of t. No lights, fog or renderer settings here.
import * as THREE from 'three';
import { breathe } from '../../earth.js';

// ---------------------------------------------------------------------------------------------
// Every measurement that may need correcting.
// [S] sourced (Biran's reports, NGSBA, Holy Land Photos, BibleWalks)
// [P] judged from photographs of the site   [C] conjectural
// ---------------------------------------------------------------------------------------------
export const DIMENSIONS = {
  clearRadius: 62,
  surroundings: 230,          // [C] scattered trees, scrub and grass on the host's terrain, thinning out irregularly to about here
  plaza: {
    // [S] about 400 m2 for the whole open space, 170 m2 of it between the two gates; [C] exact outline
    west: -10.6, east: 9.0, north: -10.0, south: 10.2,
    flagSize: 0.37,           // [P] typical width of a flagstone
  },
  cityWall: {                 // unhewn basalt boulders, north side
    // [S] preserved about 1-3 m high; [P] line and height profile
    line: [[-34, -12.6], [-22, -10.9], [-9, -10.0], [4, -10.2], [14, -11.2], [24, -13.6], [32, -17]],
    height: [[-34, 1.7], [-24, 2.2], [-13, 2.7], [-2, 2.95], [8, 2.7], [16, 2.1], [24, 1.5], [32, 0.8]],
    thickness: 1.7,           // [C] only the front part of a much thicker wall is shown
    boulder: 0.36,            // [P]
  },
  mainGate: {                 // [S] main (inner) gate with a big basalt threshold and a door socket; [P] on the west side
    passageNorth: -8.7, passageSouth: -4.9, // [C] 3.8 m wide
    towerWest: -20.5, towerEast: -11, towerSouth: -0.6, towerHeight: 1.75, // [P]
    thresholdX: -11.7,
  },
  westWall: { x: -10.6, south: 8.8, thickness: 1.5, height: 1.45 }, // [P]
  outerGate: { z: 10.7, from: 0.6, to: 4.4, depth: 1.7, height: 0.85 }, // [S] exists; [C] position, width and height
  dais: { x: -6.7, z: -8.0, width: 2.7, depth: 2.3, height: 0.34, baseRadius: 0.27 }, // [S] hewn limestone, round socketed bases; [P] sizes
  bench: { from: -4.9, to: -0.7, height: 0.44, depth: 0.5 }, // [S] stone bench along the wall beside it; [P] sizes
  standingStones: { x: 4.3, z: -9.35, heights: [0.56, 0.82, 1.0, 0.74, 0.6], spacing: 0.6, plinth: 0.2 }, // [S] five, small, undressed; [P] sizes; [C] order, low plinth
  steleWall: {
    // [S] low rubble wall on the plaza's EASTERN edge, later than the paving; the fragment was at its
    // SOUTHERN end, low down. [C] its exact line, length, height, thickness and which way it faced.
    north: [8.35, -3.4], south: [9.75, 4.55], thickness: 0.85, height: 1.02, boulder: 0.27,
    nicheFromEnd: 0.78,       // [C] niche centre to the wall's south end
    nicheHeight: 0.45,        // [C] niche centre above the paving ("low down", one had to kneel [S])
    nicheWidth: 0.30, nicheTall: 0.40, // chosen to fit the fragment (about 32 cm high)
  },
  counts: { hillGrass: 8400, tufts: 620, bushes: 46, shrubs: 60, pebbles: 1700, rubble: 380, farTrees: 95, farShrubs: 210, farGrass: 5200 },
};
const D = DIMENSIONS;
const beyond = (x, z, d) => d > D.clearRadius && d > D.surroundings * (0.32 + 0.95 * fbm(x / d * 2.3 + 11, z / d * 2.3 + 5)); // uneven outer limit of the scatter
const APRON = 26; // metres of ragged ground laid over the host's terrain outside clearRadius

// Trees: [x, z, kind, scale]. [P] kinds and general distribution, [C] positions.
// Gaps are left to the north-east (Mount Hermon) and to the south (Hula Valley).
const TREES = [
  [-17, -17.5, 0, 1.1], [-25, -15.5, 1, 1.15], [-22, -25, 2, 1.2], [-33, -20, 0, 1.2], [-10, -24, 1, 0.95], [-14, -35, 2, 1.1],
  [-2, -33, 0, 1.0], [-28, -36, 1, 1.2], [-4, -47, 1, 1.1], [8, -49, 2, 0.9], [-43, -28, 2, 1.2],
  [-27, -3, 3, 1.0], [-26, 7, 4, 0.95], [-34, 1, 4, 1.1], [-33, 13, 3, 1.15], [-42, -9, 3, 1.2], [-44, 9, 4, 1.25], [-27, 20, 1, 0.9],
  [-40, 24, 3, 1.2], [-22, 31, 4, 0.85], [-32, 38, 3, 1.1], [-20, 47, 0, 0.9],
  [33, -4, 0, 1.0], [43, 3, 1, 1.15], [35, 14, 2, 1.0], [45, 18, 3, 1.1], [29, 27, 1, 0.85], [40, 32, 4, 1.0], [23, 43, 2, 0.85], [47, -12, 2, 1.0], [15, 54, 4, 0.9], [-12, 55, 3, 0.85],
];

// ---------------------------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------------------------
function rng(seed) {
  let a = seed >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.gauss = () => Math.sqrt(-2 * Math.log(1 - f())) * Math.cos(6.283185 * f());
  return f;
}
const TAU = Math.PI * 2;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const table = (pts, x) => { // piecewise linear
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) return mix(pts[i - 1][1], pts[i][1], (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
  return pts[pts.length - 1][1];
};
const NTAB = (() => { const r = rng(77), t = new Float32Array(65536); for (let i = 0; i < 65536; i++) t[i] = r(); return t; })();
function noise(x, y) { // value noise 0..1
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const x0 = xi & 255, x1 = (xi + 1) & 255, y0 = (yi & 255) << 8, y1 = ((yi + 1) & 255) << 8;
  const p = NTAB[x0 + y0] * (1 - u) + NTAB[x1 + y0] * u, q = NTAB[x0 + y1] * (1 - u) + NTAB[x1 + y1] * u;
  return p + (q - p) * v;
}
const fbm = (x, y) => noise(x, y) * 0.53 + noise(x * 2.1 + 17, y * 2.1 + 5) * 0.29 + noise(x * 4.3 + 40, y * 4.3 + 71) * 0.18;
const _c = new THREE.Color();
const lin = (hex) => { _c.set(hex); return [_c.r, _c.g, _c.b]; };
const blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const jitter = (r, c, v = 0.1, w = 0.03) => { const k = 1 + r.range(-v, v), h = r.range(-w, w); return [c[0] * k * (1 + h), c[1] * k, c[2] * k * (1 - h)]; };

const PAL = {
  basalt: ['#a59d92', '#938b81', '#b0a596', '#857d74', '#bab0a2', '#a09281'].map(lin),
  ochre: ['#b78f66', '#a97c58', '#c49d70', '#a27d5f', '#b5825a'].map(lin),
  flag: ['#b5a999', '#a69a8c', '#c2b39e', '#988e83', '#c8b79d', '#b9a285'].map(lin),
  limestone: ['#c2ab88', '#b59a76', '#cdb997', '#a88c6a'].map(lin),
  soil: lin('#c0946a'), soilRed: lin('#b0734b'), soilPale: lin('#d2b48c'), straw: [0.47, 0.355, 0.165], scrub: [0.20, 0.205, 0.075], soilDark: lin('#7d4e33'), litter: lin('#98825c'),
};

// ---------------------------------------------------------------------------------------------
// Geometry collector: closed ring surfaces (stones), many stones per mesh
// ---------------------------------------------------------------------------------------------
class Mesher {
  constructor(vcap = 1 << 16) { this.n = 0; this.m = 0; this.grow(vcap); this.idx = new Uint32Array(vcap * 6); }
  grow(cap) {
    const old = this.pos, z = (k, o) => { const a = new Float32Array(cap * k); if (o) a.set(o); return a; };
    this.pos = z(3, old); this.nor = z(3, this.nor); this.uv = z(2, this.uv); this.col = z(3, this.col); this.cap = cap;
  }
  room(v, t) {
    if (this.n + v > this.cap) this.grow(Math.max(this.cap * 2, this.n + v));
    if (this.m + t * 3 > this.idx.length) { const a = new Uint32Array(Math.max(this.idx.length * 2, this.m + t * 3)); a.set(this.idx); this.idx = a; }
  }
  // rings: K rings of S points already written from vertex `base` (ring after ring); optional centre point first.
  // Normals come from the surface itself and are turned to agree with (ax, ay, az) at the first ring.
  finish(base, S, K, centre, ax, ay, az) {
    const P = this.pos, N = this.nor, I = this.idx, r0 = base + (centre ? 1 : 0), m0 = this.m;
    let m = this.m;
    if (centre) for (let j = 0; j < S; j++) { I[m++] = base; I[m++] = r0 + j; I[m++] = r0 + (j + 1) % S; }
    for (let k = 0; k < K - 1; k++) for (let j = 0; j < S; j++) {
      const a = r0 + k * S + j, b = r0 + k * S + (j + 1) % S, c = a + S, d = b + S;
      I[m++] = a; I[m++] = c; I[m++] = b; I[m++] = b; I[m++] = c; I[m++] = d;
    }
    this.m = m; let sum = 0;
    for (let i = m0; i < m; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      N[a] += x; N[a + 1] += y; N[a + 2] += z; N[b] += x; N[b + 1] += y; N[b + 2] += z; N[c] += x; N[c + 1] += y; N[c + 2] += z;
      if (i < m0 + S * 3) sum += x * ax + y * ay + z * az;
    }
    const s = sum < 0 ? -1 : 1;
    if (s < 0) for (let i = m0; i < m; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; }
    for (let i = base * 3; i < this.n * 3; i += 3) { const l = s / (Math.hypot(N[i], N[i + 1], N[i + 2]) || 1); N[i] *= l; N[i + 1] *= l; N[i + 2] *= l; }
  }
  mesh(material, cast = true, receive = true) {
    const g = new THREE.BufferGeometry(), n = this.n, A = (a, k) => new THREE.BufferAttribute(a.slice(0, n * k), k);
    g.setAttribute('position', A(this.pos, 3)); g.setAttribute('normal', A(this.nor, 3)); g.setAttribute('uv', A(this.uv, 2)); g.setAttribute('color', A(this.col, 3));
    g.setIndex(new THREE.BufferAttribute(this.idx.slice(0, this.m), 1));
    const mesh = new THREE.Mesh(g, material); mesh.castShadow = cast; mesh.receiveShadow = receive; return mesh;
  }
}

// ---------------------------------------------------------------------------------------------
// Stones. A stone is a dome over an outline: (u, v) in the plane of the wall face or ground, w outwards.
// frame(u, v, w) writes the world position to O.
// ---------------------------------------------------------------------------------------------
const O = [0, 0, 0];
const _px = new Float32Array(128), _py = new Float32Array(128), _t = new Float32Array(128);
const LODS = [[22, 5], [14, 4], [10, 3], [8, 2]];
function polyOutline(poly, cu, cv, S, gap, rot, round = 2) { // rays from the centre, corners rounded
  const n = poly.length;
  for (let j = 0; j < S; j++) {
    const a = rot + j / S * TAU, dx = Math.cos(a), dy = Math.sin(a); let t = 1e9;
    for (let i = 0; i < n; i++) {
      const p = poly[i], q = poly[(i + 1) % n], ex = q[0] - p[0], ey = q[1] - p[1], den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue;
      const s = ((p[0] - cu) * ey - (p[1] - cv) * ex) / den; if (s > 0 && s < t) t = s;
    }
    _t[j] = Math.max(0.01, t - gap);
  }
  for (let k = 0; k < round; k++) { const first = _t[0]; let prev = _t[S - 1]; for (let j = 0; j < S; j++) { const c = _t[j], nx = j === S - 1 ? first : _t[j + 1]; _t[j] = Math.min(c * 1.02, c * 0.5 + (prev + nx) * 0.25); prev = c; } }
  for (let j = 0; j < S; j++) { const a = rot + j / S * TAU; _px[j] = Math.cos(a) * _t[j]; _py[j] = Math.sin(a) * _t[j]; }
}
function rectOutline(w, h, S) { // evenly spaced round a rectangle, always hitting the corners
  const a = Math.max(1, Math.round(S / 2 * w / (w + h))), b = Math.max(1, S / 2 - a), pts = [];
  for (let i = 0; i < a; i++) pts.push([mix(-w / 2, w / 2, i / a), -h / 2]);
  for (let i = 0; i < b; i++) pts.push([w / 2, mix(-h / 2, h / 2, i / b)]);
  for (let i = 0; i < a; i++) pts.push([mix(w / 2, -w / 2, i / a), h / 2]);
  for (let i = 0; i < b; i++) pts.push([-w / 2, mix(h / 2, -h / 2, i / b)]);
  pts.forEach((p, i) => { _px[i] = p[0]; _py[i] = p[1]; });
  return pts.length;
}
// o: depth, power (2 = round, higher = flatter), back (length of the hidden sides), color, edge (joint colour),
//    lump, facet, uvs (metres per texture repeat), dark (how dark the joints get)
function stone(B, r, frame, cu, cv, S, K, o) {
  const depth = o.depth, e = 2 / (o.power ?? 2.3), back = o.back ?? 0.2, lump = o.lump ?? 0.16, uvs = o.uvs ?? 0.9, dark = o.dark ?? 0.4, bk = back > 0 ? o.backRings ?? 1 : 0;
  B.room(1 + S * (K + bk), S * (2 * (K + bk)));
  const base = B.n, P = B.pos, U = B.uv, C = B.col, c = o.color, ed = o.edge ?? PAL.soilDark;
  const sx = r() * 200, sy = r() * 200, ua = r() * TAU, uc = Math.cos(ua), us = Math.sin(ua), u0 = r() * 8, v0 = r() * 8;
  let rad = 0; for (let j = 0; j < S; j++) rad += Math.hypot(_px[j], _py[j]); rad /= S;
  // one or two flat facets, as on broken field stones
  const nf = o.facet ? (r() < 0.6 ? 2 : 1) : 0, F = [];
  for (let i = 0; i < nf; i++) { const a = r() * TAU, z = r.range(0.35, 1), h = Math.sqrt(1 - z * z * 0.8); F.push([Math.cos(a) * h, Math.sin(a) * h, z, r.range(0.62, 0.92)]); }
  const tx = r.range(-1, 1) * (o.tilt ?? 0.18), ty = r.range(-1, 1) * (o.tilt ?? 0.18), fr = o.freq ?? 1.5;
  const put = (s, w, j, arc, shade) => {
    let qx = 0, qy = 0;
    if (j >= 0) { qx = _px[j] / rad; qy = _py[j] / rad; }
    const k = s * (1 + (noise(sx + qx * fr * 1.3, sy + qy * fr * 1.3 + w) - 0.5) * lump * (j < 0 ? 0 : 1));
    let X = qx * k, Y = qy * k, W = w > 0 ? w * (1 + X * tx + Y * ty + (noise(sx + 50 + X * fr, sy + 50 + Y * fr) - 0.5) * lump * 2.2 + (noise(sx + 90 + X * fr * 2.7, sy + Y * fr * 2.7) - 0.5) * lump * 0.8) : w;
    if (w > 0) for (const f of F) { const d = X * f[0] + Y * f[1] + W * f[2] - f[3]; if (d > 0) { X -= f[0] * d * 0.8; Y -= f[1] * d * 0.8; W -= f[2] * d * 0.8; } }
    frame(cu + X * rad, cv + Y * rad, w > 0 ? W * depth : w);
    const n = B.n++, i = n * 3; P[i] = O[0]; P[i + 1] = O[1]; P[i + 2] = O[2];
    const l = j < 0 ? 1 : Math.hypot(qx, qy) || 1, au = qx / l * arc, av = qy / l * arc;
    U[n * 2] = u0 + (au * uc - av * us) / uvs; U[n * 2 + 1] = v0 + (au * us + av * uc) / uvs;
    const t = 1 - shade; C[i] = c[0] * shade + ed[0] * t * dark; C[i + 1] = c[1] * shade + ed[1] * t * dark; C[i + 2] = c[2] * shade + ed[2] * t * dark;
    return n;
  };
  put(0, 1, -1, 0, 1);
  let ps = 0, pw = 1; const arc = new Float32Array(S);
  for (let k = 1; k <= K; k++) {
    const ph = (k / K) * Math.PI / 2, s = Math.pow(Math.sin(ph), e), w = k === K ? 0.001 : Math.pow(Math.cos(ph), e);
    const sh = 1 - Math.pow(k / K, 3.2) * (o.edgeDark ?? 0.75);
    for (let j = 0; j < S; j++) { const l = Math.hypot(_px[j], _py[j]); arc[j] += Math.hypot((s - ps) * l, (w - pw) * depth); put(s, w, j, arc[j], sh); }
    ps = s; pw = w;
  }
  for (let k = 1; k <= bk; k++) for (let j = 0; j < S; j++) put(o.backScale ? mix(1, o.backScale, k / bk) : 0.97, -back * k / bk, j, arc[j] + back * k / bk, o.backShade ?? 0.12);
  frame(cu, cv, 0); const ax = O[0], ay = O[1], az = O[2]; frame(cu, cv, 1);
  B.finish(base, S, K + bk, true, O[0] - ax, O[1] - ay, O[2] - az);
}
const flat = (x, y, z, yaw = 0, tilt = 0) => { // frame lying on the ground, w up
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return (u, v, w) => { O[0] = x + u * c - v * s; O[1] = y + w + u * tilt; O[2] = z + u * s + v * c; };
};
const upright = (x, y, z, yaw = 0, lean = 0) => { // frame standing up; w points to (sin yaw, cos yaw)
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return (u, v, w) => { const d = w - v * lean; O[0] = x + u * c + d * s; O[1] = y + v; O[2] = z - u * s + d * c; };
};

// ---------------------------------------------------------------------------------------------
// Weighted Voronoi cells filling a w x h rectangle: the outlines of fitted field stones
// ---------------------------------------------------------------------------------------------
function clip(poly, px, py, nx, ny) { // keep the side the normal points to
  const out = [], n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n], da = (a[0] - px) * nx + (a[1] - py) * ny, db = (b[0] - px) * nx + (b[1] - py) * ny;
    if (da >= 0) out.push(a);
    if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]); }
  }
  return out;
}
const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return Math.abs(a) / 2; };
function centroid(p) { let A = 0, x = 0, y = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], c = a[0] * b[1] - b[0] * a[1]; A += c; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; } return A ? [x / A / 3, y / A / 3] : [p[0][0], p[0][1]]; }
function cells(w, h, size, seed, { aspect = 1.4, vary = 0.5, relax = 1, keep = null } = {}) {
  const r = rng(seed), W = w / aspect, sp = size / Math.sqrt(aspect), G = sp, nx = Math.max(1, Math.ceil(W / G)), ny = Math.max(1, Math.ceil(h / G));
  let pts = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const p = [(i + 0.5 + r.range(-0.42, 0.42) + (j % 2 ? 0.25 : -0.25)) * W / nx, (j + 0.5 + r.range(-0.34, 0.34)) * h / ny, r.range(-vary, vary) * sp * sp * 0.6];
    if (!keep || keep(p[0] * aspect, p[1])) pts.push(p);
  }
  let out;
  for (let pass = 0; pass <= relax; pass++) {
    const grid = Array.from({ length: nx * ny }, () => []), at = (p) => [clamp(Math.floor(p[0] / W * nx), 0, nx - 1), clamp(Math.floor(p[1] / h * ny), 0, ny - 1)];
    for (const p of pts) { const [i, j] = at(p); grid[j * nx + i].push(p); }
    out = [];
    for (const p of pts) {
      const [ci, cj] = at(p); let poly = [[Math.max(0, p[0] - 2 * sp), Math.max(0, p[1] - 2 * sp)], [Math.min(W, p[0] + 2 * sp), Math.max(0, p[1] - 2 * sp)], [Math.min(W, p[0] + 2 * sp), Math.min(h, p[1] + 2 * sp)], [Math.max(0, p[0] - 2 * sp), Math.min(h, p[1] + 2 * sp)]];
      for (let ring = 0; ring <= 2 && poly.length > 2; ring++) for (let j = cj - ring; j <= cj + ring; j++) for (let i = ci - ring; i <= ci + ring; i++) {
        if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== ring || i < 0 || j < 0 || i >= nx || j >= ny) continue;
        for (const q of grid[j * nx + i]) {
          if (q === p) continue;
          const dx = p[0] - q[0], dy = p[1] - q[1], d2 = dx * dx + dy * dy; if (d2 > 9 * sp * sp || d2 < 1e-8) continue;
          const t = 0.5 - (p[2] - q[2]) / (2 * d2); // power diagram: bigger weight, bigger cell
          poly = clip(poly, p[0] - dx * (1 - t), p[1] - dy * (1 - t), dx, dy);
          if (poly.length < 3) break;
        }
      }
      if (poly.length < 3 || area(poly) < sp * sp * 0.06) continue;
      out.push({ p, poly });
    }
    if (pass < relax) pts = out.map(({ p, poly }) => { const c = centroid(poly); return [mix(p[0], c[0], 0.7), mix(p[1], c[1], 0.7), p[2]]; });
  }
  return out.map(({ poly }) => { const q = poly.map((a) => [a[0] * aspect, a[1]]), c = centroid(q); return { poly: q, c, area: area(q) }; });
}
function corners(list) { // cell corners, each once: where the small packing stones go
  const seen = new Map();
  for (const c of list) for (const v of c.poly) { const k = Math.round(v[0] * 25) + '_' + Math.round(v[1] * 25); if (!seen.has(k)) seen.set(k, v); }
  return [...seen.values()];
}

// A horizontal line, straight or gently curved: at(u) -> position, tangent and left-hand normal
function makePath(pts) {
  let P = pts;
  if (pts.length > 2) P = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], 0, p[1]))).getSpacedPoints(80).map((v) => [v.x, v.z]);
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const length = L[L.length - 1], o = { x: 0, z: 0, nx: 0, nz: 0 };
  const dir = (i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const T = P.map((_, i) => dir(i));
  return { length, at(u) {
    let i = P.length === 2 ? 0 : clamp(Math.floor(u / length * (P.length - 1)), 0, P.length - 2);
    const f = (u - L[i]) / (L[i + 1] - L[i]), g = clamp(f), tx = mix(T[i][0], T[i + 1][0], g), tz = mix(T[i][1], T[i + 1][1], g);
    o.x = mix(P[i][0], P[i + 1][0], f); o.z = mix(P[i][1], P[i + 1][1], f); o.nx = -tz; o.nz = tx; return o;
  } };
}

// ---------------------------------------------------------------------------------------------
// Textures
// ---------------------------------------------------------------------------------------------
async function field(size, octs, seed) { // repeating value noise, sum of [frequencyX, frequencyY, amplitude], about 0 +- 1
  const out = new Float32Array(size * size), r = rng(seed);
  for (const [fx, fy, amp] of octs) {
    const lat = new Float32Array(fx * fy); for (let i = 0; i < lat.length; i++) lat[i] = (r() * 2 - 1) * amp;
    const x0 = new Int32Array(size), x1 = new Int32Array(size), tx = new Float32Array(size), row = new Float32Array(fx), a = new Float32Array(size);
    for (let x = 0; x < size; x++) { const p = x * fx / size, i = Math.floor(p), t = p - i; x0[x] = i; x1[x] = (i + 1) % fx; tx[x] = t * t * (3 - 2 * t); }
    for (let y = 0; y < size; y++) {
      if (y % 64 === 0) await breathe();
      const p = y * fy / size, i = Math.floor(p), t0 = p - i, t = t0 * t0 * (3 - 2 * t0), a0 = i * fx, a1 = ((i + 1) % fy) * fx;
      for (let k = 0; k < fx; k++) row[k] = lat[a0 + k] + (lat[a1 + k] - lat[a0 + k]) * t;
      for (let x = 0, o = y * size; x < size; x++, o++) out[o] += row[x0[x]] + (row[x1[x]] - row[x0[x]]) * tx[x];
    }
  }
  return out;
}
function splat(size, x, y, rx, ry, rot, fn) { // visit the pixels of a repeating ellipse; d = 0 centre, 1 edge
  const m = Math.ceil(Math.max(rx, ry)), c = Math.cos(rot), s = Math.sin(rot);
  for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) {
    const u = (i * c + j * s) / rx, v = (j * c - i * s) / ry, d = u * u + v * v; if (d > 1) continue;
    fn(((y + j + size) % size | 0) * size + ((x + i + size) % size | 0), Math.sqrt(d));
  }
}
function dataTexture(data, size, srgb) {
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
async function normalTexture(h, size, strength) {
  const d = new Uint8Array(size * size * 4);
  for (let y = 0, i = 0; y < size; y++) {
    if (y % 64 === 0) await breathe();
    const up = ((y + 1) % size) * size, dn = ((y + size - 1) % size) * size, ro = y * size;
    for (let x = 0; x < size; x++, i += 4) {
      const nx = (h[ro + (x + size - 1) % size] - h[ro + (x + 1) % size]) * strength, ny = (h[dn + x] - h[up + x]) * strength, l = 127 / Math.sqrt(nx * nx + ny * ny + 1);
      d[i] = 128 + nx * l; d[i + 1] = 128 + ny * l; d[i + 2] = 128 + l; d[i + 3] = 255;
    }
  }
  return dataTexture(d, size, false);
}
// colour(i) fills _rgb (0..1, sRGB-coded); returns the texture and its mean linear value so tints stay true
const _rgb = [0, 0, 0];
async function colourTexture(size, colour) {
  const d = new Uint8Array(size * size * 4), sum = [0, 0, 0];
  for (let i = 0, k = 0; i < size * size; i++, k += 4) { if (i % (size * 32) === 0) await breathe(); colour(i); for (let c = 0; c < 3; c++) { const v = clamp(_rgb[c]); d[k + c] = v * 255; if (!(i & 15)) sum[c] += Math.pow(v, 2.2); } d[k + 3] = 255; }
  return { map: dataTexture(d, size, true), mean: sum.map((s) => s / (size * size / 16)) };
}
const tint = (mean) => new THREE.Color(1 / mean[0], 1 / mean[1], 1 / mean[2]);

async function makeMaterials(uTime) {
  const M = {}, r = rng(4242);
  { // basalt: fine grain, gas-bubble pits, pale and ochre lichen
    const n = 1024, h = await field(n, [[5, 5, 0.5], [11, 11, 0.4], [27, 27, 0.3], [64, 64, 0.2], [150, 150, 0.14], [400, 400, 0.10]], 1), tone = await field(n, [[4, 4, 0.5], [13, 13, 0.3], [90, 90, 0.2], [512, 512, 0.25]], 2);
    const li = await field(n, [[7, 7, 0.55], [19, 19, 0.35], [60, 60, 0.32], [170, 170, 0.24]], 3), pit = new Float32Array(n * n);
    for (let k = 0; k < 5200; k++) { if (k % 500 === 0) await breathe(); const a = Math.pow(r(), 3) * 5 + 1.3, dp = r.range(0.3, 0.75); splat(n, r() * n | 0, r() * n | 0, a, a * r.range(0.6, 1), r() * 6, (i, d) => { pit[i] = Math.max(pit[i], (1 - d * d) * dp); }); }
    for (let i = 0; i < n * n; i++) h[i] -= pit[i] * 0.7;
    const c = await colourTexture(n, (i) => {
      const v = 0.60 + tone[i] * 0.13 + h[i] * 0.10 - pit[i] * 0.22, l = smooth(0.46, 0.62, li[i]) * 0.75, y = smooth(0.52, 0.7, -li[i]) * 0.55;
      _rgb[0] = mix(mix(v, 0.90, l), 0.80, y); _rgb[1] = mix(mix(v * 0.985, 0.885, l), 0.64, y); _rgb[2] = mix(mix(v * 0.965, 0.84, l), 0.40, y);
    });
    M.basalt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, map: c.map, color: tint(c.mean), normalMap: await normalTexture(h, n, 3.2) });
  }
  { // limestone: deep solution pits, dark crust
    const n = 512, h = await field(n, [[4, 4, 0.5], [9, 9, 0.45], [22, 22, 0.35], [55, 55, 0.3], [140, 140, 0.2]], 5), tone = await field(n, [[3, 3, 0.5], [8, 8, 0.4], [30, 30, 0.3], [200, 200, 0.2]], 6), pit = new Float32Array(n * n);
    for (let k = 0; k < 900; k++) { if (k % 500 === 0) await breathe(); const a = Math.pow(r(), 2.5) * 11 + 1.5, dp = r.range(0.4, 1); splat(n, r() * n | 0, r() * n | 0, a, a * r.range(0.4, 1), r() * 6, (i, d) => { pit[i] = Math.max(pit[i], (1 - d) * dp); }); }
    for (let i = 0; i < n * n; i++) h[i] -= pit[i] * 1.1;
    const c = await colourTexture(n, (i) => { const k = smooth(0.35, 0.95, tone[i]), v = 0.74 + tone[i] * 0.10 + h[i] * 0.08 - pit[i] * 0.2; _rgb[0] = mix(v, 0.36, k * 0.75); _rgb[1] = mix(v * 0.97, 0.34, k * 0.75); _rgb[2] = mix(v * 0.92, 0.32, k * 0.75); });
    M.limestone = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, map: c.map, color: tint(c.mean), normalMap: await normalTexture(h, n, 2.0) });
    M.limestone.onBeforeCompile = (sh) => { // texture projected along the main axes, so block sides are not stretched
      sh.vertexShader = 'varying vec3 vP; varying vec3 vNo;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vNo = normal;');
      sh.fragmentShader = 'varying vec3 vP; varying vec3 vNo;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', `vec3 an = abs(vNo); vec2 bUv = (an.y > an.x && an.y > an.z ? vP.xz : an.x > an.z ? vP.zy : vP.xy) / 0.95;
          diffuseColor *= texture2D(map, bUv);`)
        .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replaceAll('vNormalMapUv', 'bUv'))
        .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replaceAll('vNormalMapUv', 'bUv'));
    };
  }
  { // soil: crumbs and gravel; the shader mixes two scales so the repeat does not show
    const n = 1024, h = await field(n, [[6, 6, 0.5], [17, 17, 0.35], [48, 48, 0.3], [130, 130, 0.28], [420, 420, 0.24]], 7), tone = await field(n, [[5, 5, 0.4], [16, 16, 0.3], [70, 70, 0.3], [512, 512, 0.35]], 8);
    const gr = new Float32Array(n * n), gt = new Float32Array(n * n);
    for (let i = 0; i < n * n; i++) h[i] *= 0.45;
    for (let k = 0; k < 6500; k++) { if (k % 500 === 0) await breathe();
      const a = Math.pow(r(), 5) * 12 + 1.6, t = r() * 2 - 1, up = 0.25 + a * 0.10;
      splat(n, r() * n | 0, r() * n | 0, a, a * r.range(0.55, 1), r() * 6, (i, d) => { const v = Math.sqrt(1 - d * d); if (v > gr[i] * 0.8) { gr[i] = Math.max(gr[i], v); gt[i] = t; h[i] = Math.max(h[i], v * up); } });
    }
    const c = await colourTexture(n, (i) => { const v = 0.62 + tone[i] * 0.10 + (gr[i] ? 0 : h[i] * 0.12), g = gr[i] > 0.15 ? 0.7 : 0, s = 0.64 + gt[i] * 0.17; _rgb[0] = mix(v, s, g); _rgb[1] = mix(v, s * 1.02, g); _rgb[2] = mix(v, s * 1.10, g); });
    M.soil = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, map: c.map, color: tint(c.mean), normalMap: await normalTexture(h, n, 1.7) });
    M.soil.onBeforeCompile = (sh) => {
      sh.fragmentShader = `float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }\n` + sh.fragmentShader;
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
        vec2 q = vMapUv; float away = length(q) * 1.7 - ${D.clearRadius}.0; // metres beyond the clear radius
        if (away > 0.0) { vec2 w = q * 1.7; if (away / ${APRON}.0 > 0.06 + vn(w * 0.09) * 0.55 + vn(w * 0.33) * 0.28 + vn(w * 1.9) * 0.14) discard; } // ragged outer edge
        float mk = smoothstep(0.35, 0.65, texture2D(map, q * 0.043).g * 1.4 - 0.38);
        vec2 q2 = mat2(0.8, 0.6, -0.6, 0.8) * q * 0.71 + 3.7;
        vec4 near = mix(texture2D(map, q), texture2D(map, q2), mk);
        diffuseColor *= mix(near, vec4(${c.mean.map((v) => v.toFixed(4)).join(',')}, 1.0), smoothstep(0.03, 0.16, max(length(dFdx(q)), length(dFdy(q))))); // no visible tiling from the air
        diffuseColor.rgb *= mix(0.82, 1.18, texture2D(map, q * 0.11 + 0.3).g * 2.0 - 0.75);`);
    };
  }
  { // bark
    const n = 256, h = await field(n, [[14, 3, 0.7], [30, 7, 0.5], [70, 24, 0.3]], 9);
    const c = await colourTexture(n, (i) => { const v = 0.5 + h[i] * 0.2; _rgb[0] = v; _rgb[1] = v * 0.94; _rgb[2] = v * 0.86; });
    M.bark = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, map: c.map, color: tint(c.mean), normalMap: await normalTexture(h, n, 2.4) });
  }
  const plant = (map, size, sway, lightThrough) => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, map, alphaTest: 0.36, side: THREE.DoubleSide });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float ph = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.23;
        #else
          float ph = 0.0;
        #endif
        float up = clamp(position.y * ${sway[1].toFixed(3)}, 0.0, 1.0);
        transformed.x += up * ${sway[0].toFixed(4)} * (sin(uTime * 1.1 + ph) + 0.45 * sin(uTime * 2.7 + position.x * 3.1 + position.y * 2.3 + ph));
        transformed.z += up * ${sway[0].toFixed(4)} * (0.7 * sin(uTime * 0.9 + ph * 1.7) + 0.45 * sin(uTime * 3.1 + position.z * 3.7 + position.y * 1.9));`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <alphatest_fragment>', `vec2 tdx = dFdx(vMapUv) * ${size}.0, tdy = dFdy(vMapUv) * ${size}.0;
          diffuseColor.a *= 1.0 + 0.11 * max(0.0, 0.5 * log2(max(dot(tdx, tdx), dot(tdy, tdy)))); // keep far leaves from thinning out
          #include <alphatest_fragment>`)
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);') // crown normals, same from both sides
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          reflectedLight.directSpecular *= 0.12;
          #if NUM_DIR_LIGHTS > 0
            reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * vec3(1.0, 1.0, 0.45) * ${lightThrough} * pow(clamp(0.5 - 0.5 * dot(normal, directionalLights[0].direction), 0.0, 1.0), 1.5);
          #endif`);
    };
    return m;
  };
  await breathe(); M.leaf = plant(leafTexture(), 1024, [0.028, 0.16], '0.10');
  await breathe(); const gt = grassTexture();
  M.grass = plant(gt, 1024, [0.035, 1.6], '0.12');
  M.bush = plant(M.leaf.map, 1024, [0.006, 2.5], '0.14');
  return M;
}
function canvasTexture(cv, fill) { // transparent pixels get a leaf colour so edges do not go dark
  const n = cv.width, img = cv.getContext('2d').getImageData(0, 0, n, cv.height), d = new Uint8Array(img.data.buffer);
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; if (d[i + 3] < 40) { const f = fill(x, y); d[i] = f[0]; d[i + 1] = f[1]; d[i + 2] = f[2]; } }
  const t = new THREE.DataTexture(d, n, cv.height); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; // v = 0 is the top row
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function leafTexture() { // 2 x 2 atlas: oak, oak, long-leaved (springs), small fleshy leaves (caper-like bush)
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d', { willReadFrequently: true }), r = rng(31);
  const leaf = (x, y, a, len, wid, hue, sat, lig, lobes) => {
    g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); const N = 14;
    for (let s = 1; s >= -1; s -= 2) for (let i = 0; i <= N; i++) { const t = s > 0 ? i / N : 1 - i / N, w = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.85)), 0.8) * wid * (1 + (i % 2 ? lobes : -lobes)); g.lineTo(t * len, s * w); }
    g.closePath(); const q = g.createLinearGradient(0, -wid, 0, wid); q.addColorStop(0, `hsl(${hue},${sat}%,${lig + 7}%)`); q.addColorStop(0.5, `hsl(${hue},${sat}%,${lig}%)`); q.addColorStop(1, `hsl(${hue + 4},${sat}%,${lig - 6}%)`);
    g.fillStyle = q; g.fill(); g.strokeStyle = `hsla(${hue - 8},${sat - 8}%,${lig + 18}%,.6)`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(len * 0.95, 0); g.stroke(); g.restore();
  };
  const twig = (cx, cy, kind) => { // stem starts at the bottom middle of the cell
    g.save(); g.beginPath(); g.rect(cx + 3, cy + 3, 506, 506); g.clip();
    const stem = (x, y, a, len, n0) => { const n = kind < 2 ? Math.round(n0 * 1.7) : n0;
      const pts = []; for (let i = 0; i <= n; i++) { pts.push([x, y, a]); a += r.range(-0.22, 0.22); x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; }
      g.strokeStyle = '#54432c'; g.lineWidth = 4; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
      pts.forEach((p, i) => { if (!i && kind !== 3) return; for (let s = -1; s <= 1; s += 2) {
        const l = r() * 9;
        if (kind < 2) leaf(p[0], p[1], p[2] + s * r.range(0.5, 1.3), r.range(34, 58), r.range(8, 14), r.range(66, 90), r.range(20, 34), 25 + l * 1.3, 0.10);
        else if (kind === 2) leaf(p[0], p[1], p[2] + s * r.range(0.35, 1.0), r.range(66, 100), r.range(8, 13), r.range(70, 90), r.range(26, 38), 29 + l * 1.3, 0);
        else leaf(p[0], p[1], p[2] + s * r.range(0.5, 1.4), r.range(38, 60), r.range(11, 16), r.range(68, 82), r.range(38, 50), 38 + l * 1.4, 0);
      } });
      const p = pts[n]; if (kind < 2) leaf(p[0], p[1], p[2], 56, 14, 90, 36, 30, 0.1); else leaf(p[0], p[1], p[2], 60, 14, 78, 42, 38, 0);
    };
    const x = cx + 256, y = cy + 500;
    if (kind === 3) for (let i = 0; i < 9; i++) stem(x + r.range(-20, 20), y, -Math.PI / 2 + (i - 4) * 0.24, r.range(330, 430) - Math.abs(i - 4) * 22, 9);
    else { stem(x, y, -Math.PI / 2, 420, 8); for (let i = 0; i < 7; i++) stem(x + r.range(-6, 6), y - 40 - i * 50, -Math.PI / 2 + (i % 2 ? 1 : -1) * r.range(0.55, 1.35), r.range(150, 265), 5); }
    g.restore();
  };
  twig(0, 0, 0); twig(512, 0, 1); twig(0, 512, 2); twig(512, 512, 3);
  const F = [[72, 86, 42], [72, 86, 42], [88, 108, 52], [118, 136, 66]];
  return canvasTexture(cv, (x, y) => F[(x > 511) + (y > 511) * 2]);
}
function grassTexture() { // 2 x 2 atlas of tufts: tall with seed heads, thin and tall, short and dense, half green
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d', { willReadFrequently: true }), r = rng(57); g.lineCap = 'round';
  const tuft = (cx, cy, n, tall, seeds, hue, sat, spread) => {
    g.save(); g.beginPath(); g.rect(cx + 3, cy + 3, 506, 506); g.clip();
    for (let i = 0; i < n; i++) {
      const x0 = cx + 256 + r.gauss() * 48, y0 = cy + 511, h = tall * r.range(0.45, 1) * 500, lean = r.gauss() * spread * h, x1 = clamp(x0 + lean, cx + 14, cx + 498), y1 = y0 - h, xm = x0 + lean * 0.25, ym = y0 - h * 0.6, k = r();
      const col = (l, a = 1) => `hsla(${hue + k * 10},${sat}%,${l + k * 16}%,${a})`;
      for (let s = 0; s < 6; s++) { const t0 = s / 6, t1 = (s + 1) / 6, q = (t, a, b, c) => (1 - t) * (1 - t) * a + 2 * t * (1 - t) * b + t * t * c; g.strokeStyle = col(38 + s * 4); g.lineWidth = mix(5.2, 2.0, t0); g.beginPath(); g.moveTo(q(t0, x0, xm, x1), q(t0, y0, ym, y1)); g.lineTo(q(t1, x0, xm, x1), q(t1, y0, ym, y1)); g.stroke(); }
      if (r() < seeds) { const a = Math.atan2(y1 - ym, x1 - xm); for (let s = 0; s < 9; s++) for (let e = -1; e <= 1; e += 2) { const px = x1 - Math.cos(a) * s * 6, py = y1 - Math.sin(a) * s * 6; g.strokeStyle = col(60); g.lineWidth = 2.6; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a + e * 0.5) * 15, py + Math.sin(a + e * 0.5) * 15); g.stroke(); } }
    }
    g.restore();
  };
  tuft(0, 0, 60, 0.95, 0.55, 38, 46, 0.24); tuft(512, 0, 38, 0.98, 0.8, 36, 42, 0.17); tuft(0, 512, 80, 0.62, 0.15, 37, 44, 0.42); tuft(512, 512, 62, 0.72, 0.1, 62, 38, 0.33);
  return canvasTexture(cv, (x, y) => (x > 511 && y > 511 ? [126, 122, 66] : [176, 142, 84]));
}

// ---------------------------------------------------------------------------------------------
// Plants
// ---------------------------------------------------------------------------------------------
class Cards { // leaf cards: base point, direction, side, size, atlas cell, normal, shade
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  add(b, d, s, len, wid, cell, nor, col) {
    const k = this.p.length / 3, uo = (cell % 2) * 0.5, vo = cell > 1 ? 0.5 : 0;
    for (let q = 0; q < 4; q++) { const a = q === 0 || q === 3 ? -0.5 : 0.5, t = q < 2 ? 0 : 1; for (let j = 0; j < 3; j++) { this.p.push(b[j] + s[j] * a * wid + d[j] * t * len); this.n.push(nor[j]); this.c.push(col[j] * (t ? 1.06 : 0.86)); } this.u.push(uo + 0.004 + (a + 0.5) * 0.492, vo + (t ? 0.004 : 0.496)); }
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sphere = (r) => { const y = r.range(-1, 1), a = r() * TAU, h = Math.sqrt(1 - y * y); return [h * Math.cos(a), y, h * Math.sin(a)]; };
function tube(B, pts, rads, S, col) { // tapered limb along points
  B.room(pts.length * S, pts.length * S * 2); const base = B.n; let len = 0;
  pts.forEach((p, k) => {
    const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), s = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), t = cross(d, s);
    if (k) len += Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]);
    for (let j = 0; j < S; j++) { const q = j / S * TAU, c = Math.cos(q), e = Math.sin(q), n = B.n++, R = rads[k] * (k === 0 ? 1.35 : 1); for (let m = 0; m < 3; m++) { const v = s[m] * c + t[m] * e; B.pos[n * 3 + m] = p[m] + v * R; B.col[n * 3 + m] = col[m]; } B.uv[n * 2] = j / S * 2; B.uv[n * 2 + 1] = len * 0.6; }
  });
  B.finish(base, S, pts.length, false, 0, 0, 0);
  // outward normals
  const mid = pts[0], i = base * 3; if ((B.pos[i] - mid[0]) * B.nor[i] + (B.pos[i + 1] - mid[1]) * B.nor[i + 1] + (B.pos[i + 2] - mid[2]) * B.nor[i + 2] < 0) { for (let q = base * 3; q < B.n * 3; q++) B.nor[q] *= -1; for (let q = B.m - (pts.length - 1) * S * 6; q < B.m; q += 3) { const w = B.idx[q + 1]; B.idx[q + 1] = B.idx[q + 2]; B.idx[q + 2] = w; } }
}
// Trunk, limbs to a set of leaf masses, leaf cards on the masses. Crown is deliberately uneven.
function makeTree(seed, o) {
  const r = rng(seed), wood = new Mesher(4096), cards = new Cards(), bark = lin('#6e6354'), lobes = [], C = [0, o.crown, 0];
  for (let i = 0; i < 400 && lobes.length < o.lobes; i++) {
    const d = sphere(r); if (d[1] < -0.62) continue;
    const k = r.range(0.45, 0.95), R = r.range(o.lobe[0], o.lobe[1]) * (d[1] > 0.5 ? 0.9 : 1), p = [d[0] * o.wide * k, o.crown + d[1] * o.tall * k, d[2] * o.wide * k];
    if (p[1] - R * 0.7 < o.clear || lobes.some((l) => Math.hypot(l.p[0] - p[0], l.p[1] - p[1], l.p[2] - p[2]) < (l.R + R) * o.apart)) continue;
    lobes.push({ p, R });
  }
  const bend = (a, b, sag) => { const pts = []; const j = [r.range(-0.3, 0.3), 0, r.range(-0.3, 0.3)]; for (let k = 0; k <= 4; k++) { const t = k / 4, w = Math.sin(t * Math.PI); pts.push([mix(a[0], b[0], t) + j[0] * w, mix(a[1], b[1], Math.pow(t, sag)) + r.range(-0.05, 0.05) * w, mix(a[2], b[2], t) + j[2] * w]); } return pts; };
  const forks = []; const stems = o.stems ?? 1;
  for (let s = 0; s < stems; s++) { const a = s / stems * TAU + r(), q = stems > 1 ? 0.25 : 0, top = [Math.cos(a) * q * 3 + r.range(-0.3, 0.3), o.fork, Math.sin(a) * q * 3 + r.range(-0.3, 0.3)]; tube(wood, bend([Math.cos(a) * q, -0.5, Math.sin(a) * q], top, 1), [1, 0.82, 0.76, 0.72, 0.62].map((k) => k * o.trunk / Math.sqrt(stems)), 9, bark); forks.push(top); }
  for (const l of lobes) { const f = forks.reduce((a, b) => (Math.hypot(a[0] - l.p[0], a[2] - l.p[2]) < Math.hypot(b[0] - l.p[0], b[2] - l.p[2]) ? a : b)), w = o.trunk * r.range(0.3, 0.46); tube(wood, bend([f[0], f[1] - 0.25, f[2]], l.p, 0.8), [w, w * 0.8, w * 0.6, w * 0.42, w * 0.16], o.twigs === 0 ? 3 : 4, bark);
    for (let k = 0; k < (o.twigs ?? 3); k++) { const d = sphere(r); tube(wood, bend([mix(f[0], l.p[0], 0.75), mix(f[1], l.p[1], 0.8), mix(f[2], l.p[2], 0.75)], [l.p[0] + d[0] * l.R * 0.8, l.p[1] + d[1] * l.R * 0.7, l.p[2] + d[2] * l.R * 0.8], 1).filter((_, i) => i % 2 === 0), [w * 0.4, w * 0.24, w * 0.06], 3, bark); } }
  for (const l of lobes) {
    const n = Math.round(o.cards * l.R * l.R);
    for (let i = 0; i < n; i++) {
      const d = sphere(r), k = Math.pow(r(), 0.4) * r.range(0.72, 1.08), flat = o.flat ?? 0.8, lx = l.R * (1 + 0.35 * (noise(d[0] * 2 + l.p[0] * 3 + 9, d[2] * 2 + d[1] * 2 + l.p[2] * 3 + 9) - 0.5) * 2);
      const p = [l.p[0] + d[0] * lx * k, l.p[1] + d[1] * lx * k * flat, l.p[2] + d[2] * lx * k], out = norm([p[0], (p[1] - o.crown + o.tall * 0.35), p[2]]);
      const dir = norm([d[0] + out[0] * 0.4 + r.range(-0.7, 0.7), d[1] * 0.7 + (o.droop ?? 0.1) + r.range(-0.6, 0.6), d[2] + out[2] * 0.4 + r.range(-0.7, 0.7)]), side = norm(cross(dir, sphere(r)));
      const len = o.card * r.range(0.75, 1.25), depth = clamp(Math.hypot(p[0] / o.wide, (p[1] - o.crown) / o.tall, p[2] / o.wide)), sh = mix(0.42, 1.08, smooth(0.25, 1, depth) * 0.6 + smooth(-0.9, 0.7, d[1]) * 0.4) * r.range(0.82, 1.18), warm = r.range(-0.08, 0.10);
      cards.add([p[0] - dir[0] * len * 0.5, p[1] - dir[1] * len * 0.5, p[2] - dir[2] * len * 0.5], dir, side, len, len * 0.95, o.cell(r), norm([d[0] * 0.8 + out[0] * 0.6 + r.range(-0.25, 0.25), d[1] * 0.8 + out[1] * 0.5 + 0.25 + r.range(-0.25, 0.25), d[2] * 0.8 + out[2] * 0.6 + r.range(-0.25, 0.25)]), [sh * (1 + warm) * o.tint[0], sh * o.tint[1], sh * (1 - warm) * o.tint[2]]);
    }
  }
  return { wood, leaves: cards.geometry() };
}
function tuftGeometry(cell, n, seed) { // crossed cards, 1 m high, 1 m wide
  const c = new Cards(), r = rng(seed); for (let i = 0; i < n; i++) { const a = i / n * Math.PI + r.range(-0.2, 0.2), s = [Math.cos(a), 0, Math.sin(a)]; c.add([r.range(-0.12, 0.12), -0.03, r.range(-0.12, 0.12)], norm([r.range(-0.18, 0.18), 1, r.range(-0.18, 0.18)]), s, 1, 1, cell, norm([r.range(-0.3, 0.3), 1, r.range(-0.3, 0.3)]), [1, 1, 1]); } return c.geometry();
}
function bushGeometry(seed) { // low mound of fleshy green leaves, 1 m wide
  const c = new Cards(), r = rng(seed);
  for (let i = 0; i < 95; i++) { const a = r() * TAU, e = Math.pow(r(), 0.7) * 1.45, d = [Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a)], q = r.range(0.0, 0.22), L = r.range(0.26, 0.36), sh = r.range(0.7, 1.15) * mix(0.75, 1.1, d[1]); c.add([d[0] * q, d[1] * q * 0.8, d[2] * q], d, norm(cross(d, sphere(r))), L, L * 0.9, 3, norm([d[0] * 0.9, d[1] + 0.4, d[2] * 0.9]), [sh, sh, sh]); }
  return c.geometry();
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
class Instances {
  constructor() { this.m = []; this.c = []; }
  add(x, y, z, sx, sy, yaw, tx, tz, col) { _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(tx, yaw, tz, 'YXZ')), _s.set(sx, sy, sx)); for (let i = 0; i < 16; i++) this.m.push(_m.elements[i]); this.c.push(col[0], col[1], col[2]); }
  get count() { return this.m.length / 16; }
  mesh(geometry, material, cast, receive = true) { const k = new THREE.InstancedMesh(geometry, material, this.count); k.instanceMatrix.array.set(this.m); k.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.c), 3); k.castShadow = cast; k.receiveShadow = receive; return k; }
}

// ---------------------------------------------------------------------------------------------
// The scene
// ---------------------------------------------------------------------------------------------
export async function buildSite({ ground }) {
  const group = new THREE.Group(); group.name = 'tel-dan-gate';
  const uTime = { value: 0 }, M = await makeMaterials(uTime), R = D.clearRadius, PZ = D.plaza, CW = D.cityWall, MG = D.mainGate, SW = D.steleWall;

  await breathe();
  // ---- hotspot and viewpoint ----
  const swPath = makePath([SW.north, SW.south]), nicheU = swPath.length - SW.nicheFromEnd, FACE = 0.045; // the inscribed face sits 4.5 cm in front of the wall plane
  const n0 = { ...swPath.at(nicheU) };
  const hotspot = {
    position: new THREE.Vector3(n0.x + n0.nx * FACE, SW.nicheHeight, n0.z + n0.nz * FACE),
    quaternion: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(n0.nx, n0.nz)), width: 0.26, height: 0.32,
  };
  const stand = { x: 5.6, z: 2.3, eye: 1.65, yaw: 101, pitch: -9 };
  const dist = (x, z) => Math.min(Math.hypot(x - stand.x, z - stand.z), 1.6 * Math.hypot(x - hotspot.position.x, z - hotspot.position.z));
  const lod = (x, z, k = 1) => { const d = dist(x, z) * k; return LODS[d < 5.2 ? 0 : d < 9.5 ? 1 : d < 19 ? 2 : 3]; };

  await breathe();
  // ---- ground ----
  const cityPath = makePath(CW.line), cityLine = []; for (let i = 0; i <= 80; i++) { const p = cityPath.at(i / 80 * cityPath.length); cityLine.push([p.x, p.z]); }
  const cityTop = (x) => table(CW.height, x) + (noise(x * 0.9 + 3, 7) - 0.5) * 0.45 + (noise(x * 2.6, 2) - 0.5) * 0.22;
  const box = (x, z, x0, x1, z0, z1, f) => smooth(-f, 0, Math.min(x - x0, x1 - x, z - z0, z1 - z)); // 1 inside, fading over f outside
  function level(x, z) {
    const north = table(cityLine, x) - z, plaza = Math.max(box(x, z, PZ.west - 1, PZ.east + 1.2, -11, 12, 5), box(x, z, -28, -9, -10, 1, 4), box(x, z, -1, 6, 10, 26, 4) * 0.8);
    let h = (fbm(x * 0.13 + 5, z * 0.13 + 9) - 0.5) * 1.1 * (1 - plaza) + (fbm(x * 0.7, z * 0.7 + 30) - 0.5) * mix(0.22, 0.045, plaza) - 0.012;
    if (z > 12) h -= (z - 12) * 0.05;
    if (x > 11) h += smooth(11, 18, x) * 0.35 * smooth(20, 0, Math.abs(z));
    if (north > 0.35) { const a = clamp(mix(cityTop(x), table(CW.height, x), smooth(1, 4, north)) - 0.28, 0.2, 3.2) * (1 - smooth(30, 44, Math.abs(x))); h += smooth(0.35, 1.25, north) * a + Math.max(0, north - 1.2) * 0.24 * smooth(1.2, 9, north) + (fbm(x * 0.3 + 60, z * 0.3) - 0.5) * 0.7 * smooth(1.5, 5, north); }
    const d = Math.hypot(x, z), k = smooth(19, R - 9, d);
    return k > 0 ? mix(h, ground(x, z), k) : h;
  }
  {
    const S = 264, rad = [0.4]; while (rad[rad.length - 1] < 30) rad.push(rad[rad.length - 1] + 0.4); while (rad[rad.length - 1] < R - 1.5) rad.push(rad[rad.length - 1] * 1.05); rad[rad.length - 1] = R; for (let d = R + 1.5; d < R + APRON + 2; d += 2.6) rad.push(d);
    const B = new Mesher(rad.length * S + 1), base = 0; B.room(rad.length * S + 1, rad.length * S * 2);
    const put = (x, z, d) => {
      const n = B.n++, y = level(x, z) + 0.25 * smooth(R - 6, R + 1, d), north = table(cityLine, x) - z;
      B.pos.set([x, y, z], n * 3); B.uv.set([x / 1.7, z / 1.7], n * 2);
      const a = fbm(x * 0.16 + 2, z * 0.16), b = fbm(x * 0.55 + 8, z * 0.55 + 3);
      let c = blend(PAL.soil, PAL.soilRed, smooth(0.42, 0.68, a) * 0.75); c = blend(c, PAL.soilPale, smooth(0.5, 0.72, b) * 0.55);
      const scar = smooth(38, 24, Math.abs(x)) * smooth(0.8, 2, north) * (1 - smooth(3.5, 7, north + (a - 0.5) * 8)); // bare red soil just above the wall
      const grass = clamp(smooth(2.5, 6, north + (a - 0.5) * 6) + smooth(17, 27, d + (a - 0.5) * 16)), rim = smooth(16, 42, d + (a - 0.5) * 24), green = smooth(0.50, 0.66, fbm(x * 0.045 + 13, z * 0.045 + 4)) * rim; c = blend(c, PAL.straw, grass * (1 - scar) * 0.8); c = blend(c, PAL.soilRed, scar * 0.8);
      c = blend(c, PAL.litter, smooth(-13, -24, x) * smooth(-9, -2, z) * 0.7);
      c = blend(blend(c, PAL.straw, rim * 0.85), PAL.scrub, green * 0.75); // towards the colours of the host's terrain
      const k = mix(0.86, 1.1, b); B.col.set([c[0] * k, c[1] * k, c[2] * k], n * 3);
    };
    put(0, 0, 0); for (const d of rad) for (let j = 0; j < S; j++) { const a = j / S * TAU; put(Math.cos(a) * d, Math.sin(a) * d, d); }
    B.finish(base, S, rad.length, true, 0, 1, 0); const g = B.mesh(M.soil, false); g.name = 'ground'; group.add(g);
  }

  await breathe();
  // ---- stone collectors: one mesh each, so views away from them are culled ----
  const north = new Mesher(1 << 17), west = new Mesher(1 << 16), east = new Mesher(1 << 17), pave = new Mesher(1 << 18), loose = new Mesher(1 << 16), lime = new Mesher(1 << 15), core = new Mesher(1 << 14);
  const footprints = []; // [x, z, half width, half depth, yaw]: no paving or plants inside

  // colour of a wall stone: ochre and red-stained low down, grey and lichened towards the top
  const wallColor = (r, t) => { const s = clamp(0.95 - t * 1.2 + r.range(-0.4, 0.4)); let c = blend(r.pick(PAL.basalt), r.pick(PAL.ochre), s * 0.85); if (r() < 0.07) c = lin('#cfc5b3'); return jitter(r, c, 0.17, 0.04); };

  async function wall(B, { path, thick, height, top, size, seed, faces = 'fbse', base = () => 0, batter = 0.05, bulge = 0.29, niche = null, capSize = size * 1.1, lodK = 1, ashlar = null, inset = 0.075 }) {
    const L = path.length, r = rng(seed), p0 = { ...path.at(0) }, p1 = { ...path.at(L) };
    const side = async (pt, hAt, maxH, s, sd, nic, hid = 1) => {
      const frame = (u, v, w) => { const p = pt.at(u), q = w - v * batter; O[0] = p.x + p.nx * q; O[2] = p.z + p.nz * q; O[1] = p.y + v; };
      let list = cells(pt.length, maxH, s, sd, { aspect: 1.65, vary: 1.2 });
      if (nic) { // cut the neighbours back to a ring of hand-placed stones that hold the fragment
        const X = nic.u, Y = nic.v, a = nic.w / 2, b = nic.h / 2, ox = a + 0.215, y0 = Y - b - 0.2, y1 = Y + b + 0.215;
        list = list.map((c) => {
          const opts = [[X - ox, 0, -1, 0], [X + ox, 0, 1, 0], [0, y0, 0, -1], [0, y1, 0, 1]].map((k) => clip(c.poly, ...k)).filter((p) => p.length > 2);
          let best = null, A = 0; for (const p of opts) if (area(p) > A) { best = p; A = area(p); }
          return best && A > 0.006 ? { poly: best, c: centroid(best), area: A } : null;
        }).filter(Boolean);
        const poly = (...p) => ({ poly: p, c: centroid(p), area: area(p), ring: true });
        list.push( // sill, lintel, two stones up each side: snug against the opening
          poly([X - ox, y0], [X + 0.05, y0 - 0.01], [X + 0.07, Y - b], [X - ox + 0.02, Y - b - 0.02]), poly([X + 0.05, y0 - 0.01], [X + ox, y0], [X + ox, Y - b + 0.02], [X + 0.07, Y - b]),
          poly([X - ox + 0.05, Y + b], [X + ox - 0.02, Y + b], [X + ox - 0.04, y1], [X + 0.05, y1 + 0.03], [X - ox + 0.03, y1 - 0.01]),
          poly([X - ox, Y - b - 0.02], [X - a, Y - b], [X - a, Y + 0.03], [X - ox, Y + 0.05]), poly([X - ox, Y + 0.05], [X - a, Y + 0.03], [X - a, Y + b], [X - ox + 0.02, Y + b + 0.01]),
          poly([X + a, Y - b], [X + ox, Y - b + 0.02], [X + ox, Y - 0.06], [X + a, Y - 0.05]), poly([X + a, Y - 0.05], [X + ox, Y - 0.06], [X + ox - 0.01, Y + b], [X + a, Y + b]));
      }
      for (const c of list) {
        await breathe();
        if (c.c[1] > hAt(c.c[0])) continue;
        const p = pt.at(c.c[0]), [S, K] = lod(p.x, p.z, lodK * hid), q = Math.sqrt(c.area), isAsh = ashlar && ashlar(c.c[0], c.c[1]); if (isAsh) continue;
        polyOutline(c.poly, c.c[0], c.c[1], S, c.ring ? 0.002 : 0.001, r() * TAU, 1);
        stone(B, r, frame, c.c[0], c.c[1], S, K, { depth: c.ring ? 0.085 : clamp(q * bulge * r.range(0.6, 1.15), 0.02, 0.2), power: r.range(2.5, 4.4), back: 0.2, color: wallColor(r, c.c[1] / maxH), facet: r() < 0.75, lump: 0.16, tilt: 0.3, edgeDark: 0.62, dark: 0.6 });
      }
      for (const v of corners(list)) { // small packing stones in the gaps
        if (v[1] > hAt(v[0]) - 0.04 || v[1] < 0.03 || v[0] < 0.1 || v[0] > pt.length - 0.1 || r() < 0.32) continue;
        if (nic && Math.abs(v[0] - nic.u) < nic.w / 2 + 0.05 && Math.abs(v[1] - nic.v) < nic.h / 2 + 0.05) continue;
        const p = pt.at(v[0]), near = dist(p.x, p.z) * lodK * hid; if (near > 17) continue;
        const S = near < 6 ? 10 : 6, q = size * r.range(0.10, 0.20); for (let j = 0; j < S; j++) { const a = j / S * TAU, k = q * r.range(0.75, 1.2); _px[j] = Math.cos(a) * k * 1.25; _py[j] = Math.sin(a) * k; }
        stone(B, r, frame, v[0], v[1], S, near < 6 ? 3 : 2, { depth: q * r.range(0.7, 1.1), power: 2.2, back: 0.06, color: wallColor(r, r()), lump: 0.2, dark: 0.35 });
      }
    };
    const y = (p) => base(p.x, p.z), wrap = (f) => ({ length: f.length, at: f.at });
    const front = { length: L, at: (u) => { const p = path.at(u); p.y = y(p); return p; } }, o = {};
    const backP = { length: L, at: (u) => { const p = path.at(L - u); o.x = p.x - p.nx * thick; o.z = p.z - p.nz * thick; o.nx = -p.nx; o.nz = -p.nz; o.y = base(p.x, p.z); return o; } };
    const endP = (e, s) => ({ length: thick, at: (u) => { const q = s < 0 ? thick - u : u; o.x = e.x - e.nx * q; o.z = e.z - e.nz * q; o.nx = s * e.nz; o.nz = -s * e.nx; o.y = base(e.x, e.z); return o; } });
    if (faces.includes('f')) await side(wrap(front), top, height, size, seed + 1, niche);
    if (faces.includes('b')) await side(backP, (u) => top(L - u), height, size, seed + 2, null, 2);
    if (faces.includes('s')) await side(endP(p0, -1), () => top(0), height, size * 0.95, seed + 3);
    if (faces.includes('e')) await side(endP(p1, 1), () => top(L), height, size * 0.95, seed + 4);
    // rough upper surface
    const capF = (u, v, w) => { const p = path.at(u); O[0] = p.x - p.nx * v; O[2] = p.z - p.nz * v; O[1] = base(p.x, p.z) + top(clamp(u, 0, L)) - 0.09 + w; };
    for (const c of cells(L, thick, capSize, seed + 5, { aspect: 1.25, vary: 0.8 })) {
      const edge = Math.min(c.c[1], thick - c.c[1]) < size * 0.6; if (!edge && r() < 0.3) continue;
      const p = path.at(c.c[0]), [S, K] = lod(p.x, p.z, lodK), q = Math.sqrt(c.area), lift = r.range(-0.06, edge ? 0.03 : 0.02);
      polyOutline(c.poly, c.c[0], c.c[1], S, q * 0.02, r() * TAU, 1);
      stone(B, r, (u, v, w) => { capF(u, v + 0.07, w + lift); }, c.c[0], c.c[1], S, K, { depth: q * r.range(0.24, 0.42), power: r.range(2.3, 3.4), back: 0.12, backShade: 0.45, color: wallColor(r, r.range(0.75, 1.1)), facet: r() < 0.6, lump: 0.16, tilt: 0.16 });
    }
    // earth core behind the stones
    const N = Math.max(2, Math.round(L / 0.35)), rows = [];
    for (let i = 0; i <= N; i++) { const u = clamp(i / N * L, inset, L - inset), p = path.at(u), h = top(u) - 0.10, yb = base(p.x, p.z), a = inset + h * batter, b = thick - inset - h * batter; rows.push([[p.x - p.nx * inset, yb - 0.3, p.z - p.nz * inset], [p.x - p.nx * a, yb + h, p.z - p.nz * a], [p.x - p.nx * b, yb + h, p.z - p.nz * b], [p.x - p.nx * (thick - inset), yb - 0.3, p.z - p.nz * (thick - inset)]]); }
    const quad = (a, b, c, d, nx, ny, nz, f) => { core.room(4, 2); const n = core.n; [a, b, c, d].forEach((p, i) => { core.pos.set(p, (n + i) * 3); core.nor.set([nx, ny, nz], (n + i) * 3); core.uv.set(ny > 0.5 ? [p[0] / 1.1, p[2] / 1.1] : [(p[0] + p[2]) / 1.1, p[1] / 1.1], (n + i) * 2); core.col.set(PAL.soilRed.map((v) => v * f), (n + i) * 3); }); core.n += 4;
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], s = (uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz > 0; core.idx.set(s ? [n, n + 1, n + 2, n, n + 2, n + 3] : [n, n + 2, n + 1, n, n + 3, n + 2], core.m); core.m += 6; };
    for (let i = 0; i < N; i++) { const a = rows[i], b = rows[i + 1], p = path.at((i + 0.5) / N * L); quad(a[0], b[0], b[1], a[1], p.nx, 0, p.nz, 0.8); quad(a[1], b[1], b[2], a[2], 0, 1, 0, 0.95); quad(a[2], b[2], b[3], a[3], -p.nx, 0, -p.nz, 0.8); }
    quad(rows[0][0], rows[0][1], rows[0][2], rows[0][3], -p0.nz, 0, p0.nx, 0.8); quad(rows[N][0], rows[N][1], rows[N][2], rows[N][3], p1.nz, 0, -p1.nx, 0.8);
    for (let i = 0, n = Math.max(1, Math.ceil(L / 1.5)); i < n; i++) { const p = path.at((i + 0.5) / n * L); footprints.push([p.x - p.nx * thick / 2, p.z - p.nz * thick / 2, L / n / 2 + 0.05, thick / 2, Math.atan2(-p.nx, p.nz)]); }
  }
  const ragged = (h, seed, amp = 0.28) => (u) => h + (noise(u * 0.8 + seed, seed) - 0.5) * amp * 1.3 + (noise(u * 2.7 + seed, 3) - 0.5) * amp;
  const covered = (x, z, m = 0) => footprints.some((f) => { const dx = x - f[0], dz = z - f[1], c = Math.cos(f[4]), s = Math.sin(f[4]); return Math.abs(dx * c + dz * s) < f[2] + m && Math.abs(-dx * s + dz * c) < f[3] + m; });

  // hewn limestone block standing on the ground
  function block(r, x, y, z, w, h, d, yaw = 0, o = {}) {
    const S = rectOutline(w, d, dist(x, z) < 12 ? 24 : 16), bev = Math.min(0.06, h * 0.3);
    stone(o.into ?? lime, r, flat(x, y + h - bev, z, yaw, r.range(-0.012, 0.012)), 0, 0, S, 4, { depth: bev, power: 3.2, back: h - bev + 0.05, backRings: 2, backScale: 1.0, backShade: 0.82, edgeDark: 0.1, lump: 0.07, tilt: 0.1, freq: 2, uvs: 1.3, color: jitter(r, o.color ?? r.pick(PAL.limestone), 0.12, 0.04), facet: r() < 0.5 });
  }

  await breathe();
  // ---- city wall (north) ----
  await wall(north, { path: cityPath, thick: CW.thickness, height: 3.3, top: (u) => cityTop(cityPath.at(clamp(u, 0, cityPath.length)).x), size: CW.boulder, seed: 101, faces: 'f', base: (x, z) => level(x, z + 0.5) - 0.06, batter: 0.09, bulge: 0.31, lodK: 1.35, capSize: 0.42 });

  await breathe();
  // ---- main gate (west) ----
  {
    const g = MG, r = rng(210), tw = g.towerEast - g.towerWest;
    // tower south of the passage: a solid mass, its passage side and corner cased in hewn limestone
    await wall(west, { path: makePath([[g.towerWest, g.towerSouth], [g.towerEast, g.towerSouth]]), thick: g.towerSouth - g.passageSouth, height: 2.1, top: ragged(g.towerHeight, 5, 0.2), size: 0.40, seed: 211, faces: 'fse', batter: 0.03, capSize: 0.5 });
    // chamber walls further in, and the wall that closes the view as the road turns
    await wall(west, { path: makePath([[-26.4, -9.8], [-26.4, -2.6]]), thick: 1.4, height: 2, top: ragged(1.6, 9), size: 0.42, seed: 214, faces: 'fbse', base: (x, z) => level(x, z), batter: 0.03 });
    await wall(west, { path: makePath([[-19.2, -8.9], [-15.6, -8.9]]), thick: 1.0, height: 1.7, top: ragged(1.35, 13), size: 0.38, seed: 216, faces: 'fse', batter: 0.03 });
    // ashlar casing: courses of hewn blocks along both sides of the passage
    const course = (x0, x1, z, face, rows, y0) => { for (let k = 0, y = y0; k < rows; k++) { const h = 0.46 + (k % 2) * 0.05; let x = x0 + (k % 2) * 0.12; while (x < x1 - 0.3) { const w = Math.min(r.range(0.55, 1.0), x1 - x); if (k < rows - 1 || r() < 0.8) block(r, x + w / 2, y, z + r.range(-0.03, 0.03), w - 0.015, h, 0.5, 0); x += w; } y += h - 0.005; } };
    course(-17.4, g.towerEast + 0.12, g.passageSouth + 0.06, 1, 4, -0.04);
    course(-14.6, -10.9, g.passageNorth - 0.2, -1, 3, -0.04);
    for (let k = 0, y = -0.04; k < 4; k++) { const h = 0.46 + (k % 2) * 0.05; if (k > 0) block(r, g.towerEast + 0.02, y, g.passageSouth + 0.75, 0.55, h, 0.85); if (k > 1) block(r, g.towerEast + 0.02, y, g.passageSouth + 1.65, 0.55, h, 0.92); y += h - 0.005; }
    footprints.push([-12.7, -8.95, 1.9, 0.32, 0]);
    // threshold: two very large basalt slabs with a door socket and a low stop
    const slab = (x, z, w, d, h, yaw) => { const S = rectOutline(w, d, 24); stone(west, r, flat(x, h - 0.05, z, yaw), 0, 0, S, 5, { depth: 0.055, power: 4.5, back: 0.3, color: jitter(r, lin('#7d746b'), 0.06), backShade: 0.55, edgeDark: 0.25, lump: 0.12, freq: 1.3 }); footprints.push([x, z, w / 2, d / 2, yaw]); };
    slab(g.thresholdX, -7.55, 0.95, 2.15, 0.17, 0.03); slab(g.thresholdX - 0.03, -5.62, 0.9, 1.55, 0.15, -0.04);
    ring(west, g.thresholdX - 0.18, 0.175, -8.2, [[0.17, 0], [0.155, 0.018], [0.11, 0.012], [0.085, -0.02], [0.0, -0.05]], 16, lin('#5d564f')); // [S] door socket
  }
  await breathe();
  // ---- west side of the plaza ----
  await wall(west, { path: makePath([[D.westWall.x, D.westWall.south], [D.westWall.x - 0.35, MG.towerSouth + 0.05]]), thick: D.westWall.thickness, height: 1.8, top: ragged(D.westWall.height, 21, 0.4), size: 0.36, seed: 230, faces: 'fbs', batter: 0.04 });

  await breathe();
  // ---- outer gate (south): only low stumps, so the valley stays in view ----
  {
    const g = D.outerGate, r = rng(240);
    await wall(east, { path: makePath([[-4.6, g.z + g.depth], [g.from, g.z + g.depth]]), thick: g.depth, height: 1.2, top: (u) => ragged(g.height, 31, 0.35)(u) * smooth(-2.2, 2.4, u), size: 0.36, seed: 241, lodK: 1.35, batter: 0.04 });
    await wall(east, { path: makePath([[g.to, g.z + g.depth + 0.1], [8.6, g.z + g.depth + 0.1]]), thick: g.depth, height: 1.2, top: (u) => ragged(g.height * 0.9, 35, 0.4)(u) * (1 - 0.6 * smooth(2, 4.2, u)), size: 0.34, seed: 245, lodK: 1.35, batter: 0.04 });
    for (const [x, w] of [[1.45, 1.5], [3.35, 1.95]]) { const S = rectOutline(w, 0.7, 24); stone(east, r, flat(x, 0.05, g.z + 0.6, r.range(-0.05, 0.05)), 0, 0, S, 4, { depth: 0.06, power: 4, back: 0.2, color: lin('#847a70'), edgeDark: 0.3, lump: 0.12 }); footprints.push([x, g.z + 0.6, w / 2, 0.35, 0]); }
  }

  await breathe();
  // ---- wall with the fragment (east) ----
  const steleTop = (u) => ragged(SW.height, 44, 0.24)(u) * (1 - 0.22 * smooth(2.2, 0, u)) - 0.10 * smooth(swPath.length - 0.35, swPath.length, u);
  await wall(east, { path: swPath, thick: SW.thickness, height: 1.35, top: steleTop, size: SW.boulder, seed: 260, batter: 0.03, bulge: 0.3, capSize: 0.32, inset: 0.13, niche: { u: nicheU, v: SW.nicheHeight, w: SW.nicheWidth, h: SW.nicheTall } });

  await breathe();
  // ---- low foundations and tumble east of the plaza ----
  for (const [a, b, h, t, sd] of [[[12.6, -6.4], [21, -7.6], 0.5, 0.9, 1], [[13.4, -1.6], [19.4, 0.4], 0.42, 0.8, 2], [[19.9, 0.2], [21.2, -7.2], 0.4, 0.8, 3], [[13.2, 5.6], [23, 7.8], 0.5, 0.85, 4], [[16.8, 1.0], [15.8, 6.0], 0.36, 0.75, 5]])
    await wall(east, { path: makePath([a, b]), thick: t, height: 0.8, top: ragged(h, sd * 7, 0.4), size: 0.34, seed: 280 + sd * 10, lodK: 1.4, base: (x, z) => level(x, z) - 0.05, batter: 0.03, capSize: 0.36 });

  await breathe();
  // ---- dais, bench, standing stones ----
  function ring(B, x, y, z, prof, S, col, lobes = 0) { // turned stone: profile of [radius, height], outside to inside
    B.room(prof.length * S, prof.length * S * 2); const base = B.n; let v = 0;
    prof.forEach(([q, h], k) => { if (k) v += Math.hypot(q - prof[k - 1][0], h - prof[k - 1][1]); for (let j = 0; j < S; j++) { const a = j / S * TAU, w = q * (1 + lobes * (Math.pow(Math.abs(Math.cos(a * 4)), 0.6) - 0.75) * Math.sin(clamp(h / 0.3) * Math.PI)), n = B.n++; B.pos.set([x + Math.cos(a) * w, y + h, z + Math.sin(a) * w], n * 3); B.uv.set([j / S * 2, v], n * 2); const s = (h < 0.03 ? 0.7 : 1) * (lobes ? 0.5 + 0.5 * Math.pow(Math.abs(Math.cos(a * 4)), 0.6) : 1); B.col.set([col[0] * s, col[1] * s, col[2] * s], n * 3); } });
    const up = prof[prof.length - 1][1] < prof[0][1] ? 1 : 1; B.finish(base, S, prof.length, false, 0, up, 0);
    // turn outwards if needed: test a point on the widest ring
    let kW = 0; prof.forEach((p, i) => { if (p[0] > prof[kW][0]) kW = i; }); const n = base + kW * S;
    if (B.nor[n * 3] + B.nor[n * 3 + 1] * 0.5 < 0) { for (let i = base * 3; i < B.n * 3; i++) B.nor[i] *= -1; for (let i = B.m - (prof.length - 1) * S * 6; i < B.m; i += 3) { const t = B.idx[i + 1]; B.idx[i + 1] = B.idx[i + 2]; B.idx[i + 2] = t; } }
  }
  {
    const d = D.dais, r = rng(300), x0 = d.x - d.width / 2, x1 = d.x + d.width / 2, z0 = d.z - d.depth / 2, z1 = d.z + d.depth / 2;
    const row = (ax, az, bx, bz, n, y, h, t) => { for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, L = Math.hypot(bx - ax, bz - az); block(r, mix(ax, bx, u), y, mix(az, bz, u), L / n - 0.012, h * r.range(0.93, 1.04), t, Math.atan2(bz - az, bx - ax)); } };
    row(x0, z1 - 0.22, x1, z1 - 0.22, 4, -0.03, d.height, 0.46); row(x0 + 0.22, z0, x0 + 0.22, z1 - 0.46, 3, -0.03, d.height, 0.46); row(x1 - 0.22, z0, x1 - 0.22, z1 - 0.46, 3, -0.03, d.height, 0.46);
    row(x0 + 0.5, d.z - 0.1, x1 - 0.5, d.z - 0.1, 2, -0.03, d.height - 0.07, 1.2); // worn floor
    row(x0 - 0.1, z1 + 0.2, x1 + 0.1, z1 + 0.2, 3, -0.04, 0.15, 0.4);         // step in front
    const q = d.baseRadius, prof = [[q * 0.92, 0], [q * 1.0, 0.03], [q * 1.13, 0.1], [q * 1.15, 0.17], [q * 1.05, 0.24], [q * 0.85, 0.285], [q * 0.66, 0.29], [q * 0.6, 0.275], [q * 0.56, 0.18], [q * 0.3, 0.16], [0.001, 0.16]];
    [[x0 + 0.26, z1 - 0.26, 0], [x1 - 0.26, z1 - 0.26, 0], [x0 + 0.26, z0 + 0.3, 0]].forEach(([x, z]) => ring(lime, x, d.height - 0.035, z, prof, 64, jitter(r, lin('#d2bf9c'), 0.06), 0.42)); // [S] three shown standing; the fourth place is left empty [C]
    footprints.push([d.x, d.z + 0.2, d.width / 2 + 0.1, d.depth / 2 + 0.25, 0]);
    const b = D.bench; let x = b.from; while (x < b.to - 0.2) { const w = Math.min(r.range(0.6, 0.95), b.to - x), z = table(cityLine, x) + 0.36; block(r, x + w / 2, -0.04, z, w - 0.015, b.height + r.range(-0.02, 0.03), b.depth, r.range(-0.02, 0.02), { color: r() < 0.3 ? lin('#9c8c78') : undefined }); x += w; }
    footprints.push([(b.from + b.to) / 2, -9.75, (b.to - b.from) / 2, 0.4, 0]);
  }
  {
    const s = D.standingStones, r = rng(320), n = s.heights.length;
    s.heights.forEach((h, i) => { // undressed basalt pillars
      const w = h * r.range(0.44, 0.54), S = 22; for (let j = 0; j < S; j++) { const a = j / S * TAU, c = Math.cos(a), q = Math.sin(a), k = Math.pow(Math.pow(Math.abs(c), 2.8) + Math.pow(Math.abs(q), 2.8), -1 / 2.8), tp = q > 0 ? 1 - 0.2 * q * q : 1; _px[j] = c * k * w / 2 * tp * r.range(0.95, 1.05); _py[j] = q * k * (h / 2 + 0.08); }
      stone(north, r, upright(s.x + (i - (n - 1) / 2) * s.spacing + r.range(-0.04, 0.04), s.plinth + h / 2, s.z, r.range(-0.12, 0.12), r.range(0.02, 0.09)), 0, 0, S, 6, { depth: w * 0.42, power: 2.8, back: 0.14, color: jitter(r, i === 2 ? lin('#7c6256') : r.pick(PAL.basalt), 0.08), edgeDark: 0.35, lump: 0.14, facet: true, uvs: 0.8 });
    });
    for (let i = 0; i < 5; i++) { const w = 0.7; const S = rectOutline(w * r.range(0.86, 0.96), 0.62 * r.range(0.85, 1), 20); stone(north, r, flat(s.x - 1.45 + i * 0.72, 0.2 + r.range(-0.015, 0.02), s.z + 0.95, r.range(-0.08, 0.08)), 0, 0, S, 4, { depth: 0.09, power: 3.2, back: 0.32, color: wallColor(r, 0.8), backShade: 0.5, edgeDark: 0.3, lump: 0.16, facet: true }); } // low table in front
    for (let i = 0; i < 9; i++) { const S = 12; for (let j = 0; j < S; j++) { const a = j / S * TAU, q = r.range(0.13, 0.19); _px[j] = Math.cos(a) * q * 1.3; _py[j] = Math.sin(a) * q; } stone(north, r, flat(s.x - 1.75 + i * 0.44, 0, s.z + 0.32, r()), 0, 0, S, 3, { depth: r.range(0.18, 0.26), power: 3, back: 0.1, color: wallColor(r, 0.6), facet: true }); }
    footprints.push([s.x, s.z + 0.55, 1.95, 0.85, 0]);
  }

  await breathe();
  // ---- paving ----
  {
    const X0 = -26, X1 = 11, Z0 = -10.6, Z1 = 25, r = rng(400);
    const paved = (x, z) => { // how likely a flagstone is still in place
      const e = (noise(x * 0.8 + 3, z * 0.8) - 0.5) * 1.6;
      let k = Math.min(x - PZ.west + 0.3, PZ.east + 1.2 - x + e * 0.4, z - table(cityLine, x), PZ.south + 0.5 - z) > 0 ? 1 : 0;
      if (x < -10 && z > MG.passageNorth - 1.2 && z < MG.passageSouth + 0.3) k = 1;
      if (z >= PZ.south && x > 0.3 + e && x < 4.9 + e) k = 1 - smooth(14, 25, z) * 0.8;
      const bare = fbm(x * 0.21 + 31, z * 0.21 + 12) - 0.2 * smooth(3.2, 1.5, Math.hypot(x - hotspot.position.x + 0.8, z - hotspot.position.z)); // worn patches
      return k * (1 - smooth(0.60, 0.70, bare) * 0.92) * (x > 7.5 && z < -4 ? 0.35 : 1);
    };
    const list = cells(X1 - X0, Z1 - Z0, PZ.flagSize, 401, { aspect: 1.2, vary: 1.35, keep: (u, v) => paved(X0 + u, Z0 + v) > 0.02 });
    for (const c of list) {
      const x = X0 + c.c[0], z = Z0 + c.c[1]; if (r() > paved(x, z) || c.area > 0.55 || covered(x, z, -0.08)) continue;
      const d = dist(x, z), S = d < 4.3 ? 20 : d < 8 ? 13 : 9, K = d < 4.3 ? 4 : d < 8 ? 3 : 2, q = Math.sqrt(c.area);
      polyOutline(c.poly, c.c[0], c.c[1], S, 0.003 + q * 0.014, r() * TAU, 1);
      const y = level(x, z), top = r.range(0.016, 0.042), tx = r.range(-0.035, 0.035), tz = r.range(-0.035, 0.035); let col = r.pick(PAL.flag); if (r() < 0.25) col = blend(col, r.pick(PAL.ochre), 0.6);
      stone(pave, r, (u, v, w) => { const a = u - c.c[0], b = v - c.c[1]; O[0] = X0 + u; O[1] = y - 0.022 + w + (w > 0.004 ? a * tx + b * tz : 0); O[2] = Z0 + v; }, c.c[0], c.c[1], S, K, { depth: top + 0.022, power: r.range(3.4, 6), back: 0, color: jitter(r, col, 0.14, 0.03), edge: PAL.soil, dark: 0.75, edgeDark: 0.5, lump: 0.10, tilt: 0.12, freq: 1.9, facet: r() < 0.25 });
    }
    for (let i = 0; i < 12; i++) { // kerb of field stones on the plaza's southern edge
      const x = -9.8 + i * 0.46, S = 14; if (covered(x, 10.3)) continue; for (let j = 0; j < S; j++) { const a = j / S * TAU, q = r.range(0.17, 0.22); _px[j] = Math.cos(a) * q * 1.2; _py[j] = Math.sin(a) * q * 0.85; }
      stone(loose, r, flat(x, 0, 10.35 + r.range(-0.08, 0.08), r.range(-0.3, 0.3)), 0, 0, S, 4, { depth: r.range(0.14, 0.24), color: wallColor(r, 0.5), facet: true });
    }
  }

  await breathe();
  // ---- loose stones and pebbles ----
  {
    const r = rng(500), put = (x, z, q, flatness) => {
      const d = dist(x, z), S = q > 0.09 ? (d < 7 ? 14 : 9) : d < 3 ? 9 : 6, K = q > 0.09 ? (d < 7 ? 4 : 2) : d < 3 ? 3 : 2, st = r.range(1, 1.5);
      for (let j = 0; j < S; j++) { const a = j / S * TAU, k = q * r.range(0.86, 1.12); _px[j] = Math.cos(a) * k * st; _py[j] = Math.sin(a) * k; }
      stone(loose, r, flat(x, level(x, z) - q * 0.12, z, r() * TAU, r.range(-0.2, 0.2)), 0, 0, S, K, { depth: q * flatness, back: q > 0.09 ? q * 0.5 : 0, power: r.range(2, 2.7), color: wallColor(r, r()), edge: PAL.soil, dark: 0.7, edgeDark: 0.45, facet: r() < 0.75, lump: 0.22, uvs: 0.7 });
    };
    const heaps = [[9.6, -6.6, 1.5], [11.6, 2.6, 1.3], [11.4, 7.4, 2.0], [12.5, -8.4, 1.8], [17, -3, 3.2], [18, 4, 3.0], [-7.5, 13.5, 1.8], [23, -10.5, 2.5], [-24, -1.2, 1.4], [-13.5, 11, 2]];
    for (let i = 0, n = 0; i < 4000 && n < D.counts.rubble; i++) {
      const h = r.pick(heaps), far = r() < 0.3, x = far ? r.range(-24, 30) : h[0] + r.gauss() * h[2] * 0.7, z = far ? r.range(9, 30) : h[1] + r.gauss() * h[2] * 0.7;
      if (covered(x, z, 0.12) || Math.hypot(x - stand.x, z - stand.z) < 1.6 || (x > -10 && x < 8.6 && z > -9 && z < 10)) continue; put(x, z, 0.07 + Math.pow(r(), 2.2) * 0.24, r.range(0.55, 0.95)); n++;
    }
    for (let i = 0, n = 0; i < 20000 && n < D.counts.pebbles; i++) {
      const x = stand.x + r.gauss() * 9, z = stand.z + r.gauss() * 9; if (Math.hypot(x, z) > 30 || z < table(cityLine, x) + 0.2 || covered(x, z, 0.02)) continue;
      const open = x > PZ.west && x < 8.7 && z < PZ.south ? 0.35 : 1; if (r() > open && fbm(x * 0.21 + 31, z * 0.21 + 12) < 0.6) continue;
      put(x, z, 0.012 + Math.pow(r(), 3) * 0.055, r.range(0.5, 0.9)); n++;
    }
    // stones fallen at the foot of the stele wall and the city wall
    for (let i = 0; i < 46; i++) { const u = r() * swPath.length, p = swPath.at(u), o = r.range(0.12, 0.7); if (Math.abs(u - nicheU) < 0.6) continue; put(p.x + p.nx * o, p.z + p.nz * o, r.range(0.03, 0.11), 0.7); }
    for (let i = 0; i < 90; i++) { const x = r.range(-9, 20), z = table(cityLine, x) + 0.15 + Math.abs(r.gauss()) * 0.5; if (!covered(x, z, 0.05)) put(x, z, r.range(0.04, 0.15), 0.7); }
  }

  await breathe();
  // ---- trees and shrubs ----
  {
    const oak = (r) => (r() < 0.5 ? 0 : 1), long = () => 2, r = rng(600);
    const kinds = [
      makeTree(11, { crown: 4.0, wide: 3.9, tall: 3.2, fork: 1.5, clear: 0.35, trunk: 0.30, lobes: 28, lobe: [0.95, 1.5], apart: 0.43, cards: 40, card: 0.78, cell: oak, tint: [1, 1, 1] }),
      makeTree(23, { crown: 3.6, wide: 4.3, tall: 2.8, fork: 1.2, clear: 0.3, trunk: 0.32, lobes: 27, lobe: [0.95, 1.55], apart: 0.43, cards: 40, card: 0.78, cell: oak, tint: [1.12, 1.06, 0.95], stems: 2 }),
      makeTree(37, { crown: 4.9, wide: 3.4, tall: 3.5, fork: 1.9, clear: 0.7, trunk: 0.26, lobes: 25, lobe: [0.9, 1.4], apart: 0.43, cards: 40, card: 0.78, cell: oak, tint: [0.95, 0.98, 1.0] }),
      makeTree(41, { crown: 6.4, wide: 3.3, tall: 4.7, fork: 2.6, clear: 1.1, trunk: 0.28, lobes: 28, lobe: [0.95, 1.5], apart: 0.44, cards: 36, card: 0.86, cell: long, tint: [0.95, 1.05, 0.9], droop: -0.35, flat: 1.0 }),
      makeTree(53, { crown: 4.6, wide: 3.7, tall: 3.6, fork: 1.0, clear: 0.4, trunk: 0.24, lobes: 26, lobe: [0.95, 1.5], apart: 0.44, cards: 36, card: 0.86, cell: long, tint: [1.05, 1.08, 0.85], droop: 0.0, stems: 3 }),
    ];
    kinds.forEach((k, i) => {
      const w = new Instances(), l = new Instances(); let tr = rng(610 + i);
      for (const [x, z, kind, s] of TREES) if (kind === i) { const yaw = tr() * TAU, sy = s * tr.range(0.94, 1.08), y = level(x, z), c = jitter(tr, [1, 1, 1], 0.1, 0.04); w.add(x, y, z, s, sy, yaw, 0, 0, [1, 1, 1]); l.add(x, y, z, s, sy, yaw, 0, 0, c); footprints.push([x, z, 0.5, 0.5, 0]); }
      const g = k.wood.mesh(M.bark).geometry; group.add(w.mesh(g, M.bark, true), l.mesh(k.leaves, M.leaf, true));
    });
    // cheap trees and scrub further out, on the host's terrain
    const farOak = makeTree(83, { crown: 3.9, wide: 3.8, tall: 3.1, fork: 1.4, clear: 0.3, trunk: 0.3, lobes: 15, lobe: [1.3, 1.9], apart: 0.42, cards: 9, card: 1.6, twigs: 0, cell: oak, tint: [0.95, 0.95, 0.95] });
    const farLush = makeTree(89, { crown: 5.2, wide: 3.6, tall: 4.4, fork: 1.6, clear: 0.4, trunk: 0.27, lobes: 16, lobe: [1.3, 1.9], apart: 0.42, cards: 9, card: 1.6, twigs: 0, cell: long, tint: [0.95, 1.0, 0.9] });
    const farWood = [new Instances(), new Instances()], farLeaf = [new Instances(), new Instances()], farScrub = new Instances(), shade = new Instances(), rf = rng(640);
    const outer = (x, z) => ground(x, z), bearing = (x, z) => (Math.atan2(x, -z) * 180 / Math.PI + 360) % 360;
    const shadow = (x, y, z, s) => { const e = 2, gx = (ground(x + e, z) - ground(x - e, z)) / (2 * e), gz = (ground(x, z + e) - ground(x, z - e)) / (2 * e); shade.add(x - s * 0.7, y + 0.3 - gx * s * 0.7, z, s * 2.3, s, 0, Math.atan(gz), Math.atan(gx), [1, 1, 1]); };
    for (let i = 0; i < 9000 && farLeaf[0].count + farLeaf[1].count < D.counts.farTrees; i++) {
      const a = rf() * TAU, d = mix(50, D.surroundings, Math.pow(rf(), 0.8)), x = Math.cos(a) * d, z = Math.sin(a) * d, b = bearing(x, z), clump = fbm(x * 0.022 + 40, z * 0.022 + 7);
      let k = smooth(0.42, 0.62, clump) * mix(1, 0.35, smooth(70, D.surroundings, d)) + 0.04; if (x < -20) k *= 1.6; if (b > 12 && b < 80) k *= 0.12; if (b > 165 && b < 198) k *= 0.08; // keep both views open
      if (d < R && Math.abs(z) < 45) k *= 0.2; if (beyond(x, z, d) || rf() > k || TREES.some((t) => Math.hypot(t[0] - x, t[1] - z) < 7)) continue;
      const t = rf() < (x < -15 || z > 60 ? 0.55 : 0.15) ? 1 : 0, s = rf.range(0.6, 1.25), sy = s * rf.range(0.85, 1.12), yaw = rf() * TAU, y = d < R ? level(x, z) : outer(x, z);
      farWood[t].add(x, y, z, s, sy, yaw, 0, 0, [1, 1, 1]); farLeaf[t].add(x, y, z, s, sy, yaw, 0, 0, jitter(rf, [1, 1, 1], 0.16, 0.05)); if (d > R + 6) shadow(x, y, z, s * 3.6);
    }
    for (let i = 0; i < 9000 && farScrub.count < D.counts.farShrubs; i++) {
      const a = rf() * TAU, d = mix(44, D.surroundings, Math.pow(rf(), 0.95)), x = Math.cos(a) * d, z = Math.sin(a) * d, k = smooth(0.34, 0.62, fbm(x * 0.045 + 13, z * 0.045 + 4)) * mix(1, 0.4, smooth(80, D.surroundings, d)) + 0.06;
      if (beyond(x, z, d) || rf() > k) continue; const s = rf.range(0.6, 1.9), y = d < R ? level(x, z) : outer(x, z); farScrub.add(x, y - 0.1, z, s, s * rf.range(0.6, 0.95), rf() * TAU, 0, 0, jitter(rf, [1.0, 0.95, 0.8], 0.2, 0.07)); if (d > R + 8 && s > 1.2) shadow(x, y, z, s * 1.1);
    }
    const scrub = makeTree(97, { crown: 0.95, wide: 1.0, tall: 0.75, fork: 0.25, clear: 0.05, trunk: 0.05, lobes: 6, lobe: [0.5, 0.7], apart: 0.42, cards: 24, card: 0.72, cell: oak, tint: [1.15, 1.12, 0.9] });
    [farOak, farLush].forEach((k, i) => group.add(farWood[i].mesh(k.wood.mesh(M.bark).geometry, M.bark, false), farLeaf[i].mesh(k.leaves, M.leaf, true)));
    group.add(farScrub.mesh(scrub.leaves, M.leaf, false));
    { // soft shade under the far trees, which lie outside the sun's shadow map
      const n = 64, px = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) px[(y * n + x) * 4 + 3] = 255 * smooth(1, 0.35, Math.hypot(x - 31.5, y - 31.5) / 31.5);
      const t = new THREE.DataTexture(px, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
      const m = shade.mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#141008', map: t, transparent: true, opacity: 0.42, depthWrite: false }), false, false); m.instanceColor = null; m.renderOrder = 1; group.add(m);
    }
    const sh = makeTree(71, { crown: 0.95, wide: 1.0, tall: 0.75, fork: 0.25, clear: 0.05, trunk: 0.05, lobes: 9, lobe: [0.42, 0.62], apart: 0.42, cards: 85, card: 0.47, cell: oak, tint: [1.15, 1.12, 0.9], stems: 3 });
    const S = new Instances();
    for (let i = 0; i < 3000 && S.count < D.counts.shrubs; i++) {
      const a = r() * TAU, d = r.range(14, R - 2), x = Math.cos(a) * d, z = Math.sin(a) * d, b = (Math.atan2(x, -z) * 180 / Math.PI + 360) % 360; // bearing
      if (covered(x, z, 1) || (z > table(cityLine, x) - 3.5 && z < 12 && x > -29 && x < 26) || (x > -1.5 && x < 7 && z > 0)) continue; if (b > 12 && b < 95 && r() < 0.85) continue; if (b > 165 && b < 200 && d < 40) continue;
      const k = r.range(0.6, 1.5); S.add(x, level(x, z) - 0.08, z, k, k * r.range(0.7, 1.05), r() * TAU, 0, 0, jitter(r, x < -14 ? [1, 1.05, 0.9] : [1.12, 1, 0.8], 0.16, 0.06));
    }
    group.add(S.mesh(sh.leaves, M.leaf, true));
  }

  await breathe();
  // ---- grass and small plants ----
  {
    const r = rng(700), hill = [new Instances(), new Instances()], near = [new Instances(), new Instances()], bush = new Instances();
    for (let i = 0; i < 60000 && hill[0].count + hill[1].count < D.counts.hillGrass; i++) {
      const a = r() * TAU, d = Math.sqrt(r()) * (R + 1), x = Math.cos(a) * d, z = Math.sin(a) * d, n = table(cityLine, x) - z, m = fbm(x * 0.16 + 2, z * 0.16);
      let k = smooth(2.2, 6, n + (m - 0.5) * 7) + smooth(18, 30, d + (m - 0.5) * 18) * (z > 0 || x > 20 ? 0.6 : 0.35); if (n > -1.2 && n < 1.6) k = 0; if (x > -1.5 && x < 7 && z > 0 && z < 32) k *= 0.1;
      if (r() > k || covered(x, z, 0.1)) continue;
      const s = r.range(0.45, 0.95) * (n > 0 ? 1 : 0.7), t = r.pick([0, 0, 1]); if (r() < smooth(R - 20, R + 2, d) * 0.6) continue; hill[t].add(x, level(x, z), z, s * r.range(0.9, 1.3), s * r.range(0.8, 1.15), r() * TAU, 0, 0, jitter(r, m > 0.6 && x < 5 ? [0.74, 0.84, 0.68] : [0.88, 0.88, 0.82], 0.14, 0.05));
    }
    const far = new Instances();
    for (let i = 0; i < 40000 && far.count < D.counts.farGrass; i++) {
      const a = r() * TAU, d = mix(R - 14, D.surroundings, Math.pow(r(), 1.7)), x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (beyond(x, z, d) || r() > smooth(0.36, 0.6, fbm(x * 0.05 + 70, z * 0.05 + 22)) * (1 - 0.8 * smooth(R, D.surroundings, d)) + 0.08) continue;
      const s = r.range(0.5, 0.95); far.add(x, d < R ? level(x, z) : ground(x, z) + 0.05, z, s * 1.35, s, r() * TAU, 0, 0, jitter(r, [0.72, 0.74, 0.62], 0.16, 0.06));
    }
    group.add(far.mesh(tuftGeometry(0, 2, 9), M.grass, false));
    const small = (x, z, s) => { const g = r() < 0.72 ? 0 : 1; near[g].add(x, level(x, z) - 0.01, z, s * r.range(0.8, 1.3), s, r() * TAU, 0, 0, jitter(r, [1, 1, 1], 0.12, 0.05)); };
    for (let i = 0; i < 9000 && near[0].count + near[1].count < D.counts.tufts; i++) {
      const q = r(); let x, z; if (q < 0.4) { x = r.range(-10, 9); z = r.range(-9.5, 10); if (fbm(x * 0.21 + 31, z * 0.21 + 12) < 0.55 && r() < 0.7) continue; } // worn patches in the paving
      else if (q < 0.6) { x = r.range(-20, 22); z = table(cityLine, x) + r.range(0.08, 0.6); } else if (q < 0.74) { const p = swPath.at(r() * swPath.length), o = r() < 0.4 ? r.range(0.03, 0.4) : -SW.thickness - r.range(0.03, 0.5); x = p.x + p.nx * o; z = p.z + p.nz * o; if (o > 0 && Math.hypot(x - hotspot.position.x, z - hotspot.position.z) < 0.55) continue; } else { x = r.range(9.5, 26); z = r.range(-11, 20); }
      if (Math.hypot(x - stand.x, z - stand.z) < 1.1 || covered(x, z, 0.01)) continue; small(x, z, r.range(0.10, 0.34));
    }
    for (let i = 0; i < 900 && bush.count < D.counts.bushes; i++) {
      const q = r(), x = q < 0.55 ? r.range(-10, 8.5) : r.range(-22, 24), z = q < 0.35 ? table(cityLine, x) + r.range(0.3, 1.8) : q < 0.6 ? r.range(-9, 10) : r.range(-9, 18);
      if (Math.hypot(x - stand.x, z - stand.z) < 1.5 || Math.hypot(x - hotspot.position.x, z - hotspot.position.z) < 1.3 || covered(x, z, 0.12) || (x > stand.x - 0.5 && Math.abs(z - mix(stand.z, hotspot.position.z, (x - stand.x) / (hotspot.position.x - stand.x))) < 0.9) || (x < -11 && z > -10 && z < 0 && r() < 0.6)) continue;
      const s = r.range(0.35, 0.85); bush.add(x, level(x, z) - 0.01, z, s, s * r.range(0.8, 1.05), r() * TAU, 0, 0, jitter(r, [1.05, 1, 0.9], 0.14, 0.06));
    }
    for (let i = 0; i < 9; i++) { const x = r.range(-9, 14), s = r.range(0.35, 0.6); bush.add(x, cityTop(x) - 0.06, table(cityLine, x) - r.range(0.3, 1.2), s, s * 0.9, r() * TAU, 0, 0, jitter(r, [1.05, 1, 0.9], 0.12, 0.06)); } // on top of the city wall
    group.add(hill[0].mesh(tuftGeometry(0, 3, 1), M.grass, false), hill[1].mesh(tuftGeometry(1, 3, 2), M.grass, false), near[0].mesh(tuftGeometry(2, 4, 3), M.grass, true), near[1].mesh(tuftGeometry(3, 4, 4), M.grass, true), bush.mesh(bushGeometry(5), M.bush, true));
  }

  for (const [n, B] of Object.entries({ north, west, east, pave, loose })) { const m = B.mesh(M.basalt, n !== 'pave'); m.name = n; group.add(m); }
  const lm = lime.mesh(M.limestone); lm.name = 'limestone'; const cm = core.mesh(M.soil); cm.name = 'core'; group.add(lm, cm);

  const update = (t) => { uTime.value = t; };
  update(0);
  return { group, update, clearRadius: R, stand, hotspot };
}

// Tell es-Sultan (ancient Jericho) as a visitor sees it today.
//
//   const { group, update, clearRadius, stands, hotspots } = build({ ground });
//
// Units are metres. +x east, +y up, +z SOUTH. Origin = the site origin (35.444E, 31.871N), y = 0 = terrain there.
// ground(x, z) gives the height of the host's terrain. This module draws everything inside clearRadius,
// including the ground, and scatters trees, houses, the road and the cable car over the terrain beyond it.
// Seeded PRNG only; update(t) is a pure function of t. No lights, fog or renderer settings here.
//
// DIDACTIC CHOICES, not the literal state of the site:
//  - The storerooms Garstang excavated on the slope below the palace, and the small built tomb D.641 on Spring Hill,
//    have been excavated and partly backfilled. Both are drawn OPEN here so that a visitor can see where the finds lay.
//  - The fallen red bricks were recorded in section, outside the stone revetment, in Kenyon's Trench I on the WEST side.
//    Here a slope of such bricks is shown against the stone wall that is exposed today at the SOUTH end.
//    They are red but NOT fire-blackened: burning is recorded inside the city, so only the storerooms are shown burnt.
//  - No human remains are shown in the tomb.
import * as THREE from 'three';
import { mergeVertices } from 'three/BufferGeometryUtils';
import { breathe } from '../../earth.js';

// ---------------------------------------------------------------------------------------------
// Every measurement that may need correcting.
// [S] sourced (Nigro's plans and photographs, Kenyon's section as redrawn by Kennedy 2023, site signboards)
// [P] judged from photographs of the site   [C] conjectural
// ---------------------------------------------------------------------------------------------
export const DIMENSIONS = {
  clearRadius: 200,
  tell: { x: -8, z: 0, halfWidth: 95, halfLength: 185 },   // [P] foot of the mound; its relief is the measured terrain plus small erosion [C]
  southWall: {
    // [S] Middle Bronze III "Cyclopean" stone wall at the south end, curving round the foot of the mound; [P] exact line and height
    line: [[-46, 136], [-34, 144.5], [-20, 150], [-2, 152.5], [13, 150], [24, 144.5], [32, 136.5], [37, 126]],
    foot: -11.4, top: -7.55, batter: 0.15, thickness: 1.6, stone: 0.56,
    pit: 9, pitMiddle: 19,           // [P] width of the open excavation in front of it
  },
  terraceWall: { line: [[-33, 130], [-24, 136.5], [-13, 139], [-5, 138.6]], height: 1.6, stone: 0.4 },  // [S] curvilinear stone structure behind it; [P] size
  fallenBricks: { at: 0.735, halfLength: 9, height: 1.75, reach: 6.2 }, // [S] red bricks lay outside the revetment and sloped away from it; [C] size and place of this patch
  brick: { length: 0.40, height: 0.13, width: 0.26 },    // [C] plausible Bronze Age size, not measured from this site
  trenchI: { z: -2, west: -99, east: -36, width: 9, floorWest: -5.0, floorEast: -8.4 },  // [S] west side; [P] size
  neolithicTower: { x: -26, z: -2.5, radius: 4.25, foot: -8.8, top: -1.5 },              // [S] at the inner end of Trench I; [P] size
  trenchII: { x: -18, north: -168, south: -108, width: 7, floor: -6.4 },                 // [S] north end; [P] size
  trenchIII: { x: 5, north: 99, south: 143, width: 7 },                                  // [S] south end; [P] size
  storerooms: { x: 43, z: 31, yaw: 0.12, room: [3.5, 2.73], wall: 0.55, floor: -5.8 },    // [S] about 20 m south-south-east of the tomb, below the palace; [C] room plan and state
  tomb: { x: 30, z: 12, inside: [1.34, 1.28], wall: 0.21 },                              // [S] plan of Tomb D.641: about 1.75 m square outside, one brick thick; [C] depth and height of the walls
  shelter: { x: 9, z: -36, w: 17, d: 9, h: 3.1 },        // [S] a shelter stands north of the viewpoint; [P] size
  road: { width: 7.5, line: [[-20, -1050], [40, -720], [70, -420], [82, -260], [92, -170], [88, -90], [81, -20], [80, 40], [84, 100], [88, 150], [78, 192], [60, 215], [20, 226], [-40, 222], [-110, 214], [-200, 205], [-330, 190]] }, // [P]
  roadSouth: [[78, 192], [96, 240], [128, 330], [150, 460], [190, 640]],                 // [C]
  springHouse: { x: 101, z: 12, w: 9, d: 24, h: 3.6 },   // [S] red-roofed building at 'Ain es-Sultan, just east of the road; [P] size
  cable: { from: [150, 196], via: [-84, 152], to: [-1180, -60], pylons: [0.18, 0.38, 0.55, 0.74, 0.93], height: 24 }, // [S] cable car passes the south end toward the Mount of Temptation; [C] pylon places
  path: [[74, 172], [62, 140], [55, 108], [44, 82], [30, 62], [14, 46], [4, 24], [0, 4], [-6, -18], [-4, -44], [-14, -70], [-20, -92]], // [P]
  counts: { houses: 800, farPalms: 510, farTrees: 490, nearPalms: 84, cobbles: 760, pebbles: 1700, tufts: 3600, scrub: 210 },         // [C]
};
const D = DIMENSIONS, APRON = 16;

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

const PAL = { soil: lin('#c0946a'), soilDark: lin('#7d4e33') };
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const UP3 = [0, 1, 0];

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
function canvasTexture(cv, fill) { // transparent pixels get a leaf colour so edges do not go dark
  const n = cv.width, img = cv.getContext('2d').getImageData(0, 0, n, cv.height), d = new Uint8Array(img.data.buffer);
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; if (d[i + 3] < 40) { const f = fill(x, y); d[i] = f[0]; d[i + 1] = f[1]; d[i + 2] = f[2]; } }
  const t = new THREE.DataTexture(d, n, cv.height); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; // v = 0 is the top row
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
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
function tuftGeometry(cell, n, seed) { // crossed cards, 1 m high, 1 m wide
  const c = new Cards(), r = rng(seed); for (let i = 0; i < n; i++) { const a = i / n * Math.PI + r.range(-0.2, 0.2), s = [Math.cos(a), 0, Math.sin(a)]; c.add([r.range(-0.12, 0.12), -0.03, r.range(-0.12, 0.12)], norm([r.range(-0.18, 0.18), 1, r.range(-0.18, 0.18)]), s, 1, 1, cell, norm([r.range(-0.3, 0.3), 1, r.range(-0.3, 0.3)]), [1, 1, 1]); } return c.geometry();
}

// Triangles with their own colours
class Builder {
  constructor(colorSize = 3) { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = []; this.cs = colorSize; }
  vert(p, n, u, v, c) {
    this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.uv.push(u, v);
    this.col.push(c[0], c[1], c[2]); if (this.cs === 4) this.col.push(c[3] ?? 1);
    return this.pos.length / 3 - 1;
  }
  tri(a, b, c, pa, pb, pc, n) { // winding is corrected to agree with n
    const ux = pb[0] - pa[0], uy = pb[1] - pa[1], uz = pb[2] - pa[2], vx = pc[0] - pa[0], vy = pc[1] - pa[1], vz = pc[2] - pa[2];
    const d = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
    if (d >= 0) this.idx.push(a, b, c); else this.idx.push(a, c, b);
  }
  quad(a, b, c, d, n, col) { const i = [a, b, c, d].map((p) => this.vert(p, n, 0, 0, col)); this.tri(i[0], i[1], i[2], a, b, c, n); this.tri(i[0], i[2], i[3], a, c, d, n); }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, this.cs));
    g.setIndex(this.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    return g;
  }
}

function palmGeometry(fronds, pairs, sides, segs, seed, fine = false, trunkOnly = false) {
  const b = new Builder(), r = rng(seed), H = 9.2, bark = lin('#7c6143'), bark2 = lin('#5d4730'), lean = 0.55, put = (p, n, c) => b.vert(p, n, 0, 0, c);
  const rings = [];
  for (let i = 0; i <= segs && (!fine || trunkOnly); i++) { // trunk
    const t = i / segs, y = -0.6 + (H + 0.6) * t, rad = mix(0.27, 0.19, t) * (t > 0.93 ? 1.5 : 1) * (i === 0 ? 1.35 : 1) * (fine && i % 2 ? 1.05 : 1), cx = lean * t * t, ring = [];
    for (let k = 0; k < sides; k++) { const f = k / sides * 6.2832; ring.push(b.vert([cx + Math.cos(f) * rad, y, Math.sin(f) * rad], [Math.cos(f), 0, Math.sin(f)], k / sides * 2, y / 1.05, fine ? lin('#a98f6c') : i % 2 ? bark : bark2)); }
    if (trunkOnly) { const e = ring[0]; ring.push(b.vert(b.pos.slice(e * 3, e * 3 + 3), [1, 0, 0], 2, y / 1.05, lin('#a98f6c'))); }
    if (i) for (let k = 0; k < sides; k++) { const m = trunkOnly ? k + 1 : (k + 1) % sides, q = rings[i - 1]; b.idx.push(q[k], ring[k], q[m], q[m], ring[k], ring[m]); }
    rings.push(ring);
  }
  if (trunkOnly) return b.geometry();
  const top = [lean, H, 0], young = lin('#8a9c48'), leaf = lin('#5d7a34'), deep = lin('#3f5a28'), dead = lin('#a88a55');
  for (let i = 0; i < fronds; i++) {
    const t = i / (fronds - 1), az = i * 2.39996 + r.range(-0.15, 0.15), len = r.range(3.5, 4.3) * mix(0.8, 1, Math.sin(Math.min(1, t * 1.4) * 1.57)), ca = Math.cos(az), sa = Math.sin(az);
    let el = mix(1.38, -0.55, Math.pow(t, 0.85)) + r.range(-0.1, 0.1), p = [top[0] + ca * 0.12, top[1] + 0.1 - t * 0.35, top[2] + sa * 0.12];
    const droop = r.range(1.0, 1.45) * (1 - t * 0.35), st = len / pairs, twist = r.range(-0.25, 0.25);
    const base = t > 0.93 ? dead : blend(blend(young, leaf, Math.min(1, t * 2.2)), deep, clamp(t * 1.5 - 0.5));
    for (let k = 0; k < pairs; k++) { // a pair of leaflets at each step along the frond
      const s = (k + 0.5) / pairs, ce = Math.cos(el), se = Math.sin(el), T = [ca * ce, se, sa * ce], N = [-ca * se, ce, -sa * se], B = [-sa, 0, ca];
      const L = (0.3 + 0.75 * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.75) * 0.93 + 0.1), 0.8)) * (fine ? 0.62 : 0.95), w = fine ? 0.026 : st * (pairs > 8 ? 0.36 : 0.62);
      const nn = [N[0] * 0.55 + ca * 0.35, N[1] * 0.55 + 0.45, N[2] * 0.55 + sa * 0.35], nl = Math.hypot(...nn), norm = nn.map((v) => v / nl);
      const c0 = shade(base, 0.72), c1 = shade(base, 1.12 + 0.2 * s);
      if (fine && k % 2 === 0) { const q = 0.022 * (1.15 - s), rib = shade(blend(base, bark, 0.5), 1), e = [0, 1, 2].map((v) => p[v] + T[v] * st * 2); const a0 = put([0, 1, 2].map((v) => p[v] + B[v] * q), N, rib), a1 = put([0, 1, 2].map((v) => p[v] - B[v] * q), N, rib), a2 = put(e, N, rib), a3 = put([0, 1, 2].map((v) => p[v] - N[v] * q * 1.4), N, rib); b.idx.push(a0, a1, a2, a0, a3, a2); }
      for (const sd of [-1, 1]) {
        const tip = [0, 1, 2].map((q) => p[q] + B[q] * sd * L * 0.8 + T[q] * L * 0.62 + N[q] * L * (0.2 + sd * twist) - (q === 1 ? L * 0.18 * s : 0));
        const n2 = norm.map((v, q) => v + B[q] * sd * 0.3);
        b.idx.push(put([0, 1, 2].map((q) => p[q] - T[q] * w), n2, c0), put([0, 1, 2].map((q) => p[q] + T[q] * w), n2, c0), put(tip, n2, c1));
      }
      p = [p[0] + T[0] * st, p[1] + T[1] * st, p[2] + T[2] * st]; el -= droop / pairs * (0.5 + s);
    }
  }
  if (fine) for (let i = 0; i < 7; i++) { // hanging date clusters: a stalk and a bunch of fruit
    const f = i * 0.9 + 0.3, c = Math.cos(f), q = Math.sin(f), dr = 0.75 + (i % 3) * 0.16, P = (o, y) => [top[0] + c * o, H + y, q * o], col = lin('#a85f2a');
    b.idx.push(put(P(0.1, 0.1), UP3, lin('#c98f3f')), put(P(0.5, -0.15), UP3, lin('#c98f3f')), put(P(0.48, -0.25), UP3, lin('#c98f3f')));
    for (let k = 0; k < 26; k++) { // each date is a small two-triangle lozenge facing outwards
      const y = -0.2 - dr * r(), w = 0.17 * Math.sin(Math.min(1, (-y - 0.15) / dr) * 2.6 + 0.35) + 0.03, a = r() * 6.283, m = [top[0] + c * 0.5 + Math.cos(a) * w, H + y, q * 0.5 + Math.sin(a) * w], z = 0.05, n = [Math.cos(a), 0.25, Math.sin(a)], k2 = shade(col, r.range(0.7, 1.3));
      const v = [[0, 1.5], [1, 0], [0, -1.5], [-1, 0]].map(([h, u]) => put([m[0] - Math.sin(a) * h * z, m[1] + u * z, m[2] + Math.cos(a) * h * z], n, k2)); b.idx.push(v[0], v[1], v[2], v[0], v[2], v[3]);
    }
  } else if (pairs > 8) for (let i = 0; i < 6; i++) { // date clusters
    const f = i * 1.05 + 0.3, c = [top[0] + Math.cos(f) * 0.5, H - 0.55 - (i % 2) * 0.2, Math.sin(f) * 0.5], col = lin('#b5692a');
    const v = [[0, 0.35, 0], [0.2, 0, 0], [0, 0, 0.2], [-0.2, 0, 0], [0, 0, -0.2], [0, -0.35, 0]].map((o) => put([c[0] + o[0], c[1] + o[1], c[2] + o[2]], [o[0] * 4, o[1] * 2, o[2] * 4], col));
    for (let k = 1; k <= 4; k++) { const m = k % 4 + 1; b.idx.push(v[0], v[m], v[k], v[5], v[k], v[m]); }
  }
  return b.geometry();
}
function bushGeometry(blobs, leaves, size, seed, cols, trunk) {
  const b = new Builder(), r = rng(seed), ico = new THREE.IcosahedronGeometry(1, 0).attributes.position;
  if (trunk) for (let k = 0; k < 5; k++) { const f = k * 1.2566, g = f + 1.2566, P = (a, q, y) => [Math.cos(a) * q, y, Math.sin(a) * q], n = [Math.cos(f + 0.6), 0, Math.sin(f + 0.6)]; b.quad(P(f, 0.3, -0.5), P(g, 0.3, -0.5), P(g, 0.2, trunk), P(f, 0.2, trunk), n, lin('#6a5238')); }
  const [dark, mid, light] = cols;
  const core = leaves > 200 && trunk ? 0.5 : 0.78, inner = core - 0.04;
  blobs.forEach(([x, y, z, R]) => {
    for (let i = 0; i < ico.count; i += 3) { // dark core so the crown is not see-through
      b.idx.push(...[0, 1, 2].map((k) => { const p = [ico.getX(i + k), ico.getY(i + k), ico.getZ(i + k)]; return b.vert([x + p[0] * R * core, y + p[1] * R * core * 0.85, z + p[2] * R * core], p, 0, 0, dark); }));
    }
    for (let i = 0; i < leaves; i++) {
      const u = r.range(-0.75, 1), f = r() * 6.2832, s = Math.sqrt(1 - u * u), n = [Math.cos(f) * s, u, Math.sin(f) * s], q = R * r.range(inner, leaves > 200 ? 1.02 : 1.08), p = [x + n[0] * q, y + n[1] * q * 0.85, z + n[2] * q], c = shade(blend(mid, light, clamp(u * 0.6 + r() * 0.5)), r.range(0.8, 1.15));
      const d = () => [r.range(-1, 1) * size, r.range(-1, 1) * size, r.range(-1, 1) * size];
      b.idx.push(...[d(), d(), d()].map((o) => b.vert([p[0] + o[0], p[1] + o[1], p[2] + o[2]], [n[0], n[1] + 0.35, n[2]], 0, 0, c)));
    }
  });
  return b.geometry();
}
// ---------------------------------------------------------------------------------------------
// Materials. Textures are laid on in world space along the main axis of the surface, so no part needs its own coordinates.
// ---------------------------------------------------------------------------------------------
const GLSL_NOISE = `float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }\n`;
function worldMaterial({ map, mean, normalMap }, scale, bump, extra = '') {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  m.customProgramCacheKey = () => `today ${scale} ${bump} ${mean} ${extra}`; // without this every material would share the first one's shader
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTex = { value: map }; sh.uniforms.uNrm = { value: normalMap };
    sh.vertexShader = 'varying vec3 vWP; varying vec2 vLuv;\n' + sh.vertexShader.replace('#include <project_vertex>', `
      { vec4 wq = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wq = instanceMatrix * wq;
      #endif
      vWP = (modelMatrix * wq).xyz; vLuv = uv; }
      #include <project_vertex>`);
    sh.fragmentShader = 'varying vec3 vWP; varying vec2 vLuv; uniform sampler2D uTex, uNrm;\n' + GLSL_NOISE + sh.fragmentShader
      .replace('#include <map_fragment>', `
        vec3 gN = inverseTransformDirection(normalize(vNormal), viewMatrix), an = abs(gN) + vec3(0.0, 0.10, 0.0) + 0.16 * vec3(vn(vWP.yz * 3.1), vn(vWP.xz * 3.1), vn(vWP.xy * 3.1));
        vec3 gx = dFdx(vWP), gy = dFdy(vWP); vec2 sUv, sX, sY; vec3 tU, tV;
        if (an.y > an.x && an.y > an.z) { sUv = vWP.xz; sX = gx.xz; sY = gy.xz; tU = vec3(1,0,0); tV = vec3(0,0,1); }
        else if (an.x > an.z) { sUv = vWP.zy; sX = gx.zy; sY = gy.zy; tU = vec3(0,0,1); tV = vec3(0,1,0); }
        else { sUv = vWP.xy; sX = gx.xy; sY = gy.xy; tU = vec3(1,0,0); tV = vec3(0,1,0); }
        sUv /= ${scale.toFixed(3)}; sX /= ${scale.toFixed(3)}; sY /= ${scale.toFixed(3)};
        float foot = max(length(sX), length(sY)); vec3 mean3 = vec3(${mean.map((v) => v.toFixed(4)).join(',')});
        vec3 tx = mix(textureGrad(uTex, sUv, sX, sY).rgb, textureGrad(uTex, mat2(0.8,0.6,-0.6,0.8) * sUv * 0.37 + 0.3, sX * 0.37, sY * 0.37).rgb, 0.38) / mean3;
        diffuseColor.rgb *= mix(tx, vec3(1.0), smoothstep(0.03, 0.16, foot));
        ${extra}`)
      .replace('#include <normal_fragment_maps>', `
        vec3 nt = textureGrad(uNrm, sUv, sX, sY).xyz * 2.0 - 1.0;
        gN = normalize(gN + (tU * nt.x + tV * nt.y) * ${bump.toFixed(2)}); normal = normalize((viewMatrix * vec4(gN, 0.0)).xyz);`);
  };
  return m;
}
async function makeMaterials() {
  const M = {}, r = rng(4242), done = async (h, n, c, k) => ({ ...c, normalMap: await normalTexture(h, n, k) });
  let soil, mud, lime;
  { // soil: crumbs and gravel
    const n = 1024, h = await field(n, [[6, 6, 0.5], [17, 17, 0.35], [48, 48, 0.3], [130, 130, 0.28]], 7), tone = await field(n, [[5, 5, 0.4], [16, 16, 0.3], [70, 70, 0.3], [256, 256, 0.3]], 8), gr = new Float32Array(n * n), gt = new Float32Array(n * n);
    for (let i = 0; i < n * n; i++) h[i] *= 0.45;
    for (let k = 0; k < 5200; k++) { if (k % 300 === 0) await breathe(); const a = Math.pow(r(), 5) * 11 + 1.6, t = r() * 2 - 1, up = 0.25 + a * 0.10; splat(n, r() * n | 0, r() * n | 0, a, a * r.range(0.55, 1), r() * 6, (i, d) => { const v = Math.sqrt(1 - d * d); if (v > gr[i] * 0.8) { gr[i] = Math.max(gr[i], v); gt[i] = t; h[i] = Math.max(h[i], v * up); } }); }
    soil = await done(h, n, await colourTexture(n, (i) => { const v = 0.62 + tone[i] * 0.10 + (gr[i] ? 0 : h[i] * 0.12), g = gr[i] > 0.15 ? 0.7 : 0, s = 0.66 + gt[i] * 0.16; _rgb[0] = mix(v, s, g); _rgb[1] = mix(v, s * 1.02, g); _rgb[2] = mix(v, s * 1.08, g); }), 1.7);
  }
  { // mudbrick: straw marks, small pits, cracks
    const n = 512, h = await field(n, [[5, 5, 0.4], [13, 13, 0.35], [37, 37, 0.3], [90, 90, 0.25], [200, 200, 0.16]], 15), tone = await field(n, [[4, 4, 0.5], [11, 11, 0.35], [40, 40, 0.25]], 16), pit = new Float32Array(n * n);
    for (let k = 0; k < 900; k++) { if (k % 300 === 0) await breathe(); const a = Math.pow(r(), 3) * 5 + 1.1, dp = r.range(0.3, 0.9); splat(n, r() * n | 0, r() * n | 0, a, a * r.range(0.4, 1), r() * 6, (i, d) => { pit[i] = Math.max(pit[i], (1 - d * d) * dp); }); }
    for (let k = 0; k < 700; k++) splat(n, r() * n | 0, r() * n | 0, r.range(5, 13), 0.9, r() * 6, (i, d) => { pit[i] = Math.max(pit[i], (1 - d) * 0.6); }); // straw
    for (let i = 0; i < n * n; i++) h[i] -= pit[i] * 0.8;
    mud = await done(h, n, await colourTexture(n, (i) => { const v = 0.64 + tone[i] * 0.09 + h[i] * 0.11 - pit[i] * 0.14; _rgb[0] = v; _rgb[1] = v * 0.99; _rgb[2] = v * 0.97; }), 2.0);
  }
  { // limestone: solution pits, dark crust
    const n = 512, h = await field(n, [[4, 4, 0.5], [9, 9, 0.45], [22, 22, 0.35], [55, 55, 0.3], [140, 140, 0.2]], 5), tone = await field(n, [[3, 3, 0.5], [8, 8, 0.4], [30, 30, 0.3], [200, 200, 0.2]], 6), pit = new Float32Array(n * n);
    for (let k = 0; k < 900; k++) { if (k % 300 === 0) await breathe(); const a = Math.pow(r(), 2.5) * 10 + 1.5, dp = r.range(0.4, 1); splat(n, r() * n | 0, r() * n | 0, a, a * r.range(0.4, 1), r() * 6, (i, d) => { pit[i] = Math.max(pit[i], (1 - d) * dp); }); }
    for (let i = 0; i < n * n; i++) h[i] -= pit[i];
    lime = await done(h, n, await colourTexture(n, (i) => { const k = smooth(0.45, 1.1, tone[i]) * 0.6, v = 0.74 + tone[i] * 0.09 + h[i] * 0.08 - pit[i] * 0.18; _rgb[0] = mix(v, 0.42, k); _rgb[1] = mix(v * 0.97, 0.39, k); _rgb[2] = mix(v * 0.92, 0.35, k); }), 2.0);
  }
  M.ground = worldMaterial(soil, 1.7, 0.95, `
    float away = length(vWP.xz) - ${D.clearRadius}.0; // ragged outer edge over the host's terrain
    if (away > 0.0 && away / ${APRON}.0 > 0.05 + vn(vWP.xz * 0.07) * 0.6 + vn(vWP.xz * 0.31) * 0.3 + vn(vWP.xz * 1.7) * 0.14) discard;
    diffuseColor.rgb *= 0.86 + 0.28 * vn(vWP.xz * 0.23) * mix(1.0, 0.6, vn(vWP.xz * 0.9));
    float rimw = smoothstep(${D.clearRadius - 75}.0, ${D.clearRadius}.0, length(vWP.xz)); // beyond the mound, the same mottling as the host's terrain (js/earth.js), so that the two run into each other
    if (rimw > 0.0) { float dc = length(cameraPosition - vWP), g = 0.0, s = 900.0;
      for (int i = 0; i < 5; i++) { float f = 1.0 - smoothstep(s * 22.0, s * 60.0, dc); if (f > 0.0) g += f * (vn(vWP.xz / s + float(i) * 17.0) - 0.5); s *= 0.36; }
      float a = vn(vWP.xz * 1.7) * 0.4 + vn(vWP.xz * 0.45) * 0.35 + vn(vWP.xz * 5.0) * 0.25 * (1.0 - smoothstep(150.0, 500.0, dc));
      diffuseColor.rgb *= 1.0 + rimw * (g * 0.14 + (1.0 - smoothstep(250.0, 1600.0, dc)) * (a - 0.5) * 0.75); }
    float steep = 1.0 - smoothstep(0.50, 0.80, gN.y);
    if (steep > 0.0) { // excavated sections: layers of brick, ash, silt and stones
      float yy = vWP.y + (vn(vWP.xz * 0.16) - 0.5) * 1.5 + (vn(vWP.xz * 0.9) - 0.5) * 0.16, al = vWP.x * 0.7 + vWP.z * 0.72;
      float a = vn(vec2(yy * 2.3, al * 0.10)), b = vn(vec2(yy * 8.0 + 9.0, al * 0.22)), c = vn(vec2(yy * 21.0, al * 0.5));
      vec3 lay = mix(vec3(0.94, 0.80, 0.68), vec3(1.08, 1.05, 1.0), smoothstep(0.35, 0.65, a));
      lay = mix(lay, vec3(1.02, 0.70, 0.52), smoothstep(0.60, 0.74, vn(vec2(yy * 1.7 + 40.0, al * 0.08))) * 0.75);
      lay *= mix(1.0, 0.62, smoothstep(0.66, 0.80, b)) * (0.88 + 0.24 * c);
      float cy = yy / 0.13, u = al / 0.42 + 0.5 * mod(floor(cy), 2.0), fw = fwidth(cy); // brickwork in the section
      float jl = max(smoothstep(0.80, 0.98, abs(fract(cy) * 2.0 - 1.0)), smoothstep(0.90, 0.99, abs(fract(u) * 2.0 - 1.0)));
      lay *= 1.0 - 0.28 * jl * smoothstep(0.45, 0.6, vn(vec2(yy * 0.8 + 7.0, al * 0.16))) * (1.0 - smoothstep(0.25, 0.8, fw));
      float st = vn(vec2(al * 6.0, yy * 7.0)); lay *= 1.0 + 0.35 * smoothstep(0.74, 0.86, st) * (1.0 - smoothstep(0.1, 0.5, foot));
      diffuseColor.rgb *= mix(vec3(1.0), lay, steep);
    }`);
  M.brick = worldMaterial(mud, 0.62, 0.9, `
    if (vWP.z > 120.0) { // the fallen bricks: dust lies on whatever faces up
      float du = smoothstep(0.35, 0.95, gN.y) * (0.35 + 0.65 * vn(vWP.xz * 7.0)) * (0.5 + 0.5 * vn(vWP.xz * 1.3));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.43, 0.29, 0.20) * tx, du * 0.75); }`);
  M.wall = worldMaterial(mud, 0.8, 0.9, `
    { float cy = vWP.y / 0.13, row = floor(cy), u = vLuv.x / 0.42 + 0.5 * mod(row, 2.0), fw = max(fwidth(cy), fwidth(u));
      float jl = max(smoothstep(0.76, 0.98, abs(fract(cy) * 2.0 - 1.0)), smoothstep(0.90, 0.99, abs(fract(u) * 2.0 - 1.0))), sd = 1.0 - smoothstep(0.5, 0.8, gN.y), ex = smoothstep(0.30, 0.55, vn(vec2(vLuv.x * 0.6, vWP.y * 0.9))) * sd * (1.0 - smoothstep(0.3, 0.9, fw));
      diffuseColor.rgb *= (1.0 - 0.34 * jl * ex) * (1.0 + (h21(vec2(floor(u), row)) - 0.5) * 0.22 * ex) * (0.92 + 0.2 * vn(vec2(vLuv.x * 1.3, vWP.y * 0.4))); }`);
  M.stone = worldMaterial(lime, 0.95, 0.9);
  M.plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0 });
  M.leaf = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
  M.leaf.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); };
  M.grass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, map: grassTexture(), alphaTest: 0.36, side: THREE.DoubleSide });
  M.grass.onBeforeCompile = M.leaf.onBeforeCompile;
  M.road = worldMaterial(soil, 1.1, 0.25);
  M.house = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
  M.house.onBeforeCompile = (sh) => { // windows drawn on plain boxes
    sh.vertexShader = 'varying vec3 vL; varying vec3 vLN; varying float vId;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vLN = normal; vId = fract(instanceMatrix[3].x * 0.137 + instanceMatrix[3].z * 0.071);');
    sh.fragmentShader = 'varying vec3 vL; varying vec3 vLN; varying float vId;\n' + GLSL_NOISE + sh.fragmentShader.replace('#include <map_fragment>', `
      if (abs(vLN.y) < 0.5) { float a = (abs(vLN.x) > 0.5 ? vL.z : vL.x) / mix(2.6, 3.8, vId) + 0.5, b = vL.y / 3.1; vec2 c = vec2(fract(a), fract(b)), id = vec2(floor(a), floor(b)); float w = fwidth(a) + 0.02;
        float win = smoothstep(0.30 - w, 0.30 + w, c.x) * (1.0 - smoothstep(0.70 - w, 0.70 + w, c.x)) * step(0.34, c.y) * step(c.y, 0.78) * step(0.25, h21(id + vId * 40.0)) * step(0.0, b);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.055, 0.06), win * 0.85); diffuseColor.rgb *= 1.0 - 0.18 * smoothstep(0.94, 1.0, c.y); }
      else diffuseColor.rgb *= 0.86;`);
  };
  return M;
}

// ---------------------------------------------------------------------------------------------
// More geometry helpers
// ---------------------------------------------------------------------------------------------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _v = new THREE.Vector3();
class Instances {
  constructor() { this.m = []; this.c = []; }
  add(x, y, z, sx, sy, sz, yaw, tx, tz, col) { _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(tx, yaw, tz, 'YXZ')), _s.set(sx, sy, sz)); for (let i = 0; i < 16; i++) this.m.push(_m.elements[i]); this.c.push(col[0], col[1], col[2]); }
  get count() { return this.m.length / 16; }
  mesh(name, geometry, material, cast, receive = true) {
    const n = geometry.attributes.position.count;
    if (!geometry.attributes.uv) geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    if (!geometry.attributes.color) geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    const k = new THREE.InstancedMesh(geometry, material, this.count); k.instanceMatrix.array.set(this.m); k.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.c), 3); k.castShadow = cast; k.receiveShadow = receive; k.name = name; return k;
  }
}
function lump(a, b, c, seed, q, amp) { // a box with worn corners and uneven faces, one unit in size
  const g0 = new THREE.BoxGeometry(1, 1, 1, a, b, c); g0.deleteAttribute('uv'); g0.deleteAttribute('normal');
  const g = mergeVertices(g0, 1e-4), p = g.attributes.position, s = seed * 17.3 + 50;
  for (let k = 0; k < p.count; k++) {
    _v.fromBufferAttribute(p, k); const x = _v.x, y = _v.y, z = _v.z, l = Math.pow(Math.abs(2 * x) ** q + Math.abs(2 * y) ** q + Math.abs(2 * z) ** q, 1 / q);
    const o = (i, j) => ((noise(s + i * 1.7 + x * 1.9, s + j * 2.3 + y * 1.3 + z * 1.9) - 0.5) + (noise(s + i * 5 + x * 5 + z * 2, s + j * 7 + y * 3 - z * 4) - 0.5) * 0.5) * amp;
    p.setXYZ(k, x / l + o(1, 2), y / l + o(3, 1), z / l + o(2, 5));
  }
  g.computeVertexNormals(); return g;
}
const FACES = [[[1, 0, 0], [1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]], [[-1, 0, 0], [-1, -1, -1], [-1, 1, -1], [-1, 1, 1], [-1, -1, 1]], [[0, 1, 0], [-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]], [[0, -1, 0], [-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]], [[0, 0, 1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[0, 0, -1], [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]]];
class Boxes extends Builder { // plain coloured boxes and beams
  box(x, y, z, w, h, d, col, yaw = 0, pitch = 0, roll = 0) { // x, y, z = centre
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(pitch, yaw, roll, 'YXZ')), _s.set(1, 1, 1));
    for (const [n, ...f] of FACES) {
      const nn = _v.set(...n).transformDirection(_m).toArray(), v = f.map((k) => _v.set(k[0] * w / 2, k[1] * h / 2, k[2] * d / 2).applyMatrix4(_m).toArray()), i = v.map((k) => this.vert(k, nn, 0, 0, col));
      this.tri(i[0], i[1], i[2], v[0], v[1], v[2], nn); this.tri(i[0], i[2], i[3], v[0], v[2], v[3], nn);
    }
  }
  beam(a, b, t, col) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz); this.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, t, t, l, col, Math.atan2(dx, dz), -Math.asin(dy / l)); }
}
const segDist = (x, z, pts) => { let best = 1e9; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], ex = b[0] - a[0], ez = b[1] - a[1], t = clamp(((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez)), dx = x - a[0] - ex * t, dz = z - a[1] - ez * t, d = dx * dx + dz * dz; if (d < best) best = d; } return Math.sqrt(best); };
const sample = (path, step) => { const n = Math.ceil(path.length / step), out = []; for (let i = 0; i <= n; i++) { const p = path.at(i / n * path.length); out.push([p.x, p.z]); } return out; };

// ---------------------------------------------------------------------------------------------
// The shape of the ground, with everything the excavators cut into it
// ---------------------------------------------------------------------------------------------
function makeLand(ground) {
  const L = {}, SW = D.southWall, T1 = D.trenchI, T2 = D.trenchII, T3 = D.trenchIII, SR = D.storerooms, TB = D.tomb, NT = D.neolithicTower, R = D.clearRadius, FB = D.fallenBricks;
  L.wall = makePath(SW.line); L.wallPts = sample(L.wall, 2.2); L.road = sample(makePath(D.road.line), 9); L.road2 = sample(makePath(D.roadSouth), 9); L.path = sample(makePath(D.path), 5);
  const onTell = L.onTell = (x, z) => Math.hypot((x - D.tell.x) / D.tell.halfWidth, (z - D.tell.z) / D.tell.halfLength); // < 1 on the mound
  L.byWall = (x, z) => { // distance along the south wall, and outwards from it
    let best = 1e9, len = 0, u = 0, side = 1; const P = L.wallPts;
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez), t = clamp(((x - a[0]) * ex + (z - a[1]) * ez) / (l * l)), dx = x - a[0] - ex * t, dz = z - a[1] - ez * t, d = dx * dx + dz * dz; if (d < best) { best = d; u = len + t * l; side = dz * ex - dx * ez > 0 ? 1 : -1; } len += l; }
    return [u, Math.sqrt(best) * side];
  };
  const uB = L.uB = FB.at * L.wall.length, len = L.wall.length;
  L.wallTop = (u) => SW.top - 1.9 * smooth(7, 0, Math.min(u, len - u)) + (noise(u * 0.35 + 3, 8) - 0.5) * 1.1 + (noise(u * 1.4, 5) - 0.5) * 0.4;
  const pw = { ...L.wall.at(uB) }, out = (d, side = 0) => [pw.x + pw.nx * d + pw.nz * side, pw.z + pw.nz * d - pw.nx * side]; // straight out from the wall
  const b0 = L.brickSpot = out(3.2); L.stand1 = out(7.15, 0.35);
  // heaps of excavated earth, and hollows left by old digs [C]
  const heaps = [[-46, 10, 7, 2.0], [-62, -13, 8, 1.7], [-12, -96, 9, 1.5], [-31, -122, 7, 1.6], [16, 108, 8, 1.4], [-13, 108, 9, 1.9], [-38, 48, 11, 1.7], [-22, 26, 7, 1.3], [16, -62, 9, 1.3], [-42, -52, 10, 1.6], [30, -14, 7, 0.8], [27, 13, 11, 0.8], [-50, 84, 12, 1.4]];
  const pits = L.pits = [[-34, 66, 0.3, 6.5, 4.5, 1.9], [-10, 74, 0.25, 4.5, 6, 1.7], [9, -36, 0.06, 7.6, 3.8, 1.1], [-27, -62, -0.2, 6, 5, 1.8], [24, -58, -0.3, 6, 4, 1.4], [-38, 100, 0.5, 5, 3.6, 1.6], [16, -4, 0.12, 4.2, 5.4, 0.9], [20, 23, 0.12, 5, 3.4, 0.8], [34, -34, -0.15, 7, 4, 1.7]];
  const cut = (h, x, z, cx, cz, yaw, hw, hd, floor, bat, n = 0.5) => { // rectangular cut with worn sides
    const dx = x - cx, dz = z - cz, c = Math.cos(yaw), s = Math.sin(yaw), u = dx * c + dz * s, v = dz * c - dx * s, d = Math.max(Math.abs(u) - hw, Math.abs(v) - hd); if (d > bat + n) return h;
    const w = (noise(x * 0.7 + 9, z * 0.7 + 3) - 0.5) * n * 1.5 + (noise(x * 2.3, z * 2.3 + 7) - 0.5) * n * 0.6, k = clamp(1 - (d + w) / bat); if (k <= 0) return h;
    const f = typeof floor === 'function' ? floor(u, v) : floor; return f < h ? mix(h, f, k * k * (1.6 - 0.6 * k)) : h;
  };
  const natural = (x, z) => {
    let h = ground(x, z); const t = onTell(x, z), m = smooth(1.12, 0.94, t), far = smooth(R + 1, R - 12, Math.hypot(x, z));
    if (far > 0) h += far * ((fbm(x * 0.11 + 5, z * 0.11 + 9) - 0.5) * 0.35 + (fbm(x * 0.75, z * 0.75 + 30) - 0.5) * 0.12);
    if (m > 0) {
      h += m * ((fbm(x * 0.055 + 3, z * 0.055 + 11) - 0.5) * 3.2 + (fbm(x * 0.21 + 60, z * 0.21 + 21) - 0.5) * 1.1);
      const e = smooth(0.35, 0.8, t); if (e > 0) { const a = Math.atan2(z - D.tell.z, (x - D.tell.x) * 1.9) * 26 + fbm(x * 0.06, z * 0.06) * 6, q = Math.abs(noise(a + 100, t * 3 + 4) * 2 - 1); h -= m * e * smooth(0.7, 0, q) * 0.6 * noise(x * 0.09 + 70, z * 0.09) * smooth(1.1, 0.9, t); } // rain gullies down the flanks
      for (const p of heaps) { const d = Math.hypot(x - p[0], z - p[1]) / p[2]; if (d < 1.6) h += p[3] * Math.exp(-d * d * 2.2) * (0.8 + 0.4 * noise(x * 0.4, z * 0.4)); }
    }
    return h;
  };
  L.S0 = natural(TB.x + 1, TB.z) - 1.6;
  const cs = Math.cos(SR.yaw), sn = Math.sin(SR.yaw);
  L.store = (u, v) => [SR.x + u * cs - v * sn, SR.z + u * sn + v * cs]; // u = away from the hill (east), v = south
  const pitC = L.store(4.3, 0);
  L.height = (x, z, plain = false) => {
    let h = natural(x, z);
    if (onTell(x, z) < 1.1) {
      const pd = segDist(x, z, L.path); if (pd < 5) h = mix(h, ground(x, z) + 0.12, smooth(4.5, 1.2, pd) * 0.85); // footpath, worn smooth
      for (const p of pits) if (Math.abs(x - p[0]) < 12 && Math.abs(z - p[1]) < 12) h = cut(h, x, z, p[0], p[1], p[2], p[3], p[4], ground(p[0], p[1]) - p[5], 0.9, 0.7);
      if (x < -12 && Math.abs(z) < 16) {
        h = cut(h, x, z, (T1.west + T1.east) / 2 + 2, T1.z, 0, (T1.east - T1.west) / 2 + 2, T1.width / 2, (u) => mix(T1.floorWest, T1.floorEast, smooth(-32, 32, u)) + (noise(x * 0.8, z * 0.8) - 0.5) * 0.3, 1.7, 1.1);
        h = cut(h, x, z, NT.x - 0.5, NT.z, 0, 8.6, 7.6, NT.foot + (noise(x * 0.9, z * 0.9) - 0.5) * 0.35, 1.9, 1.3);
      }
      if (z < -100) h = cut(h, x, z, T2.x, (T2.north + T2.south) / 2, 0, T2.width / 2, (T2.south - T2.north) / 2, (u, v) => T2.floor - 0.02 * v + (noise(x * 0.8, z * 0.8) - 0.5) * 0.3, 1.8, 1.1);
      if (z > 90) h = cut(h, x, z, T3.x, (T3.north + T3.south) / 2, 0, T3.width / 2, (T3.south - T3.north) / 2, (u, v) => -9.3 - 0.02 * (v + 20) + (noise(x * 0.8, z * 0.8) - 0.5) * 0.25, 1.6, 1.1);
      // storerooms: the floor is cut level into the slope, open downhill
      if (x > 33 && x < 60 && z > 18 && z < 45) h = cut(h, x, z, pitC[0], pitC[1], SR.yaw, 7.4, 5.7, (u) => SR.floor - 0.13 * Math.max(0, u + 1.8) + (noise(x * 1.7, z * 1.7) - 0.5) * 0.06, 0.45, 0.28);
      // tomb: a pit with the built grave left standing on a step of earth
      if (Math.abs(x - TB.x) < 6 && Math.abs(z - TB.z) < 6) h = cut(h, x, z, TB.x + 0.75, TB.z, 0.05, 3.0, 2.5, () => {
        const dx = x - TB.x, dz = z - TB.z, ix = TB.inside[0] / 2 + TB.wall, iz = TB.inside[1] / 2 + TB.wall, w = (noise(x * 3, z * 3) - 0.5) * 0.14;
        if (Math.abs(dx) < ix - 0.1 && Math.abs(dz) < iz - 0.1) return L.S0 + 0.30 + 0.04 * smooth(0.55, 0.25, Math.hypot(dx - 0.02, dz)) + (noise(x * 6, z * 6) - 0.5) * 0.025;
        return L.S0 + (noise(x * 1.9, z * 1.9) - 0.5) * 0.05 + smooth(ix - 0.2, ix - 0.8, dx + w * 0.5) * (0.66 + w * 0.5 + 0.12 * smooth(ix, ix + 0.9, -dx));
      }, 0.55, 0.3);
    }
    if (z > 112 && z < 185 && x > -62 && x < 56) { // south end
      const [u, d] = L.byWall(x, z), end = Math.min(u, len - u);
      if (d < 0) { const top = L.wallTop(u) - 0.12, tr = Math.abs(x - T3.x) < 7 && d < -3 ? smooth(5, 7, Math.abs(x - T3.x)) : 1; h = mix(h, top + Math.max(0, -d - 3) * 0.12, smooth(17, 4, -d) * smooth(0, 5, end) * tr); }
      const pit = mix(SW.pit, SW.pitMiddle, smooth(24, 12, Math.abs(u - len * 0.42))) + (noise(x * 0.5, z * 0.5) - 0.5) * 1.4, inPit = smooth(pit + 1.1, pit, d) * smooth(-1.25, -0.35, d) * smooth(0, 1.6, end);
      if (inPit > 0) {
        let f = SW.foot + 0.012 * d + (noise(x * 0.9, z * 0.9) - 0.5) * 0.10; const b = smooth(FB.halfLength, FB.halfLength * 0.4, Math.abs(u - uB));
        if (b > 0) f += b * FB.height * Math.pow(clamp(1 - Math.max(0, d) / FB.reach), 1.15) * (0.85 + 0.35 * noise(x * 1.1, z * 1.1)) + b * (noise(x * 2.7, z * 2.7) - 0.5) * 0.13 * smooth(7, 5, d);
        const q = Math.hypot(x - b0[0], z - b0[1]); if (!plain && q < 1.3) f = mix(f, L.ledge, smooth(1.2, 0.48, q)); // a level place for the find
        h = mix(h, f, inPit);
      }
    }
    const rd = x > 48 || z > 170 || x < -170 ? Math.min(segDist(x, z, L.road), z > 170 ? segDist(x, z, L.road2) : 99) : 99; if (rd < 12) h = mix(h, ground(x, z) - 0.05, smooth(11, 5, rd));
    return h;
  };
  L.ledge = L.height(b0[0], b0[1], true) + 0.02;
  return L;
}

// ---------------------------------------------------------------------------------------------
// The scene
// ---------------------------------------------------------------------------------------------
export async function build({ ground }) {
  const group = new THREE.Group(); group.name = 'jericho-today';
  const M = await makeMaterials(), R = D.clearRadius, SW = D.southWall, SR = D.storerooms, TB = D.tomb, NT = D.neolithicTower, L = makeLand(ground), H = L.height;
  const facing = (x, z, tx, tz) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(tx - x, tz - z)); // +z of the find towards the visitor
  const bearing = (x, z, tx, tz) => (Math.atan2(tx - x, -(tz - z)) * 180 / Math.PI + 360) % 360;

  await breathe();
  // ---- viewpoints and the places where the finds lie ----
  const g0 = L.store(-1.35, 0.1), g1 = L.store(2.4, 0.35);
  const spots = { // x, y, z = middle of the find's underside; w, h its size; sx, sz where the visitor stands; up = metres above the find the view is centred on
    bricks: { x: L.brickSpot[0], z: L.brickSpot[1], y: L.ledge, w: 0.7, h: 0.45, sx: L.stand1[0], sz: L.stand1[1], eye: 1.65, name: 'The fallen wall', fov: 60, up: 0.55 },
    grain: { x: g0[0], z: g0[1], y: SR.floor, w: 0.55, h: 0.7, sx: g1[0], sz: g1[1], eye: 1.6, name: 'The storerooms', fov: 60, up: 0.25 },
    scarab: { x: TB.x + 0.02, z: TB.z, y: L.S0 + 0.56, w: 0.10, h: 0.10, sx: TB.x + 1.36, sz: TB.z + 0.16, eye: 1.5, name: 'The palace tomb', fov: 45, up: 0 },
  };
  const stands = [], hotspots = [];
  for (const [id, s] of Object.entries(spots)) {
    const y = H(s.sx, s.sz) + s.eye, cy = s.y + s.h / 2, d = Math.hypot(s.x - s.sx, s.z - s.sz);
    stands.push({ id, name: s.name, x: s.sx, z: s.sz, y, yaw: bearing(s.sx, s.sz, s.x, s.z), pitch: Math.atan2(cy + s.up - y, d) * 180 / Math.PI, fov: s.fov });
    hotspots.push({ id, position: new THREE.Vector3(s.x, cy, s.z), quaternion: facing(s.x, s.z, s.sx, s.sz), width: s.w, height: s.h });
  }
  const keys = Object.values(spots), dist = (x, z) => { let d = 1e9; for (const s of keys) d = Math.min(d, Math.hypot(x - s.sx, z - s.sz), 1.4 * Math.hypot(x - s.x, z - s.z)); return d; };
  const lod = (x, z, k = 1) => { const d = dist(x, z) * k; return LODS[d < 5.4 ? 0 : d < 10 ? 1 : d < 22 ? 2 : 3]; };
  const inTomb = (x, z, m = 0) => Math.abs(x - TB.x) < TB.inside[0] / 2 + TB.wall + m && Math.abs(z - TB.z) < TB.inside[1] / 2 + TB.wall + m;

  await breathe();
  // ---- ground: a coarse grid with finer patches let into it ----
  {
    const al = (v, s, up) => (up ? Math.ceil(v / s) : Math.floor(v / s)) * s, e = R + APRON + 2;
    const patch = (x0, z0, x1, z1, step, parent, kids = []) => ({ x0: al(x0, parent), z0: al(z0, parent), x1: al(x1, parent, 1), z1: al(z1, parent, 1), step, parent, kids });
    const mx = (spots.bricks.x + spots.bricks.sx) / 2, mz = (spots.bricks.z + spots.bricks.sz) / 2;
    const root = { x0: -al(e, 2, 1), z0: -al(e, 2, 1), x1: al(e, 2, 1), z1: al(e, 2, 1), step: 2, parent: 0, kids: [] };
    for (const k of [
      patch(-50, 96, 46, 173, 0.5, 2, [patch(mx - 6.5, mz - 5.5, mx + 6.5, mz + 5.5, 0.125, 0.5)]),
      patch(-104, -14, -14, 12, 0.5, 2), patch(-24, -172, -12, -104, 0.5, 2),
      patch(12, -12, 54, 44, 0.5, 2, [patch(SR.x - 6, SR.z - 6.5, SR.x + 5, SR.z + 6.5, 0.125, 0.5), patch(TB.x - 3.4, TB.z - 3.4, TB.x + 4.4, TB.z + 3.4, 0.125, 0.5, [patch(TB.x - 1.4, TB.z - 1.4, TB.x + 1.4, TB.z + 1.4, 0.0625, 0.125)])]),
      ...L.pits.map((p) => patch(p[0] - 9, p[1] - 9, p[0] + 9, p[1] + 9, 0.5, 2)),
    ]) if (!root.kids.some((o) => k.x0 < o.x1 && o.x0 < k.x1 && k.z0 < o.z1 && o.z0 < k.z1)) root.kids.push(k); // no overlaps
    const pos = [], nor = [], col = [], idx = [];
    const dust = lin('#c8b293'), pale = lin('#d6c9b4'), red = lin('#b18a69'), dark = lin('#8f7253'), brickRed = lin('#a47d66'), soot = lin('#30251d'), straw = lin('#b39c72'), rimC = lin('#b5a48c'), sand = lin('#b7a68c'), lawn = lin('#8a8a55'), tombEarth = lin('#b08c62');
    const colour = (x, z, y, ny) => {
      const a = fbm(x * 0.05 + 2, z * 0.05 + 8), b = fbm(x * 0.33 + 8, z * 0.33 + 3), t = L.onTell(x, z), d = Math.hypot(x, z);
      let c = blend(dust, pale, smooth(0.42, 0.66, b) * 0.6); c = blend(c, red, smooth(0.50, 0.70, a) * 0.55 * smooth(1.05, 0.9, t)); c = blend(c, straw, smooth(0.55, 0.72, fbm(x * 0.12 + 44, z * 0.12)) * 0.5);
      if (t > 1.02) { c = blend(c, sand, smooth(1.02, 1.12, t) * (x < -80 ? 0.8 : 0.35)); if (x > 92 || z > 172) c = blend(c, lawn, smooth(0.48, 0.62, fbm(x * 0.08 + 90, z * 0.08)) * 0.5); }
      else { const pd = segDist(x, z, L.path); if (pd < 3) c = blend(c, pale, smooth(2.2, 1.0, pd) * 0.75); }
      if (z > 125 && z < 176 && x > -52 && x < 52) { const [u, w] = L.byWall(x, z), k = smooth(D.fallenBricks.halfLength + 1, 4, Math.abs(u - L.uB)) * smooth(7.5, 5, w) * smooth(-0.6, 0, w); if (k > 0) c = blend(c, brickRed, k * (0.55 + 0.35 * b)); }
      if (x > 34 && x < 54 && z > 22 && z < 41) { const u = (x - SR.x) * Math.cos(SR.yaw) + (z - SR.z) * Math.sin(SR.yaw), v = (z - SR.z) * Math.cos(SR.yaw) - (x - SR.x) * Math.sin(SR.yaw), k = smooth(3.4, 1.9, u + (b - 0.5) * 2.0) * smooth(5.6, 4.8, Math.abs(v)) * smooth(SR.floor + 1.5, SR.floor + 0.6, y); c = blend(c, soot, k * (0.90 + 0.09 * smooth(0.4, 0.6, fbm(x * 1.3, z * 1.3 + 5)))); }
      if (inTomb(x, z, 1.6)) c = blend(c, tombEarth, 0.6);
      c = blend(c, dark, smooth(0.75, 0.45, ny) * 0.35); c = blend(c, rimC, smooth(0.93, 1.22, t + (a - 0.5) * 0.3 + (b - 0.5) * 0.12)); { const g = (0.80 + 0.40 * fbm(x * 0.13 + 7, z * 0.13 + 70)) * mix(1, 0.77, smooth(-0.1, 0.6, (x * 0.7 + z * 0.7) / (d + 1)) * smooth(100, 190, d)), w = smooth(1.0, 1.25, t); c = [c[0] * mix(1, g, w), c[1] * mix(1, g, w), c[2] * mix(1, g, w)]; } // beyond the mound, the colours of the host's terrain image
      const k = 0.9 + 0.2 * b; return [c[0] * k, c[1] * k, c[2] * k];
    };
    const mesh = (P) => {
      const s = P.step, q = P.parent, nx = Math.round((P.x1 - P.x0) / s), nz = Math.round((P.z1 - P.z0) / s), W = nx + 1, hs = new Float32Array(W * (nz + 1)), id = new Int32Array(W * (nz + 1)).fill(-1), top = !q;
      const edge = (x, z, alongX) => { const c = alongX ? x : z, a = Math.floor(c / q + 1e-6) * q, f = (c - a) / q; if (f < 1e-6) return H(x, z); return alongX ? mix(H(a, z), H(a + q, z), f) : mix(H(x, a), H(x, a + q), f); }; // borders follow the coarser grid, so there are no cracks
      const hidden = (x, z) => P.kids.some((k) => x > k.x0 + s && x < k.x1 - s && z > k.z0 + s && z < k.z1 - s);
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = P.x0 + i * s, z = P.z0 + j * s; if ((top && Math.hypot(x, z) > e + 5) || hidden(x, z)) continue; hs[j * W + i] = !top && (j === 0 || j === nz) ? edge(x, z, true) : !top && (i === 0 || i === nx) ? edge(x, z, false) : H(x, z); }
      const at = (i, j) => hs[clamp(j, 0, nz) * W + clamp(i, 0, nx)];
      const vert = (i, j) => {
        const k = j * W + i; if (id[k] >= 0) return id[k]; const x = P.x0 + i * s, z = P.z0 + j * s, b = !top && (i === 0 || j === 0 || i === nx || j === nz); let gx, gz;
        if (b) { gx = (H(x + q, z) - H(x - q, z)) / (2 * q); gz = (H(x, z + q) - H(x, z - q)) / (2 * q); } else { gx = (at(i + 1, j) - at(i - 1, j)) / (2 * s); gz = (at(i, j + 1) - at(i, j - 1)) / (2 * s); }
        const l = 1 / Math.sqrt(gx * gx + gz * gz + 1), y = hs[k], c = colour(x, z, y, l); pos.push(x, top ? y + 0.25 * smooth(R - 3, R + 3, Math.hypot(x, z)) : y, z); nor.push(-gx * l, l, -gz * l); col.push(c[0], c[1], c[2]); return id[k] = pos.length / 3 - 1;
      };
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const cx = P.x0 + (i + 0.5) * s, cz = P.z0 + (j + 0.5) * s; if ((top && Math.hypot(cx, cz) > e) || P.kids.some((k) => cx > k.x0 && cx < k.x1 && cz > k.z0 && cz < k.z1)) continue;
        const a = vert(i, j), b = vert(i + 1, j), c = vert(i, j + 1), d = vert(i + 1, j + 1);
        if (Math.abs(at(i, j) - at(i + 1, j + 1)) < Math.abs(at(i + 1, j) - at(i, j + 1))) idx.push(a, c, d, a, d, b); else idx.push(a, c, b, b, c, d);
      }
      for (const k of P.kids) mesh(k);
    };
    mesh(root);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, M.ground); m.castShadow = m.receiveShadow = true; m.name = 'ground'; group.add(m);
  }

  await breathe();
  // ---- stone walls ----
  const LIME = ['#c6b698', '#baa98a', '#cfc1a5', '#ac9c80', '#beac8e', '#a39274', '#d4c7ac'].map(lin), JOINT = lin('#7d6247');
  const stoneColour = (r) => jitter(r, r.pick(LIME), 0.13, 0.03);
  const blob = (r, S, q, wide = 1.25, v = 0.14) => { for (let j = 0; j < S; j++) { const a = j / S * TAU, n = q * r.range(1 - v, 1 + v); _px[j] = Math.cos(a) * n * wide; _py[j] = Math.sin(a) * n; } };
  function stoneWall(B, { path, base, top, height, size, seed, batter = 0.1, cap = 1, capSize = size * 1.05, k = 1, aspect = 1.45, skip = () => false }) {
    const r = rng(seed), len = path.length, frame = (u, v, w) => { const p = path.at(u), q = w - v * batter; O[0] = p.x + p.nx * q; O[2] = p.z + p.nz * q; O[1] = base(u) + v; };
    const list = cells(len, height, size, seed + 1, { aspect, vary: 1.35 });
    for (const c of list) {
      const p = { ...path.at(c.c[0]) }, y = base(c.c[0]) + c.c[1]; if (y > top(c.c[0]) + size * 0.1 || skip(c.c[0], y)) continue;
      const [S, K] = lod(p.x, p.z, k), q = Math.sqrt(c.area); polyOutline(c.poly, c.c[0], c.c[1], S, 0.001 + q * 0.006, r() * TAU, 0);
      stone(B, r, frame, c.c[0], c.c[1], S, K, { depth: clamp(q * r.range(0.13, 0.27), 0.03, 0.24), power: r.range(4, 8), back: 0.24, color: stoneColour(r), edge: JOINT, facet: true, lump: 0.15, tilt: 0.35, edgeDark: 0.6, dark: 0.55, freq: 1.9 });
    }
    for (const v of corners(list)) { // chinking stones
      const p = { ...path.at(v[0]) }, y = base(v[0]) + v[1]; if (dist(p.x, p.z) * k > 13 || y > top(v[0]) - 0.1 || v[0] < 0.2 || v[0] > len - 0.2 || r() < 0.4 || skip(v[0], y)) continue;
      const q = size * r.range(0.08, 0.17); blob(r, 8, q, 1.25, 0.22); stone(B, r, frame, v[0], v[1], 8, 2, { depth: q * r.range(0.6, 1), power: 2.2, back: 0.06, color: stoneColour(r), edge: JOINT, lump: 0.2, dark: 0.35 });
    }
    for (const c of cells(len, cap, capSize, seed + 5, { aspect: 1.2, vary: 0.9 })) { // rough upper surface
      const u0 = c.c[0], p = { ...path.at(u0) }, o = (top(u0) - base(u0)) * batter, [S, K] = lod(p.x, p.z, k), q = Math.sqrt(c.area), lift = r.range(-0.1, 0.05); if (skip(u0, top(u0) - 0.1) || (c.c[1] > size && r() < 0.45)) continue;
      polyOutline(c.poly, u0, c.c[1], S, q * 0.03, r() * TAU, 1);
      stone(B, r, (u, v, w) => { const y = top(clamp(u, 0, len)), e = path.at(u); O[0] = e.x - e.nx * (v + o - 0.1); O[2] = e.z - e.nz * (v + o - 0.1); O[1] = y - 0.12 + w + lift; }, u0, c.c[1], S, K, { depth: q * r.range(0.25, 0.42), power: r.range(2.4, 3.4), back: 0.2, backShade: 0.45, color: stoneColour(r), edge: JOINT, facet: r() < 0.6, lump: 0.16, tilt: 0.16 });
    }
  }
  const south = new Mesher(1 << 17), tower = new Mesher(1 << 17), loose = new Mesher(1 << 16);
  stoneWall(south, { path: L.wall, base: () => SW.foot - 0.15, top: L.wallTop, height: 4.7, size: SW.stone, seed: 101, batter: SW.batter, cap: SW.thickness, k: 1.12, skip: (u, y) => y < SW.foot - 0.65 + D.fallenBricks.height * 0.8 * smooth(5, 2.5, Math.abs(u - L.uB)) });
  {
    const T = D.terraceWall, path = makePath(T.line), foot = (u) => { const p = path.at(u); return H(p.x + p.nx * 0.5, p.z + p.nz * 0.5); }; // the older stone structure on the terrace behind
    stoneWall(south, { path, base: (u) => foot(u) - 0.15, top: (u) => foot(u) + T.height * smooth(-1, 3, Math.min(u, path.length - u)) + (noise(u * 0.8, 3) - 0.5) * 0.6, height: 2.4, size: T.stone, seed: 140, cap: 0.9, k: 1.2 });
    const ring = []; for (let i = 0; i <= 24; i++) { const a = -i / 24 * TAU; ring.push([NT.x + Math.cos(a) * NT.radius, NT.z + Math.sin(a) * NT.radius]); } // Neolithic tower
    stoneWall(tower, { path: makePath(ring), base: () => NT.foot - 0.2, top: (u) => NT.top + (noise(u * 0.5, 7) - 0.5) * 0.5, height: NT.top - NT.foot + 0.6, size: 0.42, seed: 160, batter: 0.05, cap: NT.radius * 0.8, capSize: 0.5, aspect: 1.7 });
    const r = rng(170); for (let i = 0; i < 40; i++) { const a = r() * TAU, q = Math.sqrt(r()) * 1.5; blob(r, 9, 0.27, 1, 0.25); stone(tower, r, flat(NT.x + Math.cos(a) * q, NT.top - 0.35, NT.z + Math.sin(a) * q, a), 0, 0, 9, 2, { depth: 0.14, back: 0.2, color: stoneColour(r), edge: JOINT }); }
    blob(r, 18, NT.radius - 0.6, 1, 0); stone(tower, r, flat(NT.x, NT.top - 0.55, NT.z), 0, 0, 18, 2, { depth: 0.25, power: 6, back: 6, color: lin('#b59a72'), lump: 0.02 });
  }
  { // flat stone on which the scarab lies, laid on a few bricks left standing in the tomb (the bricks follow below) [C]
    const r = rng(33), S = rectOutline(0.30, 0.225, 28); for (let j = 0; j < S; j++) { const k = 1 + 0.03 * Math.sin(j * 0.9 + 1) + 0.02 * Math.sin(j * 2.3); _px[j] *= k; _py[j] *= k; }
    stone(loose, r, flat(TB.x + 0.02, spots.scarab.y - 0.012, TB.z, 1.42), 0, 0, S, 5, { depth: 0.012, power: 8, back: 0.045, backShade: 0.75, edgeDark: 0.12, color: lin('#c3b092'), lump: 0.03, tilt: 0.01 });
  }

  await breathe();
  // ---- edging stones and loose stones ----
  {
    const r = rng(500), put = (x, z, q) => { const [S0, K0] = lod(x, z, 1.4), S = Math.min(14, S0), K = Math.min(4, K0); blob(r, S, q); stone(loose, r, flat(x, H(x, z) - q * 0.15, z, r() * TAU, r.range(-0.15, 0.15)), 0, 0, S, K, { depth: q * r.range(0.7, 1.1), back: q * 0.5, power: r.range(2, 2.8), color: stoneColour(r), edge: PAL.soil, dark: 0.7, edgeDark: 0.45, facet: r() < 0.75, lump: 0.22 }); };
    const p = makePath(D.path); for (const off of [1.7, -1.7]) for (let u = 0; u < p.length; u += 0.62 * r.range(0.7, 1.5)) { const a = p.at(u), x = a.x + a.nx * (off + r.range(-0.1, 0.1)), z = a.z + a.nz * (off + r.range(-0.1, 0.1)); if (r() > 0.12) put(x, z, 0.17 * r.range(0.65, 1.25)); }
    for (let i = 0; i < 42; i++) { const a = L.wall.at(L.uB + mix(-10, 12, i / 42)), d = SW.pit + 1.6 + r.range(-0.15, 0.15); put(a.x + a.nx * d, a.z + a.nz * d, r.range(0.11, 0.2)); }
    for (let i = 0; i < 26; i++) { const a = i < 13 ? L.store(-4.3 + r.range(-0.1, 0.1), -6.6 + i) : L.store(-4 + (i - 13) * 0.6, r() < 0.5 ? -6.9 : 6.9); put(a[0], a[1], r.range(0.12, 0.2)); }
    for (let i = 0; i < 26; i++) { const u = r() * L.wall.length, a = L.wall.at(u), d = r.range(0.4, 2.2); if (Math.abs(u - L.uB) > 9) put(a.x + a.nx * d, a.z + a.nz * d, r.range(0.12, 0.38)); } // fallen from the wall
  }
  {
    const r = rng(510), cob = new Instances(), peb = new Instances();
    const okay = (x, z) => !inTomb(x, z, 0.1) && !hotspots.some((h) => Math.hypot(h.position.x - x, h.position.z - z) < Math.max(0.55, h.width * 0.8)) && Math.hypot(x - NT.x, z - NT.z) > 4.6 && (z < 120 || Math.abs(L.byWall(x, z)[1]) > 1.3);
    for (let i = 0; i < 12000 && cob.count < D.counts.cobbles; i++) {
      const a = r() * TAU, q = Math.sqrt(r()), near = r() < 0.4, s = r.pick(keys), x = near ? s.sx + r.gauss() * 8 : D.tell.x + Math.cos(a) * q * 100, z = near ? s.sz + r.gauss() * 8 : Math.sin(a) * q * 190; if (!okay(x, z) || segDist(x, z, L.path) < 1.5) continue;
      const k = 0.07 + Math.pow(r(), 3) * 0.34, [u, w] = L.byWall(x, z), red = z > 125 && Math.abs(u - L.uB) < 9 && w > 0 && w < 7; cob.add(x, H(x, z) + k * 0.12, z, k * r.range(0.9, 1.6), k * r.range(0.6, 1), k, r() * TAU, r.range(-0.3, 0.3), r.range(-0.3, 0.3), jitter(r, red ? lin('#98705c') : r.pick(LIME), 0.15, 0.04));
    }
    for (let i = 0; i < 20000 && peb.count < D.counts.pebbles; i++) { const s = keys[i % 3], g = i % 3 === 2 ? 1.6 : 4, x = s.sx + r.gauss() * g, z = s.sz + r.gauss() * g; if (!okay(x, z)) continue; const k = 0.012 + Math.pow(r(), 3) * 0.055; peb.add(x, H(x, z) + k * 0.1, z, k * r.range(1, 1.6), k * r.range(0.6, 1), k, r() * TAU, r.range(-0.4, 0.4), r.range(-0.4, 0.4), shade(jitter(r, r() < 0.3 ? lin('#a4785a') : r.pick(LIME), 0.18, 0.04), s === spots.grain && x < 44 ? 0.3 : 0.7)); }
    group.add(cob.mesh('cobbles', lump(2, 2, 2, 3, 2.6, 0.24), M.stone, true), peb.mesh('pebbles', lump(1, 1, 1, 5, 2.6, 0.3), M.stone, false));
  }

  await breathe();
  // ---- bricks ----
  const bricks = [new Instances(), new Instances(), new Instances(), new Instances()], BR = D.brick;
  const brick = (x, y, z, ...rest) => { const d = Math.min(...hotspots.map((h) => Math.hypot(h.position.x - x, h.position.z - z))); bricks[d < 2.3 ? Math.floor(x * 7.3 + z * 3.1 + y * 5) & 1 : d < 5.5 ? 2 : 3].add(x, y, z, ...rest); };
  const REDS = ['#a5745c', '#b08269', '#996a54', '#a87c66', '#b58f77', '#926350'].map(lin), SOOT = lin('#332a25'), MUD = ['#b39572', '#a98a69', '#bea283', '#a08263'].map(lin);
  { // the fallen wall: red bricks lying as they slid, outside the stone wall, piled highest against it. Not burnt.
    const r = rng(700), F = D.fallenBricks, b0 = spots.bricks, placed = [];
    for (let i = 0; i < 9000 && placed.length < 1050; i++) {
      const u = L.uB + r.gauss() * F.halfLength * 0.48, d = 0.1 + Math.pow(r(), 1.7) * (F.reach + 1.2), p = L.wall.at(clamp(u, 0, L.wall.length)), x = p.x + p.nx * d, z = p.z + p.nz * d, off = Math.abs(u - L.uB);
      if (off > F.halfLength || r() < smooth(F.halfLength * 0.5, F.halfLength, off) || Math.hypot(x - b0.x, z - b0.z) < 0.62 || Math.hypot(x - b0.sx, z - b0.sz) < 0.8) continue;
      if (Math.abs((x - b0.x) * (b0.sz - b0.z) - (z - b0.z) * (b0.sx - b0.x)) / 3.95 < 0.5 && d > 3.2 && d < 4.3 && r() < 0.8) continue; // little in front of the find
      if (r() < smooth(0.42, 0.62, fbm(x * 0.55 + 20, z * 0.55)) * smooth(0.8, 2.6, d) || placed.some((q) => Math.hypot(q[0] - x, q[1] - z) < mix(0.13, 0.24, smooth(0.5, 5, d)))) continue; placed.push([x, z]);
      const len = BR.length * (r() < 0.35 ? r.range(0.9, 1.05) : r.range(0.3, 0.75)), e = 0.25, gx = (H(x + e, z) - H(x - e, z)) / (2 * e), gz = (H(x, z + e) - H(x, z - e)) / (2 * e), yaw = r() * TAU, wild = r() < 0.16 ? 0.9 : 0.2, c = Math.cos(yaw), s = Math.sin(yaw);
      brick(x, H(x, z) + r.range(-0.075, 0.01) + 0.05 * smooth(1.6, 0.2, d), z, len, BR.height * r.range(0.85, 1.05), BR.width * r.range(0.85, 1.05), yaw, clamp(-gz * c - gx * s, -0.7, 0.7) + r.gauss() * wild, clamp(gx * c - gz * s, -0.7, 0.7) + r.gauss() * wild, jitter(r, r.pick(REDS), 0.15, 0.04));
    }
  }
  { // crumbled brick between the whole ones
    const r = rng(705), F = D.fallenBricks, b0 = spots.bricks, crumbs = new Instances();
    for (let i = 0; i < 5000 && crumbs.count < 1500; i++) {
      const u = L.uB + r.gauss() * F.halfLength * 0.48, d = 0.1 + Math.pow(r(), 1.3) * (F.reach + 1.4), p = L.wall.at(clamp(u, 0, L.wall.length)), x = p.x + p.nx * d, z = p.z + p.nz * d; if (Math.abs(u - L.uB) > F.halfLength || Math.hypot(x - b0.x, z - b0.z) < 0.5) continue;
      const k = 0.03 + Math.pow(r(), 2.5) * 0.12; crumbs.add(x, H(x, z) + k * 0.12, z, k * r.range(1, 1.7), k * r.range(0.6, 1), k, r() * TAU, r.gauss() * 0.4, r.gauss() * 0.4, jitter(r, r.pick(REDS), 0.16, 0.04));
    }
    group.add(crumbs.mesh('crumbs', lump(1, 1, 1, 21, 5, 0.32), M.brick, true));
  }
  const walls = new Builder(), worn = (c, u, t) => { const k = 0.88 + 0.24 * noise(u * 0.7 + 40, t * 2 + 7); return [c[0] * k, c[1] * k, c[2] * k]; };
  function mudWall(a, b, thick, top, base, col, { lean = 0.05, rough = 0.09, step = 0.45 } = {}) { // worn mass of mudbrick from a to b
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), tx = dx / len, tz = dz / len, n = Math.max(2, Math.ceil(len / step)), rows = [];
    const sec = [[-1, 0], [-1, 0.3], [-1, 0.62], [-0.93, 0.9], [-0.62, 1], [0, 1.02], [0.62, 1], [0.93, 0.9], [1, 0.62], [1, 0.3], [1, 0]];
    for (let i = -1; i <= n + 1; i++) {
      const u = clamp(i / n) * len, shut = i < 0 || i > n ? 0 : 1, h = Math.max(0.04, top(u)), yb = base(a[0] + tx * u, a[1] + tz * u) - 0.25;
      rows.push(sec.map(([s, t]) => { const w = (noise(u * 1.6 + s * 9 + a[0] + 200, t * h * 2 + a[1] + 200) - 0.5) * 2 * rough, q = shut * (s * (thick / 2 + w) - Math.sign(s) * t * h * lean); return walls.vert([a[0] + tx * u - tz * q, yb + t * (h + 0.25) + (t > 0.8 ? (noise(u * 2.3 + s + 9, a[0] + 205) - 0.5) * rough * 2 : 0), a[1] + tz * u + tx * q], [0, 0, 0], u + s * 0.2, t * h, worn(col, u, t)); }));
    }
    for (let i = 1; i < rows.length; i++) for (let j = 1; j < sec.length; j++) { const p = rows[i - 1][j - 1], q = rows[i][j - 1], s = rows[i - 1][j], t = rows[i][j]; walls.idx.push(p, s, q, q, s, t); }
  }
  function brickWall(a, b, rows, topAt, base, tone, seed, len = BR.length, h = BR.height) { // laid brick by brick; rows = depths of the brick rows across the wall
    const r = rng(seed), dx = b[0] - a[0], dz = b[1] - a[1], L0 = Math.hypot(dx, dz), tx = dx / L0, tz = dz / L0, yaw = -Math.atan2(tz, tx), w = rows.reduce((s, v) => s + v, 0);
    for (let k = 0; k < 14; k++) for (let j = 0, o = -w / 2; j < rows.length; o += rows[j++]) {
      const q = o + rows[j] / 2; for (let u = (k + j) % 2 ? -len / 2 : 0; u < L0; u += len) {
        const u0 = Math.max(0, u), u1 = Math.min(L0, u + len), m = (u0 + u1) / 2; if (u1 - u0 < 0.08 || k * h > topAt(m) - h * 0.45 + r.range(-0.03, 0.03)) continue;
        const l = (k + 2) * h > topAt(m) ? 2.2 : 1; brick(a[0] + tx * m - tz * q + r.gauss() * 0.006 * l, base + (k + 0.5) * h + r.gauss() * 0.003, a[1] + tz * m + tx * q + r.gauss() * 0.006 * l, (u1 - u0) * 0.985, h * 0.955, rows[j] * r.range(0.95, 1.0), yaw + r.gauss() * 0.013 * l, r.gauss() * 0.014 * l, r.gauss() * 0.014 * l, tone(r, m, k * h));
      }
    }
  }
  { // storerooms: three small rooms in a row, burnt black toward the floor
    const [rw, rd] = SR.room, W = SR.wall, r = rng(720), y = SR.floor - 0.05, gap = rd + W, half = 1.5 * gap, u0 = -rw / 2 - W / 2 - 0.45, u1 = rw / 2 + W / 2 - 0.45, core = lin('#5d4a3c');
    const tone = (r, m, h) => jitter(r, blend(blend(r.pick(MUD), r.pick(REDS), 0.45), SOOT, clamp(1.12 - h * 0.42 + (noise(m * 1.7, h * 2 + 3) - 0.5) * 0.7, 0.3, 0.97)), 0.15, 0.04);
    const lay = (a, b, top, seed) => { const A = L.store(...a), B = L.store(...b); brickWall(A, B, [W / 2, W / 2], top, y, tone, seed); mudWall(A, B, W * 0.86, (u) => top(u) - 0.17, () => y, core, { lean: 0, rough: 0.012 }); };
    const n = (s, h, amp) => (u) => h + (noise(u * 0.9 + s, s) - 0.5) * amp + (noise(u * 2.8 + s, 4) - 0.5) * amp * 0.5;
    lay([u0, -half - W / 2], [u0, half + W / 2], n(3, 1.35, 0.5), 721); // back wall, against the hill
    [1.0, 0.95, 0.8, 0.9].forEach((h, i) => { const f = n(10 + i, h, 0.35), v = -half + i * gap; lay([u0 + W / 2, v], [u1 + W / 2, v], (u) => f(u) * mix(1.1, 0.3, smooth(0.8, rw + W * 0.6, u)), 730 + i); }); // cross walls
    for (const [a, b, s] of [[-half + W / 2, -half + 1.2, 1], [-half + 2.2, -0.9, 2], [1.0, half - 2.4, 3], [half - 1.3, half - W / 2, 4]]) lay([u1, a], [u1, b], n(20 + s, 0.26, 0.2), 740 + s); // threshold walls, worn down, with doorways
    for (let i = 0; i < 130; i++) { // burnt lumps and a few fallen bricks along the walls
      const u = r() < 0.6 ? u0 + W / 2 + Math.abs(r.gauss()) * 0.35 : r.range(u0 + 0.5, u1 - 0.4), v = r() < 0.5 ? (r() < 0.5 ? -1 : 1) * (rd / 2 - 0.1 - Math.abs(r.gauss()) * 0.2) : r.range(-1.2, 1.2), p = L.store(u, v), k = r() < 0.2 ? 1 : r.range(0.2, 0.55); if (Math.hypot(p[0] - spots.grain.x, p[1] - spots.grain.z) < 0.6) continue;
      brick(p[0], H(p[0], p[1]) + BR.height * k * 0.25, p[1], BR.length * k * r.range(0.6, 1), BR.height * k ** 0.5, BR.width * k, r() * TAU, r.gauss() * 0.25, r.gauss() * 0.25, jitter(r, blend(r.pick(REDS), SOOT, r.range(0.6, 0.97)), 0.15, 0.04));
    }
  }
  { // the built tomb: one brick thick, the side toward the visitor taken down to a single course
    const a = TB.inside[0] / 2 + TB.wall / 2, b = TB.inside[1] / 2 + TB.wall / 2, W = TB.wall, y = L.S0 + 0.28, clay = lin('#a9764f'), tone = (r) => jitter(r, blend(r.pick(MUD), clay, 0.4), 0.13, 0.04), at = (u, v) => [TB.x + u, TB.z + v];
    brickWall(at(-a, -b - W / 2), at(-a, b + W / 2), [W], (u) => 0.5 - 0.12 * smooth(1.1, 1.7, u), y, tone, 751, 0.32, 0.125);
    brickWall(at(-a + W / 2, -b), at(a + W / 2, -b), [W], (u) => 0.5 - 0.3 * smooth(0.7, 1.4, u), y, tone, 752, 0.32, 0.125);
    brickWall(at(-a + W / 2, b), at(a + W / 2, b), [W], (u) => 0.375 - 0.2 * smooth(0.8, 1.4, u), y, tone, 753, 0.32, 0.125);
    brickWall(at(a, -b + W / 2), at(a, b - W / 2), [W], () => 0.125, y, tone, 754, 0.32, 0.125);
    const r = rng(760), low = (u, v, k, yaw, len = 0.32) => { const p = at(u, v); brick(p[0], y + (k + 0.5) * 0.098 + 0.02, p[1], len, 0.094, W, yaw, r.gauss() * 0.015, r.gauss() * 0.015, tone(r)); }; // the low ledge that carries the flat stone
    low(0.13, -0.17, 0, 1.52); low(0.12, 0.16, 0, 1.63); low(-0.10, -0.16, 0, 1.60); low(-0.09, 0.17, 0, 1.50); low(0.10, 0, 1, 1.50, 0.33); low(-0.11, 0.01, 1, 1.62, 0.31); low(-0.33, 0.12, 0, 1.2, 0.2);
  }
  { // worn mudbrick walls standing in the open squares on the mound: [from x, z, to x, z, thickness, height, seed, colour, unevenness]. [C] except where noted
    const T = lin('#b8946c'), T2 = lin('#ae7d57'), n = (s, h, amp) => (u) => h + (noise(u * 0.5 + s, s) - 0.5) * amp + (noise(u * 1.9 + s, 2) - 0.5) * amp * 0.5;
    for (const [x0, z0, x1, z1, w, h, s, c, a = 0.6] of [
      [-41, 61.5, -28, 65.5, 1.5, 1.5, 1, T, 0.5], [-39.5, 69, -27, 71.5, 1.3, 1.1, 2, T2], [-34, 63.5, -35.5, 70, 0.9, 1.3, 3, T], [-6.5, 69.5, -7.5, 79.5, 1.2, 1.2, 4, T, 0.3], [-14, 70, -7, 71.2, 0.8, 0.8, 5, T], [-14, 77, -7, 78.4, 0.8, 0.9, 6, T],
      [2.5, -34.6, 16, -33.8, 0.7, 0.75, 7, T, 0.3], [2.5, -38.6, 16, -37.8, 0.7, 0.7, 8, T, 0.3], [7, -39, 6.8, -34, 0.6, 0.6, 9, T, 0.3], [12, -39, 11.8, -34, 0.6, 0.6, 10, T, 0.3],
      [-32, -60, -22, -62, 2.2, 1.7, 11, T2], [-31, -65.5, -23, -67, 1.2, 1.2, 12, T2], [20, -58, 28.5, -60.8, 1.0, 1.1, 13, T], [30, -34, 39, -32.6, 0.9, 1.0, 14, T],
      [13, -7.4, 18.6, -6.7, 0.9, 0.7, 15, T], [18.6, -6.7, 17.6, 0, 0.9, 0.6, 16, T], [16.6, 21, 23.6, 21.9, 0.9, 0.6, 17, T], [22.8, 21.9, 22.2, 26, 0.8, 0.5, 18, T],
      [-41, 98, -35, 101.5, 1.4, 1.8, 19, T2], [-60, -5.4, -52, -4.4, 1.4, 2.2, 20, T2], [-49, 1.4, -42, 1.9, 1.2, 1.6, 21, T],
      // [S] the Middle Bronze tower and houses in front of the stone wall at the south end; [P] their form
      [-13, 158.5, -13.6, 167.5, 2.0, 1.7, 30, T2, 0.7], [-13.6, 167.0, -5, 168.2, 1.7, 0.9, 31, lin('#c9ab82'), 0.3], [-5.4, 159.3, -5.9, 168.4, 1.9, 1.9, 32, T2, 0.8], [-13.4, 158.8, -5, 159.8, 1.6, 1.8, 33, T2, 0.8], [-1, 158, 0.4, 165, 0.7, 0.6, 34, T, 0.3], [-4, 164.2, 5, 163.4, 0.7, 0.7, 35, T, 0.4], [5, 158.6, 5.6, 164, 0.6, 0.6, 36, T, 0.3],
    ]) mudWall([x0, z0], [x1, z1], w, n(s * 3.7, h, a), H, c, { lean: 0.07, rough: 0.13 });
    const g = walls.geometry(); g.computeVertexNormals(); const m = new THREE.Mesh(g, M.wall); m.name = 'mudwalls'; m.castShadow = m.receiveShadow = true; group.add(m);
    [['bricks a', 6, 2, 4, 8, 16, 0.085], ['bricks b', 6, 2, 4, 9, 13, 0.10], ['bricks mid', 4, 2, 2, 10, 14, 0.08], ['bricks far', 2, 1, 2, 12, 9, 0.05]].forEach(([name, ...k], i) => { if (bricks[i].count) group.add(bricks[i].mesh(name, lump(...k), M.brick, true)); });
  }

  await breathe();
  // ---- modern things: posts and ropes, signs, shelter, spring house, cable car ----
  const box = new Boxes(), lines = [], rust = lin('#7c4a2c'), steel = lin('#8f9496'), dim = lin('#4d4a45');
  const rope = (a, b) => { let p = a; for (let i = 1; i <= 6; i++) { const t = i / 6, q = [mix(a[0], b[0], t), mix(a[1], b[1], t) - 0.48 * t * (1 - t), mix(a[2], b[2], t)]; lines.push(...p, ...q); p = q; } };
  const fence = (pts) => { const p = makePath(pts), n = Math.round(p.length / 3.2); let last = null; for (let i = 0; i <= n; i++) { const a = p.at(i / n * p.length), y = H(a.x, a.z); box.box(a.x, y + 0.42, a.z, 0.045, 0.95, 0.045, dim); const e = [a.x, y + 0.84, a.z]; if (last) rope(last, e); last = e; } };
  const sign = (x, z, tx, tz, w = 1.25, h = 0.95) => { // rusted frame with a panel; blocks of tone instead of text
    const y = H(x, z), yaw = Math.atan2(tx - x, tz - z), c = Math.cos(yaw), s = Math.sin(yaw), at = (u, v, d, W, HH, DD, col) => box.box(x + u * c + d * s, y + v, z - u * s + d * c, W, HH, DD, col, yaw), paper = lin('#c9bd9d');
    at(-w / 2 - 0.05, 1.0, 0, 0.07, 2.2, 0.07, rust); at(w / 2 + 0.05, 1.0, 0, 0.07, 2.2, 0.07, rust); at(0, 1.5, 0, w, h, 0.05, lin('#8d5a30')); at(0, 2.13, 0.02, w + 0.4, 0.05, 0.42, lin('#6d4128'));
    at(-w * 0.25, 1.5, 0.032, w * 0.43, h * 0.82, 0.012, paper); at(w * 0.25, 1.5, 0.032, w * 0.43, h * 0.82, 0.012, paper); at(-w * 0.25, 1.62, 0.042, w * 0.33, h * 0.3, 0.008, lin('#a9764b')); at(w * 0.29, 1.35, 0.042, w * 0.26, h * 0.34, 0.008, lin('#8c7f64')); at(-w * 0.25, 1.3, 0.042, w * 0.33, h * 0.2, 0.008, lin('#b3a88b'));
  };
  {
    const w = (u, d) => { const p = L.wall.at(clamp(u, 0, L.wall.length)); return [p.x + p.nx * d, p.z + p.nz * d]; };
    fence([-18, -9, 0, 9, 16].map((k) => w(L.uB + k, 11.4))); fence([w(4, -5), w(18, -5.5), w(30, -5)]);
    fence([[-50, -9.5], [-40, -11.5], [-28, -13], [-16, -10], [-13.6, -2], [-16, 8], [-28, 9.5], [-38, 7.5], [-52, 6.5]]); fence([[34, 4], [38, 9], [38, 15]]); fence([L.store(-4.9, -7.5), L.store(-5.1, 0), L.store(-4.9, 7.5)]);
    const s1 = w(L.uB + 7.5, 10.2), s2 = L.store(3.6, 7.6); sign(...s1, ...L.stand1); sign(...s2, spots.grain.sx, spots.grain.sz); sign(35.6, 16.4, 32, 11); sign(-12.6, 6, 0, 4); sign(3.4, 8, 0, 2); sign(21, -28, 0, -30); sign(-24, -101, -20, -92); sign(66, 152, 72, 168); sign(-1.5, 95.5, 4, 88);
    const p = makePath(D.path); for (let i = 0; i < 26; i++) { const a = p.at(38 + i * 1.15); box.box(a.x, H(a.x, a.z) - 0.02, a.z, 2.5, 0.16, 0.16, lin('#7d6246'), Math.atan2(a.nx, a.nz) + Math.PI / 2); } // steps on the slope
  }
  { // shelter over the dig on top: steel posts and a folded metal roof
    const S = D.shelter, top = H(S.x, S.z + 6) + S.h, x0 = S.x - S.w / 2, n = 5, w = S.w / n, tin = lin('#6f665c');
    for (let i = 0; i <= n; i++) for (const e of [-1, 1]) { const x = x0 + i * w, z = S.z + e * S.d / 2, y = H(x, z); box.box(x, (y + top) / 2, z, 0.12, top - y, 0.12, rust); }
    for (let i = 0; i < n; i++) for (const e of [-1, 1]) box.box(x0 + (i + 0.5 + e * 0.25) * w, top + 0.38, S.z, w / 2 * 1.07, 0.05, S.d + 1.2, tin, 0, 0, -e * 0.42);
    for (const e of [-1, 1]) box.box(S.x, top - 0.02, S.z + e * S.d / 2, S.w, 0.14, 0.1, rust);
  }
  { // spring house with a red roof, east of the road
    const S = D.springHouse, y = ground(S.x, S.z), W = lin('#d8c7a6'), tile = lin('#a8543a'); box.box(S.x, y + S.h / 2 - 0.6, S.z, S.w, S.h + 1.2, S.d, W);
    for (const e of [-1, 1]) box.box(S.x + e * S.w * 0.27, y + S.h + 0.85, S.z, S.w * 0.62, 0.16, S.d + 1.2, tile, 0, 0, -e * 0.38);
    for (let i = 0; i < 6; i++) box.box(S.x - S.w / 2 - 0.02, y + 1.6, S.z - S.d / 2 + 2 + i * (S.d - 4) / 5, 0.1, 2.0, 1.5, lin('#5b4a3a'));
    box.box(S.x, y + 1.0, S.z + 24, 5, 3, 5, W); box.box(72, H(72, 176) + 1.2, 176, 4, 3, 3, lin('#cbb994')); // booth, entrance hut
    for (let z = -150; z < 144; z += 6) { const i = L.road.reduce((b, q) => (Math.abs(q[1] - z) < Math.abs(b[1] - z) && q[0] > 60 ? q : b)), x = i[0] - 6.5; box.box(x, H(x, z) + 0.25, z, 0.4, 1.0, 6.3, jitter(rng(z + 400), lin('#b9a27c'), 0.1)); } // low wall between road and mound
  }
  const cable = {};
  { // cable car: lattice pylons, two ropes, small groups of red cabins
    const C = D.cable, a = C.from, b = C.via, c = C.to, l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), LL = l1 + l2, plan = (t) => { const d = t * LL; return d < l1 ? [mix(a[0], b[0], d / l1), mix(a[1], b[1], d / l1)] : [mix(b[0], c[0], (d - l1) / l2), mix(b[1], c[1], (d - l1) / l2)]; };
    const posts = [[0, 7], ...C.pylons.map((t) => [t, C.height]), [1, 6]].map(([t, h], i) => { const tt = i === 1 ? l1 / LL : t, p = plan(tt); return { t: tt, x: p[0], z: p[1], y: ground(p[0], p[1]) + h, h }; });
    const dir = Math.atan2(c[0] - b[0], c[1] - b[1]), nx = Math.cos(dir), nz = -Math.sin(dir);
    posts.forEach((p, i) => {
      if (i === 0 || i === posts.length - 1) { box.box(p.x, p.y - p.h / 2 + 1, p.z, 13, p.h + 3, 11, lin('#c9c3b4'), dir); box.box(p.x, p.y + 2.8, p.z, 15, 0.5, 13, lin('#8a4a3a'), dir); return; }
      const g = p.y - p.h, w = (y) => mix(1.9, 0.55, y / p.h), corner = (k, y) => { const u = (k === 0 || k === 3 ? -1 : 1) * w(y), v = (k < 2 ? -1 : 1) * w(y); return [p.x + nx * u + Math.sin(dir) * v, g + y, p.z + nz * u + Math.cos(dir) * v]; };
      const lv = [-1, 3.6, 7.8, 11.6, 15, 18, 20.8, 23.4]; for (let k = 0; k < 4; k++) for (let j = 1; j < lv.length; j++) { const m = (k + 1) % 4; box.beam(corner(k, lv[j - 1]), corner(k, lv[j]), 0.2, steel); box.beam(corner(k, lv[j - 1]), corner(m, lv[j]), 0.09, steel); box.beam(corner(m, lv[j - 1]), corner(k, lv[j]), 0.09, steel); box.beam(corner(k, lv[j]), corner(m, lv[j]), 0.09, steel); }
      box.box(p.x, p.y - 0.2, p.z, 7.4, 0.35, 0.7, steel, dir); for (const e of [-1, 1]) box.box(p.x + nx * 3 * e, p.y + 0.1, p.z + nz * 3 * e, 0.5, 0.3, 3.4, dim, dir);
    });
    cable.length = LL; cable.at = (t, e) => { let i = 1; while (i < posts.length - 1 && t > posts[i].t) i++; const p = posts[i - 1], q = posts[i], f = clamp((t - p.t) / (q.t - p.t)), span = Math.hypot(q.x - p.x, q.z - p.z); return [mix(p.x, q.x, f) + nx * 3 * e, mix(p.y, q.y, f) + 0.25 - span * 0.14 * f * (1 - f), mix(p.z, q.z, f) + nz * 3 * e]; };
    for (const e of [-1, 1]) { let p = cable.at(0, e); for (let i = 1; i <= 140; i++) { const q = cable.at(i / 140, e); lines.push(...p, ...q); p = q; } }
    const m = new THREE.Mesh(box.geometry(), M.plain); m.name = 'modern'; m.castShadow = m.receiveShadow = true; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)); const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#4a4640' })); l.name = 'ropes'; group.add(m, l);
  }
  const cabins = new Instances(), groups = 4; for (let i = 0; i < groups * 6; i++) cabins.add(0, 0, 0, 1, 1, 1, 0, 0, 0, [1, 1, 1]);
  const cabinMesh = (() => { const b = new Boxes(), c = lin('#b3231f'), k = lin('#23282c'); b.box(0, -3.6, 0, 1.7, 0.75, 1.7, c); b.box(0, -2.9, 0, 1.62, 0.8, 1.62, k); b.box(0, -2.4, 0, 1.75, 0.22, 1.75, c); b.box(0, -1.2, 0, 0.09, 2.4, 0.09, dim); return cabins.mesh('cabins', b.geometry(), M.plain, false); })(); cabinMesh.frustumCulled = false; group.add(cabinMesh);

  await breathe();
  // ---- roads ----
  {
    const b = new Builder(), tar = lin('#77716a'), kerb = lin('#bdb3a0'), y0 = (x, z) => { const d = Math.hypot(x, z); return d < R + 6 ? H(x, z) + 0.09 + 0.24 * smooth(R - 8, R + 2, d) : ground(x, z) + 0.33; };
    for (const [line, w] of [[D.road.line, D.road.width], [D.roadSouth, 6.5]]) {
      const p = makePath(line), n = Math.ceil(p.length / 4), cols = [-1.18, -1.02, -1, -0.5, 0, 0.5, 1, 1.02, 1.18]; let last = null; // the normal points right of the direction of travel, so rows run from left to right
      for (let i = 0; i <= n; i++) { const a = { ...p.at(i / n * p.length) }, row = cols.map((c) => { const x = a.x + a.nx * c * w / 2, z = a.z + a.nz * c * w / 2, k = Math.abs(c) > 1.01; return b.vert([x, y0(x, z) + (k ? 0.10 : 0), z], [0, 1, 0], 0, 0, k ? kerb : worn(tar, i * 0.3, c * 2)); }); if (last) for (let j = 1; j < row.length; j++) b.idx.push(last[j - 1], last[j], row[j - 1], row[j - 1], last[j], row[j]); last = row; }
    }
    const m = new THREE.Mesh(b.geometry(), M.road); m.receiveShadow = true; m.name = 'roads'; group.add(m);
  }

  await breathe();
  // ---- houses, palms, trees ----
  const onRoad = (x, z, m) => segDist(x, z, L.road) < m || segDist(x, z, L.road2) < m, slope = (x, z) => Math.hypot(ground(x + 12, z) - ground(x - 12, z), ground(x, z + 12) - ground(x, z - 12)) / 24;
  const homes = [], at = (x, z) => (Math.hypot(x, z) < R + 4 ? H(x, z) : ground(x, z));
  {
    const r = rng(900), h = new Instances(), W = ['#e4dccb', '#d9cdb6', '#cfc0a5', '#eae6da', '#d5c3a1', '#c7bdaa', '#e0cfa9'].map(lin);
    const add = (x, z, w, t, d, yaw) => { homes.push([x, z, Math.max(w, d) * 0.7]); const y = Math.min(ground(x - w / 3, z), ground(x + w / 3, z), ground(x, z - d / 3), ground(x, z + d / 3)) - 0.4, c = jitter(r, r.pick(W), 0.08, 0.02); h.add(x, y, z, w, t + 0.4, d, yaw, 0, 0, c); if (r() < 0.8) h.add(x + r.range(-w, w) * 0.25, y + t + 0.4, z + r.range(-d, d) * 0.25, w * 0.3, 2.4, d * 0.3, yaw, 0, 0, c); };
    for (const b of [[-70, 262, 46, 13, 18, 0.1], [142, 214, 22, 8, 14, 0.4], [128, -60, 16, 7, 12, 0.1], [118, -118, 14, 4, 11, 0]]) add(...b);
    for (let i = 0; i < 12000 && homes.length < D.counts.houses; i++) {
      const a = r() * TAU, d = mix(225, 1500, Math.pow(r(), 1.25)), x = Math.cos(a) * d, z = Math.sin(a) * d; let p = 0.12 + smooth(0.38, 0.62, fbm(x * 0.006 + 14, z * 0.006 + 13)); if (x < -100 && z > -170 && z < 230 && d < 330) p = 0; if (x > 100 && z > -40 && z < 200) p *= 0.25;
      if (r() > p || slope(x, z) > 0.28 || x < -950 || onRoad(x, z, 16) || homes.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + 11)) continue; add(x, z, r.range(10, 20), r.pick([3.4, 6.5, 6.5, 9.6, 9.6, 12.7]), r.range(9, 15), r() < 0.7 ? 0.2 + (r() < 0.5 ? Math.PI / 2 : 0) : r() * 3);
    }
    group.add(h.mesh('houses', new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), M.house, false));
  }
  {
    const r = rng(950), near = new Instances(), far = new Instances(), tn = new Instances(), tf = new Instances(), sh = new Instances(), taken = [], N = D.counts, via = D.cable.via, SH = D.springHouse;
    const shadow = (x, z, s) => { const e = 3, gx = (ground(x + e, z) - ground(x - e, z)) / (2 * e), gz = (ground(x, z + e) - ground(x, z - e)) / (2 * e); sh.add(x - s * 0.8, at(x, z) + 0.35 - gx * s * 0.8, z, s * 2.4, 1, s * 1.7, 0, -Math.atan(gz), Math.atan(gx), [1, 1, 1]); };
    const free = (x, z, gap) => L.onTell(x, z) > 1.05 && !taken.some((t) => Math.abs(t[0] - x) < gap && Math.abs(t[1] - z) < gap) && !onRoad(x, z, 5.6) && !(z > 120 && z < 186 && x > -56 && x < 60 && L.byWall(x, z)[1] < 14) && Math.abs(x - SH.x) + Math.abs(z - SH.z) * 0.5 > 12 && !homes.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + 1.5) && Math.hypot(x - via[0], z - via[1]) > 7;
    const palm = (x, z, s) => { taken.push([x, z]); const d = Math.hypot(x, z); (d < 232 ? near : far).add(x, at(x, z) - 0.05, z, s, s * r.range(0.9, 1.12), s, r() * TAU, r.range(-0.05, 0.05), r.range(-0.05, 0.05), jitter(r, [1, 1, 1], 0.14, 0.05)); if (d > R + 6) shadow(x, z, 2.6 * s); };
    const tree = (x, z, s) => { taken.push([x, z]); const d = Math.hypot(x, z); (d < 240 ? tn : tf).add(x, at(x, z), z, s, s * r.range(0.85, 1.15), s, r() * TAU, 0, 0, jitter(r, [1, 1, 1], 0.2, 0.06)); if (d > R + 6) shadow(x, z, 3.3 * s); };
    for (let i = 0; i < 34; i++) { const z = 168 - i * 9.6 + r.range(-1, 1), x = -106 - 8 * Math.sin(z / 120) + r.range(-1.2, 1.2); if (free(x, z, 3)) palm(x, z, r.range(0.35, 0.62)); } // young palms along the west foot
    for (let i = 0; i < 900 && near.count < 64; i++) { const x = r.range(-85, 62), z = r.range(176, 214); if (free(x, z, 4.2) && r() < 0.8) palm(x, z, r.range(0.55, 1.0)); } // garden at the south end
    for (let i = 0; i < 900 && near.count < N.nearPalms; i++) { const x = r.range(88, 150), z = r.range(-120, 150); if (free(x, z, 5)) palm(x, z, r.range(0.7, 1.15)); }
    for (const [x, z, s] of [[93, -14, 1.5], [96, 34, 1.6], [92, 60, 1.3], [112, 30, 1.4], [108, -24, 1.3], [94, 96, 1.2], [70, 128, 0.8], [104, 140, 1.3], [-88, 196, 1.2], [-104, 188, 1.0], [76, -128, 1.1], [95, -150, 1.2], [-70, 205, 1.1], [66, 196, 1.2]]) if (!onRoad(x, z, 4)) tree(x, z, s);
    for (let i = 0; i < 900 && tn.count < 46; i++) { const x = r.range(92, 190), z = r.range(-150, 170); if (Math.hypot(x, z) < 255 && free(x, z, 6)) tree(x, z, r.range(0.7, 1.3)); }
    const grove = (x, z) => smooth(0.40, 0.58, fbm(x * 0.009 + 71, z * 0.009 + 22)) * (x > 60 || z > 170 ? 1 : x > -520 ? 0.45 : 0.06) * smooth(0.3, 0.16, slope(x, z));
    for (let i = 0; i < 26000 && (far.count < N.farPalms || tf.count < N.farTrees); i++) { const a = r() * TAU, d = mix(R + 10, 1400, Math.pow(r(), 1.1)), x = Math.cos(a) * d, z = Math.sin(a) * d; if (x < -110 && d < 330 && z > -160 && z < 200) continue; const isPalm = r() < 0.5; if ((isPalm ? far.count >= N.farPalms : tf.count >= N.farTrees) || r() > grove(x, z) + 0.03 || !free(x, z, 5)) continue; if (isPalm) palm(x, z, r.range(0.6, 1.15)); else tree(x, z, r.range(0.6, 1.4)); }
    const G = [lin('#2c3d1e'), lin('#4c6430'), lin('#7f9048')], blobs = [[0, 3.6, 0, 2.3], [1.7, 3.0, 0.6, 1.7], [-1.6, 3.2, -0.5, 1.8], [0.3, 3.0, -1.7, 1.6], [-0.4, 2.9, 1.7, 1.6], [0.5, 5.0, 0.3, 1.5]];
    group.add(near.mesh('palms', palmGeometry(28, 14, 6, 8, 3), M.leaf, true), far.mesh('palms far', palmGeometry(11, 5, 4, 3, 4), M.leaf, false), tn.mesh('trees', bushGeometry(blobs, 88, 0.42, 6, G, 3), M.leaf, true), tf.mesh('trees far', bushGeometry(blobs.slice(0, 3), 14, 0.8, 7, G, 3), M.leaf, false));
    const n = 64, px = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) px[(y * n + x) * 4 + 3] = 255 * smooth(1, 0.35, Math.hypot(x - 31.5, y - 31.5) / 31.5);
    const t = new THREE.DataTexture(px, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; const m = sh.mesh('tree shade', new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#141008', map: t, transparent: true, opacity: 0.38, depthWrite: false }), false, false); m.instanceColor = null; m.renderOrder = 1; group.add(m); // soft shade, for trees outside the sun's shadow map
  }
  { // irrigated plots of the oasis: a tint laid just over the host's terrain
    const b = new Builder(4), s = 12, G = [lin('#5d7038'), lin('#74803f'), lin('#4c6233')], id = new Map();
    const f = (x, z) => { const u = x * 0.92 + z * 0.39, v = z * 0.92 - x * 0.39, d = Math.hypot(x, z), k = noise(Math.floor(u / 70) * 7.3 + 1100.5, Math.floor(v / 46) * 5.7 + 1100.5); return smooth(0.42, 0.52, k) * smooth(0.36, 0.52, fbm(x * 0.004 + 31, z * 0.004 + 52)) * smooth(R + 22, R + 60, d) * smooth(1200, 800, d) * smooth(0.12, 0.07, slope(x, z)) * smooth(6, 20, Math.min(segDist(x, z, L.road), segDist(x, z, L.road2))) * (homes.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + 7) ? 0.15 : 1); };
    const A = new Map(), alpha = (i, j) => { const k = i * 1000 + j; if (!A.has(k)) A.set(k, f(40 + i * s, -800 + j * s)); return A.get(k); };
    const vert = (i, j) => { const k = i * 1000 + j; if (!id.has(k)) { const x = 40 + i * s, z = -800 + j * s, t = 5; id.set(k, b.vert([x, Math.max(ground(x, z), ground(x - t, z), ground(x + t, z), ground(x, z - t), ground(x, z + t)) + 0.35, z], [0, 1, 0], 0, 0, [...G[Math.floor(i / 6 + j / 5) % 3], 0.75 * alpha(i, j)])); } return id.get(k); };
    for (let i = 0; i < 84; i++) for (let j = 0; j < 140; j++) { const x = 46 + i * s, z = -794 + j * s; if (Math.hypot(x, z) < R + 26 || Math.max(alpha(i, j), alpha(i + 1, j), alpha(i, j + 1), alpha(i + 1, j + 1)) < 0.05) continue; b.idx.push(vert(i, j), vert(i, j + 1), vert(i + 1, j), vert(i + 1, j), vert(i, j + 1), vert(i + 1, j + 1)); }
    const m = new THREE.Mesh(b.geometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, transparent: true, depthWrite: false })); m.name = 'plots'; group.add(m);
  }
  { // dry grass and grey-green scrub
    const r = rng(980), tuft = [new Instances(), new Instances()], scrub = new Instances();
    const clear = (x, z) => segDist(x, z, L.path) > 1.7 && !onRoad(x, z, 5) && !inTomb(x, z, 0.5) && Math.hypot(x - NT.x, z - NT.z) > 5 && !hotspots.some((h) => Math.hypot(h.position.x - x, h.position.z - z) < 1.2) && !keys.some((s) => Math.hypot(s.sx - x, s.sz - z) < 1) && !(z > 120 && Math.abs(L.byWall(x, z)[1]) < 0.4) && !(x > 38 && x < 45 && z > 25 && z < 37);
    for (let i = 0; i < 30000 && tuft[0].count + tuft[1].count < D.counts.tufts; i++) { const near = r() < 0.22, s = r.pick(keys), a = r() * TAU, d = Math.sqrt(r()) * (R + 14), x = near ? s.sx + r.gauss() * 11 : Math.cos(a) * d, z = near ? s.sz + r.gauss() * 11 : Math.sin(a) * d; if (r() > smooth(0.46, 0.64, fbm(x * 0.12 + 44, z * 0.12)) + 0.10 || !clear(x, z)) continue; const k = r.range(0.14, 0.42); tuft[r() < 0.7 ? 0 : 1].add(x, at(x, z) - 0.01, z, k * r.range(0.9, 1.5), k, k * r.range(0.9, 1.5), r() * TAU, 0, 0, jitter(r, [0.95, 0.9, 0.78], 0.14, 0.05)); }
    for (let i = 0; i < 9000 && scrub.count < D.counts.scrub; i++) { const a = r() * TAU, d = Math.sqrt(r()) * (R + 40), x = Math.cos(a) * d, z = Math.sin(a) * d; if (r() > smooth(0.5, 0.66, fbm(x * 0.07 + 13, z * 0.07 + 4)) * (L.onTell(x, z) < 1 ? 0.35 : 1) + 0.03 || !clear(x, z)) continue; const k = r.range(0.35, 0.95); scrub.add(x, at(x, z), z, k, k * r.range(0.6, 0.9), k, r() * TAU, 0, 0, jitter(r, [1, 1, 1], 0.18, 0.06)); }
    group.add(tuft[0].mesh('grass a', tuftGeometry(2, 3, 3), M.grass, false), tuft[1].mesh('grass b', tuftGeometry(0, 3, 4), M.grass, false), scrub.mesh('scrub', bushGeometry([[0, 0.3, 0, 0.5], [0.35, 0.22, 0.2, 0.36], [-0.3, 0.2, -0.2, 0.36]], 34, 0.13, 8, [lin('#4b4a2c'), lin('#7c7a48'), lin('#a49d66')], 0), M.leaf, true));
  }
  for (const [n, B] of Object.entries({ south, tower, loose })) { const m = B.mesh(M.stone); m.name = n; group.add(m); }

  const update = (t) => { // cabins glide up one rope and down the other
    for (let i = 0; i < groups * 6; i++) { const e = i % 2 ? 1 : -1, g = Math.floor(i / 6), j = Math.floor((i % 6) / 2), f = ((g + 0.35) / groups + (t * 3 + j * 4.5) / cable.length) % 1, p = cable.at(e > 0 ? f : 1 - f, e); _m.makeRotationY(1.75).setPosition(p[0], p[1], p[2]); cabinMesh.setMatrixAt(i, _m); }
    cabinMesh.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { group, update, clearRadius: R, stands, hotspots };
}

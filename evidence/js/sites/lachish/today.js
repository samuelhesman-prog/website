// Tel Lachish as a visitor finds it today, in spring: a grassy mound with the partly rebuilt outer gate,
// the high stone podium of the Judean palace-fort, and the stony remains of the Assyrian siege ramp at the southwest corner.
//
//   const { group, update, clearRadius, stands, hotspots, stats } = build({ ground });
//
// Metres; +x east, +y up, +z SOUTH; origin 34.8487 E, 31.5650 N on the summit. ground(x, z) is the height of the host's terrain.
// The host's elevation data are coarse (tens of metres) and round the mound off, so inside clearRadius this module draws its own
// ground: the published outline of the summit, sides of a natural steepness, and the low saddle at the foot of the siege ramp.
// Where the finds are laid out is DIDACTIC. The arrowheads, chain and sling stones were found in the excavations at this corner,
// but the slabs and the spot by the wall used here are not their recorded findspots.
import * as THREE from 'three';

// The published plan (Ussishkin 2015, fig. 5) read off in its own pixels, north up, and laid over the terrain exactly as in then.js
// (its ANCHORS.planToWorld), so that both periods stand in the same place. Good to about 10 m.
const pl = (a, b) => [(a - 298) / 2.435 - 97, 66 + (b - 725) / 2.425];

const CREST = [[292, 700, -0.6], [289, 640, -1], [283, 600, -1.3], [276, 540, -1.6], [262, 470, -2.1], [238, 370, -3.1], [228, 262, -4.6], [245, 228, -4.9], [285, 212, -5.1], [330, 205, -5.1], [440, 170, -5.4], [540, 127, -5.6], [640, 102, -5.9], [745, 98, -6.1], [795, 118, -6.1], [848, 176, -5.9], [874, 240, -5.6], [873, 330, -5.1], [885, 430, -4.6], [872, 520, -4.1], [850, 620, -3.1], [825, 695, -2.1], [740, 762, -1.1], [640, 822, -0.4], [540, 882, 0.6], [450, 925, 1.8], [385, 935, 2.4], [350, 905, 2.4], [330, 860, 1.9], [310, 790, 0.2], [303, 765, -0.6]].map(([a, b, y]) => [...pl(a, b), y]);

// ---------------------------------------------------------------------------------------------
// Every measurement that may need correcting.
// [S] sourced: U = Ussishkin 2015 (plan fig. 5 and text), G = Garfinkel et al. 2021 (contours, drone photo, text)
// [P] judged from photographs of the site   [C] conjectural
// ---------------------------------------------------------------------------------------------
export const DIMENSIONS = {
  clearRadius: 345,
  apron: 230,                       // ragged spring grass laid over the host's terrain beyond clearRadius
  // [S: U] edge of the summit, traced from the plan as in then.js; third number = level of the edge today, [P], 1-2 m below the ancient one
  crest: CREST,
  slope: 0.6,                       // [P] steepness of the sides, rise over run
  corner: pl(365, 920),             // [S: U] southwest corner of the main city wall
  ramp: {                           // the remains as they lie today, not the ramp as built
    foot: [-99.5, 189],             // [S: U] plan, about 52 m from the wall along the axis used in then.js
    topY: -0.5, footY: -12.4,       // [C] fitted to the terrain, whose coarse data show the saddle higher than it is ([S: G] the real drop is about 20 m)
    topWidth: 25, footWidth: 58,    // [S: G quoting Ussishkin 2004] 25 m at the top, 50-75 m at the base
    stone: 0.13,                    // [S: G] average stone 6.4 kg, a lump roughly 20-25 cm across (value = mean radius)
  },
  palace: {                         // main block of the palace-fort podium
    nw: pl(432, 385), ne: pl(508, 405), se: pl(455, 580), sw: pl(380, 560), // [S: U]
    topY: 2.0, stone: 0.62,         // [P]
  },
  court: [pl(450, 308), pl(690, 372), pl(605, 675), pl(437, 630)], // [S: U] courtyard and annexes; [P] walls today a few courses high
  shaft: [...pl(769, 650), 11, 4.5],                 // [S: U] the Great Shaft: position, half width; [C] depth of the grassed hollow
  gate: { y: -3.6, wall: 0.68 },    // [C] level of the outer gate court; [P] stones
  road: { foot: pl(250, 970), top: pl(228, 790), footY: -11.4 }, // [S: U] roadway up to the gate; [C] levels
};
const D = DIMENSIONS;


// Small helpers, stones, cells and textures: the same techniques as ../tel-dan/gate.js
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
  lime: ['#cdbd9e', '#c1ae8c', '#d8cab0', '#b39f80', '#c9b793', '#bba786'].map(lin),   // pale, dry
  warm: ['#c0a072', '#b3925f', '#c9ad81', '#a98a60', '#bd9d6c', '#cbb48f'].map(lin),   // the palace podium
  grey: ['#b5ad9b', '#bdb5a2', '#a9a190', '#c4bba6'].map(lin),
  soilDark: lin('#6e5a40'), soil: lin('#a98f69'), gravel: lin('#c9b594'), chalk: lin('#cdbf9f'),
  grass: lin('#6b8a2f'), grassDeep: lin('#4c6d25'), grassPale: lin('#93a045'), dry: lin('#a99a5c'), far: lin('#96825f'),
  plough: lin('#8d6f4e'),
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
function field(size, octs, seed) { // repeating value noise, sum of [frequencyX, frequencyY, amplitude], about 0 +- 1
  const out = new Float32Array(size * size), r = rng(seed);
  for (const [fx, fy, amp] of octs) {
    const lat = new Float32Array(fx * fy); for (let i = 0; i < lat.length; i++) lat[i] = (r() * 2 - 1) * amp;
    const x0 = new Int32Array(size), x1 = new Int32Array(size), tx = new Float32Array(size), row = new Float32Array(fx), a = new Float32Array(size);
    for (let x = 0; x < size; x++) { const p = x * fx / size, i = Math.floor(p), t = p - i; x0[x] = i; x1[x] = (i + 1) % fx; tx[x] = t * t * (3 - 2 * t); }
    for (let y = 0; y < size; y++) {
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
function normalTexture(h, size, strength) {
  const d = new Uint8Array(size * size * 4);
  for (let y = 0, i = 0; y < size; y++) {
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
function colourTexture(size, colour) {
  const d = new Uint8Array(size * size * 4), sum = [0, 0, 0];
  for (let i = 0, k = 0; i < size * size; i++, k += 4) { colour(i); for (let c = 0; c < 3; c++) { const v = clamp(_rgb[c]); d[k + c] = v * 255; if (!(i & 15)) sum[c] += Math.pow(v, 2.2); } d[k + 3] = 255; }
  return { map: dataTexture(d, size, true), mean: sum.map((s) => s / (size * size / 16)) };
}
const tint = (mean) => new THREE.Color(1 / mean[0], 1 / mean[1], 1 / mean[2]);

function canvasTexture(cv, fill) { // transparent pixels get a leaf colour so edges do not go dark
  const n = cv.width, img = cv.getContext('2d').getImageData(0, 0, n, cv.height), d = new Uint8Array(img.data.buffer);
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; if (d[i + 3] < 40) { const f = fill(x, y); d[i] = f[0]; d[i + 1] = f[1]; d[i + 2] = f[2]; } }
  const t = new THREE.DataTexture(d, n, cv.height); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; // v = 0 is the top row
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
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
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
class Instances {
  constructor() { this.m = []; this.c = []; }
  add(x, y, z, sx, sy, yaw, tx, tz, col) { _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(tx, yaw, tz, 'YXZ')), _s.set(sx, sy, sx)); for (let i = 0; i < 16; i++) this.m.push(_m.elements[i]); this.c.push(col[0], col[1], col[2]); }
  get count() { return this.m.length / 16; }
  mesh(geometry, material, cast, receive = true) { const k = new THREE.InstancedMesh(geometry, material, this.count); k.instanceMatrix.array.set(this.m); k.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.c), 3); k.castShadow = cast; k.receiveShadow = receive; return k; }
}

// ---------------------------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------------------------
const GLSL_NOISE = `float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }\n`;
function makeMaterials(uTime) {
  const M = {}, r = rng(4242);
  { // limestone: soft mottling, shallow pits, grey lichen
    const n = 512, h = field(n, [[4, 4, 0.5], [10, 10, 0.4], [26, 26, 0.3], [70, 70, 0.22], [180, 180, 0.16]], 1), li = field(n, [[6, 6, 0.5], [17, 17, 0.4], [60, 60, 0.35], [150, 150, 0.2]], 3);
    for (let k = 0; k < 1500; k++) { const a = Math.pow(r(), 3) * 6 + 1.3, dp = r.range(0.2, 0.7); splat(n, r() * n | 0, r() * n | 0, a, a * r.range(0.5, 1), r() * 6, (i, d) => { h[i] -= (1 - d * d) * dp * 0.5; }); }
    const c = colourTexture(n, (i) => { const v = 0.70 + h[i] * 0.13, l = smooth(0.4, 0.75, li[i]) * 0.32; _rgb[0] = mix(v, 0.50, l); _rgb[1] = mix(v * 0.985, 0.50, l); _rgb[2] = mix(v * 0.95, 0.47, l); });
    M.stone = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, map: c.map, color: tint(c.mean), normalMap: normalTexture(h, n, 2.4) });
  }
  { // ground: crumbs and gravel; grass colour, blades and flowers are added in the shader where the vertex colour is green
    const n = 512, h = field(n, [[5, 5, 0.5], [15, 15, 0.35], [44, 44, 0.3], [120, 120, 0.3], [250, 250, 0.24]], 7), gr = new Float32Array(n * n), gt = new Float32Array(n * n);
    for (let i = 0; i < n * n; i++) h[i] *= 0.45;
    for (let k = 0; k < 2000; k++) { const a = Math.pow(r(), 5) * 9 + 1.3, t = r() * 2 - 1, up = 0.25 + a * 0.10; splat(n, r() * n | 0, r() * n | 0, a, a * r.range(0.55, 1), r() * 6, (i, d) => { const v = Math.sqrt(1 - d * d); if (v > gr[i] * 0.8) { gr[i] = Math.max(gr[i], v); gt[i] = t; h[i] = Math.max(h[i], v * up); } }); }
    const c = colourTexture(n, (i) => { const g = gr[i] > 0.15 ? 0.7 : 0, v = mix(0.62 + h[i] * 0.16, 0.67 + gt[i] * 0.17, g); _rgb[0] = v; _rgb[1] = v * mix(1, 1.01, g); _rgb[2] = v * mix(1, 1.05, g); });
    M.soil = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, map: c.map, color: tint(c.mean), normalMap: normalTexture(h, n, 1.15) });
    M.soil.onBeforeCompile = (sh) => {
      sh.fragmentShader = GLSL_NOISE + sh.fragmentShader;
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
        vec2 q = vMapUv, w = q * 1.7; float away = length(w) - ${D.clearRadius}.0; // uv * 1.7 = metres from the origin
        if (away > 0.0 && away / ${D.apron}.0 > 0.05 + vn(w * 0.021) * 0.4 + vn(w * 0.09) * 0.3 + vn(w * 0.37) * 0.3) discard; // ragged outer edge
        float px = max(length(dFdx(w)), length(dFdy(w)));
        float mk = smoothstep(0.35, 0.65, texture2D(map, q * 0.043).g * 1.4 - 0.38);
        vec4 near = mix(texture2D(map, q), texture2D(map, mat2(0.8, 0.6, -0.6, 0.8) * q * 0.71 + 3.7), mk);
        float gn = smoothstep(0.0, 0.05, vColor.g - vColor.r);  // how grassy
        diffuseColor *= mix(near, vec4(${c.mean.map((v) => v.toFixed(4)).join(',')}, 1.0), max(smoothstep(0.03, 0.2, px), gn * 0.8));
        float a = vn(w * 0.9) * 0.5 + vn(w * 0.23) * 0.5, b = vn(w * 0.055 + 9.0), f = (vn(w * vec2(9.0, 7.0)) * 0.55 + vn(w * 23.0) * 0.45) * (1.0 - smoothstep(0.08, 0.35, px)) + 0.5 * smoothstep(0.08, 0.35, px);
        diffuseColor.rgb *= mix(1.0, 0.62 + 0.42 * a + 0.36 * b, gn) * mix(1.0, 0.45 + 1.1 * f, gn);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(1.18, 1.04, 0.72), gn * smoothstep(0.45, 0.8, vn(w * 0.12 + 40.0)));
        float fl = smoothstep(0.52, 0.78, vn(w * 0.034 + 70.0)) * smoothstep(0.35, 0.7, vn(w * 0.4 + 7.0)) * gn;  // drifts of yellow flowers
        float dots = mix(smoothstep(0.72, 0.86, vn(w * 11.0)), 0.16, smoothstep(0.03, 0.25, px));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.47, 0.03) * diffuse / ${(1 / c.mean[0]).toFixed(3)}, fl * dots * 0.85);
        diffuseColor.rgb *= 0.86 + 0.28 * vn(w * 0.017 + 3.0);`)
        .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * mix(1.0, 0.3, gn);'));
    };
  }
  M.field = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); // uv: metres across and along the rows
  M.field.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec2 vRow; varying vec3 vEdge; attribute vec3 edge;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRow = uv; vEdge = edge;');
    sh.fragmentShader = 'varying vec2 vRow; varying vec3 vEdge;\n' + GLSL_NOISE + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (min(vEdge.x, vEdge.y) + (vn(vRow * 0.35) - 0.5) * 2.0 + (vn(vRow * 0.06) - 0.5) * 7.0 < 2.6) discard;
      float s = 0.5 + 0.5 * cos(vRow.x * 6.2832 / vEdge.z), wide = fwidth(vRow.x) / vEdge.z;
      diffuseColor.rgb *= 1.0 + (s - 0.5) * 0.45 * (1.0 - smoothstep(0.2, 0.6, wide));
      diffuseColor.rgb *= 0.78 + 0.3 * vn(vRow * 0.05) + 0.22 * vn(vRow * 0.9);`);
  };
  M.plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
  const plant = (map, sway, lightThrough) => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, map, alphaTest: 0.34, side: THREE.DoubleSide });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float ph = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.23, up = clamp(position.y * ${sway[1].toFixed(3)}, 0.0, 1.0);
        transformed.x += up * ${sway[0].toFixed(4)} * (sin(uTime * 1.1 + ph) + 0.45 * sin(uTime * 2.7 + position.x * 3.1 + ph));
        transformed.z += up * ${sway[0].toFixed(4)} * (0.7 * sin(uTime * 0.9 + ph * 1.7) + 0.45 * sin(uTime * 3.1 + position.z * 3.7));`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <alphatest_fragment>', `vec2 tdx = dFdx(vMapUv) * 1024.0, tdy = dFdy(vMapUv) * 1024.0;
          diffuseColor.a *= 1.0 + 0.13 * max(0.0, 0.5 * log2(max(dot(tdx, tdx), dot(tdy, tdy)))); // keep far leaves from thinning out
          #include <alphatest_fragment>`)
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          reflectedLight.directSpecular *= 0.1;
          #if NUM_DIR_LIGHTS > 0
            reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * vec3(1.0, 1.0, 0.45) * ${lightThrough} * pow(clamp(0.5 - 0.5 * dot(normal, directionalLights[0].direction), 0.0, 1.0), 1.5);
          #endif`);
    };
    return m;
  };
  M.grass = plant(grassTexture(), [0.05, 1.0], '0.16'); M.leaf = plant(leafTexture(), [0.05, 0.12], '0.10');
  return M;
}
const atlas = () => { const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d', { willReadFrequently: true }); g.lineCap = 'round'; return [cv, g]; };
const cell = (g, k, fn) => { const x = (k % 2) * 512, y = (k >> 1) * 512; g.save(); g.beginPath(); g.rect(x + 3, y + 3, 506, 506); g.clip(); g.translate(x, y); fn(); g.restore(); };
function grassTexture() { // 2 x 2: lush spring grass, taller grass with green ears, yellow crucifers, broad grey-green blades (squill, asphodel)
  const [cv, g] = atlas(), r = rng(57);
  const blade = (x0, h, lean, w, hue, sat, lig) => {
    const x1 = clamp(x0 + lean, 12, 500), y1 = 511 - h, xm = x0 + lean * 0.2, ym = 511 - h * 0.62, G = g.createLinearGradient(0, 511, 0, y1);
    G.addColorStop(0, `hsl(${hue + 4},${sat - 8}%,${lig * 0.55}%)`); G.addColorStop(1, `hsl(${hue - 6},${sat}%,${lig * 1.15}%)`); g.fillStyle = G;
    g.beginPath(); g.moveTo(x0 - w, 512); g.quadraticCurveTo(xm - w * 0.8, ym, x1, y1); g.quadraticCurveTo(xm + w * 0.8, ym, x0 + w, 512); g.fill(); return [x1, y1];
  };
  cell(g, 0, () => { for (let i = 0; i < 120; i++) { const h = r.range(0.35, 0.95) * 500; blade(256 + r.gauss() * 105, h, r.gauss() * 0.28 * h, r.range(4, 7.5), r.range(74, 94), r.range(40, 58), r.range(28, 44)); } });
  cell(g, 1, () => { for (let i = 0; i < 66; i++) { const h = r.range(0.45, 0.98) * 500, p = blade(256 + r.gauss() * 80, h, r.gauss() * 0.2 * h, r.range(2.5, 5), r.range(66, 88), r.range(34, 50), r.range(32, 48)); if (r() < 0.4) for (let s = 0; s < 9; s++) for (let e = -1; e < 2; e += 2) { g.strokeStyle = `hsl(${r.range(58, 72)},38%,${r.range(50, 62)}%)`; g.lineWidth = 3; g.beginPath(); g.moveTo(p[0], p[1] + s * 7); g.lineTo(p[0] + e * 6, p[1] + s * 7 - 13); g.stroke(); } } });
  cell(g, 2, () => { for (let i = 0; i < 46; i++) { const h = r.range(0.3, 0.7) * 500; blade(256 + r.gauss() * 100, h, r.gauss() * 0.3 * h, r.range(4, 7), r.range(76, 92), 46, r.range(28, 40)); }
    for (let i = 0; i < 17; i++) { const h = r.range(0.5, 0.94) * 500, p = blade(256 + r.gauss() * 90, h, r.gauss() * 0.2 * h, 2.6, 78, 40, 38); for (let k = 0; k < 9; k++) { g.fillStyle = `hsl(${r.range(50, 56)},${r.range(80, 95)}%,${r.range(44, 58)}%)`; const x = p[0] + r.gauss() * 10, y = p[1] + r.range(-6, 34); for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(x + Math.cos(j * 1.57) * 3.2, y + Math.sin(j * 1.57) * 3.2, 3.3, 0, 7); g.fill(); } } } });
  cell(g, 3, () => { for (let i = 0; i < 34; i++) { const h = r.range(0.45, 0.97) * 500; blade(256 + r.gauss() * 34, h, r.gauss() * 0.42 * h, r.range(9, 15), r.range(84, 104), r.range(24, 36), r.range(30, 44)); } });
  return canvasTexture(cv, () => [96, 118, 46]);
}
function leafTexture() { // 2 x 2: pine sprays, small-leaved shrub, vine leaves, a second pine spray
  const [cv, g] = atlas(), r = rng(31);
  const pine = () => { for (let i = 0; i < 46; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 175, x = 256 + Math.cos(a) * d, y = 262 + Math.sin(a) * d * 0.85, l = r.range(20, 36) - d * 0.03; for (let k = 0; k < 34; k++) { const b = r() * TAU, q = r.range(34, 66); g.strokeStyle = `hsl(${r.range(80, 108)},${r.range(20, 34)}%,${l + (Math.sin(b) < 0 ? 7 : -4)}%)`; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); g.stroke(); } } };
  cell(g, 0, pine); cell(g, 3, pine);
  cell(g, 1, () => { for (let i = 0; i < 26; i++) { let x = 256, y = 505, a = -Math.PI / 2 + r.range(-1.1, 1.1); g.strokeStyle = '#6a5a42'; g.lineWidth = 3; for (let k = 0; k < 13; k++) { const x1 = x + Math.cos(a) * 32, y1 = y + Math.sin(a) * 32; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke(); x = x1; y = y1; a += r.range(-0.25, 0.25); if (k > 1) for (let e = 0; e < 5; e++) { const b = r() * TAU, q = r.range(9, 17); g.fillStyle = `hsl(${r.range(66, 92)},${r.range(18, 32)}%,${r.range(28, 48)}%)`; g.beginPath(); g.ellipse(x + Math.cos(b) * q, y + Math.sin(b) * q, q, q * 0.38, b, 0, 7); g.fill(); } } } });
  cell(g, 2, () => { for (let i = 0; i < 90; i++) { const x = 256 + r.gauss() * 95, y = 250 + r.gauss() * 90, q = r.range(26, 44); g.fillStyle = `hsl(${r.range(78, 98)},${r.range(38, 54)}%,${r.range(26, 44)}%)`; g.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + i; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); g.lineTo(x + Math.cos(a + 0.63) * q * 0.6, y + Math.sin(a + 0.63) * q * 0.6); } g.fill(); } });
  return canvasTexture(cv, (x, y) => (y > 511 && x < 512 ? [78, 100, 40] : x > 511 && y < 512 ? [104, 106, 68] : [62, 76, 40]));
}

// ---------------------------------------------------------------------------------------------
// Shape of the ground
// ---------------------------------------------------------------------------------------------
function sdPoly(P, x, z) { // signed distance to a closed outline, negative inside
  let d = 1e18, s = 1;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[i], b = P[j], ex = b[0] - a[0], ez = b[1] - a[1], wx = x - a[0], wz = z - a[1], t = clamp((wx * ex + wz * ez) / (ex * ex + ez * ez)), bx = wx - ex * t, bz = wz - ez * t;
    d = Math.min(d, bx * bx + bz * bz);
    const c1 = z >= a[1], c2 = z < b[1], c3 = ex * wz > ez * wx; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
  }
  return s * Math.sqrt(d);
}
const smax = (a, b, k) => { const h = clamp(0.5 + 0.5 * (a - b) / k); return mix(b, a, h) + k * h * (1 - h); };
function lineDist(L, x, z) { let d = 1e9; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], ex = b[0] - a[0], ez = b[1] - a[1], t = clamp(((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez)); d = Math.min(d, Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t)); } return d; }

const PATHS = [ // [P] trodden tracks, simplified from the drone photograph in G; plan pixels
  [[352, 728], [392, 712], [430, 668], [455, 625], [478, 590], [510, 480], [525, 400]], [[392, 712], [372, 780], [372, 850], [392, 905]], [[430, 668], [600, 720], [740, 690]],
  [[150, 1075], [240, 1085], [320, 1078], [420, 1040], [600, 1000], [760, 930]],
].map((l) => l.map((p) => pl(...p)));
const ROAD = [[222, 784], [250, 972], [300, 966], [340, 870], [305, 768]].map((p) => pl(...p)), BASTION = [[205, 722], [300, 708], [305, 768], [262, 784], [222, 784]].map((p) => pl(...p)), GATEHOUSE = [[296, 700], [352, 686], [360, 760], [302, 772]].map((p) => pl(...p));
const PALACE = [D.palace.nw, D.palace.ne, D.palace.se, D.palace.sw];
const CORNER_WALL = [[326, 832], [364, 920], [396, 936], [470, 926]].map((p) => pl(...p));
const RX = D.ramp.foot[0] - D.corner[0], RZ = D.ramp.foot[1] - D.corner[1], RL = Math.hypot(RX, RZ), ax = RX / RL, az = RZ / RL;
const roadY = (z) => mix(D.gate.y, D.road.footY, clamp((z - D.road.top[1]) / (D.road.foot[1] - D.road.top[1])));

function crestY(x, z) { // level of the summit's edge nearest to this point
  let d = 1e18, y = 0; const P = D.crest;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[j], b = P[i], ex = b[0] - a[0], ez = b[1] - a[1], t = clamp(((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez)), q = (x - a[0] - ex * t) ** 2 + (z - a[1] - ez * t) ** 2; if (q < d) { d = q; y = mix(a[2], b[2], t); } }
  return y;
}
function makeLevel(ground) {
  const benches = []; // small level places for the visitor to stand
  const level = (x, z) => {
    const g = ground(x, z), rr = Math.hypot(x, z); if (rr > D.clearRadius) return g + 0.3;
    const sd = sdPoly(D.crest, x, z), lump = (fbm(x * 0.045 + 5, z * 0.045 + 9) - 0.5) * 2.2 + (fbm(x * 0.33, z * 0.33 + 30) - 0.5) * 0.55;
    const ey = crestY(x, z);
    let h;
    if (sd < 0) h = mix(ey, -1.5, smooth(0, 62, -sd)) + lump * 0.45;
    else h = smax(g, ey - D.slope * Math.max(0, sd - 3) + lump * 0.5, 5) + lump * 0.25;
    const cd = Math.hypot(x - D.corner[0], z - D.corner[1]);
    if (cd < 60) h += 1.7 * smooth(-1.2, -2.6, sd) * smooth(-14, -5, sd) * smooth(36, 22, cd);       // earth still held up behind the wall at the corner
    // the siege ramp: a steep stony fan against the slope
    const u = (x - D.corner[0]) * ax + (z - D.corner[1]) * az, v = -(x - D.corner[0]) * az + (z - D.corner[1]) * ax;
    if (u > -6 && u < RL + 25 && Math.abs(v) < 60) {
      const t = u / RL, w = mix(D.ramp.topWidth, D.ramp.footWidth, clamp(t)) / 2, y = mix(D.ramp.topY, D.ramp.footY, t) - 0.55 * Math.max(0, Math.abs(v) - w * 0.62) + (fbm(x * 0.12 + 40, z * 0.12) - 0.5) * 2.4 + (fbm(x * 0.6, z * 0.6) - 0.5) * 0.6;
      h = smax(h, y, 2);
    }
    if (rr < 260 && x < -60 && z > 20) { // terrace of the roadway, court of the outer gate, passage of the inner gate
      const r1 = sdPoly(ROAD, x, z), r2 = sdPoly(BASTION, x, z);
      // [P] the outer walls stand roughly 5-10 m high on the slope; the coarse data would leave the bastion hanging far above it
      if (Math.min(r1, r2) > -2) h = smax(h, Math.max(D.gate.y - 9 - 0.5 * Math.max(0, r2), roadY(z) - 4.5 - 0.5 * Math.max(0, r1)), 2);
      if (r1 < 0) h = mix(h, Math.max(h, roadY(z) + lump * 0.05), smooth(-0.5, -1.7, r1));
      if (r2 < 0) h = mix(h, D.gate.y + lump * 0.05, smooth(-0.5, -1.7, r2));
      const r3 = sdPoly(GATEHOUSE, x, z); if (r3 < 4) h = mix(mix(D.gate.y, -0.6, smooth(GATEHOUSE[0][0], GATEHOUSE[1][0], x)), h, smooth(0, 4, r3));
    }
    const p = sdPoly(PALACE, x, z); if (p < 3) h = p < -1 ? mix(h, D.palace.topY - 0.08 + lump * 0.12, smooth(-1, -2.2, p)) : h - 0.25 * smooth(3, 0, p);
    const [sx, sz, sw, sh] = D.shaft, q = Math.max(Math.abs(x - sx), Math.abs(z - sz)); if (q < sw + 2) h -= sh * smooth(sw + 2, sw - 3, q);
    for (const b of benches) { const d = Math.hypot(x - b.x, z - b.z); if (d < b.r * 2) h = mix(b.y + (h - b.y) * 0.12, h, smooth(b.r, b.r * 2, d)); }
    return mix(h, g, smooth(D.clearRadius - 45, D.clearRadius, rr)) + 0.3 * smooth(D.clearRadius - 45, D.clearRadius, rr);
  };
  return { level, benches };
}
/** 0..1: how much grass covers the ground here */
function grassiness(x, z) {
  if (Math.hypot(x, z) > D.clearRadius + 20) return 0.85;
  let g = 0.72 + (fbm(x * 0.09 + 3, z * 0.09 + 8) - 0.42) * 2.1 + (fbm(x * 0.4, z * 0.4 + 4) - 0.5) * 1.2 + 0.4 * smooth(170, 260, Math.hypot(x, z));
  const u = (x - D.corner[0]) * ax + (z - D.corner[1]) * az, v = -(x - D.corner[0]) * az + (z - D.corner[1]) * ax;
  if (u > 0 && u < RL + 8 && Math.abs(v) < 30) g -= rampStony(x, z, u, v) * 1.1;
  for (const p of PATHS) { const d = lineDist(p, x, z); if (d < 3) g -= 1.6 * smooth(2.4, 0.8, d); }
  if (x < -60 && z > 40 && z < 200) { if (sdPoly(BASTION, x, z) < 0 || sdPoly(GATEHOUSE, x, z) < 0) g = -0.4 + g * 0.3; const r = sdPoly(ROAD, x, z); if (r < 0 && r > -8.5) g -= 0.95; }
  const p = sdPoly(PALACE, x, z); if (p < 2.6) g = p < 0 ? g * 0.75 - 0.15 : g - 1.3 * smooth(2.6, 1.0, p);
  const cw = lineDist(CORNER_WALL, x, z); if (cw < 3) g -= 0.7 * smooth(3, 0.6, cw);
  return clamp(g);
}
const rampStony = (x, z, u, v) => smooth(0.3, 0.52, fbm(x * 0.085 + 20, z * 0.085 + 2)) * smooth(31, 22, Math.abs(v)) * smooth(-2, 5, u) * smooth(RL + 8, RL - 4, u);

// ---------------------------------------------------------------------------------------------
// The scene
// ---------------------------------------------------------------------------------------------
export function build({ ground }) {
  const group = new THREE.Group(); group.name = 'lachish-today';
  const uTime = { value: 0 }, M = makeMaterials(uTime), R = D.clearRadius, { level, benches } = makeLevel(ground);

  // ---- where the visitor stands, and where the finds are laid out (didactic, not their findspots) ----
  const rad = Math.PI / 180, dirOf = (yaw) => [Math.sin(yaw * rad), -Math.cos(yaw * rad)];
  const P1 = [D.corner[0] + ax * 38, D.corner[1] + az * 38];
  const spot = (at, yaw, dist, lift, tilt, width, height, id) => { // a face `tilt` degrees from the horizontal, turned toward the visitor
    const [dx, dz] = dirOf(yaw), x = at[0] + dx * dist, z = at[1] + dz * dist, t = tilt * rad;
    const n = new THREE.Vector3(-dx * Math.sin(t), Math.cos(t), -dz * Math.sin(t)), up = new THREE.Vector3(dx * Math.cos(t), Math.sin(t), dz * Math.cos(t)), right = new THREE.Vector3().crossVectors(up, n);
    return { id, position: new THREE.Vector3(x, level(x, z) + lift, z), quaternion: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, n)), width, height, n, up, right };
  };
  benches.push({ x: P1[0] + dirOf(0)[0] * 2, z: P1[1] + dirOf(0)[1] * 2, r: 3.4, y: level(P1[0], P1[1]) + 0.2 });
  const wallAt = pl(424, 933), P2 = [wallAt[0] + 3.0, wallAt[1] + 3.0]; benches.push({ x: P2[0] - 1.2, z: P2[1] - 0.6, r: 2.8, y: level(P2[0], P2[1]) + 0.3 });
  const pe = D.palace, eu = norm([pe.ne[0] - pe.se[0], 0, pe.ne[1] - pe.se[1]]), P3 = [pe.se[0] + eu[0] * 5 - eu[2] * 6.2, pe.se[1] + eu[2] * 5 + eu[0] * 6.2];
  const slabs = [spot(P1, 344, 3.3, 0.24, 52, 0.34, 0.24, 'arrowheads'), spot(P1, 16, 3.5, 0.28, 52, 0.5, 0.3, 'chain')];
  const toWall = Math.atan2(wallAt[0] - 0.4 - P2[0], -(wallAt[1] + 1.25 - P2[1])) / rad, pile = spot(P2, toWall, 3.05, 0.15, 78, 0.4, 0.3, 'slingstones');
  const hot = [...slabs, pile];
  const stands = [
    { id: 'ramp', name: 'At the siege ramp', x: P1[0], z: P1[1], y: level(...P1) + 1.62, yaw: 0, pitch: -9 },
    { id: 'wall', name: 'Below the wall', x: P2[0], z: P2[1], y: level(...P2) + 1.62, yaw: (toWall + 360) % 360, pitch: -20 },
    { id: 'palace', name: 'The palace-fort', x: P3[0], z: P3[1], y: level(...P3) + 1.62, yaw: 350, pitch: 0 },
  ];
  const near = (x, z) => { let d = 1e9; for (const s of stands) d = Math.min(d, Math.hypot(x - s.x, z - s.z)); return d; };
  const lod = (x, z) => { const d = near(x, z); return LODS[d < 5 ? 1 : d < 14 ? 2 : 3]; };

  // ---- ground ----
  {
    const ticks = (fine0, fine1, mid0, mid1) => { const L = R + D.apron, t = [-L]; while (t[t.length - 1] < L) { const x = t[t.length - 1], f = Math.max(fine0 - x, x - fine1, 0), m = Math.max(mid0 - x, x - mid1, 0); t.push(x + Math.min(f === 0 ? 1.2 : 1.2 + f * 0.12, m === 0 ? 2.6 : 2.6 + m * 0.11, 13)); } return t; };
    const X = ticks(-142, -28, -72, 0), Z = ticks(56, 202, -78, 202), nx = X.length, nz = Z.length, p = new Float32Array(nx * nz * 3), c = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), ix = [];
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
      const x = X[i], z = Z[j], d = Math.hypot(x, z); p[k * 3] = x; p[k * 3 + 2] = z; uv[k * 2] = x / 1.7; uv[k * 2 + 1] = z / 1.7;
      if (d > R + D.apron + 12) { p[k * 3 + 1] = ground(x, z) - 2; continue; }
      p[k * 3 + 1] = level(x, z);
      const cell = Math.max((X[i + 1] ?? x) - x, (Z[j + 1] ?? z) - z), g = smooth(0.25, 0.6, grassiness(x, z) + 0.45 * smooth(3, 8, cell)), n = fbm(x * 0.03 + 60, z * 0.03 + 11), m = noise(x * 0.4, z * 0.4 + 90);
      let green = blend(blend(PAL.grass, PAL.grassDeep, smooth(0.5, 0.25, n)), PAL.grassPale, smooth(0.5, 0.75, n) * 0.6 + m * 0.15), bare = blend(PAL.soil, PAL.gravel, smooth(0.3, 0.7, noise(x * 0.21 + 7, z * 0.21)));
      if (x < -55 && sdPoly(GATEHOUSE, x, z) < 1 || sdPoly(BASTION, x, z) < 0) bare = PAL.chalk;
      green = blend(green, PAL.far, clamp(smooth(R - 70, R + D.apron * 0.75, d + (fbm(x * 0.012 + 8, z * 0.012 + 3) - 0.5) * 190)) * 0.93);
      const q = blend(bare, green, g); c[k * 3] = q[0]; c[k * 3 + 1] = q[1]; c[k * 3 + 2] = q[2];
      if (i && j && d < R + D.apron + 6) { const b = k - nx; ix.push(b - 1, k - 1, b, b, k - 1, k); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, M.soil); m.name = 'ground'; m.receiveShadow = true; m.castShadow = true; group.add(m);
  }

  // ---- stonework ----
  const S = new Mesher(1 << 19), F = new Mesher(1 << 14), W = new Mesher(1 << 13); // stones, earth fill, timber and plain things
  const quad = (B, a, b, c, d, col) => {
    B.room(4, 2); const n = norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]])), k = B.n;
    for (const q of [a, b, c, d]) { const i = B.n++; for (let m = 0; m < 3; m++) { B.pos[i * 3 + m] = q[m]; B.nor[i * 3 + m] = n[m]; B.col[i * 3 + m] = col[m]; } const up = Math.abs(n[1]) > 0.5; B.uv[i * 2] = (up ? q[0] : (q[0] + q[2]) * 0.7) / 1.7; B.uv[i * 2 + 1] = (up ? q[2] : q[1]) / 1.7; }
    for (const e of [0, 1, 2, 0, 2, 3]) B.idx[B.m++] = k + e;
  };
  // Outward is to the RIGHT of the direction a -> b. top(u, x, z) = level of the top; the foot follows the ground.
  let seed = 100;
  function wall(a, b, top, { size = 0.55, aspect = 1.45, pal = PAL.lime, thick = 1.4, courses = false, both = false, cap = true, power = 3.4, vary = 0.5, foot = 0.35, gap = 0.004 } = {}) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), tx = dx / L, tz = dz / L, nx = -tz, nz = tx, r = rng(++seed), N = Math.max(2, Math.ceil(L / 1.2)), lo = [], hi = [], loB = [];
    for (let i = 0; i <= N; i++) { const u = i / N * L, x = a[0] + tx * u, z = a[1] + tz * u; lo.push(Math.min(level(x + nx * 0.4, z + nz * 0.4), level(x + nx * 1.3, z + nz * 1.3)) - foot); loB.push(level(x - nx * (thick + 0.6), z - nz * (thick + 0.6)) - foot); hi.push(top(u, x, z)); }
    const at = (A, u) => { const q = clamp(u / L) * N, i = Math.min(N - 1, Math.floor(q)); return mix(A[i], A[i + 1], q - i); };
    for (let side = 0; side < (both ? 2 : 1); side++) {
      const base = side ? loB : lo, sg = side ? -1 : 1, y0 = Math.min(...base), H = Math.max(...hi) - y0; if (H < 0.3) continue;
      const ox = side ? -nx * thick : 0, oz = side ? -nz * thick : 0, frame = (u, v, w) => { const d = w * sg; O[0] = a[0] + ox + tx * u + nx * d; O[1] = y0 + v; O[2] = a[1] + oz + tz * u + nz * d; };
      const keep = (u, v) => v < at(hi, u) - y0 + size && v > at(base, u) - y0 - size;
      let list;
      if (courses) { // roughly squared blocks in courses
        list = []; for (let v = 0; v < H - 0.1;) { const ch = Math.min(H - v, size * r.range(0.62, 0.82)); for (let u = -r() * 0.4; u < L;) { const w = size * r.range(0.8, 1.75), u0 = Math.max(0, u), u1 = Math.min(L, u + w), j = () => r.range(-0.035, 0.035); if (u1 - u0 > 0.12) list.push({ poly: [[u0 + j(), v + j()], [u1 + j(), v + j()], [u1 + j(), v + ch + j()], [u0 + j(), v + ch + j()]], c: [(u0 + u1) / 2, v + ch / 2], area: 0.1 }); u += w; } v += ch; }
      } else list = cells(L, H, size, ++seed, { aspect, vary, relax: 1, keep });
      for (const c of list) {
        const [u, v] = c.c; if (v > at(hi, u) - y0 || v < at(base, u) - y0 - 0.1 || c.area > size * size * 3) continue;
        const [s, k] = lod(a[0] + tx * u, a[1] + tz * u), col = jitter(r, r.pick(r() < 0.12 ? PAL.grey : pal), 0.13);
        const far = s < 9; polyOutline(c.poly, u, v, s, gap, courses ? Math.atan2(c.poly[0][1] - v, c.poly[0][0] - u) : r() * 0.8, courses || far ? 0 : 1); stone(S, r, frame, u, v, s, k, { depth: r.range(0.08, 0.2) * size / 0.5, power, back: far ? 0 : 0.14, edgeDark: far ? 0.55 : 0.75, color: col, edge: PAL.soilDark, facet: r() < 0.5, uvs: 1.1, lump: 0.14 });
      }
      for (let i = 0; i < N; i++) { const p = (k, y) => [a[0] + ox + tx * k / N * L - nx * 0.05 * sg, y, a[1] + oz + tz * k / N * L - nz * 0.05 * sg], q = [p(i, base[i]), p(i + 1, base[i + 1]), p(i + 1, hi[i + 1] - 0.12), p(i, hi[i] - 0.12)]; if (hi[i] - base[i] > 0.2) quad(F, ...(side ? [q[1], q[0], q[3], q[2]] : q), PAL.soilDark); }
    }
    if (cap) {
      for (let i = 0; i < N; i++) { const p = (k, w) => [a[0] + tx * k / N * L - nx * w, hi[k] - 0.10, a[1] + tz * k / N * L - nz * w]; if (hi[i] - Math.max(lo[i], loB[i]) > 0.8) quad(F, p(i, 0), p(i + 1, 0), p(i + 1, thick), p(i, thick), PAL.soil); }
      for (let w = size * 0.45; w < thick; w += size * 0.95) for (let u = r() * size; u < L; u += size * r.range(0.95, 1.6)) {
        if (w > size && r() < 0.3) continue; const x = a[0] + tx * u - nx * w, z = a[1] + tz * u - nz * w, y = at(hi, u); if (y - at(lo, u) < 0.3 && y - at(loB, u) < 0.3) continue;
        const [s, k] = lod(x, z), q = size * r.range(0.3, 0.52); for (let j = 0; j < s; j++) { const t = j / s * TAU; _px[j] = Math.cos(t) * q * 1.2; _py[j] = Math.sin(t) * q * 0.85; }
        stone(S, r, flat(x, y - 0.12, z, r() * TAU), 0, 0, s, k, { depth: size * r.range(0.25, 0.5), power: 2.8, back: s < 9 ? 0 : 0.1, color: jitter(r, r.pick(pal), 0.13), facet: true, lump: 0.25, uvs: 1.1 });
      }
    }
  }
  const run = (pts, top, o) => { for (let i = 1; i < pts.length; i++) wall(pts[i - 1], pts[i], top, o); }, PX = (...l) => l.map((p) => pl(...p));
  const wob = (x, z, a = 0.5) => (noise(x * 0.35 + 3, z * 0.35) - 0.5) * 2 * a;
  // the podium of the palace-fort
  const PT = D.palace, podium = { size: PT.stone, courses: true, pal: PAL.warm, thick: 2.6, power: 5.5 };
  const ptop = (u, x, z) => PT.topY + wob(x, z, 0.14); wall(PT.se, PT.ne, ptop, podium); run([PT.ne, PT.nw, PT.sw, PT.se], ptop, { ...podium, size: PT.stone * 1.2 });
  // annexes and courtyard: a few courses in the grass
  run([pl(460, 638), D.court[2], D.court[1], pl(452, 309), pl(436, 372)], (u, x, z) => level(x, z) + 0.45 + wob(x, z, 0.75), { size: 1.0, both: true, thick: 1.3, pal: PAL.grey });
  for (const [a, b] of [[[448, 330], [518, 350]], [[443, 350], [512, 370]], [[462, 592], [448, 634]], [[497, 597], [487, 648]], [[524, 604], [514, 655]], [[560, 614], [548, 664]]]) wall(pl(...a), pl(...b), (u, x, z) => level(x, z) + 0.45 + wob(x, z, 0.5), { size: 1.0, both: true, thick: 1.1, pal: PAL.grey });
  run(PX([709, 374], [698, 415], [756, 426], [767, 385], [709, 374]), (u, x, z) => level(x, z) + 0.6 + wob(x, z, 0.3), { size: 0.7, both: true, thick: 0.9 }); // the "Solar Shrine"
  // outer gate, roadway, inner gate
  const GW = { size: D.gate.wall, pal: PAL.lime, courses: true, power: 4.5 };
  run(PX([300, 708], [205, 722], [222, 784]), (u, x, z) => D.gate.y + 0.75 + wob(x, z, 0.35), GW);
  run(PX([222, 784], [250, 972]), (u, x, z) => roadY(z) + 0.65 + wob(x, z, 0.3), GW);
  run(PX([266, 838], [276, 900], [291, 962]), (u, x, z) => Math.max(roadY(z) + 1.6, Math.min(level(x + 2, z) + 0.6, roadY(z) + 3)) + wob(x, z, 0.4), { ...GW, both: true, thick: 1.2 });
  for (const [y0, y1, s] of [[706, 692, 1], [762, 752, -1]]) { // spine walls and piers of the six-chambered inner gate, low restored walls
    const A = [300, y0], B = [350, y1], hi = (u, x, z) => level(x, z) + 1.1 + wob(x, z, 0.35);
    wall(pl(...(s > 0 ? B : A)), pl(...(s > 0 ? A : B)), hi, { size: 0.55, both: true, thick: 1.8 });
    for (let i = 0; i < 4; i++) { const x = 303 + i * 14.5, y = mix(y0, y1, (x - 300) / 50); wall(pl(x, y), pl(x + 2 * s, y + 13 * s), hi, { size: 0.5, both: true, thick: 1.8 }); }
  }
  // the main city wall at the southwest corner
  run(CORNER_WALL, (u, x, z) => crestY(x, z) + 1.9 - Math.min(1.9, Math.hypot(x - D.corner[0], z - D.corner[1]) * 0.028) + wob(x, z, 0.5), { size: 0.52, pal: PAL.lime, thick: 1.8, power: 3.4, vary: 0.8 });
  // the outer revetment showing here and there on the slope
  run(PX([176, 330], [190, 440], [212, 560], [240, 680]), (u, x, z) => level(x, z) + 0.2 + wob(x, z, 1.5), { size: 0.7, pal: PAL.grey, thick: 0.8 });
  run(PX([420, 968], [560, 932], [700, 868], [800, 806]), (u, x, z) => level(x, z) + 0.2 + wob(x, z, 1.4), { size: 0.7, pal: PAL.grey, thick: 0.8 });

  // slabs that carry the finds, propped on field stones, and a few tumbled wall stones behind the sling stones
  const rs = rng(9), lay = (x, z, q, dy = 0) => { const [s, k] = LODS[1]; for (let j = 0; j < s; j++) { const t = j / s * TAU; _px[j] = Math.cos(t) * q * 1.2; _py[j] = Math.sin(t) * q * 0.9; } stone(S, rs, flat(x, level(x, z) - q * 0.25 + dy, z, rs() * TAU), 0, 0, s, k, { depth: q * rs.range(0.8, 1.15), power: 2.8, back: q * 0.5, color: jitter(rs, rs.pick(PAL.lime), 0.12), facet: true, lump: 0.22, uvs: 0.9 }); };
  for (const h of slabs) {
    const c = h.position, w = h.width + 0.16, t = h.height + 0.13, frame = (u, v, d) => { for (let m = 0; m < 3; m++) O[m] = c.getComponent(m) + h.right.getComponent(m) * u + h.up.getComponent(m) * v + h.n.getComponent(m) * (d - 0.055); };
    const poly = [[-w / 2, -t / 2], [-w * 0.06, -t * 0.53], [w * 0.49, -t * 0.5], [w * 0.52, t * 0.2], [w * 0.42, t * 0.5], [-w * 0.2, t * 0.53], [-w * 0.5, t * 0.42]];
    polyOutline(poly, 0, 0, 22, 0, 0, 1); stone(S, rs, frame, 0, 0, 22, 5, { depth: 0.045, power: 9, back: 0.07, color: lin('#c6b28d'), lump: 0.05, tilt: 0, uvs: 0.7, edgeDark: 0.3 });
    for (const [u, d, q] of [[-0.2, 0.17, 0.12], [0.17, 0.2, 0.14], [0, 0.33, 0.15], [0.42, 0.06, 0.08], [-0.44, 0.02, 0.09]]) lay(c.x + h.right.x * u - h.n.x * d * 1.3, c.z + h.right.z * u - h.n.z * d * 1.3, q);
  }
  { const h = pile, bx = -h.n.x / Math.hypot(h.n.x, h.n.z), bz = -h.n.z / Math.hypot(h.n.x, h.n.z);
    for (const [u, d, q] of [[-0.1, 0.44, 0.22], [0.33, 0.36, 0.17], [-0.48, 0.3, 0.18], [0.62, 0.2, 0.13], [-0.75, 0.1, 0.12], [0.16, 0.72, 0.26], [-0.45, 0.75, 0.25], [0.7, 0.66, 0.22]]) lay(h.position.x + h.right.x * u + bx * d, h.position.z + h.right.z * u + bz * d, q); }
  for (let i = 0; i < 46; i++) { const u = rs(), k = 1 + Math.floor(rs() * 3), a = CORNER_WALL[k - 1], b = CORNER_WALL[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = 0.7 + Math.pow(rs(), 2) * 5, x = mix(a[0], b[0], u) - (b[1] - a[1]) / L * d, z = mix(a[1], b[1], u) + (b[0] - a[0]) / L * d; if (near(x, z) < 1.2 || hot.some((h) => Math.hypot(h.position.x - x, h.position.z - z) < 1.3)) continue; lay(x, z, rs.range(0.12, 0.34)); }
  for (let i = 0; i < 40; i++) { const u = rs() * 74, d = 0.6 + rs() * rs() * 2.6, x = pe.se[0] + eu[0] * u - eu[2] * d, z = pe.se[1] + eu[2] * u + eu[0] * d; if (near(x, z) > 1.2) lay(x, z, rs.range(0.08, 0.26)); }

  // ---- broken field stones: the body of the ramp, and scattered over the mound ----
  {
    const r = rng(61), rock = (detail, seed) => { const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.72 + 0.55 * noise(x * 1.4 + seed, y * 1.4 + z * 1.7 + 20) ; p.setXYZ(i, x * k * 1.15, y * k * 0.78, z * k); } g.computeVertexNormals(); const c = new Float32Array(p.count * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex([...Array(p.count).keys()]); return g; };
    const far = [new Instances(), new Instances()], close = new Instances(), col = () => jitter(r, r.pick(r() < 0.3 ? PAL.grey : PAL.lime), 0.16).map((v) => v * 1.22);
    const put = (x, z, q) => { const d = near(x, z); if (d < 0.9) return; for (const h of hot) { const hx = h.position.x - x, hz = h.position.z - z; if (Math.hypot(hx, hz) < 0.45 + q) return; } if (hot.some((h, i) => lineDist([[stands[i < 2 ? 0 : 1].x, stands[i < 2 ? 0 : 1].z], [h.position.x, h.position.z]], x, z) < 0.3 + q) && q > 0.06) return; (d < 8 && q > 0.06 ? close : far[r() < 0.5 ? 0 : 1]).add(x, level(x, z) + q * r.range(0, 0.35), z, q, q * r.range(0.8, 1.2), r() * TAU, r.range(-0.4, 0.4), r.range(-0.4, 0.4), col()); };
    for (let i = 0; i < 30000 && far[0].count + far[1].count + close.count < 8100; i++) { const u = r() * (RL + 10), v = r.range(-32, 32), x = D.corner[0] + ax * u - az * v, z = D.corner[1] + az * u + ax * v; if (r() < rampStony(x, z, u, v) * 0.95 + 0.03) put(x, z, D.ramp.stone * Math.exp(r.gauss() * 0.38)); }
    for (let i = 0; i < 1100; i++) { const a = r() * TAU, d = 1 + r() * 13, x = P1[0] + Math.cos(a) * d, z = P1[1] + Math.sin(a) * d; put(x, z, 0.035 + 0.09 * r() * r()); }
    for (let i = 0; i < 2600; i++) { const x = r.range(-230, 260), z = r.range(-300, 260); if (Math.hypot(x, z) < R && grassiness(x, z) < 0.55 && sdPoly(BASTION, x, z) > 0) put(x, z, 0.1 + 0.28 * Math.pow(r(), 3)); }
    group.add(far[0].mesh(rock(0, 1), M.stone, false), far[1].mesh(rock(0, 7), M.stone, false), close.mesh(rock(1, 3), M.stone, true));
  }

  // ---- timber, signs, houses ----
  const box = (x, y, z, sx, sy, sz, yaw, col, pitch = 0) => {
    const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), p = (u, v, w) => { const v1 = v * sy / 2, w1 = w * sz / 2, vy = v1 * cp - w1 * sp, wz = v1 * sp + w1 * cp; return [x + u * sx / 2 * c + wz * s, y + vy, z - u * sx / 2 * s + wz * c]; };
    const q = (...l) => quad(W, ...l.map((k) => p(...k)), col); q([-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]); q([1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]); q([1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]); q([-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]); q([-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]); q([-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]);
  };
  const beam = (a, b, t, col) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], h = Math.hypot(dx, dz); box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, t, t, Math.hypot(h, dy), Math.atan2(dx, dz), col, -Math.atan2(dy, h)); };
  const wood = lin('#7b6248'), steel = lin('#5d615f'), cream = lin('#d9d2bd');
  const rail = (pts, col, ht = 1.05, step = 2) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); let prev = null; for (let k = 0; k <= n; k++) { const x = mix(a[0], b[0], k / n), z = mix(a[1], b[1], k / n), y = level(x, z); box(x, y + ht / 2, z, 0.08, ht + 0.3, 0.08, 0, col); if (prev) for (const f of [0.5, 0.98]) beam([prev[0], prev[1] + ht * f, prev[2]], [x, y + ht * f, z], 0.055, col); prev = [x, y, z]; } } };
  const sign = (x, z, yaw) => { const y = level(x, z), a = yaw * rad; box(x, y + 0.45, z, 0.07, 1.0, 0.07, a, steel); box(x, y + 0.98, z, 0.82, 0.03, 0.56, a, steel, 0.6); box(x + Math.sin(a) * 0.012, y + 1.0, z + Math.cos(a) * 0.012, 0.75, 0.03, 0.49, a, cream, 0.6); }; // blank panels on purpose
  rail(PX([228, 728], [212, 727], [226, 776]), steel); rail(PX([228, 790], [254, 965]), steel, 1.05, 2.5); rail(PX([352, 893], [369, 911], [396, 923]), wood);
  sign(...pl(240, 740), 60); sign(...pl(384, 912), 180); sign(P3[0] + 1.6, P3[1] - 5.6, 12); sign(P1[0] + 4.6, P1[1] - 3.4, -55);
  { // a light stair up to the top of the podium, against its east face
    const at = (u, d) => [pe.se[0] + eu[0] * u - eu[2] * d, pe.se[1] + eu[2] * u + eu[0] * d], n = 13, white = lin('#c9c9c2'), y0 = level(...at(23, 1)), yaw = Math.atan2(eu[0], eu[2]);
    for (let i = 0; i < n; i++) { const [x, z] = at(23 + i * 0.29, 0.95), y = mix(y0, PT.topY, (i + 1) / n); box(x, y, z, 1.0, 0.05, 0.28, yaw, wood); }
    for (const d of [0.42, 1.48]) { const a = at(23, d), b = at(23 + n * 0.29, d); for (const h of [0.02, 0.6, 1.05]) beam([a[0], y0 + h, a[1]], [b[0], PT.topY + h, b[1]], h < 0.1 ? 0.09 : 0.05, white); for (let i = 0; i <= 4; i++) { const p = at(23 + n * 0.29 * i / 4, d), y = mix(y0, PT.topY, i / 4); box(p[0], y + 0.5, p[1], 0.05, 1.1, 0.05, yaw, white); } }
  }
  const house = (x, z, w, d, h, yaw, wallCol, roofCol) => { const y = ground(x, z) + (Math.hypot(x, z) < R ? level(x, z) - ground(x, z) : 0), c = Math.cos(yaw), s = Math.sin(yaw), p = (u, v, e) => [x + u * c + e * s, y + v, z - u * s + e * c]; box(x, y + h / 2 - 1, z, w, h + 2, d, yaw, wallCol);
    const a = w / 2 + 0.4, b = d / 2 + 0.4, t = h + d * 0.2; quad(W, p(-a, h, b), p(a, h, b), p(a, t, 0), p(-a, t, 0), roofCol); quad(W, p(a, h, -b), p(-a, h, -b), p(-a, t, 0), p(a, t, 0), roofCol); quad(W, p(a, h, b), p(a, h, -b), p(a, t, 0), p(a, t, 0), wallCol); quad(W, p(-a, h, -b), p(-a, h, b), p(-a, t, 0), p(-a, t, 0), wallCol); };
  // [S: G drone photo] one small building by the foot of the mound; [C] its exact form. The modern village to the southwest is left out
  house(-151, 203, 14, 11, 4.2, 0.5, lin('#cfc4ad'), lin('#a9795a'));
  for (const [u, e] of [[-4.2, 1], [0.2, 1], [4.4, 1], [-3.5, -1], [3.5, -1]]) { const c = Math.cos(0.5), q = Math.sin(0.5), d = e * 5.52, y = level(-151, 203); box(-151 + u * c + d * q, y + 2, 203 - u * q + d * c, 1.1, 1.3, 0.06, 0.5, steel); }
  for (const u of [-2.8, 2.4]) { const c = Math.cos(0.5), q = Math.sin(0.5), y = level(-151, 203); box(-151 + 7.02 * c + u * q, y + (u < 0 ? 1.1 : 2), 203 - 7.02 * q + u * c, 0.06, u < 0 ? 2.2 : 1.3, 1.1, 0.5, u < 0 ? wood : steel); }
  const stoneMesh = S.mesh(M.stone), fill = F.mesh(M.soil), things = W.mesh(M.plain); stoneMesh.name = 'stonework'; fill.name = 'fill'; things.name = 'timber'; group.add(stoneMesh, fill, things);

  // ---- fields and vineyards round about, laid on the terrain; [P] the pattern is typical, not surveyed ----
  const outer = (x, z) => (Math.hypot(x, z) < R ? level(x, z) : ground(x, z) + 0.3), vines = new Instances();
  const FIELDS = [ // centre, width across the rows, length, bearing of the rows, kind
    [-258, 78, 84, 118, 8, 'vine'], [-262, -62, 92, 126, 4, 'vine'], [-385, 60, 120, 170, 12, 'plough'], [-390, -140, 120, 170, 6, 'crop'], [-262, -212, 100, 130, 14, 'plough'], [-330, 215, 90, 100, 60, 'vine'],
    [-130, -335, 150, 110, 70, 'vine'], [40, -372, 150, 120, 76, 'plough'], [215, -330, 150, 130, 100, 'crop'], [330, -150, 110, 170, 4, 'vine'], [352, 40, 110, 160, 8, 'plough'], [345, 225, 120, 150, 14, 'crop'],
    [-560, 0, 160, 200, 10, 'plough'], [-560, -240, 170, 220, 3, 'vine'], [-400, -400, 200, 190, 30, 'crop'], [-190, -520, 220, 170, 74, 'plough'], [80, -560, 240, 180, 80, 'net'], [350, -430, 200, 180, 100, 'plough'], [520, -200, 170, 220, 6, 'crop'], [540, 60, 170, 230, 10, 'vine'], [520, 320, 170, 220, 20, 'plough'], [-590, 240, 150, 160, 40, 'vine'],
  ];
  {
    const r = rng(5), P = [], C = [], U = [], E = [], I = [], inField = [];
    const COL = { vine: lin('#94815a'), plough: PAL.plough, crop: lin('#7d8c48'), net: lin('#bdbfb4') }, ROW = { vine: 3, plough: 1.6, crop: 1.4, net: 3.4 };
    const strips = []; // the larger fields are worked in strips
    for (const [cx, cz, w, l, brg, kind] of FIELDS) { const n = w > 130 ? 3 : w > 95 ? 2 : 1, k = Object.keys(COL); for (let i = 0; i < n; i++) { const o = ((i + 0.5) / n - 0.5) * w, far = Math.hypot(cx, cz) > 480; strips.push([cx + Math.cos(brg * rad) * o, cz + Math.sin(brg * rad) * o, w / n - (n > 1 ? 5 : 0), l * r.range(0.8, 1.05), brg, i && r() < 0.6 ? r.pick(['plough', 'crop', 'plough', far ? 'crop' : 'vine']) : kind]); } }
    for (const [cx, cz, w, l, brg, kind] of strips) {
      const b = brg * rad, sx = Math.sin(b), sz = -Math.cos(b), rx = Math.cos(b), rz = Math.sin(b), nu = Math.ceil(w / 7), nv = Math.ceil(l / 7), k0 = P.length / 3, c0 = COL[kind], j = r.range(0.9, 1.1); inField.push([cx, cz, rx, rz, sx, sz, w / 2 + 3, l / 2 + 3]);
      for (let v = 0; v <= nv; v++) for (let u = 0; u <= nu; u++) { const a = (u / nu - 0.5) * w, e = (v / nv - 0.5) * l, x = cx + rx * a + sx * e, z = cz + rz * a + sz * e; P.push(x, outer(x, z) + 0.45 + (Math.hypot(x, z) > R - 40 ? 0.35 : 0), z); C.push(c0[0] * j, c0[1] * j, c0[2] * j); U.push(a, e); E.push(w / 2 - Math.abs(a), l / 2 - Math.abs(e), ROW[kind]); if (u && v) { const q = k0 + v * (nu + 1) + u, t = q - nu - 1; I.push(t - 1, t, q - 1, t, q, q - 1); } }
      if (kind === 'vine') for (let a = -w / 2 + 2.5; a < w / 2 - 2; a += 3) for (let e = -l / 2 + 3; e < l / 2 - 2; e += 5) { if (r() < 0.04) continue; const x = cx + rx * a + sx * e, z = cz + rz * a + sz * e, t = r.range(0.8, 1.2); vines.add(x, outer(x, z) + 0.3, z, 1, r.range(0.85, 1.15), Math.PI - b, 0, 0, [t, t, t * 0.9]); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('edge', new THREE.Float32BufferAttribute(E, 3)); g.setIndex(I); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) { const t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; } g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, M.field); m.name = 'fields'; m.receiveShadow = true; group.add(m);
    const vc = new Cards(), q = rng(12); for (let i = 0; i < 4; i++) { const e = (i - 1.5) * 1.25, t = q.range(0.8, 1.1); vc.add([q.range(-0.15, 0.15), 0.35, e], [q.range(-0.2, 0.2), 1, 0], [i % 2 ? 0.75 : 0.35, 0, i % 2 ? 0.65 : 0.94], 1.35, 1.9, 2, norm([i % 2 ? 0.5 : -0.5, 1, 0]), [t, t, t]); }
    const vm = vines.mesh(vc.geometry(), M.leaf, false); vm.name = 'vines'; group.add(vm);
    FIELDS.hit = (x, z) => inField.some(([cx, cz, rx, rz, sx, sz, w, l]) => Math.abs((x - cx) * rx + (z - cz) * rz) < w && Math.abs((x - cx) * sx + (z - cz) * sz) < l);
  }

  // ---- pine woods, single trees, shrubs ----
  {
    const r = rng(88), pine = (seed, tall, wide) => { const q = rng(seed), c = new Cards(), w = new Mesher(256); tube(w, [[0, -0.6, 0], [q.range(-0.2, 0.2), tall * 0.45, 0.1], [q.range(-0.3, 0.3), tall * 0.85, 0]], [0.2, 0.15, 0.05], 3, lin('#6d5c4b'));
      for (let i = 0; i < 21; i++) { const h = q(), y = mix(tall * 0.3, tall, h), rr = wide * Math.sqrt(Math.max(0.05, 1 - Math.pow(Math.abs(h - 0.35) / 0.68, 2))) * Math.sqrt(q()), a = q() * TAU, L = q.range(2.5, 3.5) * wide / 2.4, o = norm([Math.cos(a) * rr, (h - 0.25) * wide * 1.4, Math.sin(a) * rr]), d = norm([o[0] + q.range(-0.6, 0.6), 0.6, o[2] + q.range(-0.6, 0.6)]), s = norm(cross(d, sphere(q))), t = mix(0.55, 1.1, clamp(rr / wide * 0.6 + h * 0.5)); c.add([Math.cos(a) * rr - d[0] * L / 2, y - d[1] * L / 2, Math.sin(a) * rr - d[2] * L / 2], d, s, L, L, i % 2 ? 0 : 3, o, [t, t, t]); }
      return { wood: w, leaves: c.geometry() }; };
    const kinds = [pine(1, 8.5, 2.6), pine(2, 7, 3), pine(3, 10, 2.5)], T = kinds.map(() => new Instances()), shrubs = new Instances();
    const plantTree = (x, z, s) => { const bx = x - P1[0], bz = z - P1[1], brg = Math.atan2(bx, -bz) / rad; if (brg > -76 && brg < -34 && Math.hypot(bx, bz) < 330) return; if (FIELDS.hit(x, z) || Math.hypot(x + 151, z - 203) < 12) return; const t = r.range(0.8, 1.2); T[r() * 3 | 0].add(x, outer(x, z) - 0.2, z, s * r.range(0.85, 1.15), s * r.range(0.85, 1.2), r() * TAU, 0, 0, [t * r.range(0.92, 1.1), t, t * 0.95]); };
    // [S: G drone photo] open pine planting west and south of the ramp; [P] denser woods on the hills
    for (let i = 0; i < 230; i++) { const x = r.range(-320, -112), z = r.range(152, 196) - (x + 210) * 0.12; plantTree(x, z, r.range(0.55, 0.9)); }
    for (let i = 0; i < 330; i++) { const t = r(), x = mix(-78, 70, t) + r.range(-42, 55), z = mix(246, 470, t) + r.range(-20, 40); plantTree(x, z, r.range(0.5, 0.85)); }
    for (let i = 0; i < 90; i++) plantTree(r.range(-230, -75), r.range(300, 338), r.range(0.7, 1.05));
    for (let i = 0; i < 20000 && T[0].count + T[1].count + T[2].count < 3300; i++) { const a = r() * TAU, d = 390 + 700 * Math.pow(r(), 0.75), x = Math.cos(a) * d, z = Math.sin(a) * d; if (fbm(x * 0.0035 + 4, z * 0.0035 + 1) + (x < -350 ? 0.1 : 0) + (z > 330 ? 0.05 : 0) > 0.57) plantTree(x, z, r.range(0.8, 1.25)); }
    kinds.forEach((k, i) => { const l = T[i].mesh(k.leaves, M.leaf, true), w = T[i].mesh(k.wood.mesh(M.plain).geometry, M.plain, false); l.name = 'pines'; w.name = 'trunks'; group.add(l, w); });
    const sc = new Cards(), q = rng(21); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, d = norm([Math.cos(a) * 0.55, 1, Math.sin(a) * 0.55]); sc.add([0, -0.08, 0], d, norm(cross(d, sphere(q))), 1.05, 1.1, 1, norm([Math.cos(a) * 0.7, 1, Math.sin(a) * 0.7]), [1, 1, 1]); }
    for (let i = 0; i < 9000 && shrubs.count < 1800; i++) { const x = r.range(-330, 330), z = r.range(-330, 330), sd = sdPoly(D.crest, x, z); if (Math.hypot(x, z) > R - 5 || near(x, z) < 7 || fbm(x * 0.05 + 2, z * 0.05) + (sd > 0 && sd < 70 ? 0.06 : 0) < 0.5 || grassiness(x, z) < 0.35 || FIELDS.hit(x, z) || sdPoly(PALACE, x, z) < 1) continue; const s = r.range(0.45, 1.25), t = r.range(0.75, 1.1); shrubs.add(x, level(x, z), z, s * 1.2, s * 0.85, r() * TAU, 0, 0, [t, t, t]); }
    const sm = shrubs.mesh(sc.geometry(), M.leaf, false); sm.name = 'shrubs'; group.add(sm);
  }

  // ---- spring grass and flowers ----
  {
    const r = rng(70), tuft = (cellNo, n, seed) => { const c = new Cards(), q = rng(seed); for (let i = 0; i < n; i++) { const a = i / n * Math.PI + q.range(-0.2, 0.2); c.add([q.range(-0.15, 0.15), -0.04, q.range(-0.15, 0.15)], norm([q.range(-0.2, 0.2), 1, q.range(-0.2, 0.2)]), [Math.cos(a), 0, Math.sin(a)], 1, 1.1, cellNo, norm([q.range(-0.25, 0.25), 1, q.range(-0.25, 0.25)]), [1, 1, 1]); } return c.geometry(); };
    const lists = [0, 1, 2, 3].map(() => new Instances()), tone = (x, z) => { const n = fbm(x * 0.03 + 60, z * 0.03 + 11), t = r.range(0.8, 1.15); return [t * mix(0.95, 1.25, smooth(0.4, 0.75, n)), t * 1.05, t * 0.85]; };
    const clear = (x, z, tall) => hot.every((h, i) => { const s = stands[i < 2 ? 0 : 1]; return Math.hypot(h.position.x - x, h.position.z - z) > 0.34 + tall * 0.5 && !(tall > 0.1 && lineDist([[s.x, s.z], [h.position.x, h.position.z]], x, z) < 0.22 + tall * 0.6); });
    const sow = (x, z, big) => {
      const g = grassiness(x, z); if (r() > smooth(0.15, 0.62, g) || sdPoly(PALACE, x, z) < 0.4 && r() < 0.6) return; if (lineDist(CORNER_WALL, x, z) < 0.35) return;
      const f = smooth(0.5, 0.75, noise(x * 0.034 + 70, z * 0.034)) * 0.16 + 0.025, u = r(), k = u < f ? 2 : u < f + 0.03 ? 3 : r() < 0.62 ? 0 : 1, h = (k === 0 ? r.range(0.12, 0.26) : k === 1 ? r.range(0.18, 0.42) : k === 2 ? r.range(0.22, 0.42) : r.range(0.25, 0.42)) * big; if (!clear(x, z, h)) return;
      lists[k].add(x, level(x, z), z, h * r.range(1.1, 1.7), h, r() * TAU, 0, 0, tone(x, z));
    };
    stands.forEach((s) => { for (let i = 0; i < 10500; i++) { const a = r() * TAU, d = 0.7 + 27 * Math.pow(r(), 0.72); sow(s.x + Math.cos(a) * d, s.z + Math.sin(a) * d, 1); } });
    for (let i = 0; i < 5500; i++) { const a = r() * TAU, s = stands[i % 3], d = 24 + 75 * r(); sow(s.x + Math.cos(a) * d, s.z + Math.sin(a) * d, 1.7); }
    [3, 3, 3, 4].forEach((n, k) => { const m = lists[k].mesh(tuft(k, n, k + 1), M.grass, false); m.name = 'grass'; group.add(m); });
  }

  const stats = { tris: 0, meshes: 0 }; group.traverse((o) => { if (o.isMesh) { stats.meshes++; stats.tris += o.geometry.index.count / 3 * (o.isInstancedMesh ? o.count : 1); } });
  return { group, update: (t) => { uTime.value = t; }, clearRadius: R, stands, hotspots: hot.map(({ id, position, quaternion, width, height }) => ({ id, position, quaternion, width, height })), stats };
}

// Procedural reconstruction of Jericho (Tell es-Sultan), Middle Bronze III, c. 1650-1550 BCE.
//
//   const { group, update, stands } = buildJericho({ ground });
//
// stands = fixed viewpoints at eye height for looking around in first person. Everything within
// about 45 m of a stand is built in finer detail (search for "S.near"); the rest keeps the light
// version made for the air. group.userData.height(x, z) gives the walking surface anywhere.
//
// Units are metres. +x east, +y up, +z SOUTH. Origin = centre of the mound, y = 0 = plain level.
// ground(x, z) gives the height of the surrounding terrain, which the host draws.
// Everything is deterministic (seeded PRNG) and update(t) is a pure function of t, so the
// film can be scrubbed. No lights, fog or renderer settings are made here.
//
// Angles called "phi" are atan2(z, x) in degrees: 0 = east, 90 = south, 180 = west, -90 = north.
import * as THREE from 'three';
import { mergeVertices } from 'three/BufferGeometryUtils';
import { breathe } from '../../earth.js';

// ---------------------------------------------------------------------------------------------
// Every measurement that may need correcting.
// [E] = follows the literature check (Nigro 2016; Kennedy 2023), [C] = conjecture / artistic choice.
// ---------------------------------------------------------------------------------------------
export const DIMENSIONS = {
  mound: {
    footHalfWidth: 72,        // [E] half the E-W size at the foot of the rampart (about 150 m in all)
    footHalfLength: 172,      // [E] half the N-S size at the foot (about 350 m in all)
    crestHalfWidth: 59,       // [C] half the E-W size along the city wall on the crest
    crestHalfLength: 158,     // [C] half the N-S size along the city wall on the crest
    crestHeight: 13.4,        // [C] height of the rampart crest (base of the upper city wall) above the plain
    summitHeight: 17.2,       // [E] typical height of the inhabited summit above the plain
    springHill: { x: 17, z: -6, height: 4.8, radiusX: 26, radiusZ: 34 }, // [E] extra rise above the spring; [C] size
    northRise: { x: -6, z: -96, height: 1.6, radiusX: 26, radiusZ: 36 }, // [C] gentle second rise
  },
  lowerWall: {                // outer wall: "Cyclopean" stone retaining wall with a mudbrick wall on it
    height: 4.8,              // [E] stone part, about 4-5 m above the ground outside
    thickness: 2.4,           // [C] stone part, at the top
    batter: 0.14,             // [E] leans inward; [C] amount, metres per metre of height
    courses: [1.6, 1.4, 1.25, 1.1], // [C] heights of the boulder courses, bottom to top
    boulderWidth: [1.2, 2.8], // [C] smallest and largest boulder width
    // The wall swings out to take in the lower town AND the spring [E: spring inside the walls].
    // With these values the whole walled area is about 7 ha (17 acres) [E]; the exact line is [C].
    bulge: 78,
    bulgeFrom: [-75, -30],    // phi range where the bulge grows
    bulgeTo: [80, 125],       // phi range where it dies away
    mudbrickHeight: 5.4,      // [E] mudbrick wall about 6-8 m high; this is to the walkway, plus the parapet
    towerSpacing: 62,         // [C]
  },
  cityWall: {                 // upper mudbrick wall on the crest of the rampart
    thickness: 2.0,           // [E] about 2 m (used for both mudbrick walls)
    height: 5.6,              // [E] about 6-8 m in all; this is to the walkway, plus the parapet
    parapetHeight: 1.0,       // [C]
    parapetThickness: 0.45,   // [C]
    towerSpacing: 47,         // [C]
    towerWidth: 6.6, towerDepth: 5.6, towerProjection: 2.3, towerExtraHeight: 1.9, // [C]
  },
  gate: {                     // [C] gate locations are not known for this period; this one is a guess
    phi: 80,                  // bearing of the upper gate (80 = just east of south)
    passageWidth: 4.0, passageHeight: 4.0,
    towerWidth: 7.2, towerDepth: 10.5, towerHeight: 10,
    crestDip: 1.6,            // the crest is a little lower at the gate
  },
  ramp: { startPhi: 47, width: 5.2 },       // [C] road climbing along the face of the rampart
  lowerGate: { phi: 36, passageWidth: 4.4, passageHeight: 4.2, towerWidth: 6.6, towerDepth: 7.6, towerHeight: 12.8 }, // [C]
  houses: {                   // [C] street plan and house plans are invented
    minArea: 44, maxArea: 98, // footprint of one house block, square metres
    storey: 2.75,             // height of one storey
    twoStoreyShare: 0.42,
    parapetHeight: 0.55, parapetThickness: 0.32,
    laneWidths: [3.6, 2.5, 1.7], // main, middle, small lanes
  },
  // [E] the MB III palace stood on the eastern flank of Spring Hill; [C] plan, size and height
  palace: { x: 28, z: -7, width: 34, depth: 43, rotation: 7, wing: 8.2, height: 6.6 },
  spring: { x: 104, z: 8, radiusX: 9, radiusZ: 7, rimHeight: 0.55 }, // [E] east foot, inside the walls; [C] basin
  channels: { width: 1.5 },   // [E] water led out under the wall to the fields; [C] courses
  counts: {
    palms: 440, shrubs: 280, trees: 80,
    peopleStanding: 102, peopleWalking: 120, goats: 34, donkeys: 16, smoke: 8, outerCompounds: 9,
  },
  personHeight: 1.66,
  // First-person viewpoints. Everything below exists to be seen from them and is conjectural [C].
  stands: {
    eye: 1.65,
    detailRadius: 42,         // finer geometry inside this distance of a stand
    gate: { out: 23, side: 4.3 },   // metres in front of the lower gate, and to the left of the road's middle
    spring: { x: 117.4, z: 3.2 },   // east bank of the pool, between the houses and the outflow
    roadsideDitch: true,      // [C] small irrigation ditch beside the road outside the gate
    gateDoors: true,          // [C] double timber door, standing open
    gateBenches: true,        // [C] mudbrick benches at the gate towers, with seated elders
    trader: true,             // [C] awning, jars, sacks and tethered donkeys by the road
    // [C] acacias and a barley plot south of the road, palms along the ditch, plank doors, door curtains, window bars, reeds, striped cloth, headcloths and hair fillets,
    //     jars carried on the head, donkey baskets, every figure's dress and pose
  },
};

// Hook for later versions: each state maps to the list of parts to build. Only one exists for now.
// A 'destroyed' state would add its own versions of the parts below and share the same site plan.
const STATES = {
  bronzeIII: [partMound, partLowerWall, partCityWall, partGates, partRamp, partPalace, partHouses,
    partSpringAndRoads, partPlants, partStandGround, partGateLife, partPeople, partSmoke],
};

const D = DIMENSIONS, DEG = Math.PI / 180;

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
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const NTAB = (() => { const r = rng(77), t = new Float32Array(65536); for (let i = 0; i < 65536; i++) t[i] = r(); return t; })();
function noise(x, y, px = 256, py = px) { // value noise 0..1, repeating every px, py
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const x0 = ((xi % px) + px) % px, x1 = (x0 + 1) % px, y0 = ((yi % py) + py) % py, y1 = ((y0 + 1) % py) * 256, y00 = y0 * 256;
  const a = NTAB[x0 + y00], b = NTAB[x1 + y00], c = NTAB[x0 + y1], d = NTAB[x1 + y1], p = a + (b - a) * u, q = c + (d - c) * u;
  return p + (q - p) * v;
}
const fbm = (x, y) => noise(x, y) * 0.53 + noise(x * 2.1 + 17, y * 2.1 + 5) * 0.29 + noise(x * 4.3 + 40, y * 4.3 + 71) * 0.18;

const _c = new THREE.Color();
const lin = (hex) => { _c.set(hex); return [_c.r, _c.g, _c.b]; };
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const jitter = (r, c, v = 0.1, w = 0.03) => { const k = 1 + r.range(-v, v), h = r.range(-w, w); return [c[0] * k * (1 + h), c[1] * k, c[2] * k * (1 - h)]; };

const UP3 = [0, 1, 0];
const PAL = {
  mud: ['#c4a274', '#b99566', '#cfb083', '#b18a5c', '#c8aa80', '#d6bd92', '#bb9b72', '#a8835a'].map(lin),
  limewash: ['#e6d8b9', '#dccaa4'].map(lin),
  roof: ['#c9ab7c', '#bf9f70', '#d3b88c', '#b89566'].map(lin),
  cityWall: lin('#c3a071'), gate: lin('#c7a576'),
  plaster: lin('#ddcfb0'), plasterWorn: lin('#bfa277'),
  earth: lin('#b3905f'), earthDark: lin('#93714a'),
  stone: ['#a79a82', '#b5a98f', '#978b75', '#bdb096', '#a08d6f', '#8d8372'].map(lin),
  wood: ['#6b4a2c', '#7d5a38', '#5a3d25'].map(lin),
  dark: lin('#24180f'),
  cloth: ['#e2d3b2', '#d8c69e', '#b5563a', '#4f6780', '#c98a3c', '#cdb88e', '#c9b78c', '#8f4a34'].map(lin),
  robe: ['#efe6d2', '#e6d8bb', '#d9c6a0', '#b8654a', '#c99a4e', '#6f7f92', '#a58a68', '#f2ead9', '#8a5b45'].map(lin),
  jar: ['#b8744a', '#c58558', '#a5623c', '#cf9a6c'].map(lin),
  skin: lin('#8f5f3f'), hair: lin('#20150f'),
  trim: ['#d9ccb0', '#c9b68e', '#94503a', '#566578', '#b08a48', '#8a7452', '#6e4634', '#e4dac4'].map(lin), // sashes, headcloths, woven bands
};

// ---------------------------------------------------------------------------------------------
// Geometry collector: many quads -> one mesh with colours and world-scale texture coordinates
// ---------------------------------------------------------------------------------------------
class Builder {
  constructor(colorSize = 3) { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = []; this.cs = colorSize; this.near = null; this.along = null; }
  // distance along a wall for the texture; walls built in short pieces set "along" so the pieces join up
  run(a, b, tx, tz) { if (this.along === null) return (p) => p[0] * tx + p[2] * tz; const sg = (b[0] - a[0]) * tx + (b[2] - a[2]) * tz < 0 ? -1 : 1, o = this.along; return (p) => o + sg * ((p[0] - a[0]) * tx + (p[2] - a[2]) * tz); }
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
  // corners in order round the quad; ca = colour of a and b, cc = colour of c and d
  quad(a, b, c, d, n, ca, cc = ca, scale = 4) {
    if (this.near && Math.max(this.near(a[0], a[2]), this.near(b[0], b[2])) > 0) return this.fine(a, b, c, d, n, ca, cc, scale);
    const flat = Math.abs(n[1]) > 0.7, h = Math.hypot(n[0], n[2]) || 1, tx = -n[2] / h, tz = n[0] / h;
    const run = this.run(a, b, tx, tz), put = (p, k) => (flat ? this.vert(p, n, p[0] / scale, p[2] / scale, k) : this.vert(p, n, run(p) / scale, p[1] / scale, k));
    const i = put(a, ca), j = put(b, ca), k = put(c, cc), l = put(d, cc);
    this.tri(i, j, k, a, b, c, n); this.tri(i, k, l, a, c, d, n);
  }
  // the same quad near a viewpoint: cut into small cells, gently uneven, with rain streaks.
  // The unevenness depends on position only, so neighbouring faces stay joined.
  fine(a, b, c, d, n, ca, cc, scale) {
    const L = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), cell = 0.9;
    const nu = Math.min(48, Math.max(1, Math.ceil(Math.max(L(a, b), L(d, c)) / cell))), nv = Math.min(40, Math.max(1, Math.ceil(Math.max(L(a, d), L(b, c)) / cell)));
    const flat = Math.abs(n[1]) > 0.7, h = Math.hypot(n[0], n[2]) || 1, tx = -n[2] / h, tz = n[0] / h, wall = Math.abs(n[1]) < 0.3;
    const e1 = flat ? [1, 0, 0] : [tx, 0, tz], e2 = flat ? [0, 0, 1] : [0, 1, 0], id = [], P = [], E = 0.12, run = this.run(a, b, tx, tz);
    const bump = (x, y, z) => { const o = uneven(x, y, z); return o[0] * n[0] + o[1] * n[1] + o[2] * n[2]; };
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = [0, 1, 2].map((k) => mix(mix(a[k], b[k], u), mix(d[k], c[k], u), v)), k = this.near(p[0], p[2]), o = uneven(p[0], p[1], p[2]), s = run(p);
      const b0 = bump(p[0], p[1], p[2]), g1 = (bump(p[0] + e1[0] * E, p[1] + e1[1] * E, p[2] + e1[2] * E) - b0) / E * k, g2 = (bump(p[0] + e2[0] * E, p[1] + e2[1] * E, p[2] + e2[2] * E) - b0) / E * k;
      const nn = [n[0] - e1[0] * g1 - e2[0] * g2, n[1] - e1[1] * g1 - e2[1] * g2, n[2] - e1[2] * g1 - e2[2] * g2], l = Math.hypot(...nn);
      let col = blend(ca, cc, v);
      if (wall) col = shade(col, 1 - k * (0.2 * smooth(0.55, 0.85, noise(s * 1.7 + 50, p[1] * 0.13)) - 0.1 * noise(s * 0.6, p[1] * 0.6 + 30)));
      const q = [p[0] + o[0] * k, p[1] + o[1] * k, p[2] + o[2] * k];
      P.push(q); id.push(flat ? this.vert(q, nn.map((w) => w / l), p[0] / scale, p[2] / scale, col) : this.vert(q, nn.map((w) => w / l), s / scale, p[1] / scale, col));
    }
    const w = nu + 1;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const A = j * w + i, B = A + 1, C = B + w, D2 = A + w;
      this.tri(id[A], id[B], id[C], P[A], P[B], P[C], n); this.tri(id[A], id[C], id[D2], P[A], P[C], P[D2], n);
    }
  }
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

const uneven = (x, y, z) => { // small smooth offset in metres
  const f = 0.85, a = x * f + z * 0.31, b = y * f, c = z * f - x * 0.27, w = 0.1;
  return [(noise(b + a * 0.4, c + 9) - 0.5) * w, (noise(a + 31, c + 57) - 0.5) * w * 1.6, (noise(b + 80 + c * 0.4, a + 15) - 0.5) * w];
};

// Instance collector. With hi and near given, instances close to a viewpoint go to the hi collector.
class Instances {
  constructor(near = null, radius = 0) { this.m = []; this.c = []; this.near = near; this.radius = radius; this.hi = near ? new Instances() : null; }
  add(matrix, color) { if (this.near && this.near(matrix.elements[12], matrix.elements[14]) < this.radius) { this.hi.add(matrix, color); return; } for (let i = 0; i < 16; i++) this.m.push(matrix.elements[i]); this.c.push(color[0], color[1], color[2]); }
  get count() { return this.m.length / 16; }
  mesh(geometry, material, cast = true, receive = true) {
    const mesh = new THREE.InstancedMesh(geometry, material, this.count);
    mesh.instanceMatrix.array.set(this.m);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.c), 3);
    mesh.castShadow = cast; mesh.receiveShadow = receive;
    return mesh;
  }
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _v = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
// Remove one side of a box that is never seen (3 = underside, 5 = back) to save triangles
function dropFace(g, side) { const n = g.index.count / 6, a = Array.from(g.index.array); a.splice(side * n, n); g.setIndex(a); g.clearGroups(); return g; }
function xf(x, y, z, sx, sy, sz, yaw = 0, pitch = 0, roll = 0) {
  _q.setFromEuler(_e.set(pitch, yaw, roll, 'YXZ'));
  return _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
}

// ---------------------------------------------------------------------------------------------
// Convex polygons in plan, as arrays of [x, z]
// ---------------------------------------------------------------------------------------------
const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return Math.abs(a) / 2; };
const centroid = (p) => { let x = 0, z = 0; for (const q of p) { x += q[0]; z += q[1]; } return [x / p.length, z / p.length]; };
function clip(poly, px, pz, nx, nz) { // keep the side the normal points to
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const da = (a[0] - px) * nx + (a[1] - pz) * nz, db = (b[0] - px) * nx + (b[1] - pz) * nz;
    if (da >= 0) out.push(a);
    if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]); }
  }
  return out;
}
const chunky = (p) => { let l = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; l += Math.hypot(a[0] - b[0], a[1] - b[1]); }); return p.length > 3 && area(p) * 2 / l > 1.55; }; // not a sliver or a triangle
function split(poly, px, pz, nx, nz, gap) {
  const g = gap / 2;
  return [clip(poly, px + nx * g, pz + nz * g, nx, nz), clip(poly, px - nx * g, pz - nz * g, -nx, -nz)];
}
function tidy(poly) { // drop very short edges and nearly straight corners
  let p = poly.filter((a, i) => { const b = poly[(i + 1) % poly.length]; return Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.7; });
  p = p.filter((b, i) => {
    const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length];
    const ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1];
    return Math.abs(ux * vz - uz * vx) / (Math.hypot(ux, uz) * Math.hypot(vx, vz) || 1) > 0.06;
  });
  return p;
}
function inset(poly, d) {
  const c = centroid(poly), n = poly.length, L = [];
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
    if ((c[0] - a[0]) * nx + (c[1] - a[1]) * nz < 0) { nx = -nx; nz = -nz; }
    L.push([nx, nz, nx * a[0] + nz * a[1] + d]);
  }
  return poly.map((p, i) => {
    const e = L[(i + n - 1) % n], f = L[i], det = e[0] * f[1] - e[1] * f[0];
    if (Math.abs(det) < 0.05) return [p[0] + f[0] * d, p[1] + f[1] * d];
    return [(e[2] * f[1] - e[1] * f[2]) / det, (e[0] * f[2] - e[2] * f[0]) / det];
  });
}
function inside(poly, x, z) {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], c = (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]);
    if (Math.abs(c) < 1e-9) continue;
    if (s === 0) s = Math.sign(c); else if (Math.sign(c) !== s) return false;
  }
  return true;
}
function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (arr) => { const h = []; for (const q of arr) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return half(p).concat(half(p.reverse()));
}
function rect(cx, cz, w, d, deg = 0) { // w along local x, d along local z
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
  return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, z]) => [cx + x * c - z * s, cz + x * s + z * c]);
}
function segDist(x, z, pts) {
  let best = 1e9;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1));
    best = Math.min(best, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t));
  }
  return best;
}
function curve(pts, step) { // smooth polyline resampled at an even step
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal');
  return c.getSpacedPoints(Math.max(2, Math.round(c.getLength() / step))).map((v) => [v.x, v.z]);
}

// ---------------------------------------------------------------------------------------------
// Site plan: outlines, heights, lanes, house plots
// ---------------------------------------------------------------------------------------------
function makeSite(ground) {
  const M = D.mound, W = D.lowerWall;
  const ell = (a, b, f) => (a * b) / Math.hypot(b * Math.cos(f), a * Math.sin(f));
  const wobble = (f) => 1 + 0.02 * Math.sin(3 * f + 1.1) + 0.012 * Math.sin(5 * f + 0.4) + 0.006 * Math.sin(9 * f + 2);
  const wrap = (d) => ((d + 180) % 360 + 360) % 360 - 180;
  const bulgeK = (f) => { const d = wrap(f / DEG); return smooth(W.bulgeFrom[0], W.bulgeFrom[1], d) * (1 - smooth(W.bulgeTo[0], W.bulgeTo[1], d)); };
  const Fr = (f) => ell(M.footHalfWidth, M.footHalfLength, f) * wobble(f);              // foot of the rampart
  const Cr = (f) => ell(M.crestHalfWidth, M.crestHalfLength, f) * wobble(f);            // outer face of the upper wall
  const Lr = (f) => Fr(f) + 2.6 + W.bulge * bulgeK(f) * (1 + 0.05 * Math.sin(4 * f + 1)); // outer face of the lower wall
  const at = (R, f, off = 0) => { const r = R(f) + off; return [r * Math.cos(f), r * Math.sin(f)]; };
  const normal = (R, f) => { const a = at(R, f - 0.004), b = at(R, f + 0.004), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  // angles spaced evenly along a long oval
  const spread = (n) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * Math.PI * 2 - Math.PI; return i === 0 || i === n ? (i ? Math.PI : -Math.PI) : Math.atan2(M.footHalfLength * Math.sin(t), M.footHalfWidth * Math.cos(t)); });

  // ground level along the lower wall, smoothed
  const raw = Array.from({ length: 360 }, (_, i) => { const p = at(Lr, i * DEG, 1.5); return ground(p[0], p[1]); });
  const gl = raw.map((_, i) => { let s = 0; for (let k = -7; k <= 7; k++) s += raw[(i + k + 360) % 360]; return s / 15; });
  const base = (f) => { const d = ((f / DEG) % 360 + 360) % 360, i = Math.floor(d); return mix(gl[i % 360], gl[(i + 1) % 360], d - i); };

  const gateF = D.gate.phi * DEG, lowGateF = D.lowerGate.phi * DEG;
  const foot = (f) => base(f) + mix(W.height - 0.15, 4.1, bulgeK(f));
  const crest = (f) => { const d = wrap(f / DEG - D.gate.phi); return M.crestHeight + 0.7 * Math.sin(2 * f + 0.6) + 0.35 * Math.sin(5 * f) - D.gate.crestDip * Math.exp(-(d * d) / 90); };
  const lowGate = at(Lr, lowGateF, -2.2);

  const springLevel = (() => { const f = Math.atan2(D.spring.z, D.spring.x), t = (Lr(f) - Math.hypot(D.spring.x, D.spring.z)) / (Lr(f) - Fr(f)); let y = mix(base(f) + 0.8, foot(f), t * t);
    for (let k = 0; k < 24; k++) for (const q of [0.6, 1, 1.45]) y = Math.max(y, ground(D.spring.x + Math.cos(k / 24 * 6.2832) * (D.spring.radiusX + 1.5) * q, D.spring.z + Math.sin(k / 24 * 6.2832) * (D.spring.radiusZ + 1.5) * q) + 0.14); // clear of the real terrain all round
    return y;
  })();
  function height(x, z) {
    const r = Math.hypot(x, z), f = Math.atan2(z, x), L = Lr(f);
    if (r >= L) return ground(x, z);
    const F = Fr(f), C = Cr(f);
    if (r >= F) { // lower town: nearly level, rising towards the rampart
      const t = (L - r) / (L - F), k = bulgeK(f), g = ground(x, z);
      let h = mix(base(f) + mix(W.height - 0.4, 0.8, k), foot(f), mix(t, t * t, k));
      h = mix(h, g + 0.15, Math.exp(-(((x - lowGate[0]) ** 2 + (z - lowGate[1]) ** 2) / 90)));
      const P = D.spring, k2 = 1 - smooth(1.4, 2.3, Math.hypot((x - P.x) / (P.radiusX + 1.5), (z - P.z) / (P.radiusZ + 1.5)));
      if (k2 > 0) h = mix(h, springLevel, k2); // level ground round the basin
      return Math.max(h, g + 0.12);
    }
    if (r >= C) { const t = (F - r) / (F - C); return mix(foot(f), crest(f), t); }
    const t = 1 - r / C, S = M.springHill, N = M.northRise, e = smooth(0.02, 0.35, t);
    let h = mix(crest(f), M.summitHeight, smooth(0, 0.62, t));
    h += e * S.height * Math.exp(-(((x - S.x) / S.radiusX) ** 2) - ((z - S.z) / S.radiusZ) ** 2);
    h += e * N.height * Math.exp(-(((x - N.x) / N.radiusX) ** 2) - ((z - N.z) / N.radiusZ) ** 2);
    return h + e * (fbm(x * 0.035 + 9, z * 0.035 + 4) - 0.5) * 2.4;
  }

  // Ramp: its inner edge is the line on the rampart where the slope reaches the road's own level
  const r0 = D.ramp.startPhi * DEG, r1 = gateF + 3.5 * DEG;
  const rampY = (f) => mix(foot(r0) + 0.1, crest(gateF), smooth(-0.12, 1, clamp((f - r0) / (gateF - 2.5 * DEG - r0))));
  const rampIn = (f) => { const t = clamp((rampY(f) - foot(f)) / (crest(f) - foot(f))); return mix(Fr(f), Cr(f), t); };

  // Roads and channels
  const gatePt = at(Cr, gateF), gateN = normal(Cr, gateF), lgN = normal(Lr, lowGateF), spring = D.spring;
  const lg = (d) => [lowGate[0] + lgN[0] * d, lowGate[1] + lgN[1] * d];
  const outside = curve([lg(0), lg(18), lg(48), [318, 226], [430, 322], [600, 430]], 4);
  const terrace = curve([lg(0), lg(-14), at(Fr, r0 - 0.1, 24), at(Fr, r0 - 0.02, 2.6)], 2);
  const fork = Math.floor(terrace.length * 0.42);
  const springRoad = curve([terrace[fork], [mix(terrace[fork][0], spring.x + 3, 0.5) + 5, mix(terrace[fork][1], spring.z + 12, 0.5)], [spring.x + 1, spring.z + 12]], 2.5);
  const lgP = (d, s) => [lowGate[0] + lgN[0] * d - lgN[1] * s, lowGate[1] + lgN[1] * d + lgN[0] * s];
  const channels = [
    curve([[spring.x + 8, spring.z + 1], [132, 13], [165, 15], [225, 6], [310, 26], [420, 8], [580, 30]], 4),
    curve([[spring.x + 6, spring.z + 5], [136, 38], [176, 58], [215, 78], [290, 122], [400, 172], [560, 262]], 4),
    curve([[192, 11], [222, -28], [285, -72], [380, -110], [520, -150]], 4),
  ];
  if (D.stands.roadsideDitch) channels.push(curve([[177, 59.5], [170, 72], [165, 86], lgP(37, -9), lgP(48, -9.5), [262, 170], [330, 214], [440, 300]], 4));
  // viewpoints; sight() is true in the wedge that must stay open in front of each one
  const T = D.stands, gateStand = lgP(T.gate.out, T.gate.side), stands = [
    { id: 'gate', name: 'At the city gate', x: gateStand[0], z: gateStand[1], at: lgP(0, -1), pitch: 7, lift: 0.27, open: 0.36, reach: 26 },
    { id: 'spring', name: 'By the spring', x: T.spring.x, z: T.spring.z, at: [40, -4], pitch: 7, lift: 0.2, open: 0.36, reach: 64 },
  ].map(({ at: q, ...o }) => ({ ...o, y: 0, yaw: ((Math.atan2(q[0] - o.x, -(q[1] - o.z)) / DEG) + 360) % 360, dx: q[0] - o.x, dz: q[1] - o.z }));
  stands.forEach((o) => { o.y = height(o.x, o.z) + o.lift + T.eye; });
  const near = (x, z) => Math.min(Math.hypot(x - stands[0].x, z - stands[0].z), Math.hypot(x - stands[1].x, z - stands[1].z));
  const sight = (x, z, pad = 1.5) => stands.some((o) => { const l = Math.hypot(o.dx, o.dz), u = ((x - o.x) * o.dx + (z - o.z) * o.dz) / l, v = ((x - o.x) * o.dz - (z - o.z) * o.dx) / l; return u > 0 && u < o.reach && Math.abs(v) < u * o.open + pad; });
  // where the first two pass under the lower wall
  const culverts = channels.slice(0, 2).map((c) => c.find((p) => Math.hypot(p[0], p[1]) > Lr(Math.atan2(p[1], p[0])) - 0.6)).map((p) => { const f = Math.atan2(p[1], p[0]); return { f, p: at(Lr, f), n: normal(Lr, f) }; });

  // ---- plots ----
  const r = rng(1550), lanes = [], plots = [];
  const lw = D.houses.laneWidths;
  function cut(poly, px, pz, nx, nz, gap) {
    if (gap >= 1.6) { // remember the lane's centre line for people
      const strip = clip(clip(poly, px + nx * 0.05, pz + nz * 0.05, -nx, -nz), px - nx * 0.05, pz - nz * 0.05, nx, nz);
      if (strip.length > 2) {
        const s = strip.map((p) => [p[0] * -nz + p[1] * nx, p]).sort((a, b) => a[0] - b[0]);
        lanes.push({ a: s[0][1], b: s[s.length - 1][1], width: gap });
      }
    }
    return split(poly, px, pz, nx, nz, gap);
  }
  function divide(poly, zone) {
    if (poly.length < 3) return;
    const A = area(poly);
    if (A < 9) return;
    if (A < r.range(D.houses.minArea, D.houses.maxArea) * 1.35) { const t = tidy(poly); if (t.length > 2 && area(t) > 13 && chunky(t)) plots.push({ poly: t, zone }); return; }
    let el = 0, ex = 1, ez = 0;
    poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > el) { el = l; ex = (b[0] - a[0]) / l; ez = (b[1] - a[1]) / l; } });
    const ext = (x, z) => { let lo = 1e9, hi = -1e9; for (const p of poly) { const d = p[0] * x + p[1] * z; lo = Math.min(lo, d); hi = Math.max(hi, d); } return [lo, hi]; };
    const e1 = ext(ex, ez), e2 = ext(-ez, ex); let nx = ex, nz = ez, e = e1;
    if (e2[1] - e2[0] > e1[1] - e1[0]) { nx = -ez; nz = ex; e = e2; }
    const c = centroid(poly), along = mix(e[0], e[1], r.range(0.38, 0.62)) - (c[0] * nx + c[1] * nz);
    const j = r.range(-0.13, 0.13), cj = Math.cos(j), sj = Math.sin(j), mx = nx * cj - nz * sj, mz = nx * sj + nz * cj;
    const gap = A > 2300 ? lw[0] * r.range(0.85, 1.1) : A > 950 ? lw[1] * r.range(0.85, 1.2) : A > 360 ? lw[2] * r.range(0.8, 1.2) : r() < 0.12 ? 1.2 : 0;
    for (const q of cut(poly, c[0] + nx * along, c[1] + nz * along, mx, mz, gap)) divide(q, zone);
  }
  // Summit: gate street first, then the palace plot, then free subdivision
  const oval = hull(spread(44).map((f) => at(Cr, f, -(D.cityWall.thickness + 3.6))));
  const P = D.palace, pc = Math.cos(P.rotation * DEG), ps = Math.sin(P.rotation * DEG);
  const [south, north] = cut(oval, gatePt[0], gatePt[1], -gateN[1], gateN[0], 4.6).sort((a, b) => centroid(b)[1] - centroid(a)[1]);
  divide(south, 'summit');
  const hw = P.width / 2 + 1.8, hd = P.depth / 2 + 1.8, pl = (x, z) => [P.x + x * pc - z * ps, P.z + x * ps + z * pc];
  let q = pl(0, hd), a, b;
  [a, b] = cut(north, q[0], q[1], -ps, pc, 3.6);
  cut(a, -1, 62, Math.cos(0.12), Math.sin(0.12), 3.8).forEach((x) => divide(x, 'summit'));
  q = pl(0, -hd); [a, b] = cut(b, q[0], q[1], ps, -pc, 3.6);
  cut(a, -6, -80, Math.cos(-0.1), Math.sin(-0.1), 3.4).forEach((x) => divide(x, 'summit'));
  q = pl(-hw, 0); [a, b] = cut(b, q[0], q[1], -pc, -ps, 3.4); divide(a, 'summit');
  q = pl(hw, 0); [a] = split(b, q[0], q[1], pc, ps, 1); divide(a, 'summit');

  // Lower town, from the foot of the rampart out to the lower wall (houses stand against the wall)
  for (let f = -70 * DEG; f < 118 * DEG;) {
    const p0 = at(Lr, f); let g = f;
    while (g < f + 0.7 && Math.hypot(at(Lr, g)[0] - p0[0], at(Lr, g)[1] - p0[1]) < 41) g += 0.004;
    const clear = g > r0 - 0.03 && f < r1 + 0.05 ? 8.8 : 3.6, wall = -(1.35 + D.cityWall.thickness + 0.35), m0 = 1.3 / Fr(f), m1 = 1.3 / Lr(f);
    const ok = (k) => Lr(k) - Fr(k) > clear + 12;
    if (ok(f) && ok(g)) divide(hull([at(Fr, f + m0, clear), at(Fr, (f + g) / 2, clear), at(Fr, g - m0, clear), at(Lr, g - m1, wall), at(Lr, (f + g) / 2, wall), at(Lr, f + m1, wall)]), 'lower');
    f = g;
  }
  // a few farmsteads outside the walls
  const comp = [];
  for (let i = 0; i < 900 && comp.length < D.counts.outerCompounds; i++) {
    const x = r.range(150, 330), z = r.range(-150, 230), f = Math.atan2(z, x);
    if (Math.hypot(x, z) < Lr(f) + 20) continue;
    if ([outside, ...channels].some((p) => segDist(x, z, p) < 15) || comp.some((k) => Math.hypot(k[0] - x, k[1] - z) < 32) || near(x, z) < 34) continue;
    comp.push([x, z]);
    divide(rect(x, z, r.range(11, 17), r.range(11, 19), r.range(-40, 40)), 'outer');
  }
  const kept = plots.filter((p) => {
    const c = centroid(p.poly); p.c = c;
    p.rad = Math.max(...p.poly.map((v) => Math.hypot(v[0] - c[0], v[1] - c[1])));
    if (Math.hypot(c[0] - gatePt[0], c[1] - gatePt[1]) < 17) return false; // small square inside the gate
    if (p.zone === 'lower') {
      const n = p.poly.length, test = [c]; p.poly.forEach((v, i) => { const w = p.poly[(i + 1) % n]; test.push(v, [mix(v[0], w[0], 0.5), mix(v[1], w[1], 0.5)], [mix(v[0], c[0], 0.5), mix(v[1], c[1], 0.5)]); });
      if (test.some((v) => segDist(v[0], v[1], terrace) < 2.7 || segDist(v[0], v[1], springRoad) < 2.2 || channels.some((k) => segDist(v[0], v[1], k) < 1.7) || Math.hypot((v[0] - spring.x) / (spring.radiusX + 8), (v[1] - spring.z) / (spring.radiusZ + 8)) < 1)) return false;
      if (Math.hypot(c[0] - lowGate[0], c[1] - lowGate[1]) < 13 || test.some((v) => near(v[0], v[1]) < 4.5) || sight(c[0], c[1], -1)) return false;
    }
    return true;
  });
  return { ground, height, Fr, Cr, Lr, at, normal, spread, base, foot, crest, bulgeK, gateF, lowGateF, gatePt, gateN, lowGate, lgN, rampY, rampIn, r0, r1, outside, terrace, fork, springRoad, channels, culverts, lanes, plots: kept, compounds: comp, stands, near, sight, lgP };
}

// ---------------------------------------------------------------------------------------------
// Textures and materials
// ---------------------------------------------------------------------------------------------
function makeTexture(size, fn) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const v = clamp(fn(x / size, y / size)) * 255, i = (y * size + x) * 4;
    data[i] = v; data[i + 1] = v; data[i + 2] = v; data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
// Colour and normal map from one description. fn(u, v, out) sets out[0] = brightness, out[1] = warmth
// (-1 grey .. 1 orange) and out[2] = height in metres; stamp(px) may draw straw, stones and cracks on top.
async function makeSurface(S, tile, fn, stamp, strength = 1) {
  const A = new Float32Array(S * S), W = new Float32Array(S * S), H = new Float32Array(S * S), o = [0, 0, 0];
  for (let y = 0, i = 0; y < S; y++, await breathe()) for (let x = 0; x < S; x++, i++) { fn(x / S, y / S, o); A[i] = o[0]; W[i] = o[1]; H[i] = o[2]; }
  const at = (x, y) => ((y % S + S) % S) * S + (x % S + S) % S;
  await breathe(); stamp?.({ A, W, H, at, S, m: S / tile });
  const col = new Uint8Array(S * S * 4), nor = new Uint8Array(S * S * 4), k = strength * S / tile / 2;
  for (let y = 0, i = 0; y < S; y++, await breathe()) for (let x = 0; x < S; x++, i++) {
    const a = A[i] * 255, w = W[i], q = i * 4; col[q] = clamp(a * (1 + 0.1 * w), 0, 255); col[q + 1] = clamp(a, 0, 255); col[q + 2] = clamp(a * (1 - 0.2 * w), 0, 255); col[q + 3] = 255;
    const nx = (H[y * S + (x + S - 1) % S] - H[y * S + (x + 1) % S]) * k, ny = (H[((y + S - 1) % S) * S + x] - H[((y + 1) % S) * S + x]) * k, l = 127 / Math.sqrt(1 + nx * nx + ny * ny);
    nor[q] = 128 + nx * l; nor[q + 1] = 128 + ny * l; nor[q + 2] = 128 + l; nor[q + 3] = 255;
  }
  return [col, nor].map((d) => { const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; });
}
// drawing on a surface; positions and sizes in metres
const stampLine = ({ A, W, H, at, m }, x, y, ang, len, half, da, dw, dh) => { // straw, scratches
  const c = Math.cos(ang), s = Math.sin(ang), n = Math.ceil(len * m), w = Math.max(0, Math.round(half * m));
  for (let i = 0; i < n; i++) for (let j = -w; j <= w; j++) { const k = at(Math.round(x * m + c * i - s * j), Math.round(y * m + s * i + c * j)); A[k] += da; W[k] += dw; H[k] = H[k] + dh; }
};
const stampStone = ({ A, W, H, at, m }, x, y, rx, ry, ang, tone, warm, rise) => {
  const c = Math.cos(ang), s = Math.sin(ang), R = Math.ceil(Math.max(rx, ry) * m), X = Math.round(x * m), Y = Math.round(y * m);
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    const u = (i * c + j * s) / m / rx, v = (-i * s + j * c) / m / ry, d = u * u + v * v, k = at(X + i, Y + j);
    if (d < 1) { const q = Math.sqrt(1 - d); A[k] = tone * (0.82 + 0.18 * q); W[k] = warm; H[k] += rise * q; } else if (d < 1.5) A[k] *= 0.88;
  }
};
const stampCrack = (px, r, x, y, len, da, dh, wander = 0.45) => {
  let a = r() * 6.28; const { A, H, at, m } = px;
  for (let i = 0; i < len * m; i++) { a += r.range(-wander, wander); x += Math.cos(a) / m; y += Math.sin(a) / m; const X = Math.round(x * m), Y = Math.round(y * m); for (const [i2, q] of [[0, 1], [1, 0.5]]) { const k = at(X + i2, Y); A[k] += da * q; H[k] += dh * q; } if (r() < 0.006 && len > 0.4) stampCrack(px, r, x, y, len * 0.4, da, dh, wander); }
};
// world-space texture on three planes, for stones that have no texture coordinates of their own
function triplanar(mat, [tex, nrm], scale, perInstance, strength = 1) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uDet: { value: tex }, uDetN: { value: nrm } });
    sh.vertexShader = 'varying vec3 vDet;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 detP = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        detP = instanceMatrix * detP;
        ${perInstance ? 'detP.xyz += fract(instanceMatrix[3].xyz * 7.31) * 5.0;' : ''}
      #endif
      vDet = detP.xyz * ${scale.toFixed(3)};`);
    sh.fragmentShader = 'varying vec3 vDet; uniform sampler2D uDet, uDetN;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 detN = inverseTransformDirection(normalize(vNormal), viewMatrix), detW = pow(abs(detN), vec3(5.0)); detW /= detW.x + detW.y + detW.z;
      diffuseColor.rgb *= texture2D(uDet, vDet.zy).rgb * detW.x + texture2D(uDet, vDet.xz).rgb * detW.y + texture2D(uDet, vDet.xy).rgb * detW.z;`)
      .replace('#include <normal_fragment_maps>', `
      vec3 dx_ = texture2D(uDetN, vDet.zy).xyz * 2.0 - 1.0, dy_ = texture2D(uDetN, vDet.xz).xyz * 2.0 - 1.0, dz_ = texture2D(uDetN, vDet.xy).xyz * 2.0 - 1.0;
      normal = normalize((viewMatrix * vec4(detN + ${strength.toFixed(2)} * (vec3(0.0, dx_.y, dx_.x) * detW.x + vec3(dy_.x, 0.0, dy_.y) * detW.y + vec3(dz_.xy, 0.0) * detW.z), 0.0)).xyz);`);
  };
  return mat;
}
async function makeMaterials(uTime) {
  const S = 256, n = (u, v, f) => noise(u * f, v * f, f), r = rng(515);
  // mud plaster, 4 m square: smooth where it survives, brick courses and joints where it has fallen off
  const mud = await makeSurface(1024, 4, (u, v, o) => {
    const fine = n(u, v, 210), mid = n(u, v, 40), blot = n(u, v, 5) * 0.5 + n(u, v, 13) * 0.32 + mid * 0.18, e = smooth(0.565, 0.6, blot);
    const row = v * 24, ri = Math.floor(row), col = u * 10 + (ri % 2) * 0.5 + (mid - 0.5) * 0.06, ci = Math.floor(col), fy = row - ri, fx = col - ci;
    const joint = Math.max(1 - smooth(0.05, 0.13, Math.min(fy, 1 - fy)), 1 - smooth(0.02, 0.055, Math.min(fx, 1 - fx))), id = NTAB[(ri * 57 + (ci % 10) * 13) & 65535];
    const plaster = 0.83 + (n(u, v, 9) - 0.5) * 0.2 + (mid - 0.5) * 0.1 + (fine - 0.5) * 0.07, brick = 0.7 + (id - 0.5) * 0.14 + (fine - 0.5) * 0.12 - joint * 0.16;
    o[0] = mix(plaster, brick, e); o[1] = mix(0, (id - 0.4) * 0.9, e); o[2] = mix(0.02 + (n(u, v, 18) - 0.5) * 0.012 + (fine - 0.5) * 0.003, 0.008 - joint * 0.013 + (mid - 0.5) * 0.005 + (fine - 0.5) * 0.004, e);
  }, (px) => {
    for (let i = 0; i < 5200; i++) stampLine(px, r() * 4, r() * 4, r() * 6.28, r.range(0.012, 0.045), 0, r() < 0.7 ? 0.1 : -0.12, 0.25, 0.0008);
    for (let i = 0; i < 700; i++) { const q = r.range(0.004, 0.011); stampStone(px, r() * 4, r() * 4, q, q * 0.8, r() * 3, r.range(0.55, 0.95), -0.4, 0.003); }
    for (let i = 0; i < 26; i++) stampCrack(px, r, r() * 4, r() * 4, r.range(0.4, 1.5), -0.24, -0.004);
  }, 0.6);
  // lime plaster of the rampart, about 13 m square: rain streaks down the slope
  const plaster = await makeSurface(512, 13, (u, v, o) => {
    const streak = noise(u * 46, v * 3, 46, 3) * 0.55 + noise(u * 20, v * 2, 20, 2) * 0.45, fine = n(u, v, 150);
    o[0] = 0.88 + (n(u, v, 6) - 0.5) * 0.12 + (n(u, v, 60) - 0.5) * 0.08 + (fine - 0.5) * 0.07 + (streak - 0.5) * 0.16 - smooth(0.5, 0.85, n(u, v, 9) * 0.35 + streak * 0.65) * 0.22; o[1] = (streak - 0.5) * 0.6; o[2] = (n(u, v, 60) - 0.5) * 0.05 + (streak - 0.5) * 0.12 + (fine - 0.5) * 0.03;
  }, (px) => { for (let i = 0; i < 24; i++) stampCrack(px, r, r() * 13, r() * 13, r.range(1, 4), -0.11, -0.02, 0.3); });
  const dirtTex = makeTexture(S, (u, v) => 0.82 + (n(u, v, 7) - 0.5) * 0.3 + (n(u, v, 25) - 0.5) * 0.22 + (n(u, v, 100) - 0.5) * 0.22);
  // trodden earth, 2.6 m square, used only near the viewpoints
  const soil = await makeSurface(1024, 2.6, (u, v, o) => {
    const a = n(u, v, 6), b = n(u, v, 23), c = n(u, v, 90), d = n(u, v, 251);
    o[0] = 0.8 + (a - 0.5) * 0.14 + (b - 0.5) * 0.13 + (c - 0.5) * 0.14 + (d - 0.5) * 0.16; o[1] = (b - 0.5) * 0.5; o[2] = a * 0.02 + b * 0.012 + c * 0.0045 + d * 0.0025;
  }, (px) => {
    for (let i = 0; i < 1500; i++) { const q = 0.003 + 0.017 * Math.pow(r(), 5); stampStone(px, r() * 2.6, r() * 2.6, q, q * r.range(0.6, 1), r() * 3, r.range(0.6, 1), r.range(-0.7, 0.2), q * 0.6); }
    for (let i = 0; i < 420; i++) stampLine(px, r() * 2.6, r() * 2.6, r() * 6.28, r.range(0.02, 0.07), 0, 0.16, 0.5, 0.001);
  });
  // weathered limestone, 2 m square
  const rock = await makeSurface(512, 2, (u, v, o) => {
    const a = n(u, v, 4), b = n(u, v, 14), c = n(u, v, 50), d = n(u, v, 160), pit = smooth(0.66, 0.8, n(u + 0.3, v, 34)), lichen = smooth(0.62, 0.72, b * 0.6 + a * 0.4);
    o[0] = 0.92 + (a - 0.5) * 0.25 + (b - 0.5) * 0.16 + (c - 0.5) * 0.14 + (d - 0.5) * 0.16 - pit * 0.13 - lichen * 0.14; o[1] = (a - 0.5) * 1.3 - lichen * 0.4; o[2] = a * 0.03 + b * 0.028 + c * 0.01 + d * 0.004 - pit * 0.007;
  }, (px) => { for (let i = 0; i < 22; i++) stampCrack(px, r, r() * 2, r() * 2, r.range(0.3, 1.2), -0.25, -0.008); });
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, vertexColors: true, ...o });
  const plant = std({ side: THREE.DoubleSide, roughness: 0.8 });
  plant.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float swayK = smoothstep(2.0, 10.0, position.y) * 0.16 + length(position.xz) * 0.012;
        float swayP = instanceMatrix[3].x * 0.07 + instanceMatrix[3].z * 0.05;
        transformed.x += swayK * (sin(uTime * 1.1 + swayP) + 0.4 * sin(uTime * 2.7 + swayP * 3.0 + position.z));
        transformed.y += length(position.xz) * 0.02 * sin(uTime * 1.9 + swayP + position.x * 1.3);
      #endif`);
    // leaves keep their own (rounded) normals on both sides
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
  };
  const mudMat = std({ map: mud[0], normalMap: mud[1] });
  mudMat.onBeforeCompile = (sh) => { // two readings of the texture, shifted by whole bricks and mixed in large patches, hide the 4 m repeat
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
      vec2 uv2 = vMapUv + vec2(0.4, 0.5); float swap = smoothstep(0.73, 0.83, texture2D(map, vMapUv * vec2(0.057, 0.091) + 0.13, 1.0).g);
      diffuseColor.rgb *= mix(texture2D(map, vMapUv).rgb, texture2D(map, uv2).rgb, swap) * mix(vec3(1.0), texture2D(map, vMapUv * 0.173 + 0.37).rgb * 1.24, 0.6);`)
      .replace('#include <normal_fragment_maps>', `
      vec3 mapN = mix(texture2D(normalMap, vNormalMapUv).xyz, texture2D(normalMap, vNormalMapUv + vec2(0.4, 0.5)).xyz, swap) * 2.0 - 1.0; normal = normalize(tbn * mapN);`);
  };
  const ground = std({ map: soil[0], normalMap: soil[1], normalScale: new THREE.Vector2(1.1, 1.1), transparent: true, depthWrite: false, roughness: 1 });
  ground.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= mix(vec3(1.0), texture2D(map, vMapUv.yx * 0.23 + 0.11).rgb * 1.24, 0.7) * 1.16;');
  };
  // palm trunk: overlapping stubs of old leaves in a diamond pattern
  const barkTex = await makeSurface(256, 1.05, (u, v, o) => {
    const a = u * 5 + v * 7, b = u * 5 - v * 7, fa = a - Math.floor(a), fb = b - Math.floor(b), up = (fa + 1 - fb) / 2, side = Math.abs(fa + fb - 1), id = NTAB[((Math.floor(a) % 35 + 35) % 35 * 61 + (Math.floor(b) % 35 + 35) % 35 * 7) & 65535];
    const edge = smooth(0.02, 0.16, Math.min(fa, 1 - fb)) * smooth(0, 0.1, Math.min(fb, 1 - fa)), fib = noise(u * 90, v * 14, 90, 14);
    o[0] = (0.42 + 0.5 * up * edge + (id - 0.5) * 0.2 - side * 0.12) * (0.82 + 0.36 * fib); o[1] = (id - 0.5) * 0.8; o[2] = 0.05 * up * edge + fib * 0.006;
  }, null, 0.8);
  const bark = std({ map: barkTex[0], normalMap: barkTex[1] }); bark.onBeforeCompile = plant.onBeforeCompile;
  const wood = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  wood.onBeforeCompile = (sh) => { // grain along the longest side of each piece
    sh.uniforms.uDet = { value: rock[0] };
    sh.vertexShader = 'varying vec3 vGrain;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 gs = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), gp = position * gs;
      vGrain = (gs.y > gs.x && gs.y > gs.z ? gp.yxz : gs.z > gs.x ? gp.zxy : gp) + fract(instanceMatrix[3].xyz * 3.7);`);
    sh.fragmentShader = 'varying vec3 vGrain; uniform sampler2D uDet;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float grain = texture2D(uDet, vec2(vGrain.x * 0.09, (vGrain.y + vGrain.z) * 1.7)).g, grain2 = texture2D(uDet, vec2(vGrain.x * 0.3, (vGrain.y - vGrain.z) * 6.0)).g;
      diffuseColor.rgb *= clamp(1.0 + (grain - 0.85) * 2.2 + (grain2 - 0.85) * 1.2, 0.35, 1.5);`);
  };
  const waterMat = std({ roughness: 0.12 });
  waterMat.onBeforeCompile = (sh) => { // ripples, and a sky reflected more strongly at a shallow angle
    Object.assign(sh.uniforms, { uTime, uDetN: { value: rock[1] } });
    sh.vertexShader = 'varying vec3 vWat;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWat = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vWat; uniform sampler2D uDetN; uniform float uTime;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', `
      vec2 w1 = texture2D(uDetN, vWat.xz * 0.21 + vec2(uTime * 0.021, uTime * 0.013)).xy - 0.5, w2 = texture2D(uDetN, vWat.zx * 0.34 + vec2(-uTime * 0.017, uTime * 0.025)).xy - 0.5, rip = (w1 + w2) * 0.17;
      vec3 watN = normalize(vec3(rip.x, 1.0, rip.y)); normal = normalize((viewMatrix * vec4(watN, 0.0)).xyz);`)
      .replace('#include <opaque_fragment>', `
      vec3 watV = normalize(cameraPosition - vWat), watR = reflect(-watV, watN); float up = max(watR.y, 0.0);
      vec3 sky = mix(vec3(0.50, 0.60, 0.70), vec3(0.16, 0.33, 0.62), pow(smoothstep(0.0, 0.75, up), 0.6)); // same colours as the film's sky
      float az = atan(watR.z, watR.x), tall = texture2D(uDetN, vec2(az * 0.7, 0.37), 3.0).x + texture2D(uDetN, vec2(az * 0.25, 0.81), 3.0).x - 1.0; // uneven skyline of palms, banks and walls
      sky = mix(mix(vec3(0.15, 0.17, 0.09), vec3(0.36, 0.32, 0.23), smoothstep(-0.12, 0.12, tall)), sky, smoothstep(0.10, 0.38, up + tall * 0.2));
      outgoingLight = mix(outgoingLight, sky, 0.04 + 0.86 * pow(1.0 - max(dot(watV, watN), 0.0), 3.0));
      #include <opaque_fragment>`);
  };
  return {
    ground, wood, bark, stone: triplanar(new THREE.MeshStandardMaterial({ roughness: 0.95 }), rock, 0.5, true, 0.8),
    clay: triplanar(new THREE.MeshStandardMaterial({ roughness: 0.85 }), soil, 0.9, true, 0.35), uTime,
    mud: mudMat,
    plaster: std({ map: plaster[0], normalMap: plaster[1], roughness: 0.85 }),
    dirt: std({ map: dirtTex }),
    rock: new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }),
    plain: new THREE.MeshStandardMaterial({ roughness: 0.9 }),
    painted: std({}),
    cloth: std({ side: THREE.DoubleSide }),
    drape: std({ transparent: true, depthWrite: false, map: dirtTex }),
    water: waterMat,
    plant,
  };
}

// ---------------------------------------------------------------------------------------------
// Building blocks
// ---------------------------------------------------------------------------------------------
// Solid mudbrick block with a flat roof behind a parapet. bottom(x,z) = where the walls end below ground.
function block(b, poly, bottom, top, col, { parapet = 0, thick = 0.32, roof = col, rnd = null, foot = 0.68, sharp = false } = {}) {
  let n = poly.length; const c = centroid(poly), low = shade(col, foot);
  let tops = poly.map(() => top + parapet + (rnd && parapet ? rnd.range(-0.07, 0.09) : 0));
  let inn = parapet ? inset(poly, thick) : poly;
  if (parapet && !sharp && b.near && b.near(c[0], c[1]) > 0) { // worn, rounded corners close to a viewpoint
    const P = [], T = [], I = [];
    poly.forEach((q, i) => {
      const a = poly[(i + n - 1) % n], d = poly[(i + 1) % n], la = Math.hypot(a[0] - q[0], a[1] - q[1]), ld = Math.hypot(d[0] - q[0], d[1] - q[1]), k = Math.min(0.24, la * 0.2, ld * 0.2);
      const A = [q[0] + (a[0] - q[0]) / la * k, q[1] + (a[1] - q[1]) / la * k], B = [q[0] + (d[0] - q[0]) / ld * k, q[1] + (d[1] - q[1]) / ld * k], M = [(A[0] + B[0]) * 0.25 + q[0] * 0.5, (A[1] + B[1]) * 0.25 + q[1] * 0.5];
      for (const v of [A, M, B]) { P.push(v); T.push(tops[i]); I.push(inn[i]); }
    });
    poly = P; tops = T; inn = I; n = P.length;
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, p = poly[i], q = poly[j], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    let nx = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l;
    if ((p[0] - c[0]) * nx + (p[1] - c[1]) * nz < 0) { nx = -nx; nz = -nz; }
    b.quad([p[0], bottom(p[0], p[1]), p[1]], [q[0], bottom(q[0], q[1]), q[1]], [q[0], tops[j], q[1]], [p[0], tops[i], p[1]], [nx, 0, nz], low, col);
    if (parapet) {
      const s = inn[i], t = inn[j];
      b.quad([p[0], tops[i], p[1]], [q[0], tops[j], q[1]], [t[0], tops[j], t[1]], [s[0], tops[i], s[1]], [0, 1, 0], shade(col, 1.08));
      b.quad([s[0], top, s[1]], [t[0], top, t[1]], [t[0], tops[j], t[1]], [s[0], tops[i], s[1]], [-nx, 0, -nz], shade(col, 0.72), shade(col, 0.95));
    }
  }
  const cc = centroid(inn), up = [0, 1, 0], edge = shade(roof, parapet ? 0.8 : 1);
  const m = b.vert([cc[0], top, cc[1]], up, cc[0] / 4, cc[1] / 4, roof);
  const ring = inn.map((p) => b.vert([p[0], top, p[1]], up, p[0] / 4, p[1] / 4, edge));
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; b.tri(m, ring[i], ring[j], [cc[0], top, cc[1]], [inn[i][0], top, inn[i][1]], [inn[j][0], top, inn[j][1]], up); }
}
// Low wall round a yard
function yardWall(b, poly, H, h, col) {
  const inn = inset(poly, 0.34), n = poly.length, c = centroid(poly);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, p = poly[i], q = poly[j], s = inn[i], t = inn[j], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    let nx = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l;
    if ((p[0] - c[0]) * nx + (p[1] - c[1]) * nz < 0) { nx = -nx; nz = -nz; }
    const y0 = H(p[0], p[1]), y1 = H(q[0], q[1]), t0 = y0 + h, t1 = y1 + h;
    b.quad([p[0], y0 - 1, p[1]], [q[0], y1 - 1, q[1]], [q[0], t1, q[1]], [p[0], t0, p[1]], [nx, 0, nz], shade(col, 0.65), col);
    b.quad([p[0], t0, p[1]], [q[0], t1, q[1]], [t[0], t1, t[1]], [s[0], t0, s[1]], [0, 1, 0], shade(col, 1.08));
    b.quad([s[0], y0 - 1, s[1]], [t[0], y1 - 1, t[1]], [t[0], t1, t[1]], [s[0], t0, s[1]], [-nx, 0, -nz], shade(col, 0.6), shade(col, 0.95));
  }
}
function edgeInfo(poly, i) {
  const c = centroid(poly), p = poly[i], q = poly[(i + 1) % poly.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  const dx = (q[0] - p[0]) / len, dz = (q[1] - p[1]) / len;
  let nx = dz, nz = -dx; if ((p[0] - c[0]) * nx + (p[1] - c[1]) * nz < 0) { nx = -nx; nz = -nz; }
  return { p, q, len, dx, dz, nx, nz, yaw: Math.atan2(-dz, dx), mid: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] };
}
function strut(ctx, a, b, th, col) { // thin pole between two points
  _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = _v.length(); _q2.setFromUnitVectors(UP, _v.normalize());
  (ctx.site.near(a[0], a[2]) < D.stands.detailRadius ? ctx.logs : ctx.boxes).add(_m.compose(_p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), _q2, _s.set(th, l, th)), col);
}
function beamsAlong(ctx, r, e, y, spacing = 1.35, out = 0.34) {
  const n = Math.floor((e.len - 0.6) / spacing);
  for (let i = 0; i <= n; i++) {
    const s = 0.4 + (e.len - 0.8) * (n ? i / n : 0.5) + r.range(-0.08, 0.08), o = out * r.range(0.75, 1.2);
    const x = e.p[0] + e.dx * s + e.nx * o / 2, z = e.p[1] + e.dz * s + e.nz * o / 2, yy = y + r.range(-0.03, 0.03), col = r.pick(PAL.wood);
    if (ctx.site.near(x, z) < D.stands.detailRadius) ctx.logs.add(xf(x, yy, z, 0.18 + 0.05 * NTAB[i * 7 + 3], o + 0.12, 0.18, Math.atan2(e.nx, e.nz), Math.PI / 2), col);
    else ctx.boxes.add(xf(x, yy, z, 0.17, 0.17, o + 0.05, e.yaw), col);
  }
}
function opening(ctx, e, s, y, w, h) { // dark door or window, with a wooden lintel
  const x = e.p[0] + e.dx * s, z = e.p[1] + e.dz * s;
  if (ctx.site.near(x, z) < D.stands.detailRadius) return nearOpening(ctx, e, x, y, z, w, h);
  ctx.boxes.add(xf(x, y + h / 2, z, w, h, 0.1, e.yaw), PAL.dark);
  if (w > 0.52) ctx.boxes.add(xf(x + e.nx * 0.03, y + h + 0.07, z + e.nz * 0.03, w + 0.4, 0.15, 0.16, e.yaw), PAL.wood[1]);
}
// Door or window seen from close by: frame, threshold, and planks, a curtain or bars
function nearOpening(ctx, e, x, y, z, w, h) {
  const r = ctx.nr, put = (a, b, o, sx, sy, sz, col, yaw = 0) => ctx.boxes.add(xf(x + e.dx * a + e.nx * o, y + b, z + e.dz * a + e.nz * o, sx, sy, sz, e.yaw + yaw), jitter(r, col, 0.1));
  const f = 0.12, wood = r.pick(PAL.wood);
  put(0, h / 2, 0, w, h, 0.17, PAL.dark);
  for (const s of [-1, 1]) put(s * (w / 2 + f / 2 - 0.01), h / 2, 0.02, f, h + 0.02, 0.28, wood);
  put(0, h + 0.08, 0.03, w + 0.62, 0.17, 0.32, wood);
  if (h < 1.4) { // window: sill and upright bars
    put(0, -0.04, 0.03, w + 0.3, 0.09, 0.3, wood);
    for (let i = 1; i < 4; i++) put((i / 4 - 0.5) * w, h / 2, 0.085, 0.045, h, 0.045, wood);
    return;
  }
  put(0, 0.03, 0.06, w + 0.3, 0.14, 0.4, PAL.stone[1]);
  const k = r();
  if (k < 0.55) { // plank door
    for (let i = 0; i < 5; i++) put(((i + 0.5) / 5 - 0.5) * w, h / 2, 0.08 + r.range(0, 0.012), w / 5 - 0.012, h - 0.05, 0.05, wood);
    for (const b of [0.22, 0.78]) put(0, h * b, 0.115, w - 0.06, 0.12, 0.04, wood);
  } else if (k < 0.85) { // woven curtain, hanging in folds
    const col = r.pick(PAL.cloth), n = 14, b = ctx.clothB;
    const P = (i, yy) => { const a = (i / n - 0.5) * w, o = 0.1 + 0.035 * Math.sin(i * 1.9) * (1 - 0.4 * yy); return [x + e.dx * a + e.nx * o, y + 0.12 + yy * (h - 0.12), z + e.dz * a + e.nz * o]; };
    for (let i = 0; i < n; i++) { const sl = Math.cos((i + 0.5) * 1.9) * 0.6, nn = [e.nx - e.dx * sl, 0, e.nz - e.dz * sl]; for (let j = 0; j < 7; j++) b.quad(P(i, j / 7), P(i + 1, j / 7), P(i + 1, (j + 1) / 7), P(i, (j + 1) / 7), nn, shade(col, j % 3 === 1 ? 0.72 : 1)); }
  }
}
function awning(ctx, r, x, z, w, d, yaw, y, h, col) {
  const c = Math.cos(yaw), s = Math.sin(yaw), P = (u, v, k) => [x + u * c + v * s, k, z - u * s + v * c];
  const tilt = r.range(0.15, 0.5), b = ctx.clothB, N = 4;
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) strut(ctx, P(u * w / 2, v * d / 2, y - 0.4), P(u * w / 2, v * d / 2, y + h + (v < 0 ? tilt : 0)), 0.09, PAL.wood[0]);
  const Y = (i) => { const t = i / N; return y + h + tilt * (1 - t) - Math.sin(t * Math.PI) * 0.16 + 0.03; };
  for (let i = 0; i < N; i++) {
    const v0 = (i / N - 0.5) * (d + 0.4), v1 = ((i + 1) / N - 0.5) * (d + 0.4);
    b.quad(P(-w / 2 - 0.2, v0, Y(i)), P(w / 2 + 0.2, v0, Y(i)), P(w / 2 + 0.2, v1, Y(i + 1)), P(-w / 2 - 0.2, v1, Y(i + 1)), [0, 1, 0], shade(col, i % 2 ? 0.93 : 1));
  }
}
const jarAt = (ctx, r, x, y, z, k = 1) => { const s = r.range(0.75, 1.15) * k; ctx.jars.add(xf(x, y, z, s, s * r.range(0.9, 1.15), s, r() * 6), jitter(r, r.pick(PAL.jar), 0.12)); };
const ovenAt = (ctx, r, x, y, z) => { ctx.ovens.add(xf(x, y - 0.05, z, 0.62, 0.8, 0.62, r() * 6), jitter(r, PAL.mud[7], 0.1)); ctx.ovenSpots.push([x, y + 0.8, z]); };

function tower(ctx, r, cx, cz, w, d, yawDeg, bottom, top, col) {
  const poly = rect(cx, cz, w, d, yawDeg);
  block(ctx.mud, poly, bottom, top, col, { parapet: D.cityWall.parapetHeight, thick: 0.5, roof: jitter(r, PAL.roof[0], 0.06), rnd: r, foot: 0.8 });
  for (let i = 0; i < 4; i++) beamsAlong(ctx, r, edgeInfo(poly, i), top - 0.3, 1.0, 0.45);
  return poly;
}
// Courses of large stones against the lower part of a block, on the sides that face along n
function stoneBase(ctx, r, poly, n, y0, courses, thin = null) { // thin = direction of a side to keep flat
  for (let i = 0; i < poly.length; i++) {
    const e = edgeInfo(poly, i); if (e.nx * n[0] + e.nz * n[1] < -0.3) continue;
    let y = y0 - 0.55; const flat = thin && e.nx * thin[0] + e.nz * thin[1] > 0.7 ? 0.42 : 1;
    for (const h of courses) {
      for (let s = r.range(-0.3, 0.4); s < e.len;) {
        const w = Math.min(r.range(1.1, 2.3), e.len + 0.5 - s), m = s + w / 2; s += w * 0.95; if (w < 0.6) break;
        ctx.boulders[Math.floor(r() * 2)].add(xf(e.p[0] + e.dx * m + e.nx * 0.08, y + h / 2, e.p[1] + e.dz * m + e.nz * 0.08, w * 1.08, h * r.range(1, 1.2), r.range(0.95, 1.25) * flat, Math.atan2(e.nx, e.nz) + r.range(-0.08, 0.08)), jitter(r, shade(r.pick(PAL.stone), 0.96), 0.17));
      }
      y += h;
    }
  }
}
// Mudbrick wall with walkway, parapet and towers, following outline R (moved inward by off).
function mudbrickWall(ctx, r, { R, off, baseY, height, seed, include, gatePt, gateClear, spacing, bury, stone = 0 }) {
  const { site: S, mud } = ctx, W = D.cityWall, N = 320, angs = S.spread(N), C = PAL.cityWall;
  const prof = angs.map((f) => {
    const q = S.at(R, f), n = S.normal(R, f), p = [q[0] - n[0] * off, q[1] - n[1] * off], g = baseY(f), y = g + height + (noise(f * 14 + 60, seed) - 0.5) * 0.5;
    const o = (d, h) => [p[0] - n[0] * d, h, p[1] - n[1] * d], T = W.thickness, t = W.parapetThickness, k = y + W.parapetHeight + (noise(f * 70 + 300, seed + 3) - 0.5) * 0.18;
    return { f, p, n, ok: include(f) && Math.hypot(p[0] - gatePt[0], p[1] - gatePt[1]) > gateClear, c: shade(blend(C, PAL.plasterWorn, 0.5 * noise(f * 23 + 90, seed)), 0.86 + 0.26 * fbm(f * 31 + 200, seed) + r.range(-0.03, 0.03)), v: [o(0, g - bury), o(0.12, k), o(0.12 + t, k), o(0.12 + t, y), o(T, y), o(T + 0.05, g - bury)] };
  });
  prof[N] = prof[0]; let along = 0;
  for (let i = 0; i < N; i++) {
    const a = prof[i], b = prof[i + 1], n = a.n, out = [n[0], 0, n[1]], inn = [-n[0], 0, -n[1]], up = [0, 1, 0], c = a.c;
    mud.along = along; along += Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]);
    if (!a.ok || !b.ok) continue;
    const Q = (k, nn, c0, c1) => mud.quad(a.v[k], b.v[k], b.v[k + 1], a.v[k + 1], nn, c0, c1);
    Q(0, out, shade(c, 0.68), shade(c, 1.04)); Q(1, up, shade(c, 1.1)); Q(2, inn, shade(c, 0.9)); Q(3, up, shade(c, 1.02)); Q(4, inn, c, shade(c, 0.7));
  }
  mud.along = null;
  // towers: one at each open end, the rest spread along the wall
  const spots = []; let last = null;
  const all = S.spread(1000).filter(include);
  all.forEach((f, i) => {
    const p = S.at(R, f), end = all.length < 1000 && (i === 0 || i === all.length - 1);
    if (Math.hypot(p[0] - gatePt[0], p[1] - gatePt[1]) < 24) return;
    if (!end && last && Math.hypot(p[0] - last[0], p[1] - last[1]) < spacing * last[2]) return;
    if (spots.length > 1 && Math.hypot(p[0] - spots[0].p[0], p[1] - spots[0].p[1]) < 24) return;
    last = [p[0], p[1], r.range(0.85, 1.15)]; spots.push({ p, f });
  });
  for (const { p, f } of spots) {
    const n = S.normal(R, f), o = W.towerProjection - off * 0.4 - W.towerDepth / 2, y = baseY(f);
    const poly = tower(ctx, r, p[0] + n[0] * o, p[1] + n[1] * o, W.towerDepth, W.towerWidth * r.range(0.9, 1.15), Math.atan2(n[1], n[0]) / DEG, () => y - bury - 3.5, y + height + W.towerExtraHeight * r.range(0.8, 1.2), jitter(r, C, 0.05, 0.02));
    if (stone) stoneBase(ctx, r, poly, n, y - stone, D.lowerWall.courses);
  }
}

// ---------------------------------------------------------------------------------------------
// Parts
// ---------------------------------------------------------------------------------------------
function partMound(ctx) {
  const { site: S } = ctx;
  function surface(rows, radius, y, color, uvf, N = 420) {
    const angs = S.spread(N);
    const pos = [], col = [], uv = [], idx = [], w = N + 1;
    for (let k = 0; k <= rows; k++) for (let i = 0; i <= N; i++) {
      const f = i === N ? angs[0] : angs[i], r = radius(f, k / rows), x = r * Math.cos(f), z = r * Math.sin(f);
      pos.push(x, y(x, z, f, k / rows), z); const c = color(x, z, f, k / rows); col.push(c[0], c[1], c[2]);
      const q = uvf(x, z, i / N, k / rows); uv.push(q[0], q[1]);
      if (k < rows && i < N) { const a = k * w + i; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    if (g.attributes.normal.getY(Math.floor(rows / 2) * w + 5) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } g.setIndex(idx); g.computeVertexNormals(); }
    const nA = g.attributes.normal; // close the seam
    for (let k = 0; k <= rows; k++) { const a = k * w, b = a + N, v = [0, 1, 2].map((c) => (nA.getComponent(a, c) + nA.getComponent(b, c)) / 2); nA.setXYZ(a, ...v); nA.setXYZ(b, ...v); }
    return g;
  }
  // plastered rampart (glacis), with shallow rain gullies and worn patches
  const gully = (f, t) => (noise(f * 102 + 400, t * 1.2 + 3) - 0.5) * 0.45 * Math.sin(Math.PI * clamp(t));
  ctx.mesh(surface(16, (f, t) => mix(S.Fr(f) + 0.7, S.Cr(f) - 0.4, t), (x, z, f, t) => S.height(x, z) - (t === 0 ? 0.5 : 0) + gully(f, t), (x, z, f, t) => {
    const wear = smooth(0.5, 0.74, fbm(x * 0.09 + 30, z * 0.09 + t * 1.1)) * 0.75 + smooth(0.75, 1, t) * 0.25 + (1 - smooth(0, 0.16, t)) * 0.55;
    return shade(blend(PAL.plaster, PAL.plasterWorn, clamp(wear)), 0.95 + 0.12 * noise(f * 90 + 400, t * 2));
  }, (x, z, u, v) => [u * 62, v * 1.2]), ctx.mat.plaster);
  // lower-town ground and the summit's bare earth
  const earth = (x, z) => shade(blend(PAL.earth, PAL.earthDark, smooth(0.35, 0.7, fbm(x * 0.06, z * 0.06 + 50))), 0.95 + 0.15 * noise(x * 0.5, z * 0.5));
  const uvw = (x, z) => [x / 9, z / 9];
  ctx.mesh(surface(22, (f, t) => mix(S.Lr(f) - 1.4, S.Fr(f) - 0.3, t), (x, z) => S.height(x, z), (x, z) => shade(earth(x, z), 1.12), uvw), ctx.mat.dirt);
  ctx.mesh(surface(27, (f, t) => S.Cr(f) * (1 - t), (x, z) => S.height(x, z), earth, uvw, 280), ctx.mat.dirt);
}

function partLowerWall(ctx) {
  const { site: S, mud } = ctx, W = D.lowerWall, G = D.lowerGate, r = rng(41), N = 420, angs = S.spread(N);
  const gap = G.passageWidth / 2 + 1.6, nearGate = (p) => Math.hypot(p[0] - S.lowGate[0], p[1] - S.lowGate[1]) < gap + 1.2;
  const core = lin('#6f6552'), top = lin('#a5977c'), lean = W.batter * W.height;
  const prof = angs.map((f) => {
    const p = S.at(S.Lr, f), n = S.normal(S.Lr, f), y0 = Math.min(S.ground(p[0], p[1]), S.base(f)) - 1.6, y1 = S.base(f) + W.height - 0.25;
    const o = (d, y) => [p[0] - n[0] * d, y, p[1] - n[1] * d];
    return { p, n, k: S.bulgeK(f), out: o(0.55, y0), up: o(0.55 + lean, y1), back: o(0.55 + lean + W.thickness, y1), down: o(0.55 + lean + W.thickness, S.base(f) - 0.5) };
  });
  for (let i = 0; i < N; i++) {
    const a = prof[i], b = prof[i + 1 === N ? 0 : i + 1];
    if (nearGate(a.p) || nearGate(b.p)) continue;
    mud.quad(a.out, b.out, b.up, a.up, [a.n[0], 0, a.n[1]], core);
    mud.quad(a.up, b.up, b.back, a.back, [0, 1, 0], top);
    if (a.k + b.k > 0.04) mud.quad(a.down, b.down, b.back, a.back, [-a.n[0], 0, -a.n[1]], shade(top, 0.6), top);
  }
  // boulder courses: walk along the outline
  const M = 1600, line = S.spread(M).map((f) => ({ f, p: S.at(S.Lr, f) })), cum = [0];
  for (let i = 1; i <= M; i++) cum.push(cum[i - 1] + Math.hypot(line[i].p[0] - line[i - 1].p[0], line[i].p[1] - line[i - 1].p[1]));
  let y = -0.55;
  W.courses.forEach((h, c) => {
    let i = 0;
    for (let s = r() * 2; s < cum[M] - 0.6;) {
      const last = c === W.courses.length - 1, w = r.range(W.boulderWidth[0], W.boulderWidth[1]) * (1 - c * 0.07);
      const m = s + w / 2; while (i < M - 1 && cum[i + 1] < m) i++;
      const { f, p } = line[i], n = S.normal(S.Lr, f); s += w * 0.95;
      if (nearGate(p) || (last && r() < 0.06)) continue;
      if (c < 2 && S.culverts.some((k) => Math.hypot(k.p[0] - p[0], k.p[1] - p[1]) < 1 + w / 2)) continue;
      const hh = h * r.range(0.95, 1.22), d = 0.45 + W.batter * (y + h / 2) + r.range(-0.13, 0.13);
      ctx.boulders[Math.floor(r() * 2)].add(xf(p[0] - n[0] * d, S.base(f) + y + h / 2, p[1] - n[1] * d, w * 1.08, hh, r.range(1.1, 1.5), Math.atan2(n[0], n[1]) + r.range(-0.12, 0.12), r.range(-0.07, 0.07), r.range(-0.08, 0.08)), jitter(r, shade(r.pick(PAL.stone), 0.9 + c * 0.03), 0.17));
    }
    y += h;
  });
  // stone-lined openings where the channels leave the town
  for (const { f, p, n } of S.culverts) {
    const yaw = Math.atan2(n[0], n[1]), b = S.base(f), t = [n[1], -n[0]], c = lin('#b5a98f');
    ctx.boxes.add(xf(p[0] - n[0] * 0.7, b + 0.75, p[1] - n[1] * 0.7, 2.2, 1.5, 0.6, yaw), PAL.dark);
    ctx.boulders[0].add(xf(p[0] - n[0] * 0.55, b + 1.85, p[1] - n[1] * 0.55, 4.2, 0.95, 1.5, yaw), c);
    for (const s of [-1, 1]) ctx.boulders[1].add(xf(p[0] - n[0] * 0.45 + t[0] * s * 1.55, b + 0.6, p[1] - n[1] * 0.45 + t[1] * s * 1.55, 1.1, 2.1, 1.5, yaw), c);
  }
  // mudbrick wall standing on the stone wall wherever it encloses the lower town
  mudbrickWall(ctx, r, { R: S.Lr, off: 1.4, baseY: (f) => S.base(f) + W.height - 0.25, height: W.mudbrickHeight, seed: 9, include: (f) => S.bulgeK(f) > 0.03, gatePt: S.lowGate, gateClear: G.passageWidth / 2 + 2, spacing: W.towerSpacing, bury: 0.3, stone: W.height - 0.25 });
  // rubble along the foot
  for (let i = 0; i < 240; i++) {
    const f = r() * 6.283, o = 0.8 + Math.abs(r.gauss()) * 2.2, p = S.at(S.Lr, f, o), k = r.range(0.25, 0.75);
    if (segDist(p[0], p[1], S.outside) < 4 || S.channels.some((c) => segDist(p[0], p[1], c) < 2)) continue;
    ctx.boulders[0].add(xf(p[0], S.ground(p[0], p[1]) + k * 0.2, p[1], k * 1.3, k, k * 1.1, r() * 6, r(), 0), jitter(r, r.pick(PAL.stone), 0.15));
  }
}

function partCityWall(ctx) {
  const { site: S } = ctx, W = D.cityWall;
  mudbrickWall(ctx, rng(12), { R: S.Cr, off: 0, baseY: S.crest, height: W.height, seed: 2, include: () => true, gatePt: S.gatePt, gateClear: D.gate.passageWidth / 2 + 1.5, spacing: W.towerSpacing, bury: 1.5 });
}

function partGates(ctx) { // position and form of both gates are conjectural
  const { site: S, mud } = ctx, r = rng(8);
  const make = (pt, n, y, G, wallTop, front, courses) => {
    const half = G.passageWidth / 2, tw = G.towerWidth, td = G.towerDepth, passH = G.passageHeight, t = [-n[1], n[0]], deg = Math.atan2(n[1], n[0]) / DEG, o = front - td / 2;
    for (const s of [-1, 1]) {
      const a = s * (half + tw / 2), poly = tower(ctx, r, pt[0] + t[0] * a + n[0] * o, pt[1] + t[1] * a + n[1] * o, td, tw, deg, () => y - 6, y + G.towerHeight * (s > 0 ? 1 : 0.96), jitter(r, PAL.gate, 0.03, 0.01));
      if (courses) stoneBase(ctx, r, poly, n, y, courses, [-t[0] * s, -t[1] * s]);
      const e = [0, 1, 2, 3].map((i) => edgeInfo(poly, i)).sort((u, v) => v.nx * n[0] + v.nz * n[1] - u.nx * n[0] - u.nz * n[1])[0];
      for (const k of [0.33, 0.67]) opening(ctx, e, e.len * k, y + G.towerHeight * 0.66, 0.55, 0.8); // small openings high in the outer face
    }
    const len = td - 2.6, c = [pt[0] + n[0] * o, pt[1] + n[1] * o], poly = rect(c[0], c[1], len, half * 2 + 0.2, deg);
    block(mud, poly, () => y + passH, wallTop + 0.3, PAL.gate, { parapet: 0.95, thick: 0.45, roof: PAL.roof[1], rnd: r, foot: 0.8, sharp: true });
    for (let i = 0; i < 10; i++) { // timber lintels
      const d = (i / 9 - 0.5) * (len - 0.3);
      ctx.boxes.add(xf(c[0] + n[0] * d, y + passH - 0.14, c[1] + n[1] * d, half * 2 + 1, 0.32, 0.46, Math.atan2(-t[1], t[0])), r.pick(PAL.wood));
    }
  };
  make(S.gatePt, S.gateN, S.crest(S.gateF), D.gate, S.crest(S.gateF) + D.cityWall.height, 2.6, [1, 0.8]);
  make(S.lowGate, S.lgN, S.ground(S.lowGate[0], S.lowGate[1]), D.lowerGate, S.base(S.lowGateF) + D.lowerWall.height + D.lowerWall.mudbrickHeight, 4.2, D.lowerWall.courses.slice(0, 3));
}

function partRamp(ctx) {
  const { site: S, mud } = ctx, r = rng(5), N = 46, w = D.ramp.width, road = lin('#cdb282'), core = lin('#a39276');
  let prev = null;
  for (let i = 0; i <= N; i++) {
    const f = mix(S.r0 - 0.02, S.r1 + 0.03, i / N), y = S.rampY(f), ri = S.rampIn(f), k = i === 0 ? 0.4 : 1;
    const at = (rad, h) => [rad * Math.cos(f), h, rad * Math.sin(f)], n = S.normal(S.Cr, f);
    const o = [at(ri - 1.6, y + 0.12), at(ri + w, y + 0.12), at(ri + w, y + 0.65 * k), at(ri + w + 0.55, y + 0.65 * k), null];
    o[4] = [o[3][0] + n[0] * 0.9, S.height(o[3][0], o[3][2]) - 1.4, o[3][2] + n[1] * 0.9];
    if (f <= S.gateF + 0.01) ctx.rampLine.push([(ri + w * 0.45) * Math.cos(f), y + 0.12, (ri + w * 0.45) * Math.sin(f)]);
    if (prev) {
      const out = [n[0], 0.1, n[1]], up = [0, 1, 0];
      mud.quad(prev[0], o[0], o[1], prev[1], up, road, road, 7);
      mud.quad(prev[1], o[1], o[2], prev[2], [-n[0], 0, -n[1]], core);
      mud.quad(prev[2], o[2], o[3], prev[3], up, shade(core, 1.35));
      mud.quad(prev[4], o[4], o[3], prev[3], out, shade(core, 0.85), shade(core, 1.2));
      const ex = o[3][0] - prev[3][0], ez = o[3][2] - prev[3][2], face = Math.atan2(-ez, ex) + (ex * n[1] - ez * n[0] > 0 ? 0 : Math.PI);
      const wide = Math.hypot(ex, ez), lo = S.height(o[3][0] + n[0] * 0.5, o[3][2] + n[1] * 0.5), hiY = o[3][1]; // facing stones in courses
      for (let y1 = hiY - 0.3, c = 0; y1 > lo - 0.5; y1 -= 0.72, c++) {
        const v = clamp((hiY - y1) / (hiY - o[4][1])), a = 0.5 + (c % 2 ? 0.25 : -0.25) + r.range(-0.1, 0.1), P = [0, 2].map((q) => mix(mix(prev[3][q], o[3][q], a), mix(prev[4][q], o[4][q], a), v));
        ctx.boulders[c % 2].add(xf(P[0], y1, P[1], wide * r.range(1, 1.15), 0.86, 0.85, face + r.range(-0.05, 0.05), r.range(-0.05, 0.05)), jitter(r, shade(r.pick(PAL.stone), 1), 0.13));
      }
    }
    if (i === 0 || i === N) mud.quad(o[0], o[1], o[4], at(ri - 1.6, S.height(o[4][0], o[4][2]) - 1), [i ? -Math.sin(f) : Math.sin(f), 0, i ? Math.cos(f) : -Math.cos(f)], core);
    prev = o;
  }
}

function partPalace(ctx) {
  const { site: S, mud } = ctx, P = D.palace, r = rng(1600), c = Math.cos(P.rotation * DEG), s = Math.sin(P.rotation * DEG);
  const pt = (x, z) => [P.x + x * c - z * s, P.z + x * s + z * c], R = (x, z, w, d) => rect(...pt(x, z), w, d, P.rotation);
  let y0 = -1e9; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const p = pt(i * P.width / 8, j * P.depth / 8); y0 = Math.max(y0, S.height(p[0], p[1])); }
  y0 += 0.15; const w = P.width, d = P.depth, g = P.wing, H = P.height, col = lin('#dcc394');
  const down = (x, z) => S.height(x, z) - 1.5;
  block(mud, R(0, 0, w, d), down, y0, lin('#bfa27a'), { roof: lin('#c8ae80') }); // levelled platform
  const rooms = [ // x, z, w, d, height: wings round two courts
    [-w / 2 + g / 2, -d / 2 + 8, g, 16, H + 3.4], [-w / 2 + g / 2, 3, g, d - 32, H], [-w / 2 + g / 2, d / 2 - 5.5, g, 11, H + 0.7],
    [g / 2 - 1.5, -d / 2 + g / 2, w - g - 3, g, H + 0.6], [w / 2 - 1.5, -d / 2 + g / 2 + 0.6, 3, g + 1.2, H - 1.1],
    [w / 2 - g * 0.4, -4, g * 0.8, 15, H - 2.7], [w / 2 - g * 0.4, 10, g * 0.8, 13, H - 1.6],
    [0, d / 2 - g * 0.4, w - 1.8 * g, g * 0.8, H - 2.2], [w / 2 - g * 0.4, d / 2 - 2.6, g * 0.8, 5.2, H - 0.4],
    [0.8, 4.5, w - g * 1.8, 4.2, H - 3.2],
  ];
  rooms.forEach(([x, z, a, b, h]) => {
    const poly = R(x, z, a - 0.02, b - 0.02);
    block(mud, poly, (u, v) => Math.min(y0 - 1, down(u, v)), y0 + h, jitter(r, col, 0.05, 0.02), { parapet: 0.75, thick: 0.45, roof: jitter(r, PAL.roof[2], 0.06), rnd: r, foot: 0.8 });
    for (let i = 0; i < 4; i++) {
      const e = edgeInfo(poly, i); beamsAlong(ctx, r, e, y0 + h - 0.35, 1.0, 0.42);
      for (let q = 1.8; q < e.len - 1.4; q += 3.1) if (r() < 0.75) opening(ctx, e, q, y0 + h - 1.75, 0.55, 0.75);
    }
  });
  // timber porch on the north court, jars, awnings
  for (let i = 0; i < 6; i++) { const p = pt(-7.5 + i * 3.1, -d / 2 + g + 3.4); strut(ctx, [p[0], y0 - 0.2, p[1]], [p[0], y0 + 3.4, p[1]], 0.36, PAL.wood[1]); }
  { const p = pt(0.3, -d / 2 + g + 1.8), e = P.rotation * DEG; ctx.boxes.add(xf(p[0], y0 + 3.5, p[1], 17.2, 0.24, 4, -e), PAL.roof[1]); }
  for (let i = 0; i < 26; i++) { const p = pt(r.range(-8, 8), r() < 0.5 ? r.range(8, 12) : r.range(-2, 1.6)); jarAt(ctx, r, p[0], y0, p[1], 1.2); }
  for (const [x, z, a] of [[3, 10.5, 5], [-5, -1, 4], [w / 2 - g * 0.4, -4, 4]]) { const p = pt(x, z); awning(ctx, r, p[0], p[1], a, 3.2, -P.rotation * DEG, x > 9 ? y0 + H - 2.7 : y0, 2.4, r.pick(PAL.cloth)); }
  const o = pt(6.5, 9.6); ovenAt(ctx, r, o[0], y0, o[1]);
  for (let i = 0; i < 12; i++) { const p = pt(r.range(-8, 8), r() < 0.5 ? r.range(8, 12.5) : r.range(-8, 1.5)); ctx.standers.push([p[0], y0, p[1]]); }
}

function partHouses(ctx) {
  const { site: S, mud } = ctx, r = rng(333), H = S.height, K = D.houses;
  const hit = (x, z, self) => S.plots.some((p) => p !== self && Math.abs(p.c[0] - x) < p.rad && Math.abs(p.c[1] - z) < p.rad && inside(p.poly, x, z));
  const down = (x, z) => H(x, z) - 1.6;
  const furnishRoof = (poly, y, a) => {
    const c = centroid(poly), put = () => { const q = r.pick(poly), t = r.range(0.15, 0.68); return [mix(c[0], q[0], t), mix(c[1], q[1], t)]; };
    if (r() < 0.17 && a > 22) { const e = edgeInfo(poly, 0); awning(ctx, r, c[0], c[1], r.range(2.4, 3.6), r.range(2, 2.8), e.yaw, y, 1.95, r.pick(PAL.cloth)); }
    if (r() < 0.4) for (let i = 0, n = 1 + r() * 3; i < n; i++) { const p = put(); jarAt(ctx, r, p[0], y, p[1], 0.8); }
    if (r() < 0.35) { const p = put(); ctx.boxes.add(xf(p[0], y + 0.05, p[1], r.range(1.2, 2.4), 0.07, r.range(0.9, 1.5), r() * 3), r.pick(PAL.cloth)); } // mats, drying crops
    if (r() < 0.12) { const p = put(); ctx.standers.push([p[0], y, p[1]]); }
  };
  for (const plot of S.plots) {
    let poly = plot.poly; const A = area(poly), c = plot.c, tone = noise(c[0] * 0.03 + 80, c[1] * 0.03 + 80);
    let col = jitter(r, r() < 0.13 ? r.pick(PAL.limewash) : r.pick(PAL.mud), 0.11, 0.045); col = shade(col, 0.9 + tone * 0.22);
    const roof = jitter(r, r.pick(PAL.roof), 0.1, 0.03);
    if (r() < (plot.zone === 'lower' ? 0.1 : 0.035) && A > 30) { // garden plot with a tree
      yardWall(mud, poly, H, 1.1, col); (r() < 0.6 ? ctx.cityPalms : ctx.cityTrees).push(c);
      for (let i = 0; i < 3; i++) ctx.goatSpots.push([c[0] + r.gauss() * 1.6, c[1] + r.gauss() * 1.6]);
      continue;
    }
    let yard = null;
    if (A > 40 && r() < 0.5) { // house + courtyard sharing a wall
      const e = [...poly.keys()].map((i) => edgeInfo(poly, i)).sort((a, b) => b.len - a.len)[0], k = r.range(0.4, 0.6);
      let [a, b] = split(poly, mix(e.p[0], e.q[0], k), mix(e.p[1], e.q[1], k), e.dx, e.dz, 0).map(tidy);
      if (chunky(a) && chunky(b) && area(a) > 13 && area(b) > 13) { if (area(a) < area(b)) [a, b] = [b, a]; poly = a; yard = b; }
    }
    const hs = poly.map((p) => H(p[0], p[1])), mean = hs.reduce((a, b) => a + b) / hs.length, hi = Math.max(...hs);
    const two = r() < K.twoStoreyShare * (plot.zone === 'outer' ? 0.35 : plot.zone === 'lower' ? 0.8 : 1), full = two && r() < 0.35;
    const storey = K.storey * r.range(0.95, 1.18), top = Math.max(mean + storey, hi + 2.2) + (full ? K.storey : 0);
    block(mud, poly, down, top, col, { parapet: K.parapetHeight * r.range(0.7, 1.35), thick: K.parapetThickness, roof, rnd: r });
    const edges = [...poly.keys()].map((i) => { const e = edgeInfo(poly, i); e.toYard = yard && inside(yard, e.mid[0] + e.nx * 0.5, e.mid[1] + e.nz * 0.5); e.open = e.toYard || !hit(e.mid[0] + e.nx * 0.55, e.mid[1] + e.nz * 0.55, plot); return e; });
    const free = edges.filter((e) => e.open && e.len > 2.2).sort((a, b) => b.len - a.len);
    free.slice(0, 2).forEach((e) => beamsAlong(ctx, r, e, top - 0.32));
    free.forEach((e, i) => {
      const s = e.len * r.range(0.3, 0.7), x = e.p[0] + e.dx * s, z = e.p[1] + e.dz * s, y = H(x, z);
      if (i === 0 && top - y > 2.1) opening(ctx, e, s, y - 0.05, 0.95, 1.75);
      if (r() < 0.6 && e.len > 3) opening(ctx, e, e.len * (s > e.len / 2 ? 0.22 : 0.8), top - 1.25, 0.45, 0.5);
      if (full && e.len > 4) opening(ctx, e, e.len * 0.5, top - 1.3, 0.5, 0.6);
      if (i === 0 && r() < 0.22 && !e.toYard) for (let k = 0; k < 3; k++) jarAt(ctx, r, x + e.dx * (1 + k * 0.55) + e.nx * 0.4, H(x, z) - 0.03, z + e.dz * (1 + k * 0.55) + e.nz * 0.4);
    });
    let roofPoly = inset(poly, 0.4);
    if (two && !full && A > 26) { // upper room on part of the roof
      const e = edges.slice().sort((a, b) => b.len - a.len)[0], k = r.range(0.42, 0.62);
      let [a, b] = split(poly, mix(e.p[0], e.q[0], k), mix(e.p[1], e.q[1], k), e.dx, e.dz, 0).map(tidy);
      if (r() < 0.5) [a, b] = [b, a];
      if (chunky(a) && area(a) > 9 && b.length > 2 && area(b) > 5) {
        const t2 = top + K.storey * r.range(0.88, 1.05), up = inset(a, 0.03); roofPoly = inset(b, 0.6);
        block(mud, up, () => top - 0.1, t2, jitter(r, col, 0.05, 0.02), { parapet: K.parapetHeight * r.range(0.5, 1), thick: K.parapetThickness, roof: jitter(r, roof, 0.05), rnd: r, foot: 0.8 });
        for (let i = 0; i < up.length; i++) {
          const u = edgeInfo(up, i); if (u.len < 1.8) continue;
          if (inside(b, u.mid[0] + u.nx * 0.5, u.mid[1] + u.nz * 0.5)) opening(ctx, u, u.len * 0.5, top, 0.85, 1.65); else if (r() < 0.5) opening(ctx, u, u.len * 0.5, t2 - 1.25, 0.45, 0.5);
          if (i < 2) beamsAlong(ctx, r, u, t2 - 0.3, 1.1, 0.28);
        }
        if (r() < 0.3) furnishRoof(inset(a, 0.6), t2, area(a) * 0.5);
      }
    }
    furnishRoof(roofPoly, top, area(roofPoly));
    if (yard) {
      yardWall(mud, inset(yard, 0.01), H, r.range(1.5, 2.1), shade(col, 0.97));
      const y = inset(yard, 0.9), k = centroid(y), e = edges.find((q) => q.toYard);
      if (e && e.len > 3.6 && top - mean < 4.2) {
        const n = Math.ceil((top - H(e.mid[0], e.mid[1])) / 0.3);
        if (r() < 0.55 && e.len > n * 0.27 + 0.8) for (let i = 0; i < n; i++) { // mudbrick stair
          const s = 0.5 + i * 0.27, x = e.p[0] + e.dx * s + e.nx * 0.45, z = e.p[1] + e.dz * s + e.nz * 0.45, h = (i + 1) * 0.3, g = H(x, z);
          ctx.boxes.add(xf(x, g + h / 2 - 0.3, z, 0.28, h + 0.6, 0.9, e.yaw), shade(col, 0.8));
        } else { // ladder
          const s = e.len * 0.8, x = e.p[0] + e.dx * s, z = e.p[1] + e.dz * s, g = H(x, z);
          const P = (o, t) => [x + e.dx * o + e.nx * mix(1.2, 0.1, t), mix(g, top + 0.9, t), z + e.dz * o + e.nz * mix(1.2, 0.1, t)];
          for (const o of [-0.24, 0.24]) strut(ctx, P(o, 0), P(o, 1), 0.08, PAL.wood[1]);
          for (let t = 0.1; t < 0.98; t += 0.13) strut(ctx, P(-0.26, t), P(0.26, t), 0.06, PAL.wood[1]);
        }
      }
      const spot = (i) => { const q = y[i % y.length]; return [mix(k[0], q[0], 0.7), mix(k[1], q[1], 0.7)]; };
      const a = spot(0); ovenAt(ctx, r, a[0], H(a[0], a[1]), a[1]);
      const j = spot(1); for (let i = 0, m = 2 + r() * 2; i < m; i++) { const x = j[0] + r.gauss() * 0.5, z = j[1] + r.gauss() * 0.5; jarAt(ctx, r, x, H(x, z) - 0.03, z); }
      if (r() < 0.45 && area(yard) > 18) awning(ctx, r, k[0], k[1], r.range(2.2, 3.2), r.range(1.9, 2.6), edgeInfo(yard, 0).yaw, H(k[0], k[1]), 2.0, r.pick(PAL.cloth));
      if (r() < 0.35) ctx.standers.push([k[0] + 0.5, H(k[0], k[1]), k[1] + 0.4]);
    }
  }
  // stalls in the squares just inside both gates
  for (const [g, n, first, n0] of [[S.gatePt, S.gateN, 11, 6], [S.lowGate, S.lgN, 9, 4]]) for (let i = 0; i < n0; i++) {
    const s = i % 2 ? 1 : -1, u = first + Math.floor(i / 2) * 4.5, v = s * 6.2, x = g[0] - n[0] * u - n[1] * v, z = g[1] - n[1] * u + n[0] * v;
    if (hit(x, z) || segDist(x, z, S.terrace) < 3) continue;
    awning(ctx, r, x, z, 3, 2.4, Math.atan2(-n[1], n[0]), H(x, z), 2.1, r.pick(PAL.cloth));
    for (let k = 0; k < 5; k++) jarAt(ctx, r, x + r.range(-1.2, 1.2), H(x, z), z + r.range(-1, 1), 0.8);
    ctx.standers.push([x + 1, H(x, z), z + 1]);
  }
}

function partSpringAndRoads(ctx) {
  const { site: S, drape } = ctx, r = rng(64), sp = D.spring, H = S.height;
  // soft-edged ribbon lying on the ground
  const ribbon = (pts, half, col, alpha, lift, fadeEnd = 0) => {
    const rows = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
      const w = half * (0.85 + 0.3 * noise(p[0] * 0.08 + 11, p[1] * 0.08 + 7)), al = alpha * (fadeEnd ? smooth(0, fadeEnd, pts.length - 1 - i) : 1);
      return [-1, -0.62, 0, 0.62, 1].map((k) => { const x = p[0] + nx * w * k, z = p[1] + nz * w * k; return drape.vert([x, H(x, z) + lift, z], [0, 1, 0], x / 15, z / 15, [...shade(col, 0.95 + 0.12 * noise(x * 0.2, z * 0.2)), Math.abs(k) === 1 ? 0 : al]); });
    });
    for (let i = 1; i < rows.length; i++) for (let k = 0; k < 4; k++) drape.idx.push(rows[i - 1][k], rows[i - 1][k + 1], rows[i][k], rows[i][k], rows[i - 1][k + 1], rows[i][k + 1]);
  };
  const disc = (cx, cz, rad, col, al, lift) => {
    const N = 40, m = drape.vert([cx, H(cx, cz) + lift, cz], [0, 1, 0], cx / 7, cz / 7, [...col, al]), A = [], B = [];
    for (let i = 0; i < N; i++) for (const [k, L] of [[0.6, A], [1, B]]) { const f = i / N * 6.2832, q = rad * k * (0.8 + 0.4 * noise(Math.cos(f) * 2 + 20, Math.sin(f) * 2 + 20)), x = cx + Math.cos(f) * q, z = cz + Math.sin(f) * q; L.push(drape.vert([x, H(x, z) + lift, z], [0, 1, 0], x / 7, z / 7, [...col, k === 1 ? 0 : al])); }
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; drape.idx.push(m, A[j], A[i], A[i], A[j], B[i], B[i], A[j], B[j]); }
  };
  const green = lin('#6d7a3c'), wet = lin('#6b5536'), road = lin('#d3b98b');
  const out = S.channels.map((c) => c.filter((p) => Math.hypot(p[0], p[1]) > S.Lr(Math.atan2(p[1], p[0])) + 6)); // the part beyond the wall
  out.forEach((c) => ribbon(c, 11, green, 0.55, 0.16, 12));
  disc(sp.x + 2, sp.z + 2, 23, green, 0.4, 0.14); disc(sp.x, sp.z, 15, wet, 0.6, 0.18);
  ribbon(S.spread(260).map((f) => S.at(S.Lr, f, 1.6)), 2.6, lin('#5c472d'), 0.42, 0.14); // dirt and shade at the foot of the wall
  ribbon(S.outside, 3.6, road, 0.95, 0.24, 10); ribbon(S.terrace, 2.5, road, 0.8, 0.13); ribbon(S.springRoad, 2, road, 0.8, 0.15);
  S.channels.forEach((c) => ribbon(c, 2.2, wet, 0.9, 0.26, 6));

  // water
  const W = ctx.water, deep = lin('#2f6a68'), pale = lin('#4f7f76'), g0 = H(sp.x, sp.z), y = g0 + sp.rimHeight * 0.6;
  { const N = 40, m = W.vert([sp.x, y, sp.z], [0, 1, 0], 0, 0, deep), rings = [[0.5, deep], [0.8, blend(deep, pale, 0.6)], [1, blend(pale, lin('#8c8a62'), 0.55)]].map(([k, c]) => Array.from({ length: N }, (_, i) => { const f = i / N * 6.2832; return W.vert([sp.x + Math.cos(f) * sp.radiusX * k, y, sp.z + Math.sin(f) * sp.radiusZ * k], [0, 1, 0], 0, 0, c); }));
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; W.idx.push(m, rings[0][j], rings[0][i]); for (let k = 1; k < 3; k++) W.idx.push(rings[k - 1][i], rings[k][j], rings[k][i], rings[k - 1][i], rings[k - 1][j], rings[k][j]); } }
  S.channels.forEach((c) => {
    const E = (k) => { const a = c[Math.max(0, k - 1)], b = c[Math.min(c.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), w = D.channels.width / 2, nx = -(b[1] - a[1]) / l * w, nz = (b[0] - a[0]) / l * w, yy = H(c[k][0], c[k][1]) + 0.36; return [[c[k][0] + nx, yy, c[k][1] + nz], [c[k][0] - nx, yy, c[k][1] - nz]]; };
    for (let i = 1; i < c.length; i++) { const a = E(i - 1), b = E(i); W.quad(a[0], a[1], b[1], b[0], [0, 1, 0], pale); }
  });
  // stone edging: two rings, forming a step down to the water
  for (const [o, h, sc] of [[0.35, sp.rimHeight, 1], [1.35, sp.rimHeight * 0.45, 1.15]]) {
    const n = Math.round(6.283 * (sp.radiusX + sp.radiusZ) / 2 / 1.15);
    for (let i = 0; i < n; i++) {
      const f = (i + r.range(-0.15, 0.15)) / n * 6.2832, x = sp.x + Math.cos(f) * (sp.radiusX + o), z = sp.z + Math.sin(f) * (sp.radiusZ + o);
      ctx.boulders[i % 2].add(xf(x, g0 + h - 0.55, z, 1.25 * sc, 1.25, 1.05, -f + Math.PI / 2 + r.range(-0.1, 0.1)), jitter(r, shade(r.pick(PAL.stone), 1.12), 0.1));
    }
  }
}

// ---- plants ----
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
function partPlants(ctx) {
  const { site: S } = ctx, r = rng(909), sp = D.spring, N = D.counts, near = new Instances(S.near, 27), far = new Instances(), shrubs = new Instances(S.near, 36), trees = new Instances(S.near, 46), taken = [];
  const free = (x, z, wall, road) => { // clear ground outside the walls
    if (Math.hypot(x, z) < S.Lr(Math.atan2(z, x)) + wall) return false;
    if (S.compounds.some((c) => Math.hypot(c[0] - x, c[1] - z) < 12.5) || S.near(x, z) < 5.5 || S.sight(x, z)) return false;
    return !(segDist(x, z, S.outside) < road + 1.5 || S.channels.some((c) => segDist(x, z, c) < 1.6));
  };
  const freeTown = (x, z) => { // open ground inside the lower town
    const f = Math.atan2(z, x), q = Math.hypot(x, z);
    return q > S.Fr(f) + 3 && q < S.Lr(f) - 6 && S.near(x, z) > 5 && !S.sight(x, z) && Math.hypot((x - sp.x) / (sp.radiusX + 2.4), (z - sp.z) / (sp.radiusZ + 2.4)) > 1
      && ![S.terrace, S.springRoad].some((p) => segDist(x, z, p) < 3) && !S.channels.some((c) => segDist(x, z, c) < 1.6)
      && !S.plots.some((p) => Math.hypot(p.c[0] - x, p.c[1] - z) < p.rad + 0.6 && inside(inset(p.poly, -0.7), x, z)) && segDist(x, z, ctx.rampLine.map((p) => [p[0], p[2]])) > 6;
  };
  const palm = (x, z, y) => {
    const k = r.range(0.72, 1.2); taken.push([x, z]);
    (S.near(x, z) < 72 ? near : far).add(xf(x, y, z, k * r.range(0.95, 1.1), k, k * r.range(0.95, 1.1), r() * 6.283, r.range(-0.05, 0.05), r.range(-0.05, 0.05)), jitter(r, [1, 1, 1], 0.16, 0.06));
  };
  const clearOf = (x, z, gap) => !taken.some((t) => Math.hypot(t[0] - x, t[1] - z) < gap);
  const plantAt = (x, z, gap) => { if (!free(x, z, 7, 4) || !clearOf(x, z, gap)) return false; palm(x, z, S.ground(x, z)); return true; };
  ctx.cityPalms.forEach((c) => palm(c[0], c[1], S.height(c[0], c[1])));
  let n = 0;
  for (let i = 0; i < 900 && n < 46; i++) { const x = sp.x + r.gauss() * 17, z = sp.z + r.gauss() * 18; if (freeTown(x, z) && clearOf(x, z, 2.8)) { palm(x, z, S.height(x, z)); n++; } } // round the spring
  for (let i = 0; i < 500 && n < 78; i++) { const x = r.range(60, 160), z = r.range(-110, 170); if (freeTown(x, z) && clearOf(x, z, 4)) { palm(x, z, S.height(x, z)); n++; } }
  for (let i = 0, k = 0; i < 400 && k < 13; i++) { const c = S.channels[3]; if (!c) break; const p = c[Math.floor(r() * 26)]; if (plantAt(p[0] + r.gauss() * 3.5, p[1] + r.gauss() * 3.5, 3)) { n++; k++; } } // by the road outside the gate
  // along the channels
  for (let i = 0; i < 900 && n < 255; i++) { const c = r.pick(S.channels), p = c[Math.floor(Math.pow(r(), 1.3) * c.length)]; n += plantAt(p[0] + r.gauss() * 7, p[1] + r.gauss() * 7, 3.4); }
  // groves out on the irrigated plain
  const groves = []; for (let i = 0; i < 30; i++) groves.push([r.range(200, 590), r.range(-190, 420), r.range(9, 24)]);
  const total = N.palms;
  for (let i = 0; i < 4000 && taken.length < total - 22; i++) { const g = r.pick(groves); plantAt(g[0] + r.gauss() * g[2], g[1] + r.gauss() * g[2], 4); }
  for (let i = 0; i < 200 && taken.length < total; i++) { const p = S.at(S.Lr, r.range(125, 285) * DEG, r.range(20, 260)); plantAt(p[0], p[1], 12); }

  ctx.trunks = taken;
  const greens = [lin('#46582b'), lin('#70833f'), lin('#a0ac64')], olive = [lin('#565f42'), lin('#858c63'), lin('#b3b68c')];
  ctx.cityTrees.forEach((c) => trees.add(xf(c[0], S.height(c[0], c[1]), c[1], 0.7, 0.75, 0.7, r() * 6), jitter(r, [1, 1, 1], 0.1)));
  for (const [d, q, k] of [[30, 27, 0.95], [44, 20, 0.8], [13, 41, 1], [62, 17, 0.9], [-1, 52, 0.75]]) { const p = S.lgP(d, q); if (clearOf(p[0], p[1], 4) && S.near(p[0], p[1]) > 24) { taken.push(p); trees.add(xf(p[0], S.ground(p[0], p[1]), p[1], k * 1.15, k, k * 1.1, d), jitter(r, [1, 1, 1], 0.12, 0.05)); } }
  for (let i = 0; i < 1500 && trees.count < N.trees; i++) {
    const a = r() < 0.75, x = a ? 210 + r.gauss() * 80 : r.range(-280, 420), z = a ? 40 + r.gauss() * 110 : r.range(-320, 380);
    if (!free(x, z, 10, 5) || !clearOf(x, z, 5) || S.near(x, z) < 26) continue;
    taken.push([x, z]); const k = r.range(0.7, 1.25); trees.add(xf(x, S.ground(x, z), z, k * 1.1, k, k * 1.1, r() * 6), jitter(r, [1, 1, 1], 0.15, 0.06));
  }
  for (let i = 0; i < 3000 && shrubs.count < N.shrubs; i++) {
    const m = r(); let x, z, town = false;
    if (m < 0.45) { const p = r.pick(r.pick(S.channels)); x = p[0] + r.gauss() * 5; z = p[1] + r.gauss() * 5; } else if (m < 0.6) { x = sp.x + r.gauss() * 14; z = sp.z + r.gauss() * 14; town = true; } else { const p = S.at(S.Lr, r() * 6.283, 4 + Math.pow(r(), 2) * 190); x = p[0]; z = p[1]; }
    if (town ? !freeTown(x, z) : !free(x, z, 2, 3)) continue;
    const k = r.range(0.45, 1.25) * (town ? 0.7 : 1), dry = x < 60 ? [1.25, 1.02, 0.8] : [1, 1, 1]; shrubs.add(xf(x, S.height(x, z) - 0.1, z, k, k * r.range(0.7, 1.1), k, r() * 6), jitter(r, dry, 0.18, 0.06));
  }
  ctx.group.add(near.mesh(palmGeometry(26, 14, 6, 7, 3), ctx.mat.plant), near.hi.mesh(palmGeometry(28, 24, 0, 0, 3, true), ctx.mat.plant), near.hi.mesh(palmGeometry(0, 0, 10, 16, 3, true, true), ctx.mat.bark), far.mesh(palmGeometry(17, 5, 4, 3, 4), ctx.mat.plant));
  ctx.group.add(shrubs.mesh(bushGeometry([[0, 0.55, 0, 0.85], [0.7, 0.4, 0.3, 0.55]], 24, 0.25, 6, greens, 0), ctx.mat.plant), shrubs.hi.mesh(bushGeometry([[0, 0.55, 0, 0.85], [0.7, 0.4, 0.3, 0.55], [-0.5, 0.35, 0.45, 0.5]], 210, 0.095, 6, greens, 0), ctx.mat.plant));
  ctx.group.add(trees.mesh(bushGeometry([[0, 3.6, 0, 1.9], [1.5, 3.1, 0.5, 1.35], [-1.2, 3.2, 0.8, 1.4], [0.2, 3.1, -1.4, 1.35]], 60, 0.38, 7, olive, 2.4), ctx.mat.plant));
  if (trees.hi.count) ctx.group.add(trees.hi.mesh(bushGeometry([[0, 3.7, 0, 1.7], [1.7, 3.2, 0.5, 1.2], [-1.4, 3.3, 0.8, 1.25], [0.2, 3.2, -1.6, 1.2], [0.9, 3.9, 1.2, 1.0]], 460, 0.125, 7, olive, 2.5), ctx.mat.plant));
}

// ---- ground cover round the viewpoints ----
function tuftGeometry() { // a clump of grass, one unit high
  const b = new Builder(), r = rng(31), low = [0.5, 0.52, 0.42];
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4 + r(), lean = r.range(0.12, 0.75), h = r.range(0.55, 1) * (1.05 - lean * 0.4), w = 0.017, c = Math.cos(a), s = Math.sin(a), q = r() * 0.12, n = [c * 0.35, 0.9, s * 0.35];
    const P = (u, t) => [c * (q + lean * t * t * 0.8) - s * u, h * t - 0.03, s * (q + lean * t * t * 0.8) + c * u], v = (p, k) => b.vert(p, n, 0, 0, k);
    const A = v(P(-w, 0), low), B = v(P(w, 0), low), C = v(P(0.4 * w, 0.6), [0.95, 0.95, 0.9]), T = v(P(0, 1), [1.25, 1.2, 1]);
    b.idx.push(A, B, C, A, C, T);
  }
  return b.geometry();
}
async function partStandGround(ctx) {
  const { site: S } = ctx, r = rng(808), sp = D.spring, [gs, ss] = S.stands, b = new Builder(4), n = S.lgN;
  const road = lin('#d2b688'), tan = lin('#ab8a5b'), trodden = lin('#b79666'), wet = lin('#6b5234'), moss = lin('#6f7a3e');
  const pool = (x, z) => Math.hypot((x - sp.x) / sp.radiusX, (z - sp.z) / sp.radiusZ), water = (x, z) => Math.min(...S.channels.map((c) => segDist(x, z, c)));
  // a grid of cells over plan coordinates; y(x, z) = height, tint(x, z) = [r, g, b, alpha]
  const patch = async (us, vs, at, y, tint) => {
    const id = [], E = 0.1;
    for (const u of us) { await breathe(); for (const v of vs) {
      const [x, z] = at(u, v), c = tint(x, z, u, v); if (c[3] <= 0.004) { id.push(-1); continue; }
      const h = y(x, z, u, v), [x1, z1] = at(u + E, v), [x2, z2] = at(u, v + E), a = y(x1, z1, u + E, v) - h, d = y(x2, z2, u, v + E) - h;
      const N = [-(a * (x1 - x) + d * (x2 - x)) / E / E, 1, -(a * (z1 - z) + d * (z2 - z)) / E / E], l = Math.hypot(...N); id.push(b.vert([x, h, z], N.map((w) => w / l), x / 2.6, z / 2.6, c));
    } }
    const w = vs.length, up = [0, 1, 0], P = (i) => b.pos.slice(i * 3, i * 3 + 3);
    for (let i = 1; i < us.length; i++, await breathe()) for (let j = 1; j < w; j++) { const q = [id[(i - 1) * w + j - 1], id[(i - 1) * w + j], id[i * w + j], id[i * w + j - 1]]; if (q.some((k) => k < 0)) continue; const p = q.map(P); b.tri(q[0], q[1], q[2], p[0], p[1], p[2], up); b.tri(q[0], q[2], q[3], p[0], p[2], p[3], up); }
  };
  const steps = (list) => { const o = [list[0][0]]; for (const [to, d] of list.slice(1)) { const a = o[o.length - 1], m = Math.max(1, Math.round((to - a) / d)); for (let i = 1; i <= m; i++) o.push(mix(a, to, i / m)); } return o; };
  const wave = (x, z) => (noise(x * 0.9 + 70, z * 0.9 + 20) - 0.5) * 0.05 + (noise(x * 2.7 + 9, z * 2.7) - 0.5) * 0.025;

  // 1. outside the gate: the road with worn ruts, and dry earth on both sides
  const rut = (u, v) => { const c = v + 0.22 * Math.sin(u * 0.21) + (noise(u * 0.5 + 40, 3) - 0.5) * 0.4, one = (o, w, d) => -d * Math.exp(-(((c - o) / w) ** 2)); return one(-0.78, 0.18, 0.08) + one(0.8, 0.18, 0.08) + one(0.05, 0.4, 0.02) + one(-1.1, 0.14, -0.03) + one(1.12, 0.14, -0.03); };
  await patch(steps([[-7], [56, 0.55]]), steps([[-30], [-10, 1.2], [-3.4, 0.45], [-1.6, 0.2], [1.6, 0.13], [3.2, 0.2], [9, 0.45], [34, 1.2]]), S.lgP, (x, z, u, v) => S.height(x, z) + 0.265 + rut(u, v) * smooth(3, 7, u) + wave(x, z) * smooth(0.5, 2, Math.abs(v)), (x, z, u, v) => {
    const d = Math.abs(v) + (noise(x * 0.5 + 5, z * 0.5) - 0.5) * 1.6, k = 1 - smooth(2.2, 4.4, d), out = Math.hypot(x, z) - S.Lr(Math.atan2(z, x)), w = 1 - smooth(0.9, 2.4, water(x, z) + noise(x, z) * 0.6);
    let c = blend(blend(tan, trodden, noise(x * 0.23, z * 0.23 + 8)), road, k); c = blend(blend(c, moss, 0.35 * (1 - smooth(1.5, 5, water(x, z)))), wet, w * 0.85);
    const low = 1 - 0.24 * Math.min(1, Math.max(0, -rut(u, v) * 13));
    const fade = 1 - smooth(21, 33, Math.hypot(x - gs.x, z - gs.z) + (noise(x * 0.3, z * 0.3) - 0.5) * 7), inn = Math.abs(v) < 1.9 ? 1 : smooth(-0.4, 0.3, out);
    return [...shade(c, (0.93 + 0.14 * noise(x * 0.7 + 3, z * 0.7)) * low), fade * inn * (u < -3 ? smooth(-7, -3, u) : 1)];
  });
  // 2. round the spring: trodden earth, damp by the water, green at the edges
  await patch(steps([[80], [108, 0.9], [126, 0.6], [142, 0.9]]), steps([[-26], [-6, 0.9], [14, 0.6], [36, 0.9]]), (u, v) => [u, v], (x, z) => S.height(x, z) + 0.2 + wave(x, z), (x, z) => {
    const f = Math.atan2(z, x), q = Math.hypot(x, z), p = pool(x, z), w = Math.max(1 - smooth(1.15, 1.6, p + noise(x * 0.8, z * 0.8) * 0.25), 1 - smooth(0.9, 2.2, water(x, z) + noise(x, z) * 0.5));
    let c = blend(blend(PAL.earth, PAL.earthDark, 0.7 * smooth(0.3, 0.75, fbm(x * 0.12, z * 0.12 + 50))), trodden, 0.6 * (1 - smooth(0.8, 3, segDist(x, z, S.springRoad))));
    c = blend(c, moss, 0.55 * smooth(0.42, 0.7, noise(x * 0.33 + 60, z * 0.33)) * (1 - smooth(1.5, 2.6, p))); c = blend(c, wet, w * 0.8);
    const fade = 1 - smooth(20, 29, Math.hypot(x - 110, z - 5) + (noise(x * 0.3, z * 0.3) - 0.5) * 6);
    return [...shade(c, 1.02 + 0.16 * noise(x * 0.7 + 3, z * 0.7)), p < 1.02 ? 0 : fade * smooth(S.Fr(f), S.Fr(f) + 3, q) * smooth(1, 4, S.Lr(f) - q)];
  });
  const m = ctx.mesh(b.geometry(), ctx.mat.ground, false); m.renderOrder = 2;

  await breathe();
  // grass, reeds and loose stones
  const inPlot = (x, z) => S.plots.some((p) => Math.hypot(p.c[0] - x, p.c[1] - z) < p.rad + 0.4 && inside(inset(p.poly, -0.25), x, z));
  const dry = lin('#b9a560'), fresh = lin('#7f9444'), reed = lin('#6d8a45');
  const tuft = (x, z, y, h, w, col) => ctx.tufts.add(xf(x, y, z, w, h, w, r() * 6.283), jitter(r, col, 0.2, 0.08));
  for (let i = 0; i < 2600; i++) { // outside the gate
    if (i % 200 === 0) await breathe();
    const a = r() * 6.283, d = 1.2 + 27 * Math.pow(r(), 0.75), x = gs.x + Math.cos(a) * d, z = gs.z + Math.sin(a) * d, q = segDist(x, z, S.outside), w = water(x, z);
    if (q < 3.1 + noise(x * 0.8, z * 0.8) || w < 0.85 || Math.hypot(x, z) < S.Lr(Math.atan2(z, x)) + 0.7) continue;
    const lush = 1 - smooth(1, 6, w), k = noise(x * 0.35 + 90, z * 0.35); if (r() > smooth(0.38, 0.72, k) * 0.5 + lush) continue;
    const h = r.range(0.1, 0.3) * (1 + lush); tuft(x, z, S.ground(x, z) + 0.25, h, h * r.range(0.8, 1.2), blend(dry, fresh, clamp(lush + (r() - 0.6) * 0.5)));
  }
  for (let i = 0; i < 2200; i++) { // round the spring
    if (i % 200 === 0) await breathe();
    const x = r.range(84, 140), z = r.range(-20, 32), p = pool(x, z), w = water(x, z); if (p < 1.27 || w < 0.85 || segDist(x, z, S.springRoad) < 1.5 || inPlot(x, z) || S.near(x, z) < 1) continue;
    const f = Math.atan2(z, x), q = Math.hypot(x, z); if (q < S.Fr(f) + 1 || q > S.Lr(f) - 4) continue;
    const lush = Math.max(1 - smooth(1.3, 2.1, p), 1 - smooth(1, 4, w)); if (r() > 0.1 + lush * 0.55 * smooth(0.3, 0.6, noise(x * 0.4, z * 0.4 + 33)) * 1.6) continue;
    const h = r.range(0.12, 0.34); tuft(x, z, S.height(x, z) + 0.18, h, h * r.range(0.8, 1.2), blend(dry, fresh, clamp(0.35 + lush + (r() - 0.5) * 0.4)));
  }
  for (let i = 0; i < 520; i++) { const p = S.lgP(33 + (i % 26) * 0.5 + r() * 0.3, 9.5 + Math.floor(i / 26) * 0.5 + r() * 0.12), h = r.range(0.55, 0.85); tuft(p[0], p[1], S.ground(p[0], p[1]) + 0.12, h, h * 0.36, blend(dry, fresh, r() * 0.45)); } // [C] a plot of barley
  for (let i = 0; i < 190; i++) { // reeds in clumps on the far banks and along the channels [C]
    const c = i % 4, at = c < 2 ? (() => { const f = [2.5, 4.0][c] + r.gauss() * 0.17; return [sp.x + Math.cos(f) * (sp.radiusX + 1.9 + r()), sp.z + Math.sin(f) * (sp.radiusZ + 1.9 + r())]; })() : (() => { const ch = S.channels[c === 2 ? 3 : 1], p = ch[Math.min(ch.length - 1, Math.floor(noise(i * 0.31, 4) * (c === 2 ? 22 : 9)) + 1)], s = r() < 0.5 ? -1 : 1; return [p[0] + s * r.range(1, 1.4), p[1] + s * r.range(0.6, 1.1)]; })();
    if (water(...at) < 0.9 || S.near(...at) < 4 || inPlot(...at) || segDist(at[0], at[1], S.outside) < 4.4) continue;
    tuft(at[0], at[1], S.height(at[0], at[1]) + 0.15, r.range(1.1, 2.3), r.range(0.45, 0.75), reed);
  }
  for (const st of S.stands) for (let i = 0; i < 400; i++) {
    const a = r() * 6.283, d = 0.8 + 17 * r() * r(), x = st.x + Math.cos(a) * d, z = st.z + Math.sin(a) * d; if (pool(x, z) < 1.2 || water(x, z) < 0.75 || inPlot(x, z)) continue;
    const f = Math.atan2(z, x); if (st === gs && Math.hypot(x, z) < S.Lr(f)) continue;
    const q = 0.022 + 0.1 * Math.pow(r(), 6), onRoad = st === gs && segDist(x, z, S.outside) < 2.6; if (onRoad && r() < 0.6) continue;
    ctx.pebbles.add(xf(x, S.height(x, z) + st.lift + wave(x, z) + q * 0.1, z, q * r.range(1, 1.6), q * r.range(0.6, 0.9), q * r.range(0.8, 1.2), r() * 6, r.range(-0.3, 0.3)), jitter(r, r.pick(PAL.stone), 0.15, 0.05));
  }
}

// ---- the open space before the lower gate [C] ----
function partGateLife(ctx) {
  const { site: S, mud } = ctx, r = rng(616), T = D.stands, G = D.lowerGate, n = S.lgN, out = Math.atan2(n[0], n[1]), deg = Math.atan2(n[1], n[0]) / DEG, y0 = S.ground(...S.lowGate), half = G.passageWidth / 2;
  const H = (p, l = 0.25) => S.height(p[0], p[1]) + l;
  if (T.gateDoors) for (const s of [-1, 1]) { // each leaf stands open against the side of the passage
    for (let i = 0; i < 7; i++) { const p = S.lgP(-2.2 + i * 0.29, s * (half - 0.42)); ctx.boxes.add(xf(p[0], y0 + 2.05, p[1], 0.07, 3.75, 0.275, out), jitter(r, PAL.wood[1], 0.12)); }
    for (const h of [0.6, 2, 3.4]) { const p = S.lgP(-1.33, s * (half - 0.48)); ctx.boxes.add(xf(p[0], y0 + h, p[1], 0.09, 0.2, 2, out), PAL.wood[0]); }
    const p = S.lgP(-0.3, s * (half - 0.42)); ctx.logs.add(xf(p[0], y0 + 2.1, p[1], 0.17, 4.1, 0.17), PAL.wood[2]);
  }
  const front = 4.2;
  if (T.gateBenches) for (const s of [-1, 1]) {
    const c = S.lgP(front + 1.15, s * (half + 3.4)), y = H(c, 0.1);
    block(mud, rect(c[0], c[1], 0.62, 4.4, deg), () => y - 0.8, y + 0.43, lin('#c2a67a'), {});
    for (let i = 0; i < (s < 0 ? 3 : 2); i++) { const p = S.lgP(front + 1.2, s * (half + 2.1 + i * (s < 0 ? 0.95 : 1.7))); ctx.extras.push({ p: [p[0], y + 0.46, p[1]], yaw: out + r.range(-0.35, 0.35), seat: 1, woman: false }); }
  }
  for (const [d, s, yaw] of [[8.5, -5.4, 2.3], [9.4, -6.1, -0.7], [12, 6.6, 0.6], [12.9, 7.2, -2.4], [30, 6.3, -1.9], [30.4, 5.2, 1.2]]) { const p = S.lgP(d, s); ctx.extras.push({ p: [p[0], H(p), p[1]], yaw: yaw + out }); }
  if (T.trader) {
    const c = S.lgP(15.5, -7.4), y = H(c), P = (a, b) => { const p = S.lgP(15.5 + a, -7.4 + b); return [p[0], H(p), p[1]]; };
    awning(ctx, r, c[0], c[1], 4.2, 2.8, out + Math.PI / 2, y, 2.15, lin('#b5563a'));
    for (let i = 0; i < 9; i++) { const p = P(-1.7 + (i % 5) * 0.6 + r() * 0.1, 0.75 + Math.floor(i / 5) * 0.55); ctx.jars.add(xf(p[0], p[1] - 0.03, p[2], 0.75, r.range(0.7, 0.9), 0.75, r() * 6), jitter(r, r.pick(PAL.jar), 0.12)); }
    for (let i = 0; i < 5; i++) { const p = P(-1.6 + i * 0.78, -0.75 - (i % 2) * 0.2); ctx.sacks.add(xf(p[0], p[1] + 0.3, p[2], 0.62, 0.72, 0.5, r() * 6, 0.1), jitter(r, lin('#c8b07c'), 0.12)); }
    for (let i = 0; i < 6; i++) { const p = P(1.2 + (i % 3) * 0.55, 0.5 + Math.floor(i / 3) * 0.6), k = r.range(0.42, 0.52); ctx.baskets.add(xf(p[0], p[1], p[2], k, k * 0.8, k), jitter(r, lin('#b08b4f'), 0.12)); ctx.sacks.add(xf(p[0], p[1] + k * 0.3, p[2], k * 0.86, k * 0.42, k * 0.86, r() * 6), jitter(r, lin(r.pick(['#8e4a2a', '#c9a24a', '#7d8a45', '#5a3a28'])), 0.1)); }
    for (const [a, b, yaw] of [[0.2, -0.3, Math.PI / 2], [1.7, 1.9, -2.2], [2.5, 2.1, -1.4]]) { const p = P(a, b); ctx.extras.push({ p, yaw: out - Math.PI / 2 + yaw - Math.PI / 2 }); }
    for (const [a, b, yaw, k] of [[5.6, -0.4, 1.2, 1], [7.1, -1.4, 0.7, 0]]) { const p = P(a, b); ctx.tethered.push([...p, out + yaw, 0.95, k]); }
  }
}

// ---- people and animals ----
function lathe(profile, seg, cols) { // one colour per profile point
  const g = new THREE.LatheGeometry(profile.map((p) => new THREE.Vector2(p[0], p[1])), seg), n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.set(cols ? cols[i % profile.length] : [1, 1, 1], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
function headAndArms() {
  const b = new Builder(), sk = PAL.skin, ha = PAL.hair;
  const g = lathe([[0.001, 1.42], [0.06, 1.44], [0.1, 1.52], [0.105, 1.58], [0.08, 1.66], [0.001, 1.7]], 6, [sk, sk, sk, ha, ha, ha]).toNonIndexed(), P = g.attributes.position, Q = g.attributes.normal, C = g.attributes.color;
  for (let i = 0; i < P.count; i++) b.idx.push(b.vert([P.getX(i), P.getY(i), P.getZ(i)], [Q.getX(i), Q.getY(i), Q.getZ(i)], 0, 0, [C.getX(i), C.getY(i), C.getZ(i)]));
  for (const s of [-1, 1]) {
    const a = [s * 0.21, 1.32, 0], e = [s * 0.27, 0.8, 0.12];
    for (const n of [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]]) { // forearm, four sides
      const u = [Math.abs(n[2]) * 0.045, Math.abs(n[0]) * 0.045], o = [n[0] * 0.045, n[2] * 0.045], at = (p, k) => [p[0] + u[0] * k + o[0], p[1], p[2] + u[1] * k + o[1]];
      b.quad(at(a, -1), at(a, 1), at(e, 1), at(e, -1), n, sk);
    }
    b.quad([s * 0.08 - 0.05, 0, 0.12], [s * 0.08 + 0.05, 0, 0.12], [s * 0.08 + 0.05, 0.16, 0.03], [s * 0.08 - 0.05, 0.16, 0.03], [0, 0.4, 0.9], sk);
  }
  return b.geometry();
}
// ---- figures seen from close by: people, donkeys and goats with moving limbs ----
// Limbs move in the vertex shader. Each vertex carries a part number and a tint code
// (0 own colour, 1 garment, 2 skin or hide, 3 second colour); each figure carries its gait and look.
const PART = { body: 0, legL: 1, legR: 2, armL: 3, armR: 4, skirt: 5, cover: 6, beard: 7, jar: 8, hair: 9, staff: 10, head: 11, pack: 12, foreL: 1, foreR: 2, hindL: 3, hindR: 4 };
class Figure {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.part = []; this.tint = []; this.idx = []; }
  // rings: { c: centre, u, v: half axes, col }, joined in order; caps = 2 closes both ends, 1 only the last, 0 none
  loft(rings, sides, part, tint, fold = null, caps = 2) {
    const start = this.pos.length / 3, put = (p, c) => { this.pos.push(...p); this.col.push(...c); this.part.push(part); this.tint.push(tint); return this.pos.length / 3 - 1; };
    for (const [k, g] of rings.entries()) for (let i = 0; i < sides; i++) { const f = i / sides * 6.28318, m = fold ? fold(f, k) : 1, a = Math.cos(f) * m, b = Math.sin(f) * m; put([0, 1, 2].map((q) => g.c[q] + g.u[q] * a + g.v[q] * b), g.col); }
    const ends = [rings[0], rings[rings.length - 1]].map((g) => put(g.c, g.col)), id = [];
    for (let k = 1; k < rings.length; k++) for (let i = 0; i < sides; i++) { const j = (i + 1) % sides, a = start + (k - 1) * sides, b = start + k * sides; id.push(a + i, b + i, a + j, a + j, b + i, b + j); }
    for (let i = 0; i < sides; i++) { const j = (i + 1) % sides, b = start + (rings.length - 1) * sides; if (caps > 1) id.push(ends[0], start + i, start + j); if (caps) id.push(ends[1], b + j, b + i); }
    // make the faces point outwards
    const P = (i) => [this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]], m = Math.floor((rings.length - 1) / 2), q = id.slice(m * sides * 6, m * sides * 6 + 3).map(P), c = rings[m].c, d = rings[m + 1].c;
    const u = q[1].map((v, i) => v - q[0][i]), w = q[2].map((v, i) => v - q[0][i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (n.reduce((s, v, i) => s + v * (q[0][i] - (c[i] + d[i]) / 2), 0) < 0) for (let i = 0; i < id.length; i += 3) { const t = id[i]; id[i] = id[i + 1]; id[i + 1] = t; }
    this.idx.push(...id);
  }
  // rings standing square to a line of points; r = [half width in x, half thickness]
  tube(points, radii, sides, part, tint, cols, caps = 2) {
    this.loft(points.map((p, i) => {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], T = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      const u = new THREE.Vector3(1, 0, 0).addScaledVector(T, -T.x).normalize(), v = new THREE.Vector3().crossVectors(T, u), r = radii[i];
      return { c: p, u: u.multiplyScalar(r[0] ?? r).toArray(), v: v.multiplyScalar(r[1] ?? r).toArray(), col: Array.isArray(cols[0]) ? cols[Math.min(i, cols.length - 1)] : cols };
    }), sides, part, tint, null, caps);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(this.part, 1)); g.setAttribute('aTint', new THREE.Float32BufferAttribute(this.tint, 1));
    g.setIndex(this.idx); g.computeVertexNormals(); return g;
  }
}
function personFigure() {
  const F = new Figure(), W = [1, 1, 1], sk = PAL.skin, ha = PAL.hair, P = PART, ring = (y, a, b, col, z = 0) => ({ c: [0, y, z], u: [a, 0, 0], v: [0, 0, b], col });
  for (const s of [1, -1]) {
    const L = s > 0 ? P.legL : P.legR, A = s > 0 ? P.armL : P.armR, x = s * 0.085;
    F.tube([[x, 0.86, 0], [x, 0.49, 0.015], [x, 0.35, -0.018], [x, 0.18, -0.005], [x, 0.05, -0.012]], [0.078, 0.052, 0.055, 0.038, 0.036], 6, L, 2, sk, 0);
    F.tube([[x, 0.045, -0.075], [x, 0.05, -0.03], [x, 0.04, 0.06], [x, 0.02, 0.17]], [[0.028, 0.03], [0.034, 0.045], [0.041, 0.034], [0.028, 0.014]], 6, L, 2, shade(sk, 0.75), 1);
    F.tube([[s * 0.12, 1.372, -0.005], [s * 0.178, 1.338, 0], [s * 0.204, 1.26, 0], [s * 0.214, 1.13, -0.005]], [0.03, 0.052, 0.055, 0.051], 7, A, 1, [W, W, W, shade(W, 0.8)], 0); // short sleeve
    F.tube([[s * 0.212, 1.18, 0], [s * 0.219, 1.07, -0.01], [s * 0.214, 0.86, 0.06]], [0.042, 0.04, 0.027], 6, A, 2, sk, 0);
    F.tube([[s * 0.214, 0.87, 0.057], [s * 0.212, 0.81, 0.075], [s * 0.206, 0.74, 0.09]], [[0.024, 0.03], [0.022, 0.044], [0.014, 0.026]], 5, A, 2, sk, 1);
  }
  F.loft([ring(1.415, 0.06, 0.055, shade(W, 0.85), -0.005), ring(1.385, 0.125, 0.074, W, -0.005), ring(1.335, 0.178, 0.095, W), ring(1.21, 0.178, 0.116, W, 0.008), ring(1.02, 0.154, 0.105, W), ring(0.88, 0.174, 0.124, W, -0.005)], 12, P.body, 1, null, 0);
  F.loft([ring(1.035, 0.16, 0.112, W), ring(0.98, 0.165, 0.117, W)], 12, P.body, 3, null, 0); // sash
  F.loft([[0.9, 0.17, 0.12], [0.76, 0.186, 0.143], [0.6, 0.192, 0.152], [0.45, 0.198, 0.158], [0.3, 0.206, 0.166], [0.17, 0.216, 0.176]].map(([y, a, b], i) => ring(y, a, b, shade(W, i > 4 ? 0.72 : 1))), 16, P.skirt, 1, (f, k) => 1 + 0.018 * k * Math.cos(f * 6 + 0.6 * Math.sin(f * 2)) * (k > 0), 0);
  F.tube([[0, 1.37, -0.01], [0, 1.5, 0.012]], [0.054, 0.049], 7, P.body, 2, sk, 0);
  F.loft([[1.445, 0.03, 0.03, 0.045], [1.465, 0.05, 0.058, 0.03], [1.5, 0.064, 0.078, 0.02], [1.55, 0.07, 0.088, 0.013], [1.61, 0.072, 0.09, 0.007], [1.665, 0.036, 0.048, 0]].map(([y, a, b, z]) => ring(y, a, b, sk, z)), 11, P.body, 2);
  F.tube([[0, 1.575, 0.095], [0, 1.545, 0.112], [0, 1.525, 0.1]], [[0.009, 0.01], [0.014, 0.012], [0.015, 0.012]], 4, P.body, 2, sk, 0); // nose
  for (const s of [-1, 1]) F.tube([[s * 0.017, 1.566, 0.089], [s * 0.044, 1.566, 0.079]], [[0.004, 0.007], [0.004, 0.007]], 4, P.body, 0, ha, 0);
  F.loft([[1.41, 0.06, 0.035, -0.055], [1.49, 0.079, 0.06, -0.04], [1.56, 0.083, 0.082, -0.023], [1.62, 0.081, 0.09, -0.004], [1.685, 0.036, 0.047, -0.004]].map(([y, a, b, z]) => ring(y, a, b, ha, z)), 10, P.hair, 0, null, 1);
  F.loft([ring(1.598, 0.086, 0.102, W, 0.002), ring(1.622, 0.083, 0.099, W, 0)], 10, P.hair, 3, null, 0); // fillet round the hair
  F.loft([[1.3, 0.15, 0.06, -0.075], [1.4, 0.115, 0.07, -0.048], [1.49, 0.092, 0.084, -0.032], [1.57, 0.089, 0.095, -0.016], [1.63, 0.082, 0.095, 0], [1.695, 0.036, 0.047, -0.002]].map(([y, a, b, z], i) => ring(y, a, b, shade(W, i < 1 ? 0.8 : 1), z)), 11, P.cover, 3, (f, k) => 1 + (k < 2 ? 0.05 * Math.cos(f * 5) : 0), 1);
  F.loft([ring(1.602, 0.091, 0.105, lin('#5b3a26'), -0.002), ring(1.622, 0.088, 0.102, lin('#5b3a26'), -0.002)], 10, P.cover, 0, null, 0);
  F.tube([[0, 1.515, 0.082], [0, 1.46, 0.09], [0, 1.385, 0.085]], [[0.05, 0.022], [0.05, 0.03], [0.01, 0.01]], 7, P.beard, 0, ha, 0);
  F.loft([[1.68, 0.075], [1.7, 0.095], [1.725, 0.075]].map(([y, a]) => ring(y, a, a, lin('#c9a86a'))), 8, P.jar, 0, null, 0); // carrying ring and water jar
  F.loft([[1.71, 0.05], [1.79, 0.14], [1.88, 0.165], [1.97, 0.145], [2.05, 0.056], [2.12, 0.072]].map(([y, a], i) => ring(y, a, a, i > 4 ? shade(PAL.jar[1], 0.6) : PAL.jar[1])), 10, P.jar, 0, null, 1);
  F.tube([[-0.27, 0, 0.36], [-0.265, 1.55, 0.33]], [0.015, 0.013], 4, P.staff, 0, PAL.wood[1], 0);
  return F.geometry();
}
function animalFigure(goat) {
  const F = new Figure(), P = PART, W = [1, 1, 1], pale = goat ? [1.1, 1.08, 1.05] : [1.5, 1.45, 1.4], dark = goat ? [0.6, 0.55, 0.5] : [0.5, 0.46, 0.44], g = goat ? 1 : 0;
  const body = [[-0.68, 0.98, 0.05, 0.06], [-0.63, 0.96, 0.16, 0.18], [-0.48, 0.95, 0.215, 0.245], [-0.25, 0.92, 0.23, 0.26 + g * 0.03], [0.02, 0.89, 0.245, 0.28 + g * 0.04], [0.26, 0.91, 0.225, 0.27 + g * 0.02], [0.44, 0.95, 0.19, 0.245], [0.56, 0.99, 0.13, 0.18], [0.62, 1.0, 0.06, 0.09]];
  F.loft(body.map(([z, y, a, b]) => ({ c: [0, y, z], u: [a, 0, 0], v: [0, b, 0], col: W })), goat ? 9 : 12, P.body, 2);
  F.tube([[0, 1.0, 0.44], [0, 1.16, 0.6], [0, 1.33, 0.7 + g * 0.02], [0, 1.45, 0.77]], [[0.12, 0.2], [0.095, 0.155], [0.075, 0.115], [0.07, 0.09]], goat ? 7 : 9, P.head, 2, W, 0);
  F.tube([[0, 1.5, 0.7], [0, 1.5, 0.78], [0, 1.44, 0.9], [0, 1.35, 1.03], [0, 1.27, 1.13], [0, 1.23, 1.17]], [[0.045, 0.05], [0.08, 0.1], [0.082, 0.1], [0.062, 0.075], [0.055, 0.062], [0.035, 0.035]], goat ? 7 : 9, P.head, 2, [W, W, W, W, pale, pale]);
  for (const s of [-1, 1]) {
    F.tube([[s * 0.068, 1.475, 0.875], [s * 0.078, 1.47, 0.895]], [[0.012, 0.016], [0.006, 0.012]], 5, P.head, 0, PAL.hair); // eye
    if (goat) { F.tube([[s * 0.07, 1.5, 0.76], [s * 0.15, 1.45, 0.74], [s * 0.19, 1.34, 0.76]], [0.02, 0.035, 0.012], 5, P.head, 2, W); F.tube([[s * 0.035, 1.56, 0.78], [s * 0.055, 1.72, 0.72], [s * 0.085, 1.8, 0.58], [s * 0.12, 1.77, 0.45]], [0.028, 0.024, 0.017, 0.005], 5, P.head, 0, lin('#6e604c')); } else F.tube([[s * 0.05, 1.55, 0.75], [s * 0.085, 1.67, 0.73], [s * 0.1, 1.78, 0.72], [s * 0.1, 1.85, 0.72]], [[0.022, 0.018], [0.036, 0.02], [0.028, 0.016], [0.006, 0.006]], 6, P.head, 2, [W, W, W, dark]);
    for (const [z, L] of [[0.4, s > 0 ? P.foreL : P.foreR], [-0.47, s > 0 ? P.hindL : P.hindR]]) {
      const h = z < 0 ? 1 : 0, x = s * 0.125;
      F.tube([[x, 0.92, z], [x, 0.74, z + h * 0.03], [x, 0.56, z + h * 0.02], [x, 0.44, z - h * 0.05], [x, 0.24, z - h * 0.035], [x, 0.1, z - h * 0.01], [x, 0.045, z + 0.02], [x, 0, z + 0.03]], [[0.09, 0.13 + h * 0.04], [0.075, 0.1 + h * 0.04], [0.05, 0.06 + h * 0.015], [0.042, 0.048], [0.03, 0.033], [0.036, 0.038], [0.045, 0.052], [0.05, 0.06]], goat ? 4 : 6, L, 2, [W, W, W, W, W, W, dark, dark], 0);
    }
  }
  if (goat) { F.tube([[0, 1.02, -0.64], [0, 1.12, -0.72], [0, 1.2, -0.72]], [0.045, 0.045, 0.012], 6, P.body, 2, W); F.tube([[0, 1.24, 1.1], [0, 1.14, 1.08], [0, 1.08, 1.07]], [0.03, 0.022, 0.005], 5, P.head, 2, dark); } else {
    F.tube([[0, 1.1, -0.64], [0, 0.98, -0.74], [0, 0.72, -0.76], [0, 0.6, -0.76], [0, 0.42, -0.76]], [0.035, 0.026, 0.022, 0.045, 0.01], 6, P.body, 2, [W, W, W, dark, dark]);
    F.tube([[0, 1.19, 0.44], [0, 1.4, 0.62], [0, 1.57, 0.69], [0, 1.6, 0.76]], [[0.018, 0.05], [0.02, 0.05], [0.02, 0.05], [0.014, 0.02]], 5, P.head, 2, dark); // mane
    F.loft([[-0.36, 0.2, 0.13], [-0.34, 0.235, 0.275], [0.28, 0.24, 0.285], [0.3, 0.2, 0.13]].map(([z, a, b]) => ({ c: [0, 0.93, z], u: [a + 0.018, 0, 0], v: [0, b + 0.016, 0], col: W })), 12, P.pack, 3); // blanket
    for (const s of [-1, 1]) F.loft([[0.68, 0.09, 0.17], [0.74, 0.13, 0.23], [0.95, 0.15, 0.26], [1.12, 0.14, 0.25], [1.14, 0.12, 0.22], [1.2, 0.08, 0.15]].map(([y, a, b], i) => ({ c: [s * 0.385, y, -0.03], u: [a, 0, 0], v: [0, 0, b], col: i > 3 ? lin(s > 0 ? '#c7a24e' : '#7d6a3a') : lin(i % 2 ? '#a8854f' : '#8d6c3c') })), 10, P.pack, 0); // baskets of produce
  }
  return F.geometry();
}
const POSE_COMMON = `
  attribute float aPart; attribute float aTint; attribute vec4 aWalk; attribute vec4 aLook; attribute vec3 aTwo; uniform float uTime;
  // swing a point below pivot (y, z) forwards by angle a
  void swing(inout vec3 p, inout vec3 n, vec2 piv, float a) { float c = cos(a), s = sin(a); vec2 q = p.yz - piv; p.yz = piv + vec2(q.x * c + q.y * s, -q.x * s + q.y * c); n.yz = vec2(n.y * c + n.z * s, -n.y * s + n.z * c); }
  bool flag(float bit) { return mod(floor(aLook.y / bit), 2.0) > 0.5; }`;
const POSE_PERSON = POSE_COMMON + `
  void pose(inout vec3 p, inout vec3 n) {
    float ph = uTime * aWalk.x + aWalk.y, A = aWalk.z, seat = aWalk.w, s = sin(ph), idle = sin(uTime * 0.8 + aWalk.y);
    if ((aPart == 6.0 && !flag(1.0)) || (aPart == 9.0 && flag(1.0)) || (aPart == 7.0 && !flag(2.0)) || (aPart == 8.0 && !flag(4.0)) || (aPart == 10.0 && !flag(8.0))) { p = vec3(0.0, 1.2, 0.0); return; }
    if (aPart == 5.0) p.y = 0.9 - (0.9 - p.y) * aLook.z;
    if (aPart == 1.0 || aPart == 2.0 || aPart == 5.0) {
      float w = aPart == 1.0 ? 1.0 : aPart == 2.0 ? 0.0 : smoothstep(-0.12, 0.12, p.x), k = aPart == 5.0 ? 0.68 : 1.0;
      float hip = mix(mix(-s, s, w) * A * k, 1.5, seat), knee = mix(mix(max(0.0, -cos(ph)), max(0.0, cos(ph)), w) * A * 1.7 * k, 1.42, seat);
      if (p.y < 0.49) swing(p, n, vec2(0.49, 0.0), -knee);
      swing(p, n, vec2(0.88, 0.0), hip);
    }
    if (aPart == 3.0 || aPart == 4.0) {
      bool L = aPart == 3.0; float still = A > 0.0 ? 0.0 : 1.0, talk = still * smoothstep(0.1, 0.9, sin(uTime * 0.55 + aWalk.y * 3.0));
      float a = (L ? -s : s) * A * 0.85 + 0.04 + still * (L ? 0.1 + 0.03 * idle : 0.12 + talk * (0.45 + 0.12 * sin(uTime * 3.1 + aWalk.y))) + seat * 0.45, e = 0.18 + A * 0.4 + still * (L ? 0.25 : 0.3 + talk * 0.7) + seat * 0.4;
      if (!L && flag(4.0)) { a = 2.72; e = 0.15; }
      if (!L && flag(8.0)) { a = 0.5; e = 0.55; }
      if (p.y < 1.08) swing(p, n, vec2(1.08, 0.0), e);
      swing(p, n, vec2(1.34, 0.0), a);
    }
    if (aPart != 1.0 && aPart != 2.0 && aPart != 5.0) p.x += (1.0 - step(0.001, A)) * 0.012 * idle * (p.y - 0.8);
  }`;
const POSE_ANIMAL = POSE_COMMON + `
  void pose(inout vec3 p, inout vec3 n) {
    float ph = uTime * aWalk.x + aWalk.y, A = aWalk.z;
    if (aPart == 12.0 && !flag(1.0)) { p = vec3(0.0, 0.95, 0.0); return; }
    if (aPart > 0.0 && aPart < 5.0) {
      float q = ph + (aPart == 1.0 ? 0.0 : aPart == 2.0 ? 3.1416 : aPart == 3.0 ? 4.4 : 1.26), z = aPart < 3.0 ? 0.4 : -0.47;
      if (p.y < 0.46) swing(p, n, vec2(0.46, z), -A * 1.9 * max(0.0, cos(q)));
      swing(p, n, vec2(0.88, z), sin(q) * A * smoothstep(1.0, 0.8, p.y));
    }
    if (aPart == 11.0) { float d = aLook.z + (A > 0.0 ? 0.05 * sin(ph * 2.0) : aLook.z * 0.12 * sin(uTime * 1.3 + aWalk.y)); swing(p, n, vec2(1.02, 0.42), -d * smoothstep(0.42, 0.75, p.z + (p.y - 1.0) * 0.6)); }
  }`;
function figureMaterials(pose, uTime) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.92, vertexColors: true }), depth = new THREE.MeshDepthMaterial();
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = pose + '\nvarying vec4 vFab; varying vec3 vTwo;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n vec3 posed = position; pose(posed, objectNormal);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = posed; vFab = vec4(position.y, aTint, aLook.w, atan(position.z, position.x)); vTwo = aTwo;')
      .replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb = color * (aTint < 0.5 ? vec3(1.0) : aTint < 1.5 ? instanceColor.rgb : aTint < 2.5 ? vec3(aLook.x) : aTwo);');
    if (pose === POSE_ANIMAL) sh.vertexShader = sh.vertexShader.replace('vec3(aLook.x) : aTwo', 'instanceColor.rgb : aTwo');
    sh.fragmentShader = 'varying vec4 vFab; varying vec3 vTwo;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (vFab.y > 0.5 && vFab.y < 1.5) { // woven bands, and soft folds
        float b = vFab.z < 0.5 ? 0.0 : vFab.z < 1.5 ? step(0.8, fract(vFab.x * 5.5)) : vFab.z < 2.5 ? step(0.5, fract(vFab.x * 13.0)) : step(0.62, fract(vFab.w * 3.2 + vFab.x * 1.5));
        diffuseColor.rgb = mix(diffuseColor.rgb, vTwo, b * 0.85); diffuseColor.rgb *= 0.95 + 0.07 * sin(vFab.w * 9.0 + vFab.x * 6.0);
      }`);
  };
  depth.onBeforeCompile = (sh) => { sh.uniforms.uTime = uTime; sh.vertexShader = pose + '\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec3 posedN = vec3(0.0, 1.0, 0.0); pose(transformed, posedN);'); };
  mat.customProgramCacheKey = depth.customProgramCacheKey = () => 'figure' + pose.length;
  return [mat, depth];
}
class FigureSet {
  constructor() { this.i = new Instances(); this.walk = []; this.look = []; this.two = []; }
  add(matrix, color, walk, look, two) { this.i.add(matrix, color); this.walk.push(...walk); this.look.push(...look); this.two.push(...two); return this.i.count - 1; }
  mesh(geometry, pose, uTime) {
    const [mat, depth] = figureMaterials(pose, uTime), m = this.i.mesh(geometry, mat), set = (n, a, k) => geometry.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(a), k));
    set('aWalk', this.walk, 4); set('aLook', this.look, 4); set('aTwo', this.two, 3); m.customDepthMaterial = depth; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return m;
  }
}
function partPeople(ctx) {
  const { site: S } = ctx, r = rng(2024), N = D.counts, sp = D.spring;
  // paths are lists of [x, y, z] at an even spacing, with a smoothed direction at each point
  const even = (pts) => {
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]));
    const L = cum[cum.length - 1], n = Math.max(1, Math.round(L / 1.6)), out = []; let k = 0;
    for (let i = 0; i <= n; i++) { const s = L * i / n; while (k < pts.length - 2 && cum[k + 1] < s) k++; const t = clamp((s - cum[k]) / (cum[k + 1] - cum[k] || 1)); out.push([0, 1, 2].map((c) => mix(pts[k][c], pts[k + 1][c], t))); }
    const dir = out.map((_, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[2] - a[2]) / l]; });
    return { L, pts: out, dir };
  };
  const drapeY = (pts, lift = 0.05) => pts.map((p) => [p[0], S.height(p[0], p[1]) + lift, p[1]]);
  const g = S.gatePt, n = S.gateN, inner = []; for (let u = 1; u < 34; u += 2) inner.push([g[0] - n[0] * u, g[1] - n[1] * u]);
  const up = [...ctx.rampLine, ...drapeY(inner)];
  const main = even([...drapeY(S.outside.slice(0, 95).reverse(), 0.26), ...drapeY(S.terrace.slice(1), 0.14), ...up]);
  const water = even([...drapeY(S.springRoad.slice().reverse(), 0.19), ...drapeY(S.terrace.slice(S.fork + 1), 0.14), ...up]);
  const local = even([...drapeY(S.outside.slice(0, 15).reverse(), 0.26), ...drapeY(S.terrace.slice(1, S.fork - 3), 0.14)]); // gate square to the first fields
  const lanes = S.lanes.map((l) => {
    const L = Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]), k = Math.ceil(L / 2), pts = [];
    for (let i = 0; i <= k; i++) { const t = mix(0.06, 0.94, i / k); pts.push([mix(l.a[0], l.b[0], t), mix(l.a[1], l.b[1], t)]); }
    return { width: l.width, L, pts };
  }).filter((l) => {
    const rf = l.pts.map((p) => [Math.hypot(p[0], p[1]), Math.atan2(p[1], p[0]), p]);
    return l.L > 12 && !l.pts.some((p) => S.near(p[0], p[1]) < 4) && !ctx.trunks.some((t) => segDist(t[0], t[1], l.pts) < l.width * 0.27 + 0.6) && (rf.every(([q, f]) => q < S.Cr(f) - 2.5) || rf.every(([q, f, p]) => q > S.Fr(f) + 2 && q < S.Lr(f) - 4.5 && Math.hypot(p[0] - sp.x, p[1] - sp.z) > 13));
  }).map((l) => ({ width: l.width, ...even(drapeY(l.pts)) }));
  main.hi = water.hi = local.hi = true; for (const l of lanes) l.hi = l.pts.some((p) => S.near(p[0], p[2]) < 42);

  // There and back, keeping to the right, with a half-circle turn at each end. Traffic on the roads
  // keeps to two strips with one speed each, so nobody walks through anybody else.
  const turn = (w) => Math.max(1.5, Math.PI * w.side);
  const place = (w, t) => {
    const { p } = w, T = turn(w), all = 2 * (p.L + T), s = ((w.off + t * w.v) % all + all) % all, back = s > p.L + T, u = back ? s - p.L - T : s, end = p.pts.length - 1;
    const d = clamp(u / p.L) * end, q = back ? end - d : d, i = Math.min(end - 1, Math.floor(q)), k = q - i, a = p.pts[i], b = p.pts[i + 1], sg = back ? -1 : 1;
    let dx = mix(p.dir[i][0], p.dir[i + 1][0], k) * sg, dz = mix(p.dir[i][1], p.dir[i + 1][1], k) * sg; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const th = u > p.L ? (u - p.L) / T * Math.PI : 0, c = Math.cos(th), z = Math.sin(th), e = Math.min(w.side, 1);
    return [mix(a[0], b[0], k) - dz * w.side * c + dx * e * z, mix(a[1], b[1], k), mix(a[2], b[2], k) + dx * w.side * c + dz * e * z, Math.atan2(dx * c + dz * z, dz * c - dx * z)];
  };
  const walkers = [], strip = (p, count, side, v, donkeys = 0) => { const all = 2 * (p.L + turn({ side })); for (let i = 0; i < count; i++) walkers.push({ p, side: side + r.range(-0.06, 0.06), v, off: (i + r.range(-0.22, 0.22)) / count * all, donkey: i % Math.round(count / (donkeys || 1e-9)) === 0 && donkeys > 0 }); };
  const beasts = Math.round(N.donkeys * 0.65);
  strip(main, 22, 1.2, 1.0, beasts); strip(water, 21, 0.42, 1.18); strip(local, 13, 0.42, 1.12, 0);
  for (let i = walkers.length; i < N.peopleWalking + beasts; i++) { const p = r.pick(lanes); walkers.push({ p, side: r.range(0.1, 0.27) * p.width, v: r.range(0.8, 1.3), off: r() * p.L * 2 }); }

  // people who stay put: on roofs and in yards, at the spring, in the lanes
  const clear = (x, z) => S.near(x, z) > 3 && !S.channels.some((c) => segDist(x, z, c) < 1.3) && !ctx.trunks.some((t) => Math.hypot(t[0] - x, t[1] - z) < 0.8) && !S.plots.some((p) => Math.hypot(p.c[0] - x, p.c[1] - z) < p.rad + 0.8 && inside(inset(p.poly, -0.7), x, z));
  const still = ctx.standers.slice(0, Math.round(N.peopleStanding * 0.55)).map((p) => ({ p, yaw: r() * 6.283 }));
  for (let i = 0; still.length < N.peopleStanding && i < 1500; i++) {
    if (i % 5 < 3) {
      const f = r() * 6.283, o = r.range(2.1, 6), x = sp.x + Math.cos(f) * (sp.radiusX + o), z = sp.z + Math.sin(f) * (sp.radiusZ + o);
      if (!clear(x, z) || still.some((q) => Math.hypot(q.p[0] - x, q.p[2] - z) < 0.9) || segDist(x, z, S.springRoad) < 1.2 || (S.sight(x, z, 0.8) && x > sp.x)) continue;
      still.push({ p: [x, S.height(x, z) + 0.2, z], yaw: Math.atan2(sp.x - x, sp.z - z) + r.range(-0.8, 0.8), atSpring: true });
      const a = r() * 6.283, x2 = x + Math.cos(a) * 1.05, z2 = z + Math.sin(a) * 1.05; // often with someone to talk to
      if (r() < 0.6 && clear(x2, z2) && !still.some((q) => q.p[0] !== x && Math.hypot(q.p[0] - x2, q.p[2] - z2) < 0.9) && Math.hypot((x2 - sp.x) / (sp.radiusX + 1.9), (z2 - sp.z) / (sp.radiusZ + 1.9)) > 1 && segDist(x2, z2, S.springRoad) > 1.2 && !(S.sight(x2, z2, 0.8) && x2 > sp.x)) { still[still.length - 1].yaw = Math.atan2(x2 - x, z2 - z); still.push({ p: [x2, S.height(x2, z2) + 0.2, z2], yaw: Math.atan2(x - x2, z - z2), atSpring: true }); }
    } else { const l = r.pick(lanes), p = r.pick(l.pts); still.push({ p: [p[0] + r.range(-0.4, 0.4), p[1], p[2] + r.range(-0.4, 0.4)], yaw: r() * 6.283 }); }
  }
  still.push(...ctx.extras);
  const robe = new Instances(), skin = new Instances(), hi = new FigureSet(), k0 = D.personHeight / 1.66, moving = [];
  const look = (o) => { // clothes and features; women carry the water
    const woman = o.woman ?? r() < 0.5, jar = o.jar ?? (woman && r() < (o.p === water ? 0.65 : 0.12)), elder = o.seat > 0, flags = (r() < (elder ? 0.7 : 0.4) ? 1 : 0) + (!woman && (elder || r() < 0.7) ? 2 : 0) + (jar && !elder ? 4 : 0) + (!woman && !jar && (elder ? 0 : r() < 0.18) ? 8 : 0);
    return { size: k0 * (woman ? r.range(0.88, 0.97) : r.range(0.96, 1.06)), robe: jitter(r, r.pick(PAL.robe), 0.12), two: jitter(r, r.pick(PAL.trim), 0.1), v: [r.range(0.75, 1.3), flags, woman || elder ? r.range(0.92, 1) : r.pick([0.52, 0.6, 0.9, 0.97]), r.pick([0, 0, 0, 1, 1, 2, 3])] };
  };
  const person = (o, near, x, y, z, yaw, walk) => {
    const c = look(o), m = xf(x, y - (o.seat ? 0.8 * c.size : 0), z, c.size, c.size, c.size, yaw);
    if (near) return { set: hi, i: hi.add(m, c.robe, walk, c.v, c.two), size: c.size };
    skin.add(m, shade([1, 1, 1], c.v[0])); robe.add(m, c.robe); return { set: null, i: robe.count - 1, size: c.size };
  };
  for (const q of still) person(q, S.near(q.p[0], q.p[2]) < 32, q.p[0], q.p[1], q.p[2], q.yaw, [0, r() * 6.283, 0, q.seat ?? 0]);
  const don = new FigureSet(), goat = new FigureSet(), hide = () => jitter(r, lin(r.pick(['#8d7a68', '#7a6a5c', '#9c8871', '#6b5a4c'])), 0.1);
  for (const w of walkers) {
    w.ph = r() * 6.283;
    if (w.donkey) { w.size = r.range(0.9, 1); w.i = don.add(xf(0, 0, 0, 1, 1, 1), hide(), [w.v * 4.6 / w.size, w.ph, 0.34, 0], [1, r() < 0.8 ? 1 : 0, 0.18, 0], jitter(r, r.pick(PAL.cloth), 0.1)); moving.push(w); } else { Object.assign(w, person(w, w.p.hi, 0, 0, 0, 0, [w.v * 4.53, w.ph, 0.42, 0])); moving.push(w); }
  }
  // animals that stand: tethered by the gate and at the spring, and three flocks
  for (const q of ctx.tethered) don.add(xf(q[0], q[1], q[2], q[4] ?? 0.95, q[4] ?? 0.95, q[4] ?? 0.95, q[3]), hide(), [0, r() * 6, 0, 0], [1, q[5] ?? 0, r.range(0.1, 0.9), 0], r.pick(PAL.cloth));
  for (let i = don.i.count; i < N.donkeys + 2; i++) { const a = r.range(2, 2.6), x = sp.x + Math.cos(a) * (sp.radiusX + 5.5 + i % 3), z = sp.z + Math.sin(a) * (sp.radiusZ + 5.5); if (clear(x, z)) don.add(xf(x, S.height(x, z) + 0.2, z, 0.95, 0.95, 0.95, r() * 6), hide(), [0, r() * 6, 0, 0], [1, 0, r.range(0.2, 1), 0], [1, 1, 1]); }
  const flocks = [[S.lgP(27, 24), 5.5], [[196, -48], 6], [[-108, 60], 6]];
  for (let i = 0; i < N.goats; i++) {
    let p; if (i < ctx.goatSpots.length && i < 18) p = ctx.goatSpots[i]; else { const [f, w] = flocks[i % 3]; p = [f[0] + r.gauss() * w, f[1] + r.gauss() * w * 0.8]; }
    if (S.near(p[0], p[1]) < 5 || segDist(p[0], p[1], S.outside) < 3.4) continue;
    const k = r.range(0.5, 0.68); goat.add(xf(p[0], S.height(p[0], p[1]) + (S.near(p[0], p[1]) < 30 ? 0.24 : 0.02), p[1], k, k, k, r() * 6), jitter(r, lin(r.pick(['#5a4433', '#2f2620', '#a88c6b', '#d8c8ae', '#6d4c35'])), 0.15), [0, r() * 6, 0, 0], [1, 0, r() < 0.6 ? r.range(1.1, 1.35) : 0.1, 0], [1, 1, 1]);
  }
  const robes = robe.mesh(lathe([[0.2, 0.12], [0.23, 0.14], [0.17, 0.75], [0.15, 0.98], [0.21, 1.3], [0.15, 1.42], [0.03, 1.46]], 6), ctx.mat.painted), skins = skin.mesh(headAndArms(), ctx.mat.painted);
  const folk = hi.mesh(personFigure(), POSE_PERSON, ctx.uTime), donkeys = don.mesh(animalFigure(false), POSE_ANIMAL, ctx.uTime), goats = goat.mesh(animalFigure(true), POSE_ANIMAL, ctx.uTime);
  for (const m of [robes, skins]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
  ctx.group.add(robes, skins, folk, donkeys, goats);
  ctx.group.userData.walkersAt = (t) => moving.map((w) => [...place(w, t), w.donkey ? 1 : 0]); // for tests
  ctx.updates.push((t) => {
    for (const w of moving) {
      const q = place(w, t), z = w.size;
      if (w.donkey) { donkeys.setMatrixAt(w.i, xf(q[0], q[1] - 0.01, q[2], z, z, z, q[3])); continue; }
      const ph = t * w.v * 4.53 + w.ph, bob = w.set ? Math.abs(Math.cos(ph)) * 0.03 - 0.035 : Math.abs(Math.sin(ph)) * 0.045;
      xf(q[0], q[1] + bob, q[2], z, z, z, q[3] + Math.sin(ph) * 0.05, 0.03, Math.sin(ph) * 0.02);
      if (w.set) folk.setMatrixAt(w.i, _m); else { robes.setMatrixAt(w.i, _m); skins.setMatrixAt(w.i, _m); }
    }
    for (const m of [robes, skins, folk, donkeys]) m.instanceMatrix.needsUpdate = true;
  });
}

function partSmoke(ctx) {
  const r = rng(70), spots = ctx.ovenSpots, n = Math.min(D.counts.smoke, spots.length), per = 26, base = [], seed = [];
  for (let i = 0; i < n; i++) { const o = spots[Math.floor((i + r()) / n * spots.length) % spots.length]; for (let k = 0; k < per; k++) { base.push(o[0], o[1], o[2]); seed.push((k + r() * 0.6) / per, r(), i * 0.37); } }
  const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
  g.setAttribute('aBase', new THREE.InstancedBufferAttribute(new Float32Array(base), 3)); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(seed), 3)); g.instanceCount = n * per;
  const mat = new THREE.MeshBasicMaterial({ color: 0xd9d0c2, transparent: true, depthWrite: false });
  mat.onBeforeCompile = (sh) => { // camera-facing puffs that rise, drift west and fade
    sh.uniforms.uTime = ctx.uTime;
    sh.vertexShader = 'uniform float uTime; attribute vec3 aBase; attribute vec3 aSeed; varying vec3 vSmoke;\n' + sh.vertexShader.replace('#include <project_vertex>', `
      float life = fract(aSeed.x + uTime * 0.045), rise = life * 24.0;
      vec3 ctr = aBase + vec3(-life * life * 11.0 + sin(life * 9.0 + aSeed.z * 9.0 + uTime * 0.3) * life * 1.3, rise, -life * life * 5.0 + cos(life * 7.0 + aSeed.y * 6.0) * life * 0.9);
      vec4 mvPosition = modelViewMatrix * vec4(ctr, 1.0);
      mvPosition.xy += position.xy * (0.7 + life * 6.5) * length(modelMatrix[0].xyz);
      vSmoke = vec3(position.xy * 2.0, smoothstep(0.0, 0.06, life) * pow(1.0 - life, 1.6));
      gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = 'varying vec3 vSmoke;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float sd = max(0.0, 1.0 - dot(vSmoke.xy, vSmoke.xy)); diffuseColor.a *= sd * sd * vSmoke.z * 0.42;');
  };
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 5; ctx.group.add(m);
}

// Rounded, uneven stone for close views; n = cells along each side of the starting cube
function pebbleGeometry() {
  const g0 = new THREE.IcosahedronGeometry(0.5, 0); g0.deleteAttribute('uv'); g0.deleteAttribute('normal'); const g = mergeVertices(g0, 1e-4), p = g.attributes.position, r = rng(4);
  for (let k = 0; k < p.count; k++) { const f = r.range(0.8, 1.15); p.setXYZ(k, p.getX(k) * f, p.getY(k) * f, p.getZ(k) * f); } g.computeVertexNormals(); return g;
}
function stoneGeometry(n, seed, q = 7) {
  const g0 = new THREE.BoxGeometry(1, 1, 1, n, n, n); g0.deleteAttribute('uv'); g0.deleteAttribute('normal');
  const g = mergeVertices(g0, 1e-4), p = g.attributes.position, s = seed * 17.3 + 50;
  for (let k = 0; k < p.count; k++) {
    _v.fromBufferAttribute(p, k); const x = _v.x, y = _v.y, z = _v.z, l = Math.pow(Math.abs(2 * x) ** q + Math.abs(2 * y) ** q + Math.abs(2 * z) ** q, 1 / q);
    const o = (a, b) => (noise(s + a * 1.7 + x * 1.3, s + b * 2.3 + y * 1.3 + z * 1.9) - 0.5) * 0.2 + (noise(s + a * 5 + x * 4 + z * 2, s + b * 7 + y * 4 - z * 3) - 0.5) * 0.09;
    p.setXYZ(k, x / l + o(1, 2), y / l + o(3, 1), z / l + o(2, 5));
  }
  g.computeVertexNormals(); return g;
}
// ---------------------------------------------------------------------------------------------
export async function buildJericho({ ground, state = 'bronzeIII' }) {
  const group = new THREE.Group(); group.name = 'jericho';
  const uTime = { value: 0 }, mat = await makeMaterials(uTime);
  const site = makeSite(ground), near = site.near, HI = D.stands.detailRadius;
  const ctx = {
    group, mat, uTime, site, updates: [],
    nr: rng(4242), mud: new Builder(), clothB: new Builder(), drape: new Builder(4), water: new Builder(),
    boxes: new Instances(near, HI), jars: new Instances(near, 30), ovens: new Instances(), boulders: [new Instances(near, 34), new Instances(near, 34)], logs: new Instances(), pebbles: new Instances(), tufts: new Instances(), sacks: new Instances(), baskets: new Instances(), trunks: [], extras: [], tethered: [],
    standers: [], goatSpots: [], ovenSpots: [], cityPalms: [], cityTrees: [], rampLine: [],
    mesh(g, m, cast = true) { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; group.add(o); return o; },
  };
  ctx.mud.near = (x, z) => 1 - smooth(HI - 14, HI, near(x, z));
  for (const part of STATES[state]) { await part(ctx); await breathe(); }
  // turn the collectors into meshes
  await breathe(); ctx.mesh(ctx.mud.geometry(), mat.mud);
  await breathe(); ctx.mesh(ctx.clothB.geometry(), mat.cloth);
  await breathe(); ctx.mesh(ctx.drape.geometry(), mat.drape, false).renderOrder = 1;
  await breathe(); ctx.mesh(ctx.water.geometry(), mat.water, false);
  const turned = (pts, seg) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg);
  const add = (inst, geo, m) => { if (inst.count) group.add(inst.mesh(geo, m)); };
  await breathe(); add(ctx.logs, new THREE.CylinderGeometry(0.5, 0.5, 1, 6), mat.wood);
  await breathe(); add(ctx.boxes.hi, new THREE.BoxGeometry(1, 1, 1), mat.wood);
  { const P = [[0.001, 0], [0.07, 0.01], [0.17, 0.12], [0.24, 0.27], [0.268, 0.4], [0.262, 0.5], [0.22, 0.62], [0.14, 0.71], [0.1, 0.76], [0.095, 0.83], [0.135, 0.87], [0.135, 0.9], [0.095, 0.895], [0.08, 0.8]], g = turned(P, 13); add(ctx.jars.hi, g, mat.clay); }
  await breathe(); add(ctx.pebbles, pebbleGeometry(), mat.stone); add(ctx.sacks, stoneGeometry(4, 9, 3), mat.clay); add(ctx.baskets, turned([[0.001, 0.02], [0.3, 0.02], [0.42, 0.25], [0.5, 0.55], [0.52, 0.56], [0.46, 0.5], [0.001, 0.42]], 14), mat.clay);
  await breathe(); add(ctx.tufts, tuftGeometry(), mat.plant);
  await breathe(); group.add(ctx.boxes.mesh(dropFace(new THREE.BoxGeometry(1, 1, 1), 3), mat.plain));
  await breathe(); group.add(ctx.jars.mesh(turned([[0.08, 0], [0.27, 0.4], [0.2, 0.7], [0.12, 0.9]], 6), mat.plain));
  await breathe(); group.add(ctx.ovens.mesh(turned([[1, 0], [0.9, 0.5], [0.5, 0.95], [0.32, 0.8]], 8), mat.plain));
  ctx.boulders.forEach((b, i) => {
    const g = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { // rounded, uneven stone
      _v.fromBufferAttribute(p, k); const h = (s) => NTAB[(Math.round((_v.x + 1) * 2) * 31 + Math.round((_v.y + 1) * 2) * 173 + Math.round((_v.z + 1) * 2) * 911 + s * 7 + i * 5003) & 65535] - 0.5;
      const a = h(1), b2 = h(2), c = h(3), l = _v.length() || 1, f = mix(1, 0.62 / l, 0.5); p.setXYZ(k, _v.x * f + a * 0.17, _v.y * f + b2 * 0.15, _v.z * f + c * 0.17);
    }
    { const n = g.index.count / 6, a = Array.from(g.index.array); g.setIndex([...a.slice(0, 3 * n), ...a.slice(4 * n, 5 * n)]); g.clearGroups(); } // no underside, no back
    g.computeVertexNormals(); group.add(b.mesh(g, mat.rock)); add(b.hi, stoneGeometry(4, i), mat.stone);
  });
  const update = (t) => { uTime.value = t; for (const u of ctx.updates) u(t); };
  update(0);
  // walled area in square metres, for checking against the published figure of about 7 ha
  let walled = 0; for (let i = 0; i < 720; i++) walled += ctx.site.Lr(i * DEG / 2) ** 2 / 2 * (DEG / 2);
  Object.assign(group.userData, { walledArea: walled, plots: ctx.site.plots.length, height: ctx.site.height, site: ctx.site });
  for (const k of ['mud', 'clothB', 'drape', 'water', 'boxes', 'jars', 'ovens', 'boulders', 'logs', 'pebbles', 'tufts', 'sacks', 'baskets']) ctx[k] = null; // let go of the building arrays
  const stands = group.userData.stands = site.stands.map(({ id, name, x, z, y, yaw, pitch }) => ({ id, name, x, z, y, yaw, pitch }));
  return { group, update, stands };
}

// Tel Lachish (Tell ed-Duweir), Level III, in 701 BCE while the Assyrian siege ramp is being built.
//
// Sources, cited by page or figure below:
//   U15 = D. Ussishkin, "Sennacherib's Campaign in Judah: The Conquest of Lachish", Journal for Semitics 24/2 (2015) 719-758.
//   G21 = Y. Garfinkel, J. W. Carroll, M. Pytlik, M. Mumcuoglu, "Constructing the Assyrian Siege Ramp at Lachish",
//         Oxford Journal of Archaeology 40 (2021) 417-439 (page numbers here are those of the online copy, 1-23).
//
// THE TWO DISAGREE ABOUT THE RAMP. Ussishkin: a short, wide fan of boulders gathered from the fields, 70-75 m wide at the
// bottom and 50-60 m long, its surface bound with mortar, with a level platform on top (U15 p. 726). Garfinkel et al.: a long, narrow
// causeway about 80 m long and 5 m wide on top with sides at 45 degrees, built from the far end toward the city with stone
// quarried nearby and passed along human chains behind massive shields; they reject the mortar surface (G21 pp. 13-17, 21-22).
// This scene shows the ramp half built, so it needs a building sequence, and only the second paper gives one: it follows G21.
// (G21 states a 20 m rise over about 81 m, p. 17 and fig. 7, which is about 14 degrees; its table gives 23. The 20 m / 80 m figure is used.)
// The outer line of defence is also debated: a revetment holding up a glacis (U15 p. 722, followed here) or a true second wall,
// and some date it to the Middle Bronze Age rather than the Iron Age. It was standing in 701 BCE on either view.
import * as THREE from 'three';
import { mergeVertices } from 'three/BufferGeometryUtils';
import { breathe } from '../../earth.js';

// Plain numbers in the shared world frame (metres, +x east, +z south, y=0 at the origin on the summit).
// Horizontal positions are read from the excavators' plan (U15 fig. 5, Old Israel Grid) with our origin at about 135697 E,
// 108166 N, found by fitting the outer revetment to the elevation data: good to about 10 m.
export const ANCHORS = {
  planToWorld: { e0: 135697, n0: 108166 },          // x = E - e0, z = n0 - N
  cornerSW: { x: -70.7, z: 144.4 },                 // outer face of the main city wall at its southwest corner
  revetmentSW: { x: -78.7, z: 155.9 },              // outer face of the outer revetment on the ramp's axis (about 14 m from the wall)
  rampAxis: { x: -0.573, z: 0.820 },                // unit vector from the corner out along the ramp (G21 fig. 13)
  rampHead: { x: -70.7, z: 144.4, y: 3.5 },         // where the finished ramp met the main wall
  rampFoot: { x: -116.5, z: 210, y: -12 },          // far end of the ramp on the saddle, 80 m out
  quarry: { x: -126, z: 287 },                      // cliff proposed as the Assyrian quarry
  gate: { x: -96, z: 70, facing: 270 },             // inner six-chambered gate: centre of its outer face, compass bearing outward
  innerGate: { x0: -96, x1: -75, z0: 58, z1: 82 },
  outerGate: { x: -117, z: 87, facing: 180 },       // outer gate, entered from the south; bastion x -135..-96, z 62..87
  bastion: { x0: -135, x1: -96, z0: 62, z1: 87 },
  palace: { x: -36.6, z: -34, width: 36, depth: 76, rotation: 15.5 }, // palace-fort podium; rotation = degrees clockwise from north
  camp: { x: -290, z: 440 },                        // hill proposed for the Assyrian camp (U15 fig. 12)
};

// [S] sourced, [P] judged from plans, drawings or photos, [C] conjectural
export const DIMENSIONS = {
  // Outlines traced from U15 fig. 5, in pixels of the published plan; third number = height in this scene.
  // The horizontal line is [S]. Heights are [P]: the open elevation data smooths the mound, so its edge is built up here until the
  // southwest corner stands about 16 m above the saddle (G21 p. 17 gives some 20 m).
  wall: [[292, 700, 1], [289, 640, .6], [283, 600, .3], [276, 540, 0], [262, 470, -.5], [238, 370, -1.5], [228, 262, -3], [245, 228, -3.3], [285, 212, -3.5], [330, 205, -3.5], [440, 170, -3.8], [540, 127, -4], [640, 102, -4.3], [745, 98, -4.5], [795, 118, -4.5], [848, 176, -4.3], [874, 240, -4], [873, 330, -3.5], [885, 430, -3], [872, 520, -2.5], [850, 620, -1.5], [825, 695, -.5], [740, 762, .5], [640, 822, 1.2], [540, 882, 2.2], [450, 925, 3.4], [385, 935, 4], [350, 905, 4], [330, 860, 3.5], [310, 790, 1.8], [303, 765, 1]],
  revetment: [[243, 655, -5], [210, 490, -6], [188, 370, -8], [170, 280, -10], [185, 235, -10.5], [222, 203, -11], [275, 183, -11], [400, 140, -11], [540, 100, -11], [660, 68, -11], [800, 75, -11], [848, 105, -11], [885, 165, -11], [915, 240, -10.5], [920, 330, -10], [928, 430, -10], [915, 520, -9.5], [890, 610, -9], [875, 690, -8.5], [860, 745, -8], [790, 790, -7], [700, 855, -6.5], [600, 910, -5.5], [500, 955, -4.5], [420, 972, -3.8], [350, 945, -3.5], [300, 890, -3.8], [275, 820, -4.5], [265, 770, -5]],
  wallThickness: 6,          // [S] "more than 6 m" (U15 p. 722)
  wallHeight: 5,             // [S] at the southwest corner, preserved nearly to its original height, almost 5 m (U15 p. 726); [C] elsewhere
  parapet: 0.9, merlon: 0.62, // [C] sizes; battlements are shown on the reliefs
  revetmentHeight: 5,        // [S] about 6 m at the corner tower (U15 p. 726); [C] elsewhere
  towerEvery: 38,            // [C] spacing and size of the towers; towers are shown on the reliefs
  ramp: { length: 80, topWidth: 5, sideSlope: 1 },   // [S] G21 pp. 15-17
  rampBuiltTo: 28,           // [C] metres still to go to the city wall at this moment
  rampLowerWidth: 9.4,       // [C] the low end is drawn wider than 5 m so that a visitor can stand between the lines of men
  stoneWeightKg: 6.5,        // [S] G21 pp. 12-13; about 0.17-0.2 m across
  chains: 3,                 // [S] as a proposal, "three human chains" (G21 pp. 7, 17); spacing 1.2 m [C]
  palaceStoreys: 2,          // [C] only the foundations survive (U15 p. 723); podium 36 x 76 m [P] from the plan
  counterRamp: 3.4,          // [S] defenders raised a ramp inside this corner, in the end 3 m above the wall (U15 pp. 726-727); [C] its height today
  camp: { rx: 105, rz: 74 }, // [S] oval with a towered wall and a road through it on the reliefs (U15 p. 733); [C] size; [P] place (U15 p. 725)
};

// ------------------------------------------------------------------------------------------------ helpers
const DEG = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
function rng(seed) { let a = seed >>> 0; const f = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.range = (a, b) => a + (b - a) * f(); f.pick = l => l[Math.floor(f() * l.length)]; return f; }
const TAB = (() => { const r = rng(77), t = new Float32Array(65536); for (let i = 0; i < 65536; i++) t[i] = r(); return t; })();
function noise(x, y, px = 256, py = px) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const x0 = ((xi % px) + px) % px, x1 = (x0 + 1) % px, y0 = ((yi % py) + py) % py, y1 = ((y0 + 1) % py) * 256, y00 = y0 * 256;
  const a = TAB[x0 + y00], b = TAB[x1 + y00], c = TAB[x0 + y1], d = TAB[x1 + y1], p = a + (b - a) * u; return p + (c + (d - c) * u - p) * v;
}
const fbm = (x, y) => noise(x, y) * .53 + noise(x * 2.1 + 17, y * 2.1 + 5) * .29 + noise(x * 4.3 + 40, y * 4.3 + 71) * .18;
const _c = new THREE.Color(), lin = h => { _c.set(h); return [_c.r, _c.g, _c.b]; }, tone = (c, k) => [c[0] * k, c[1] * k, c[2] * k], blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const vary = (r, c, v = .1) => tone(c, 1 + r.range(-v, v));
const C = {
  mud: ['#ccb592', '#c0a47e', '#d4be9b', '#b79a73', '#cbb491'].map(lin), wall: lin('#ccb48f'), plaster: lin('#d8c8a6'), stone: ['#b3a78f', '#a5987f', '#c0b59d', '#96896f', '#b8a988'].map(lin),
  lime: ['#cfc5ae', '#bdb199', '#dad1bb', '#a99d85', '#c7b99b'].map(lin), wood: ['#6d5034', '#7e5f3f', '#59402a'].map(lin), reed: ['#a8926a', '#988259', '#b6a27a'].map(lin), hide: ['#6f553f', '#7d6248', '#5e4735'].map(lin),
  straw: lin('#a59163'), green: lin('#82845a'), earth: lin('#a68a62'), dust: lin('#b79f78'), dark: lin('#231810'), iron: lin('#55565a'), bronze: lin('#9a7440'),
  tent: ['#d9ccb0', '#cdbd9c', '#e2d8c0', '#bfa988'].map(lin), red: lin('#8d3f2f'), blue: lin('#3f5873'), robe: ['#cbbd9f', '#b9a680', '#a08a66', '#8f7452', '#ab9571', '#7d6a50'].map(lin),
};

// ------------------------------------------------------------------------------------------------ plan and landform
const toWorld = ([px, py, y]) => [135600 + (px - 298) / 2.435 - ANCHORS.planToWorld.e0, ANCHORS.planToWorld.n0 - (108100 - (py - 725) / 2.425), y];
const WALL = DIMENSIONS.wall.map(toWorld), REVET = DIMENSIONS.revetment.map(toWorld), A = ANCHORS, K = A.cornerSW, AX = A.rampAxis;
/** signed distance to a closed outline (positive outside) and the height attached to the nearest point */
function edgeOf(poly, x, z) {
  let best = 1e18, y = 0, inside = false;
  for (let i = 0, n = poly.length; i < n; i++) {
    const a = poly[i], b = poly[i + 1 === n ? 0 : i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)), ex = x - a[0] - dx * t, ez = z - a[1] - dz * t, d = ex * ex + ez * ez;
    if (d < best) { best = d; y = a[2] + (b[2] - a[2]) * t; edge.x = a[0] + dx * t; edge.z = a[1] + dz * t; }
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  edge.d = inside ? -Math.sqrt(best) : Math.sqrt(best); edge.y = y; return edge;
}
const edge = { d: 0, y: 0, x: 0, z: 0 };
const rampFrame = (x, z) => { const dx = x - K.x, dz = z - K.z; return [dx * AX.x + dz * AX.z, -dx * AX.z + dz * AX.x]; }; // [distance out from the wall, sideways: + = west]
const rampPoint = (d, l) => [K.x + AX.x * d - AX.z * l, K.z + AX.z * d + AX.x * l];
const rampTop = d => mix(A.rampHead.y, A.rampFoot.y, d / DIMENSIONS.ramp.length), rampHalf = d => mix(DIMENSIONS.ramp.topWidth, DIMENSIONS.rampLowerWidth, smooth(44, 58, d)) / 2;
/** height of the heaped stones, or -1e3 where there are none */
function rampAt(x, z) {
  const [d, l] = rampFrame(x, z); if (d < 8 || d > 84 || Math.abs(l) > 26) return -1e3; const B = DIMENSIONS.rampBuiltTo;
  const n = (noise(x * .55, z * .55) - .5) * .9 + (noise(x * 1.7 + 9, z * 1.7) - .5) * .35, off = Math.max(0, Math.abs(l) - rampHalf(d) + n * .8), front = Math.max(0, B - d + n);
  return rampTop(Math.max(d, B)) - Math.max(off, front) * .98 - (off * front > 0 ? Math.min(off, front) * .35 : 0) + n * .12;
}
const Q = { x: A.quarry.x, z: A.quarry.z, ax: .845, az: .535, nx: .535, nz: -.845 }; // cliff line, and the way its face looks (toward the ramp)
const quarryFrame = (x, z) => [(x - Q.x) * Q.ax + (z - Q.z) * Q.az, (x - Q.x) * Q.nx + (z - Q.z) * Q.nz];
const roadY = z => mix(-11.6, -4.2, smooth(172, 88, z)), roadX = z => mix(-113.5, -118.5, clamp((172 - z) / 85)); // approach road
const PALACE_Y = 1.4;
/** The Iron Age landform: surface() for standing on, mesh() for drawing under walls and pavements. */
function landform(ground) {
  const city = (x, z, forMesh) => {
    const g = ground(x, z), b = edgeOf(REVET, x, z), rd = b.d, rb = b.y; let h;
    if (rd > 0) {
      const s = rb - .62 * rd, k = 5, t = clamp(.5 + .5 * (s - g) / k); h = Math.max(g, mix(g, s, t) + k * t * (1 - t)) + .25;
      const [a, s2] = quarryFrame(x, z); if (s2 < 0 && s2 > -110) h += 4.6 * (1 - smooth(34, 66, Math.abs(a))) * (1 - smooth(35, 105, -s2));
    } else {
      const w = edgeOf(WALL, x, z), wd = w.d, wy = w.y;
      if (wd > 0) { const t = wd / (wd - rd); h = mix(wy - .2, rb + 4.8, t) - (forMesh ? .7 : 0); if (forMesh && rd > -6.5) h = Math.min(h, rb); }
      else {
        const i = -wd, cx = x - (K.x + 9), cz = z - (K.z - 8); h = mix(wy, Math.max(g + 1.2, -4.6), smooth(4, 62, i));
        h += DIMENSIONS.counterRamp * (1 - smooth(15, 44, Math.hypot(cx, cz * 1.1) + (noise(x * .09, z * .09) - .5) * 14)); // the defenders' counter-ramp
        h += (fbm(x * .05 + 3, z * .05) - .5) * 1.1 * smooth(8, 25, i);
      }
      const P = A.palace, dx = x - P.x - 20, dz = z - P.z; if (dx * dx + dz * dz < 10000 && wd < 0) h = mix(h, PALACE_Y, 1 - smooth(66, 100, Math.hypot(dx, dz)));
      h = Math.max(h, g + .25);
    }
    return h;
  };
  const inRoad = (x, z) => z > 86 && z < 174 && Math.abs(x - roadX(z)) < 6.6, B = A.bastion;
  const mesh = (x, z) => { let h = city(x, z, true); if (z > 84 && z < 176 && Math.abs(x - roadX(z)) < 9) h = Math.min(h, Math.max(ground(x, z) + .2, roadY(z) - .5)); if (x > B.x0 - 2 && x < B.x1 + 2 && z > B.z0 - 2 && z < B.z1 + 2) h = Math.min(h, -4); return h; };
  const surface = (x, z) => { if (x > B.x0 && x < B.x1 && z > B.z0 && z < B.z1) return mix(-3.4, .6, smooth(B.x0 + 12, B.x1, x)); let h = city(x, z, false); if (inRoad(x, z)) h = roadY(z); return Math.max(h, rampAt(x, z)); };
  return { mesh, surface };
}

// ------------------------------------------------------------------------------------------------ materials
async function surfaceTexture(S, tile, fn, strength) { // fn(u, v, out): out = [brightness, warmth, height in metres]
  const L = new Float32Array(S * S), W = new Float32Array(S * S), H = new Float32Array(S * S), o = [0, 0, 0], col = new Uint8Array(S * S * 4), nor = new Uint8Array(S * S * 4), k = strength * S / tile / 2;
  for (let y = 0, i = 0; y < S; y++, await breathe()) for (let x = 0; x < S; x++, i++) { fn(x / S, y / S, o); L[i] = o[0]; W[i] = o[1]; H[i] = o[2]; }
  for (let y = 0, i = 0; y < S; y++, await breathe()) for (let x = 0; x < S; x++, i++) {
    const a = L[i] * 200, q = i * 4; col[q] = clamp(a * (1 + .1 * W[i]), 0, 255); col[q + 1] = clamp(a, 0, 255); col[q + 2] = clamp(a * (1 - .2 * W[i]), 0, 255); col[q + 3] = 255;
    const nx = (H[y * S + (x + S - 1) % S] - H[y * S + (x + 1) % S]) * k, ny = (H[((y + S - 1) % S) * S + x] - H[((y + 1) % S) * S + x]) * k, l = 127 / Math.sqrt(1 + nx * nx + ny * ny);
    nor[q] = 128 + nx * l; nor[q + 1] = 128 + ny * l; nor[q + 2] = 128 + l; nor[q + 3] = 255;
  }
  return [col, nor].map(d => { const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; });
}
const cell = [0, 0, 0];
function cells(u, v, n, seed, m = n) { // stones: nearest two seeds on a wrapping grid -> [gap to the neighbour, id, distance]
  const x = u * n, y = v * m, xi = Math.floor(x), yi = Math.floor(y); let a = 9, b = 9, id = 0;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const cx = (xi + i + n) % n, cy = (yi + j + m) % m, h = (cx * 57 + cy * 131 + seed) & 65535, dx = xi + i + .1 + TAB[h] * .8 - x, dy = yi + j + .1 + TAB[(h + 7919) & 65535] * .8 - y, d = Math.sqrt(dx * dx + dy * dy); if (d < a) { b = a; a = d; id = h; } else if (d < b) b = d; }
  cell[0] = b - a; cell[1] = TAB[(id + 333) & 65535]; cell[2] = a; return cell;
}
const TRI = `vec3 tw=pow(abs(tn),vec3(6.)); tw/=tw.x+tw.y+tw.z;`;
function triplanar([tex, nrm], { top = null, scale, strength = 1, perInstance = false, far = false, ...opt }) {
  const m = new THREE.MeshStandardMaterial({ roughness: .95, vertexColors: !perInstance, ...opt });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uD: { value: tex }, uN: { value: nrm }, uT: { value: top?.[0] ?? tex }, uTN: { value: top?.[1] ?? nrm } });
    sh.vertexShader = 'varying vec3 vD; varying vec3 vWN;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 dp=vec4(transformed,1.); vec3 wn=normal;
      #ifdef USE_INSTANCING
        dp=instanceMatrix*dp; wn=mat3(instanceMatrix)*wn; ${perInstance ? 'dp.xyz+=fract(instanceMatrix[3].zxy*7.31)*5.;' : ''}
      #endif
      vD=dp.xyz*${scale.toFixed(4)}; vWN=wn;`);
    sh.fragmentShader = 'varying vec3 vD; varying vec3 vWN; uniform sampler2D uD,uN,uT,uTN;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 tn=normalize(vWN); ${TRI}
      vec3 dc=texture2D(uD,vD.zy).rgb*tw.x+texture2D(uT,vD.xz).rgb*tw.y+texture2D(uD,vD.xy).rgb*tw.z;
      ${far ? 'dc=mix(dc,texture2D(uD,vD.xz*.217+.37).rgb*1.02,.45);' : ''}
      diffuseColor.rgb*=dc*1.275;`)
      .replace('#include <normal_fragment_maps>', `vec3 nx=texture2D(uN,vD.zy).xyz*2.-1.,ny=texture2D(uTN,vD.xz).xyz*2.-1.,nz=texture2D(uN,vD.xy).xyz*2.-1.;
      normal=normalize((viewMatrix*vec4(tn+${strength.toFixed(2)}*(vec3(0.,nx.y,nx.x)*tw.x+vec3(ny.x,0.,ny.y)*tw.y+vec3(nz.xy,0.)*tw.z),0.)).xyz);`);
  };
  m.customProgramCacheKey = () => `lachish${scale}|${strength}|${perInstance}|${far}|${!!top}`; return m;
}
async function makeMaterials() {
  const mud = await surfaceTexture(1024, 3.2, (u, v, o) => {
    const row = Math.floor(v * 24), x = (u * 8 + (row % 2) * .5) % 1, y = (v * 24) % 1, n = noise(u * 9, v * 9, 9), f = noise(u * 60, v * 60, 60) * .6 + noise(u * 200, v * 250, 200, 250) * .4, jx = Math.min(x, 1 - x) * .4, jy = Math.min(y, 1 - y) * .133;
    const j = 1 - smooth(.004, .017, Math.min(jx, jy)), bare = smooth(.38, .62, n), id = TAB[(row * 97 + Math.floor(u * 8 + (row % 2) * .5) % 8 * 31) & 65535]; // brick shows where the mud plaster has worn off
    o[0] = .98 + (n - .5) * .16 + (f - .5) * .14 + bare * ((id - .5) * .16 - j * .2); o[1] = (id - .5) * bare; o[2] = (n - .5) * .03 + f * .006 - j * .013 * bare;
  }, 1.1);
  const rub = await surfaceTexture(512, 3.6, (u, v, o) => { const w = noise(u * 14, v * 14, 14) * .035, [g, id] = cells((u + w) % 1, (v + w * .4) % 1, 7, 5, 12), f = noise(u * 70, v * 70, 70), e = smooth(.02, .16, g); o[0] = (.66 + .34 * e) * (.82 + id * .36) + (f - .5) * .14; o[1] = id - .5; o[2] = e * (.05 + id * .03) + f * .006; }, .9);
  const heap = await surfaceTexture(512, 2.4, (u, v, o) => { const w = noise(u * 11, v * 11, 11) * .05, [g, id, d] = cells((u + w) % 1, (v + w * .7) % 1, 12, 9), f = noise(u * 80, v * 80, 80), big = noise(u * 5, v * 5, 5), e = smooth(.03, .4, g), dome = Math.sqrt(clamp(1 - d * d * 1.7)), dust = smooth(.35, .7, big) * (1 - e * .45); o[0] = mix((.6 + .4 * e) * (.72 + id * .46) * (.8 + dome * .22), .92, dust * .8) + (f - .5) * .16; o[1] = (id - .5) * 1.1 + dust * .3; o[2] = (e * .06 + dome * .09 * (.5 + id)) * (1 - dust * .7) + f * .008; }, 1);
  const soil = await surfaceTexture(512, 4.5, (u, v, o) => { const a = noise(u * 7, v * 7, 7), b = noise(u * 31, v * 31, 31), f = noise(u * 110, v * 110, 110), [, id, d] = cells(u, v, 34, 77), p = id > .84 ? smooth(.3, .16, d) : 0; o[0] = .96 + (a - .5) * .2 + (b - .5) * .2 + (f - .5) * .2 + p * .16; o[1] = (a - .5) * .5 - p * .3; o[2] = b * .03 + f * .008 + p * .009; }, 1);
  return {
    mud: triplanar(mud, { top: soil, scale: 1 / 3.2, strength: 1 }), stone: triplanar(rub, { scale: 1 / 3.6, strength: 1.1 }), ramp: triplanar(heap, { scale: 1 / 2.4, strength: 1.1 }),
    soil: triplanar(soil, { scale: 1 / 4.5, strength: .9, far: true, transparent: true }), dirt: triplanar(soil, { scale: 1 / 4.5, strength: .9, far: true }),
    rock: triplanar(soil, { scale: 1 / 1.6, strength: .7, perInstance: true }), plain: new THREE.MeshStandardMaterial({ roughness: .9, vertexColors: true, side: THREE.DoubleSide }), leaf: new THREE.MeshStandardMaterial({ roughness: .9, vertexColors: true, side: THREE.DoubleSide }),
  };
}

// ------------------------------------------------------------------------------------------------ geometry collector
class Shape {
  constructor(cs = 3) { this.p = []; this.n = []; this.c = []; this.i = []; this.cs = cs; }
  v(p, n, c) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(c[0], c[1], c[2]); if (this.cs === 4) this.c.push(c[3] ?? 1); return this.p.length / 3 - 1; }
  /** corners in order; the normal follows them (anticlockwise seen from outside); c = one colour or one per corner */
  quad(a, b, c, d, col, n) {
    if (!n) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; n = n.map(q => q / l); }
    const m = Array.isArray(col[0]), i = this.v(a, n, m ? col[0] : col); this.v(b, n, m ? col[1] : col); this.v(c, n, m ? col[2] : col); this.v(d, n, m ? col[3] : col); this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  /** upright box: centre x,z; bottom y0, top y1; w along local x, d along local z; yaw in radians; colours darken toward the foot */
  box(x, z, y0, y1, w, d, yaw, col, { foot = .82, noTop = false, taper = 0 } = {}) {
    const c = Math.cos(yaw), s = Math.sin(yaw), P = (u, v, y, k = 0) => [x + (u - Math.sign(u) * k) * c + (v - Math.sign(v) * k) * s, y, z - (u - Math.sign(u) * k) * s + (v - Math.sign(v) * k) * c], q = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]], lo = tone(col, foot);
    for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; this.quad(P(...a, y0), P(...b, y0), P(...b, y1, taper), P(...a, y1, taper), [lo, lo, col, col]); }
    if (!noTop) this.quad(P(...q[0], y1, taper), P(...q[1], y1, taper), P(...q[2], y1, taper), P(...q[3], y1, taper), tone(col, 1.04));
  }
  /** bar between two points */
  bar(a, b, w, h, col) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, t = d.map(q => q / l), s = Math.abs(t[1]) > .95 ? [1, 0, 0] : [t[2] / Math.hypot(t[0], t[2]), 0, -t[0] / Math.hypot(t[0], t[2])], u = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]];
    const P = (o, i, j) => [0, 1, 2].map(k => o[k] + s[k] * w / 2 * i + u[k] * h / 2 * j), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) { const m = q[i], n = q[(i + 1) % 4], e = [0, 1, 2].map(k => s[k] * (m[0] + n[0]) / 2 + u[k] * (m[1] + n[1]) / 2); this.quad(P(a, ...m), P(a, ...n), P(b, ...n), P(b, ...m), col, e); const L = this.i.length; this.fix(L - 6, e); }
    this.quad(P(a, ...q[0]), P(a, ...q[1]), P(a, ...q[2]), P(a, ...q[3]), col, t.map(q => -q)); this.fix(this.i.length - 6, t.map(q => -q)); this.quad(P(b, ...q[0]), P(b, ...q[1]), P(b, ...q[2]), P(b, ...q[3]), col, t); this.fix(this.i.length - 6, t);
  }
  fix(at, n) { const g = i => { const k = this.i[i] * 3; return [this.p[k], this.p[k + 1], this.p[k + 2]]; }, a = g(at), b = g(at + 1), c = g(at + 2), u = b.map((q, k) => q - a[k]), w = c.map((q, k) => q - a[k]); if ((u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2] < 0) for (const o of [0, 3]) { const t = this.i[at + o + 1]; this.i[at + o + 1] = this.i[at + o + 2]; this.i[at + o + 2] = t; } }
  /** surface of revolution about a vertical axis */
  turn(x, y, z, prof, seg, cols, caps = true) { const id = prof.map(([r, h], k) => Array.from({ length: seg }, (_, i) => { const a = i / seg * 6.28318, q = prof[Math.min(k + 1, prof.length - 1)], o = prof[Math.max(k - 1, 0)], nr = q[1] - o[1], ny = o[0] - q[0], l = Math.hypot(nr, ny) || 1; return this.v([x + Math.cos(a) * r, y + h, z + Math.sin(a) * r], [Math.cos(a) * nr / l, ny / l, Math.sin(a) * nr / l], Array.isArray(cols[0]) ? cols[k] : cols); })); for (let k = 1; k < prof.length; k++) for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; this.i.push(id[k - 1][i], id[k][i], id[k][j], id[k - 1][i], id[k][j], id[k - 1][j]); } }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, this.cs)); g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); return g; }
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const xf = (x, y, z, sx, sy, sz, yaw = 0, pitch = 0, roll = 0) => _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(pitch, yaw, roll, 'YXZ')), _s.set(sx, sy, sz));
class Many { // instances of one shape
  constructor() { this.m = []; this.c = []; }
  add(m, c) { for (let i = 0; i < 16; i++) this.m.push(m.elements[i]); this.c.push(c[0], c[1], c[2]); }
  get n() { return this.m.length / 16; }
  mesh(g, mat, cast = true) { const k = new THREE.InstancedMesh(g, mat, this.n); k.instanceMatrix.array.set(this.m); k.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.c), 3); k.castShadow = cast; k.receiveShadow = true; k.frustumCulled = false; return k; }
}
function lump(detail, seed, amount = .22) { const g0 = detail ? new THREE.IcosahedronGeometry(.5, detail) : new THREE.IcosahedronGeometry(.5, 0); g0.deleteAttribute('uv'); g0.deleteAttribute('normal'); const g = mergeVertices(g0, 1e-4), p = g.attributes.position, r = rng(seed); for (let k = 0; k < p.count; k++) { const f = 1 + r.range(-amount, amount); p.setXYZ(k, p.getX(k) * f, p.getY(k) * f * .85, p.getZ(k) * f); } const q = g.toNonIndexed(); q.computeVertexNormals(); const h = mergeVertices(g); h.computeVertexNormals(); const a = q.attributes.normal, b = h.attributes.normal, ix = g.index; for (let i = 0; i < a.count; i++) { const j = ix.getX(i); const n = _p.set(a.getX(i) * .55 + b.getX(j) * .45, a.getY(i) * .55 + b.getY(j) * .45, a.getZ(i) * .55 + b.getZ(j) * .45).normalize(); a.setXYZ(i, n.x, n.y, n.z); } return q; }
function ledge() { const g0 = new THREE.BoxGeometry(1, 1, 1, 4, 2, 3); g0.deleteAttribute('uv'); g0.deleteAttribute('normal'); const g = mergeVertices(g0, 1e-4), p = g.attributes.position, r = rng(12); for (let i = 0; i < p.count; i++) { const e = [p.getX(i), p.getY(i), p.getZ(i)].filter(v => Math.abs(v) > .49).length > 1 ? .93 : 1; p.setXYZ(i, p.getX(i) * e + r.range(-.03, .03), p.getY(i) * e + r.range(-.035, .035), p.getZ(i) * e + r.range(-.035, .035)); } const q = g.toNonIndexed(); q.computeVertexNormals(); return q; }
/** walk along a line, giving points about every `step` metres with the direction outward (the outlines run clockwise on the map) */
function along(pts, step, closed) {
  const out = []; let run = 0;
  for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) { const a = pts[i], b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step)); for (let k = 0; k < n; k++) out.push([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n), mix(a[2] ?? 0, b[2] ?? 0, k / n), run + L * k / n]); run += L; }
  if (!closed) { const l = pts[pts.length - 1]; out.push([l[0], l[1], l[2] ?? 0, run]); }
  const N = out.length; return out.map((q, i) => { const a = out[closed ? (i + N - 1) % N : Math.max(0, i - 1)], b = out[closed ? (i + 1) % N : Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: q[0], z: q[1], y: q[2], s: q[3], nx: (b[1] - a[1]) / l, nz: -(b[0] - a[0]) / l }; });
}

// ------------------------------------------------------------------------------------------------ building pieces
const yawOf = p => Math.atan2(-p.nx, -p.nz); // turns a box so that its local x runs along the wall
/** flat-roofed block with a parapet you can see into */
function flat(S, x, z, y0, H, w, d, yaw, col, rim = .5, t = .32) {
  S.box(x, z, y0, H + rim, w, d, yaw, col, { noTop: true }); const c = Math.cos(yaw), s = Math.sin(yaw), P = (u, v, y) => [x + u * c + v * s, y, z - u * s + v * c], q = [[-1, 1], [1, 1], [1, -1], [-1, -1]], o = ([a, b], y) => P(a * w / 2, b * d / 2, y), i = ([a, b], y) => P(a * (w / 2 - t), b * (d / 2 - t), y), top = tone(col, 1.06);
  for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4]; S.quad(o(a, H + rim), o(b, H + rim), i(b, H + rim), i(a, H + rim), top); S.quad(i(b, H), i(a, H), i(a, H + rim), i(b, H + rim), tone(col, .86)); }
  S.quad(i(q[0], H), i(q[1], H), i(q[2], H), i(q[3], H), tone(col, .97));
}
function merlons(S, x, z, y, w, d, yaw, col, r, step = 1.55) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  for (const [L, off, alongX] of [[w, d / 2 - .23, 1], [w, -d / 2 + .23, 1], [d, w / 2 - .23, 0], [d, -w / 2 + .23, 0]]) { const n = Math.max(2, Math.round(L / step)); for (let k = 0; k <= n; k++) { const q = -L / 2 + .4 + (L - .8) * k / n, u = alongX ? q : off, v = alongX ? off : q; S.box(x + u * c + v * s, z - u * s + v * c, y - .05, y + .6 * r.range(.92, 1.06), alongX ? .82 : .46, alongX ? .46 : .82, yaw, vary(r, col, .05), { foot: .95 }); } }
}
function doorway(ctx, x, y, z, yaw, w, h, plank) { // yaw = way the opening faces
  const s = Math.sin(yaw), c = Math.cos(yaw), P = (u, v, k) => [x + u * c + k * s, y + v, z - u * s + k * c], S = ctx.plain;
  S.quad(P(-w / 2, 0, .03), P(w / 2, 0, .03), P(w / 2, h, .03), P(-w / 2, h, .03), plank ? ctx.r.pick(C.wood) : C.dark);
  if (w > .7) S.bar(P(-w / 2 - .25, h + .08, .04), P(w / 2 + .25, h + .08, .04), .14, .16, C.wood[1]);
}
function towerAt(ctx, x, z, y0, y1, w, d, yaw, shields = true) {
  const { mud, stone, plain, r } = ctx, col = vary(r, C.wall, .06), c = Math.cos(yaw), s = Math.sin(yaw), P = (u, v, y) => [x + u * c + v * s, y, z - u * s + v * c];
  stone.box(x, z, y0 - 3, y0 + 1.5, w + .5, d + .5, yaw, C.stone[1], { taper: .12 }); mud.box(x, z, y0 + 1.4, y1 - 1.1, w, d, yaw, col, { foot: .86 });
  for (let k = 0; k <= 6; k++) for (const v of [-1, 1]) { const u = -w / 2 + w * k / 6; plain.bar(P(u, v * (d / 2 - .3), y1 - 1.2), P(u, v * (d / 2 + .62), y1 - 1.2), .16, .16, C.wood[k % 3]); } // beams of the balcony
  for (let k = 0; k <= 7; k++) for (const u of [-1, 1]) { const v = -d / 2 + d * k / 7; plain.bar(P(u * (w / 2 - .3), v, y1 - 1.2), P(u * (w / 2 + .62), v, y1 - 1.2), .16, .16, C.wood[k % 3]); }
  flat(mud, x, z, y1 - 1.1, y1, w + 1.2, d + 1.2, yaw, tone(col, 1.04), .85, .45); merlons(mud, x, z, y1 + .85, w + 1.2, d + 1.2, yaw, col, r);
  for (const [u, v, a] of [[0, d / 2, 0], [0, -d / 2, Math.PI], [w / 2, 0, Math.PI / 2], [-w / 2, 0, -Math.PI / 2]]) for (const o of [-1.6, 1.6]) { const L = Math.abs(Math.cos(a)) > .5, p = P(u + (L ? o : 0), v + (L ? 0 : o), y0 + (y1 - y0) * .55); doorway(ctx, p[0], p[1], p[2], yaw + a, .5, .9, false); }
  if (shields) for (const [u, v, a] of [[0, d / 2 + .68, 0], [0, -d / 2 - .68, Math.PI], [w / 2 + .68, 0, Math.PI / 2], [-w / 2 - .68, 0, -Math.PI / 2]]) for (const o of [-1, 0, 1]) { const L = Math.abs(Math.cos(a)) > .5, q = o * w * .27, p = P(u + (L ? q : 0), v + (L ? 0 : q), y1 + .45); ctx.round.add(xf(p[0], p[1], p[2], 1.1, 1.1, 1.1, yaw + a), r.pick([C.hide[1], C.bronze, C.hide[0]])); }
}

function partGround(ctx) {
  const { land, ground, r } = ctx, X0 = -232, X1 = 240, Z0 = -240, Z1 = 360, s = 2.25, nx = Math.round((X1 - X0) / s), nz = Math.round((Z1 - Z0) / s), W = nx + 1, S = ctx.soil, hs = new Float32Array(W * (nz + 1)), path = ctx.haul;
  for (let j = 0, k = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, k++) hs[k] = land.mesh(X0 + i * s, Z0 + j * s);
  const paths = path.map(q => q.filter((_, i) => i % 6 === 0)), near = (x, z) => { let b = 1e9; for (const P of paths) for (const q of P) b = Math.min(b, (q[0] - x) ** 2 + (q[1] - z) ** 2); return Math.sqrt(b); };
  for (let j = 0, k = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, k++) {
    const x = X0 + i * s, z = Z0 + j * s, hx = hs[k + (i < nx ? 1 : 0)] - hs[k - (i ? 1 : 0)], hz = hs[k + (j < nz ? W : 0)] - hs[k - (j ? W : 0)], l = Math.hypot(hx, hz, 2 * s), rim = Math.min(x - X0, X1 - x, z - Z0, Z1 - z), n = fbm(x * .024 + 8, z * .024 + 3), n2 = noise(x * .13, z * .13);
    const inside = edgeOf(WALL, x, z).d; let c = blend(C.straw, C.green, smooth(.45, .72, n) * .75); c = blend(c, C.earth, smooth(.5, .8, n2) * .4 + smooth(.25, .6, Math.hypot(hx, hz) / (2 * s)) * .35);
    if (inside < 14) c = blend(c, C.earth, smooth(14, 2, inside) * .85);
    const [d, sd] = rampFrame(x, z); let dust = (1 - smooth(18, 46, Math.abs(sd))) * smooth(2, 20, d) * (1 - smooth(150, 190, d)); if (z > 120 && x < -40) dust = Math.max(dust, 1 - smooth(4, 13, near(x, z)));
    c = blend(c, C.dust, dust * .8); c = tone(c, .9 + n2 * .16); c.push(smooth(0, 34, rim + (n2 - .5) * 16)); S.v([x, hs[k], z], [-hx / l, 2 * s / l, -hz / l], c);
  }
  for (let j = 0, k = 0; j < nz; j++, k++) for (let i = 0; i < nx; i++, k++) S.i.push(k, k + W, k + 1, k + 1, k + W, k + W + 1);
  // trampled ground of the camp
  const o = S.p.length / 3, cs = 5, R = 150, N = R * 2 / cs, E = DIMENSIONS.camp;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = A.camp.x - R + i * cs, z = A.camp.z - R + j * cs, e = Math.hypot((x - A.camp.x) / E.rx, (z - A.camp.z) / E.rz), n = noise(x * .06, z * .06), gx = ground(x + 2, z) - ground(x - 2, z), gz = ground(x, z + 2) - ground(x, z - 2), l = Math.hypot(gx, gz, 4); S.v([x, ground(x, z) + .3, z], [-gx / l, 4 / l, -gz / l], [...tone(blend(C.dust, C.straw, n * .6), .92 + n * .1), 1 - smooth(.95, 1.32, e + (n - .5) * .25)]); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = o + j * (N + 1) + i; S.i.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
}

function partWalls(ctx) {
  const { mud, stone, dirt, r, st } = ctx, T = DIMENSIONS.wallThickness, H = DIMENSIONS.wallHeight, pts = along(WALL, 3, false), hood = q => 1 - smooth(16, 26, Math.hypot(q.x - K.x, q.z - K.z));
  const bulge = (s, y, a) => (noise(s * .35, y * .5 + 20) - .5) * a, tint = (s, y, top) => { const n = noise(s * .16, y * .35 + 4), str = noise(s * .9 + 50, y * .1); return blend(tone(C.wall, .86 + n * .26 - .16 * smooth(.6, .85, str) * smooth(0, 3, y)), C.plaster, smooth(.56, .74, noise(s * .11 + 30, y * .22)) * .6 * top); };
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], sa = mix(1.3, 3.4, hood(a)), sb = mix(1.3, 3.4, hood(b));
    const P = (q, y, out) => [q.x + q.nx * out, q.y + y, q.z + q.nz * out], F = (q, y, k) => P(q, y, k + bulge(q.s, y, .16));
    // stone footing; at the southwest corner the face of the wall was covered with stones laid at a slope [S, U15 p. 726]
    const so = q => mix(.28, .75, hood(q)); stone.quad(P(b, -2.6, so(b) * 1.6), P(a, -2.6, so(a) * 1.6), P(a, sa, .16), P(b, sb, .16), [tone(C.stone[0], .8), tone(C.stone[0], .8), C.stone[2], C.stone[2]]); stone.quad(P(b, sb, .16), P(a, sa, .16), P(a, sa + .02, -.3), P(b, sb + .02, -.3), C.stone[2]);
    const lv = [0, .34, .67, 1]; for (let k = 0; k < 3; k++) { const y = (q, s, t) => mix(s - .05, H + DIMENSIONS.parapet, t), ya = y(a, sa, lv[k]), yb = y(b, sb, lv[k]), za = y(a, sa, lv[k + 1]), zb = y(b, sb, lv[k + 1]); mud.quad(F(b, yb, 0), F(a, ya, 0), F(a, za, 0), F(b, zb, 0), [tint(b.s, yb, 1), tint(a.s, ya, 1), tint(a.s, za, 1), tint(b.s, zb, 1)]); }
    const pt = .48, R = H + DIMENSIONS.parapet, w = tint(a.s, 3, 0), w2 = tint(b.s, 3, 0);
    mud.quad(F(b, R, 0), F(a, R, 0), P(a, R, -pt), P(b, R, -pt), [w2, w, w, w2]); mud.quad(P(a, H, -pt), P(b, H, -pt), P(b, R, -pt), P(a, R, -pt), [w, w2, w2, w]);
    for (let k = 0; k < 3; k++) { const u = -pt - (T - pt) * k / 3, v = -pt - (T - pt) * (k + 1) / 3, h = (q, o) => H + (noise(q.x * .7, q.z * .7 + o) - .5) * .1; mud.quad(P(b, h(b, u), u), P(a, h(a, u), u), P(a, h(a, v), v), P(b, h(b, v), v), [tone(w2, 1.02), tone(w, 1.02), tone(w, .96), tone(w2, .96)]); }
    mud.quad(P(a, -2, -T), P(b, -2, -T), P(b, H, -T), P(a, H, -T), [tone(w, .82), tone(w2, .82), w2, w]);
  }
  const all = along(WALL, .5, false); let next = .8;
  for (const q of all) if (q.s >= next) { next += 1.5; if (Math.hypot(q.x - st.wall.x, q.z - st.wall.z) < 1.75) continue; mud.box(q.x - q.nx * .24, q.z - q.nz * .24, q.y + H + .82, q.y + H + DIMENSIONS.parapet + DIMENSIONS.merlon * r.range(.92, 1.05), .84, .47, yawOf(q), vary(r, C.wall, .07), { foot: .96 }); }
  // towers
  const total = all[all.length - 1].s, corner = all.reduce((m, q) => { const d = Math.hypot(q.x - K.x, q.z - K.z); return d < m[0] ? [d, q.s] : m; }, [1e9, 0])[1], at = [corner - 17, corner + 19];
  for (let s = corner - 17 - DIMENSIONS.towerEvery; s > 12; s -= DIMENSIONS.towerEvery) at.push(s); for (let s = corner + 19 + 34; s < total - 8; s += 34) at.push(s);
  ctx.towers = at.map(s => all.reduce((m, q) => Math.abs(q.s - s) < Math.abs(m.s - s) ? q : m)); ctx.towers.forEach(q => towerAt(ctx, q.x - q.nx * 1.3, q.z - q.nz * 1.3, q.y - .4, q.y + H + 3.3, 7.6, 9.4, yawOf(q)));
  // outer revetment and the glacis between
  const rv = along(REVET, 3, true), RH = DIMENSIONS.revetmentHeight, near = q => 1 - smooth(20, 34, Math.hypot(q.x - A.revetmentSW.x, q.z - A.revetmentSW.z)), Bx = A.bastion;
  const skip = q => q.x > Bx.x0 && q.x < Bx.x1 && q.z > Bx.z0 && q.z < Bx.z1;
  rv.forEach((a, i) => {
    const b = rv[(i + 1) % rv.length], w = q => { edgeOf(WALL, q.x, q.z); return { x: edge.x, z: edge.z, y: edge.y - .2 }; }, wa = w(a), wb = w(b), N = 6, S = 3.1;
    const P = (q, y, o) => [q.x + q.nx * o, q.y + y, q.z + q.nz * o], n = noise(a.s * .2, 3), c = blend(C.stone[1], C.stone[2], n);
    if (!(skip(a) && skip(b))) {
      stone.quad(P(b, -3.2, .7), P(a, -3.2, .7), P(a, RH, 0), P(b, RH, 0), [tone(c, .78), tone(c, .78), c, c]); dirt.quad(P(b, RH, 0), P(a, RH, 0), P(a, RH, -S), P(b, RH, -S), C.dust); stone.quad(P(a, -3, -S), P(b, -3, -S), P(b, RH, -S), P(a, RH, -S), c);
      if (near(a) > .4) { mud.quad(P(b, RH, 0), P(a, RH, 0), P(a, RH + 1, 0), P(b, RH + 1, 0), C.wall); mud.quad(P(a, RH, -.45), P(b, RH, -.45), P(b, RH + 1, -.45), P(a, RH + 1, -.45), C.wall); mud.quad(P(b, RH + 1, 0), P(a, RH + 1, 0), P(a, RH + 1, -.45), P(b, RH + 1, -.45), C.wall); for (const t of [.25, .75]) mud.box(mix(a.x, b.x, t) - a.nx * .22, mix(a.z, b.z, t) - a.nz * .22, a.y + RH + .95, a.y + RH + 1.6, .8, .45, yawOf(a), vary(r, C.wall, .06)); }
    }
    for (let k = 0; k < N; k++) { const G = (q, w, t) => { const x = mix(q.x - q.nx * 2.9, w.x, t), z = mix(q.z - q.nz * 2.9, w.z, t); return [x, mix(q.y + RH - .1, w.y, t) + (noise(x * .3, z * .3) - .5) * .25 * Math.sin(t * 3.14), z]; }, u = k / N, v = (k + 1) / N, cc = p => tone(blend(C.dust, C.plaster, smooth(.35, .7, noise(p[0] * .08 + 5, p[2] * .08)) * .7), .9 + noise(p[0] * .4, p[2] * .4) * .16), q = [G(b, wb, u), G(a, wa, u), G(a, wa, v), G(b, wb, v)]; dirt.quad(...q, q.map(cc)); }
  });
}

function partGate(ctx) {
  const { mud, stone, dirt, plain, r, ground } = ctx, B = A.bastion, G = A.innerGate, zc = (G.z0 + G.z1) / 2, wall = (x0, z0, x1, z1, bot, top, t) => { const L = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(-(z1 - z0), x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, n = Math.ceil(L / 4); for (let k = 0; k < n; k++) { const f = (k + .5) / n, x = mix(x0, x1, f), z = mix(z0, z1, f); stone.box(x, z, bot(x, z), top - 2.4, L / n + .02, t + .5, yaw, vary(r, C.stone[2], .05), { taper: 0, foot: .75 }); } flat(mud, cx, cz, top - 2.45, top, L, t, yaw, C.wall, .85, .45); merlons(mud, cx, cz, top + .85, L, t, yaw, C.wall, r); };
  const low = (x, z) => Math.min(ground(x, z), -5) - 3, top = 3.2;
  dirt.quad([B.x0, -3.4, B.z1], [B.x0 + 14, -3.2, B.z1], [B.x0 + 14, -3.2, B.z0], [B.x0, -3.4, B.z0], C.dust); dirt.quad([B.x0 + 14, -3.2, B.z1], [B.x1 + 1, .7, B.z1], [B.x1 + 1, .7, B.z0], [B.x0 + 14, -3.2, B.z0], C.dust);
  wall(B.x0, B.z0, B.x1, B.z0, low, top, 2.6); wall(B.x0, B.z0, B.x0, B.z1, low, top, 2.6); // the northwest corner stood nearly 10 m high in huge blocks [S, U15 p. 722]
  const g = A.outerGate; wall(B.x0, B.z1, g.x - 5, B.z1, low, top, 2.6); wall(g.x + 5, B.z1, B.x1 + 1, B.z1, low, top, 2.6);
  for (const s of [-1, 1]) towerAt(ctx, g.x + s * 5.6, B.z1 - .5, -5, 6.4, 6.4, 7.4, 0); mud.box(g.x, B.z1 - .5, 0, 4.6, 5.4, 5, 0, C.wall); merlons(mud, g.x, B.z1 - .5, 4.6, 5.4, 5, 0, C.wall, r); doorway(ctx, g.x, -4.3, B.z1 + 1.2, 0, 4.8, 4.2, true); plain.box(g.x, B.z1, -4.4, 0, 4.9, 2.2, 0, C.wood[0]);
  // inner gatehouse: six chambers and a passage lie under this roof; its doors are shut
  stone.box((G.x0 + G.x1) / 2, zc, -3, 2.6, G.x1 - G.x0 + .5, G.z1 - G.z0 + .5, 0, C.stone[2], { foot: .85 }); flat(mud, (G.x0 + G.x1) / 2, zc, 2.5, 7.4, G.x1 - G.x0, G.z1 - G.z0, 0, tone(C.wall, 1.04), .85, .5); merlons(mud, (G.x0 + G.x1) / 2, zc, 8.25, G.x1 - G.x0, G.z1 - G.z0, 0, C.wall, r);
  for (const z of [G.z0 + 3.4, G.z1 - 3.4]) towerAt(ctx, G.x0 + 1.2, z, 0, 10.6, 7, 6.8, 0); doorway(ctx, G.x0 - .3, .5, zc, -Math.PI / 2, 4.4, 4.3, true); doorway(ctx, G.x1 + .3, 1, zc, Math.PI / 2, 4.4, 4.2, true);
  // approach road between two walls, climbing from the southwest corner [S, U15 fig. 5]
  for (let z = 172; z > 88; z -= 4) { const a = z, b = z - 4, P = (z, o, y = 0) => [roadX(z) + o, roadY(z) + y, z], c = tone(C.dust, r.range(.92, 1.03)); dirt.quad(P(a, -6.6), P(a, 6.6), P(b, 6.6), P(b, -6.6), c);
    const sc = vary(r, C.stone[1], .07), lw = Math.min(ground(roadX(a) - 8, a), ground(roadX(b) - 8, b)) - 2; stone.quad([roadX(b) - 8.1, lw, b], [roadX(a) - 8.1, lw, a], P(a, -7.5, 1.1), P(b, -7.5, 1.1), [tone(sc, .75), tone(sc, .75), sc, sc]); stone.quad(P(b, -7.5, 1.1), P(a, -7.5, 1.1), P(a, -6.5, 1.1), P(b, -6.5, 1.1), sc); stone.quad(P(a, -6.5, -.2), P(b, -6.5, -.2), P(b, -6.5, 1.1), P(a, -6.5, 1.1), sc);
    if (a < 164) { stone.quad(P(b, 6.5, -.2), P(a, 6.5, -.2), P(a, 6.6, 2.4), P(b, 6.6, 2.4), sc); stone.quad(P(b, 6.6, 2.4), P(a, 6.6, 2.4), P(a, 7.8, 2.4), P(b, 7.8, 2.4), sc); stone.quad(P(a, 7.8, -4), P(b, 7.8, -4), P(b, 7.8, 2.4), P(a, 7.8, 2.4), sc); } }
}

function partPalace(ctx) {
  const { mud, stone, r, land } = ctx, P = A.palace, a = P.rotation * DEG, yaw = -a, at = (u, v) => [P.x + u * Math.cos(a) - v * Math.sin(a), P.z + u * Math.sin(a) + v * Math.cos(a)], base = PALACE_Y, pod = 4.6; // local u = east, v = south
  const B = (u, v, w, d, y0, H, col = C.wall) => { const [x, z] = at(u, v); flat(mud, x, z, y0, H, w, d, yaw, vary(r, col, .04), .8, .45); return [x, z]; }, w = P.width, d = P.depth;
  stone.box(P.x, P.z, base - 3, pod, w + 1.4, d + 1.4, yaw, C.stone[2], { taper: .5, foot: .8 });
  B(0, 0, w, d, pod - .1, pod + 4.8, C.plaster); { const [x, z] = at(0, 0); merlons(mud, x, z, pod + 5.6, w, d, yaw, C.wall, r, 1.9); } // everything above the podium is conjectural
  B(-1, -9, w - 9, d - 34, pod + 4.8, pod + 9, C.plaster); { const [x, z] = at(-1, -9); merlons(mud, x, z, pod + 9.8, w - 9, d - 34, yaw, C.wall, r, 1.9); }
  for (const u of [-1, 1]) for (const v of [-1, 1]) { const [x, z] = at(u * (w / 2 - 2.5), v * (d / 2 - 2.5)); towerAt(ctx, x, z, pod, pod + 9.4, 6.4, 6.4, yaw); }
  for (let k = 0; k < 9; k++) { const v = -d / 2 + 8 + k * 7.5; for (const [u, f] of [[w / 2, Math.PI / 2], [-w / 2, -Math.PI / 2]]) { const [x, z] = at(u, v); doorway(ctx, x, pod + 2.6, z, yaw + f, .8, 1.3, false); } }
  // courtyard wall and the long store or stable blocks beside it, after the plan
  const E = 102, N = -62, S2 = 58, seg = (u0, v0, u1, v1) => B((u0 + u1) / 2, (v0 + v1) / 2, Math.abs(u1 - u0) + 1.6, Math.abs(v1 - v0) + 1.6, base - 3, base + 3.6);
  seg(-15, N, E, N); seg(E, N, E, S2); seg(66, S2, E, S2); seg(-15, S2, 56, S2); seg(-15, N, -15, -d / 2); seg(-15, d / 2, -15, S2);
  for (let k = 0; k < 5; k++) { B(2, N + 3.6 + k * 4.2, 32, 4.1, base - 2, base + 3.5 + (k % 2) * .25); }
  for (let k = 0; k < 9; k++) B(-11.5 + k * 6 + (k > 6 ? 9 : 0), S2 - 8.6, 5.8, 15, base - 2, base + 3.4 + (k % 3) * .2);
  for (const u of [57, 65]) { const [x, z] = at(u, S2); towerAt(ctx, x, z, base, base + 6.5, 5, 5, yaw, false); }
  // wall joining the palace to the city wall [S, U15 fig. 5]
  { const p = toWorld([283, 533]), q = at(-w / 2, d / 2 - 1), L = Math.hypot(q[0] - p[0], q[1] - p[1]), y = Math.atan2(-(q[1] - p[1]), q[0] - p[0]); flat(mud, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -7, 5, L, 3, y, C.wall, .8, .45); }
  ctx.palaceAt = at;
}

function partHouses(ctx) {
  const { mud, stone, plain, r, land } = ctx, a = A.palace.rotation * DEG, yaw = -a, P = A.palace, U = [Math.cos(a), Math.sin(a)], V = [-Math.sin(a), Math.cos(a)]; ctx.roofs = []; ctx.lanes = []; let count = 0;
  for (let i = -13; i <= 16; i++) for (let j = -14; j <= 17; j++) {
    const u = i * 10.6 + Math.floor(i / 2) * 1.6 + r.range(-.5, .5), v = j * 10.2 + Math.floor(j / 3) * 2.2 + r.range(-.6, .6), x = P.x + 40 + u * U[0] + v * V[0], z = P.z + 25 + u * U[1] + v * V[1];
    edgeOf(WALL, x, z); if (edge.d > -15) continue; const dx = x - P.x, dz = z - P.z, lu = dx * U[0] + dz * U[1], lv = dx * V[0] + dz * V[1];
    if (lu > -25 && lu < 110 && lv > -70 && lv < 66) continue; if (Math.hypot(x - K.x - 9, z - K.z + 8) < 42) continue; if (x < -52 && z > 56 && z < 84) continue; // palace, counter-ramp, street from the gate
    const south = lv > 58 || lu > 104, open = lu < -18 && lv < 38 || lv < -66; if (r() > (open ? .17 : south ? .93 : .5)) { if (r() < .3) ctx.yards.push([x, z]); continue; }
    count++; const col = blend(r.pick(C.mud), C.plaster, r() < .25 ? .6 : 0), w = r.range(8, 9.8), d = r.range(7.6, 9.4), at = (p, q) => [x + p * U[0] + q * V[0], z + p * U[1] + q * V[1]], y = land.surface(x, z), lo = Math.min(...[[-1, -1], [1, 1], [1, -1], [-1, 1]].map(q => land.surface(...at(q[0] * w / 2, q[1] * d / 2)))) - .8, h = y + r.range(2.5, 2.9), side = r() < .5 ? 1 : -1;
    // rooms round a small court, as in the four-room houses of Judah
    const back = r.range(2.8, 3.6), wing = r.range(2.3, 3), put = (p, q, ww, dd, H) => { const [bx, bz] = at(p, q); flat(mud, bx, bz, lo, H, ww, dd, yaw, vary(r, col, .05), .42, .28); return [bx, bz]; };
    put(0, side * (d - back) / 2, w, back, h); put((w - wing) / -2, -side * back / 2, wing, d - back, h - .05); put((w - wing) / 2, -side * back / 2, wing, d - back, h + .04); { const [bx, bz] = at(0, -side * (d / 2 - .2)); mud.box(bx, bz, lo, h - .7, w - wing * 2 + .1, .36, yaw, col); }
    if (r() < .38) { put(0, side * (d - back) / 2, w * r.range(.5, .95), back - .1, h + 2.4); }
    const f = side > 0 ? Math.PI : 0, dr = at(0, -side * d / 2); doorway(ctx, dr[0], y, dr[1], yaw + f, .95, 1.75, r() < .6); for (const s of [-1, 1]) { const q = at(s * (w - wing) / 2, -side * d / 2); doorway(ctx, q[0], y + 1.6, q[1], yaw + f, .4, .5, false); const e = at(s * w / 2, r.range(-2, 2)); if (r() < .6) doorway(ctx, e[0], y + 1.5, e[1], yaw + s * Math.PI / 2, .45, .55, false); }
    if (r() < .5) { const q = at(r.range(-3, 3), side * (d - back) / 2); ctx.roofs.push([q[0], h, q[1]]); } if (r() < .35) ctx.lanes.push(at(r.range(-3, 3), -side * (d / 2 + 1.2)));
    if (r() < .3) { const q = at(r.range(-w / 3, w / 3), -side * (d / 2 + .7)); for (let k = 0; k < 3; k++) ctx.jar(q[0] + k * .55, land.surface(q[0], q[1]), q[1] + r.range(-.2, .2)); }
  }
  ctx.houses = count;
}

function partRamp(ctx) {
  const { r, land, ground, st } = ctx, S = ctx.ramp, s = .7, D0 = 6, D1 = 84, L = 25, nd = Math.round((D1 - D0) / s), nl = Math.round(L * 2 / s), W = nl + 1, ys = [];
  for (let i = 0; i <= nd; i++) for (let j = 0; j <= nl; j++) { const [x, z] = rampPoint(D0 + i * s, -L + j * s), g = land.mesh(x, z), h = rampAt(x, z); ys.push([x, Math.max(h, g - .5) + (h > g ? (noise(x * 3.1, z * 3.1) - .5) * .12 : 0), z]); }
  ys.forEach((p, k) => { const i = Math.floor(k / W), j = k % W, a = ys[Math.max(0, i - 1) * W + j], b = ys[Math.min(nd, i + 1) * W + j], c = ys[i * W + Math.max(0, j - 1)], d = ys[i * W + Math.min(nl, j + 1)], u = b.map((q, m) => q - a[m]), w = d.map((q, m) => q - c[m]); let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) * (n[1] < 0 ? -1 : 1); n = n.map(q => q / l); const [dd, ll] = [D0 + i * s, -L + j * s], tread = Math.abs(ll) < rampHalf(dd) ? .35 : 0; S.v(p, n, tone(blend(blend(C.lime[0], C.lime[3], noise(p[0] * .5, p[2] * .5)), C.dust, tread), .88 + noise(p[0] * 1.3, p[2] * 1.3) * .2)); });
  for (let i = 0; i < nd; i++) for (let j = 0; j < nl; j++) { const k = i * W + j; S.i.push(k, k + 1, k + W, k + 1, k + W + 1, k + W); }
  // loose stones: small enough to carry, about 0.2 m across
  const stoneAt = (x, z, y, k) => { const q = k * r.range(.75, 1.35), near = Math.hypot(x - st.ramp.x, z - st.ramp.z) < 3.9; ctx[near ? 'pebNear' : 'pebFar'].add(xf(x, y + q * r.range(-.12, .28), z, q * r.range(.85, 1.3), q * r.range(.7, 1), q, r() * 6.3, r.range(-.6, .6), r.range(-.6, .6)), vary(r, r.pick(C.lime), .12)); };
  for (let k = 0; k < 7000; k++) { const d = r.range(12, 84), l = r.range(-19, 19), [x, z] = rampPoint(d, l), h = rampAt(x, z), g = land.mesh(x, z); if (h < g - .15) { if (k % 9 === 0 && h > g - 3) stoneAt(x, z, g, .22); continue; } if (Math.abs(l) < rampHalf(d) - .3 && d > DIMENSIONS.rampBuiltTo && r() < .45) continue; stoneAt(x, z, h, .25); }
  for (let k = 0; k < 4600; k++) { const a = r() * 6.283, q = 13 * Math.sqrt(r()), x = st.ramp.x + Math.cos(a) * q, z = st.ramp.z + Math.sin(a) * q, h = rampAt(x, z), g = land.mesh(x, z); if (h > g) stoneAt(x, z, h - .02, .2); else if (r() < .12) stoneAt(x, z, g, .16); }
  // quarry: broken cliff, waste and stacks waiting to be passed along
  for (let a = -48; a <= 48; a += 2.6) { const cut = 5.4 * (1 - smooth(32, 52, Math.abs(a))); for (let lv = 0; lv < 4; lv++) { const o = r.range(-.9, .7) - lv * .7 - .6 + Math.sin(a * .33) * .5, x = Q.x + Q.ax * a + Q.nx * o, z = Q.z + Q.az * a + Q.nz * o, g = land.mesh(Q.x + Q.ax * a + Q.nx * 4, Q.z + Q.az * a + Q.nz * 4); if (cut > lv * 1.3 + .3) ctx.rocks.add(xf(x, g + .5 + lv * 1.32, z, r.range(3, 5.4), r.range(1.35, 1.7), r.range(3.4, 5), -Math.atan2(Q.az, Q.ax) + r.range(-.13, .13), r.range(-.04, .04), r.range(-.05, .05)), vary(r, C.lime[lv % 2 ? 1 : 4], .07)); } }
  for (let k = 0; k < 1500; k++) { const h = Math.floor(r() * 5), a = [-24, -9, 4, 17, 29][h], q = [5, 9, 7, 10, 6][h], t = r() * 6.283, o = 3.2 * r() ** .7, x = Q.x + Q.ax * a + Q.nx * q + Math.cos(t) * o, z = Q.z + Q.az * a + Q.nz * q + Math.sin(t) * o; stoneAt(x, z, land.mesh(x, z) + Math.max(0, 1.35 * (1 - o / 3.2)) * r(), .28); }
  for (let k = 0; k < 500; k++) { const a = r.range(-45, 45), q = r.range(1, 26), x = Q.x + Q.ax * a + Q.nx * q, z = Q.z + Q.az * a + Q.nz * q; stoneAt(x, z, land.mesh(x, z), r.range(.12, .34)); }
}

// ------------------------------------------------------------------------------------------------ equipment, camp, plants
function reedShield(w, h, roof) { // bundles of reeds, the top bent back over the man behind; face = +z [S for the form: reliefs, G21 fig. 6]
  const S = new Shape(), n = Math.round(w / .13), r = rng(5);
  for (let i = 0; i < n; i++) { const x = -w / 2 + w * (i + .5) / n, c = vary(r, C.reed[i % 3], .1); S.bar([x, .02, 0], [x, h * .78, -.05], .125, .09, c); S.bar([x, h * .78, -.05], [x, h, -.05 - roof * .38], .125, .09, c); S.bar([x, h, -.05 - roof * .38], [x, h + roof * .1, -.05 - roof], .125, .09, c); }
  for (const y of [.25, .7, 1.15, 1.6].filter(q => q < h * .8)) S.bar([-w / 2, y, .06], [w / 2, y, .06], .07, .05, C.hide[0]);
  if (roof > 1) for (const x of [-w / 2 + .15, w / 2 - .15]) { S.bar([x, 0, -roof], [x, h + .05, -roof], .1, .1, C.wood[0]); S.bar([x, 1, -.08], [x, .05, -roof], .08, .08, C.wood[1]); }
  return S.geometry();
}
function roundShield() { const S = new Shape(), g = [[0, .1], [.14, .09], [.16, .05], [.38, .03], [.4, 0]], o = S.p.length; S.turn(0, 0, 0, g.map(q => [q[0], q[1]]).reverse(), 8, [[.8, .8, .8], [1, 1, 1], [.75, .75, .75], [1.25, 1.2, 1.1], [1.3, 1.25, 1.1]]); const G = S.geometry(); G.rotateX(Math.PI / 2); return G; }
function siegeEngine() { // [S] wheeled, segmented hide-covered body, turret and pole-like ram as on the reliefs and in U15 fig. 17; sizes [C]
  const S = new Shape(), w = 2, L = 4.6, H = 2.1, r = rng(9);
  for (let k = 0; k < 6; k++) { const z = -L / 2 + L * (k + .5) / 6; S.box(0, z, .5, H + (k > 3 ? .12 : 0), w, L / 6 - .03, 0, vary(r, C.hide[k % 3], .06), { taper: .1 }); for (const x of [-1, 1]) for (const y of [.8, 1.3, 1.8]) S.box(x * (w / 2 - .02), z, y, y + .09, .1, .1, 0, C.bronze); }
  S.box(0, L / 2 - .75, H, H + 1.15, 1.5, 1.4, 0, C.hide[1], { taper: .1 }); S.turn(0, H + 1.12, L / 2 - .75, [[.74, 0], [.66, .28], [.4, .5], [0, .6]], 12, C.hide[0]); S.quad([-.45, H + .45, L / 2 - .01], [.45, H + .45, L / 2 - .01], [.45, H + .85, L / 2 - .03], [-.45, H + .85, L / 2 - .03], C.dark);
  S.quad([-.35, 1, L / 2 + .02], [.35, 1, L / 2 + .02], [.35, 1.9, L / 2 - .05], [-.35, 1.9, L / 2 - .05], C.dark); S.bar([0, 1.3, 0], [0, 2.2, L / 2 + 1.9], .24, .24, C.wood[1]); S.bar([0, 2.18, L / 2 + 1.82], [0, 2.34, L / 2 + 2.45], .34, .12, C.iron);
  for (const z of [-1.5, 1.4]) { S.bar([-1.2, .55, z], [1.2, .55, z], .14, .14, C.wood[0]); for (const x of [-1.12, 1.12]) { for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, b = (k + 1) / 14 * 6.283; S.bar([x, .55 + Math.cos(a) * .5, z + Math.sin(a) * .5], [x, .55 + Math.cos(b) * .5, z + Math.sin(b) * .5], .13, .12, C.wood[2]); } for (let k = 0; k < 4; k++) { const a = k / 4 * 3.1416; S.bar([x, .55 + Math.cos(a) * .48, z + Math.sin(a) * .48], [x, .55 - Math.cos(a) * .48, z - Math.sin(a) * .48], .06, .07, C.wood[1]); } } }
  return S.geometry();
}
function tent() { // one unit wide, high and long
  const S = new Shape(), W = [1, 1, 1], g = [.86, .84, .8]; for (const s of [-1, 1]) { const q = [[s * .5, 0, .5], [s * .36, .5, .5], [0, 1, .5]], b = q.map(p => [p[0], p[1], -.5]); for (let k = 0; k < 2; k++) { const n = [s * .8, .6, 0]; S.quad(q[k], b[k], b[k + 1], q[k + 1], W, n); S.fix(S.i.length - 6, n); } S.quad(b[0], [0, 0, -.5], b[2], b[1], g, [0, 0, -1]); S.quad(q[0], [s * .16, 0, .5], q[2], q[1], g, [0, 0, 1]); }
  S.quad([-.16, 0, .47], [.16, 0, .47], [0, .98, .47], [0, .98, .47], C.dark, [0, 0, 1]); S.bar([0, 0, .52], [0, 1.16, .52], .02, .02, C.wood[0]); S.bar([0, 0, -.52], [0, 1.16, -.52], .02, .02, C.wood[0]); return S.geometry();
}
function foliage(blobs, leaves, size, seed, cols, trunk) {
  const S = new Shape(), r = rng(seed), ico = new THREE.IcosahedronGeometry(1, 0).attributes.position; if (trunk) { S.bar([0, -.4, 0], [.1, trunk * .55, .05], .3, .26, C.wood[2]); S.bar([.1, trunk * .5, .05], [-.25, trunk * 1.2, .1], .19, .18, C.wood[2]); S.bar([.1, trunk * .5, .05], [.45, trunk * 1.2, -.15], .17, .16, C.wood[2]); }
  for (const [x, y, z, R] of blobs) { for (let i = 0; i < ico.count; i += 3) S.i.push(...[0, 1, 2].map(k => { const p = [ico.getX(i + k), ico.getY(i + k), ico.getZ(i + k)]; return S.v([x + p[0] * R * .72, y + p[1] * R * .6, z + p[2] * R * .72], p, cols[0]); }));
    for (let i = 0; i < leaves; i++) { const u = r.range(-.8, 1), f = r() * 6.283, s = Math.sqrt(1 - u * u), n = [Math.cos(f) * s, u, Math.sin(f) * s], q = R * r.range(.66, 1.05), p = [x + n[0] * q, y + n[1] * q * .85, z + n[2] * q], c = tone(blend(cols[1], cols[2], clamp(u * .6 + r() * .5)), r.range(.8, 1.15)), d = () => [0, 1, 2].map(() => r.range(-1, 1) * size); S.i.push(...[d(), d(), d()].map(o => S.v([p[0] + o[0], p[1] + o[1], p[2] + o[2]], [n[0], n[1] + .35, n[2]], c))); } }
  return S.geometry();
}
function tuft() { const S = new Shape(), r = rng(31); for (let i = 0; i < 13; i++) { const a = i * 2.4 + r(), lean = r.range(.12, .75), h = r.range(.55, 1), w = .018, c = Math.cos(a), s = Math.sin(a), q = r() * .14, n = [c * .35, .9, s * .35], P = (u, t) => [c * (q + lean * t * t * .8) - s * u, h * t - .03, s * (q + lean * t * t * .8) + c * u], A0 = S.v(P(-w, 0), n, [.55, .55, .45]), B = S.v(P(w, 0), n, [.55, .55, .45]), D = S.v(P(.4 * w, .6), n, [.95, .95, .9]), T = S.v(P(0, 1), n, [1.2, 1.15, 1]); S.i.push(A0, B, D, A0, D, T); } return S.geometry(); }
function jarShape() { const S = new Shape(); S.turn(0, 0, 0, [[.05, 0], [.17, .16], [.2, .32], [.17, .46], [.075, .55], [.09, .62]], 7, [1, 1, 1]); return S.geometry(); }

function partCamp(ctx) {
  const { mud, plain, r, ground } = ctx, E = DIMENSIONS.camp, X = A.camp.x, Z = A.camp.z, ax = Math.atan2(K.z - Z, K.x - X), rot = (u, v) => [X + u, Z + v], n = 84;
  for (let k = 0; k < n; k++) { const a = k / n * 6.28318, b = (k + 1) / n * 6.28318, p = rot(Math.cos(a) * E.rx, Math.sin(a) * E.rz), q = rot(Math.cos(b) * E.rx, Math.sin(b) * E.rz), mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, L = Math.hypot(q[0] - p[0], q[1] - p[1]), y = ground(mx, mz), d = Math.atan2(Math.sin(a - ax), Math.cos(a - ax)); if (Math.abs(d) < .06 || Math.abs(d) > 3.08) continue; mud.box(mx, mz, y - 1.5, y + 2.1, L + .1, 1, Math.atan2(-(q[1] - p[1]), q[0] - p[0]), vary(r, C.earth, .06)); if (k % 6 === 0 || Math.abs(d) < .15) { mud.box(p[0], p[1], y - 1.5, y + 3.6, 3.4, 3.4, -a, vary(r, C.wall, .05)); merlons(mud, p[0], p[1], y + 3.6, 3.4, 3.4, -a, C.wall, r, 1.4); } }
  const c = Math.cos(ax), s = Math.sin(ax), cols = [...C.tent]; ctx.fires = [];
  for (let i = -11; i <= 11; i++) for (let j = -9; j <= 9; j++) { const u = i * 9.4 + r.range(-1.5, 1.5), v = j * 8.2 + r.range(-1, 1); if (Math.abs(v) < 6) continue; const x = X + u * c - v * s, z = Z + u * s + v * c; if (Math.hypot((x - X) / (E.rx - 7), (z - Z) / (E.rz - 7)) > 1 || Math.hypot(u - 12, v - 24) < 17) continue; if (r() < .12) { ctx.fires.push([x, ground(x, z) + .3, z]); continue; } const k = r.range(.85, 1.15); ctx.tents.add(xf(x, ground(x, z) + .25, z, 3.6 * k, 2.5 * k, 5.2 * k, Math.atan2(-v * 0 + (v > 0 ? s : -s), v > 0 ? -c : c) + r.range(-.12, .12)), vary(r, r.pick(cols), .06)); }
  { const u = 12, v = 24, x = X + u * c - v * s, z = Z + u * s + v * c; ctx.tents.add(xf(x, ground(x, z) + .25, z, 9, 5.4, 13, Math.atan2(s, -c)), C.tent[2]); ctx.tents.add(xf(x + 8 * c, ground(x + 8 * c, z + 8 * s) + .25, z + 8 * s, 6, 4, 8, Math.atan2(s, -c)), C.tent[0]); }
}

function partPlants(ctx) {
  const { r, land, ground } = ctx, E = DIMENSIONS.camp, H = (x, z) => x > -228 && x < 236 && z > -236 && z < 356 ? land.mesh(x, z) : ground(x, z);
  const busy = (x, z, pad) => { edgeOf(REVET, x, z); if (edge.d < 3) return true; const [d, l] = rampFrame(x, z); if (d > -4 && d < 175 && Math.abs(l) < 30 + pad) return true; if (Math.hypot((x - A.camp.x) / (E.rx + 5), (z - A.camp.z) / (E.rz + 5)) < 1) return true; if (z > 60 && z < 180 && Math.abs(x - roadX(z)) < 11) return true; for (const p of ctx.keep) if (Math.hypot(x - p[0], z - p[1]) < 3 + pad * .1) return true; return false; };
  for (let k = 0, n = 0; k < 900 && n < 95; k++) { const a = r() * 6.283, q = r.range(170, 520), x = Math.cos(a) * q - 30, z = Math.sin(a) * q + 60; if (busy(x, z, 34) || noise(x * .012 + 5, z * .012) < .46) continue; n++; const s = r.range(.8, 1.35); ctx.trees.add(xf(x, H(x, z) - .1, z, s * r.range(.9, 1.15), s, s, r() * 6), tone([1, 1, 1], r.range(.85, 1.1))); }
  for (const [x, z] of ctx.yards) { edgeOf(WALL, x, z); if (edge.d > -14 || Math.hypot(x - K.x, z - K.z) < 48) continue; if (r() < .3) ctx.trees.add(xf(x, H(x, z) - .1, z, .8, .8, .8, r() * 6), [1, 1, 1]); else for (let k = 0; k < 5; k++) ctx.shrubs.add(xf(x + (k % 3) * 1.6, H(x, z) - .1, z + Math.floor(k / 3) * 1.8, .6, .5, .6, r() * 6), [1, 1.15, .85]); }
  for (let i = 0; i < 9; i++) for (let j = 0; j < 14; j++) { const x = 126 + i * 5 + j * .8, z = 196 + j * 4; ctx.shrubs.add(xf(x, H(x, z), z, 1.1, .75, 1.1, r() * 6), [1.05, 1.15, .8]); } // vines, as the reliefs show [S for the plant, C for the plot]
  for (let k = 0, n = 0; k < 5200 && n < 620; k++) { const a = r() * 6.283, q = Math.sqrt(r()) * 400, x = Math.cos(a) * q - 40, z = Math.sin(a) * q + 70; if (busy(x, z, 0) || noise(x * .03 + 1, z * .03 + 7) < .4) continue; n++; const s = r.range(.45, 1.15); ctx.shrubs.add(xf(x, H(x, z) - .06, z, s, s * r.range(.7, 1), s, r() * 6), tone(blend([1, 1, 1], [1.35, 1.1, .8], r()), r.range(.8, 1.1))); }
  for (const c of [ctx.st.ramp, { x: K.x, z: K.z }]) for (let k = 0, n = 0; k < 9000 && n < 1000; k++) { const a = r() * 6.283, q = 6 + 78 * r() ** .8, x = c.x + Math.cos(a) * q, z = c.z + Math.sin(a) * q; edgeOf(REVET, x, z); const [d, l] = rampFrame(x, z); if (edge.d < 1 || rampAt(x, z) > H(x, z) - .3 || noise(x * .14, z * .14) < .42 || (Math.abs(l) < 14 && d < 170 && r() < .85) || ctx.nearHaul(x, z) < 1.6 || (z < 178 && Math.abs(x - roadX(z)) < 8.4)) continue; n++; const s = r.range(.2, .5); ctx.tufts.add(xf(x, H(x, z) - .02, z, s * 1.3, s, s * 1.3, r() * 6), vary(r, blend(C.straw, C.green, r() * .7), .15)); }
}

// ------------------------------------------------------------------------------------------------ people
const PT = { body: 0, legL: 1, legR: 2, armL: 3, armR: 4, skirt: 5, scarf: 6, helmet: 7, stone: 8, bow: 9, sling: 10, pick: 11, spear: 12, basket: 13, shield: 14, hair: 15 };
const FL = { scarf: 1, helmet: 2, stone: 4, bow: 8, sling: 16, pick: 32, spear: 64, basket: 128, shield: 256, hair: 512 }, POSE = { stand: 0, walk: 1, pass: 2, shoot: 3, sling: 4, pick: 5, brace: 6 };
export function figure(fine) {
  const S = new Shape(), part = [], tint = [], W = [1, 1, 1], sk = lin('#93633f'), ha = lin('#1f1510'); let P = 0, T = 0; const mark = f => { const a = S.p.length / 3; f(); for (let i = a; i < S.p.length / 3; i++) { part.push(P); tint.push(T); } };
  const loft = (rings, n0, col, small) => { if (small && !fine) return; const n = fine ? Math.max(4, Math.round(n0 * .8)) : Math.max(4, Math.round(n0 * .42)); if (!fine && rings.length > 3) rings = rings.filter((_, k) => k % 2 === 0 || k === rings.length - 1); mark(() => { const id = rings.map(([x, y, z, a, b, c, dx = 0], k) => Array.from({ length: n }, (_, i) => { const f = i / n * 6.28318, q = rings[Math.min(k + 1, rings.length - 1)], o = rings[Math.max(0, k - 1)], sl = ((o[3] + o[4]) - (q[3] + q[4])) / 2 / (Math.abs(q[1] - o[1]) || .02) * Math.sign(q[1] - o[1] || 1), nx = Math.cos(f) / (a || .01), nz = Math.sin(f) / (b || .01), l = Math.hypot(nx, nz), m = Math.hypot(1, sl); return S.v([x + Math.cos(f) * a, y, z + Math.sin(f) * b], [nx / l / m, sl / m, nz / l / m], c || col || W); })), up = rings[rings.length - 1][1] > rings[0][1]; for (let k = 1; k < rings.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = id[k - 1][i], b = id[k][i], c = id[k][j], d = id[k - 1][j]; if (up) S.i.push(a, b, c, a, c, d); else S.i.push(a, c, b, a, d, c); } }); };
  const bar = (a, b, w, h, c) => mark(() => { if (fine) return S.bar(a, b, w, h, c); const up = Math.abs(b[1] - a[1]) > Math.abs(b[2] - a[2]), k = w * 1.2, o = up ? [k, 0, 0] : [0, k, 0], m = (p, q) => p.map((v, i) => v + o[i] * q); S.quad(m(a, -.5), m(a, .5), m(b, .5), m(b, -.5), c, up ? [0, 0, 1] : [1, 0, 0]); }), set = (p, t) => { P = PT[p]; T = t; };
  for (const s of [1, -1]) {
    set(s > 0 ? 'legL' : 'legR', 2); loft([[s * .09, .88, 0, .08, .085], [s * .09, .5, .012, .054, .057], [s * .09, .34, -.016, .056, .06], [s * .09, .16, -.004, .038, .042], [s * .09, .05, -.01, .04, .046]], 7, sk); loft([[s * .09, .085, .02, .036, .06], [s * .09, .045, .05, .044, .11], [s * .09, 0, .05, .046, .12]], 7, tone(sk, .72), true);
    set(s > 0 ? 'armL' : 'armR', 1); loft([[s * .165, 1.395, 0, .03, .035], [s * .192, 1.365, 0, .046, .056], [s * .204, 1.27, 0, .053, .06], [s * .218, 1.14, -.004, .052, .055]], 7, W); set(s > 0 ? 'armL' : 'armR', 2); loft([[s * .217, 1.17, 0, .041, .043], [s * .22, 1.06, -.008, .04, .042], [s * .217, .87, .05, .027, .03], [s * .213, .8, .07, .026, .042], [s * .207, .74, .085, .014, .024]], 6, sk);
  }
  set('body', 1); loft([[0, .87, 0, .17, .125], [0, 1.02, 0, .155, .108], [0, 1.2, .006, .182, .118], [0, 1.33, 0, .2, .1], [0, 1.385, -.002, .165, .078], [0, 1.425, -.004, .06, .056]], 12, W); set('body', 3); loft([[0, .96, 0, .172, .125], [0, 1.03, 0, .165, .118]], 12, W);
  set('skirt', 1); loft([[0, .92, 0, .17, .122], [0, .74, 0, .19, .148], [0, .56, 0, .2, .16], [0, .4, 0, .208, .168]], 14, W); set('skirt', 3); loft([[0, .4, 0, .209, .169], [0, .34, 0, .212, .172]], 14, W);
  set('body', 2); loft([[0, 1.38, -.01, .056, .056], [0, 1.5, .01, .05, .052]], 7, sk, true); loft([[0, 1.45, .045, .034, .034], [0, 1.5, .02, .064, .078], [0, 1.56, .012, .071, .089], [0, 1.62, .006, .071, .088], [0, 1.67, 0, .04, .05], [0, 1.685, 0, 0, 0]], 11, sk); loft([[0, 1.525, .096, .014, .02], [0, 1.545, .098, .014, .018], [0, 1.58, .09, .008, .01]], 5, sk, true);
  set('body', 0); loft([[0, 1.415, .07, .02, .016], [0, 1.45, .068, .042, .03], [0, 1.5, .056, .052, .042], [0, 1.522, .036, .064, .055]], 8, lin('#2b1d14'), false); if (fine) for (const s of [-1, 1]) bar([s * .018, 1.57, .092], [s * .046, 1.568, .08], .012, .012, ha);
  set('hair', 0); loft([[0, 1.43, -.045, .062, .045], [0, 1.52, -.028, .08, .076], [0, 1.6, -.008, .081, .094], [0, 1.67, -.002, .05, .06], [0, 1.695, 0, 0, 0]], 9, ha);
  set('scarf', 3); loft([[0, 1.36, -.06, .1, .05], [0, 1.46, -.035, .09, .07], [0, 1.555, -.016, .087, .092], [0, 1.6, -.002, .089, .102], [0, 1.655, 0, .082, .092], [0, 1.705, 0, .045, .05], [0, 1.715, 0, 0, 0]], 10, W); loft([[.085, 1.3, .0, .022, .03], [.09, 1.45, .01, .024, .04], [.082, 1.58, .01, .02, .05]], 5, tone(W, .9), true); // headcloth with its end hanging by the ear [S, U15 p. 732]
  set('helmet', 0); const ir = lin('#8f8c84'); loft([[0, 1.57, 0, .093, .108, C.bronze], [0, 1.61, 0, .092, .106, C.bronze], [0, 1.62, 0, .089, .102, ir], [0, 1.72, 0, .066, .074, ir], [0, 1.83, -.005, .028, .03, ir], [0, 1.9, -.008, .008, .008, ir], [0, 1.91, -.008, 0, 0, ir]], 11); for (const s of [-1, 1]) loft([[s * .078, 1.47, .02, .012, .032], [s * .088, 1.58, .01, .012, .045]], 5, ir); // pointed helmet with ear flaps [S, reliefs]
  set('stone', 0); mark(() => S.turn(0, .98, .47, fine ? [[.02, -.09], [.1, -.05], [.12, .03], [.08, .1], [0, .11]] : [[.02, -.09], [.12, .01], [0, .11]], fine ? 7 : 5, C.lime[0]));
  set('bow', 0); const bn = fine ? 8 : 4, bw = Array.from({ length: bn + 1 }, (_, k) => { const f = (k - bn / 2) / (bn / 2); return [.14, 1.46 + f * .62, .74 - f * f * .24]; }); for (let k = 1; k <= bn; k++) bar(bw[k - 1], bw[k], .028, .035, C.wood[2]); bar(bw[0], [.1, 1.46, .16], .006, .006, C.tent[0]); bar(bw[bn], [.1, 1.46, .16], .006, .006, C.tent[0]); bar([.1, 1.46, .16], [.14, 1.46, .86], .012, .012, C.reed[0]); set('bow', 0); bar([-.1, 1.05, -.14], [.14, 1.52, -.15], .11, .09, C.hide[0]);
  set('sling', 0); bar([-.2, 1.92, .1], [-.2, 1.95, .82], .014, .014, C.hide[0]); mark(() => S.turn(-.2, 1.9, .86, [[0, -.04], [.045, 0], [0, .05]], 6, C.lime[2])); set('pick', 0); bar([-.2, .8, .02], [-.2, .84, .72], .035, .035, C.wood[1]); bar([-.2, .62, .74], [-.2, 1.08, .66], .04, .05, C.iron);
  set('spear', 0); bar([-.3, .02, .3], [-.3, 2.25, .26], .026, .026, C.wood[1]); bar([-.3, 2.2, .26], [-.3, 2.48, .255], .05, .016, C.iron); set('basket', 0); mark(() => S.turn(-.17, 1.45, -.02, [[.12, 0], [.2, .1], [.22, .26], [.19, .28], [0, .36]], fine ? 9 : 6, [C.reed[1], C.reed[0], C.reed[2], C.lime[1], C.lime[0]]));
  set('shield', 3); mark(() => { const a = S.p.length; S.turn(0, 0, 0, [[.36, 0], [.34, .03], [.12, .05], [.1, .09], [0, .1]], fine ? 12 : 7, [[.7, .7, .7], W, W, [1.3, 1.25, 1.1], [1.3, 1.25, 1.1]]); for (let i = a; i < S.p.length; i += 3) { const [x, y, z] = S.p.slice(i, i + 3), [nx, ny, nz] = S.n.slice(i, i + 3); S.p[i] = x + .26; S.p[i + 1] = 1.12 - z; S.p[i + 2] = y + .36; S.n[i] = nx; S.n[i + 1] = -nz; S.n[i + 2] = ny; } });
  const g = S.geometry(); g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1)); g.setAttribute('aTint', new THREE.Float32BufferAttribute(tint, 1)); return g;
}
export const FIG = `attribute float aPart,aTint; attribute vec4 aA,aB; attribute vec3 aTwo; uniform float uTime;
  void sw(inout vec3 p,inout vec3 n,vec2 v,float a){ float c=cos(a),s=sin(a); vec2 q=p.yz-v; p.yz=v+vec2(q.x*c+q.y*s,-q.x*s+q.y*c); n.yz=vec2(n.y*c+n.z*s,-n.y*s+n.z*c); }
  void ty(inout vec3 p,inout vec3 n,vec2 v,float a){ float c=cos(a),s=sin(a); vec2 q=p.xz-v; p.xz=v+vec2(q.x*c+q.y*s,-q.x*s+q.y*c); n.xz=vec2(n.x*c+n.z*s,-n.x*s+n.z*c); }
  bool has(float b){ return mod(floor(aB.x/b),2.)>.5; }
  void pose(inout vec3 p,inout vec3 n){
    int k=int(aA.x+.5); float ph=uTime*aA.z+aA.y,s=sin(ph),part=aPart,idle=sin(uTime*.8+aA.y); bool L=part==3.;
    bool gone=(part==6.&&!has(1.))||(part==7.&&!has(2.))||(part==8.&&!(has(4.)&&(k!=2||cos(ph)>0.)))||(part==9.&&!has(8.))||(part==10.&&!has(16.))||(part==11.&&!has(32.))||(part==12.&&!has(64.))||(part==13.&&!has(128.))||(part==14.&&!has(256.))||(part==15.&&!has(512.));
    if(gone){ p=vec3(0.,1.1,0.); return; }
    if(part==5.) p.y=.92-(.92-p.y)*aB.w;
    float walk=k==1?aA.w:0.;
    if(part==1.||part==2.||part==5.){ float w=part==1.?1.:part==2.?0.:smoothstep(-.12,.12,p.x),m=part==5.?.7:1.,st=k==3||k==4||k==5||k==6||k==7?.26:k==2?.06:.03; float hip=mix(-s,s,w)*walk*m+(k==1?0.:mix(-st,st,w)*m),kn=mix(max(0.,-cos(ph)),max(0.,cos(ph)),w)*walk*1.7*m; if(p.y<.49) sw(p,n,vec2(.49,0.),-kn); sw(p,n,vec2(.88,0.),hip); }
    if(part==3.||part==4.){ float a=(L?-s:s)*walk*.85+.06,e=.2+walk*.4; bool lo=p.y<1.09;
      if(k==0){ a+=.03*idle; e+=.12; if(!L&&has(64.)){a=.55;e=.75;} if(L&&has(256.)){a=.2;e=1.2;} }
      if(k==1&&!L&&has(128.)){ a=2.5; e=.9; }
      if(k==2){ a=.62; e=.75; } if(k==3){ float dr=smoothstep(-.6,.2,s); a=L?1.62:1.15+.3*dr; e=L?.04:1.9*dr+.5; } if(k==4){ a=L?.7:2.75; e=L?.5:.12; }
      if(k==5){ a=1.35+1.05*s; e=.35; } if(k==6){ a=1.2; e=.3; } if(k==7){ a=1.05+.45*s; e=.6; } if(k==8&&!L){ a=.75; e=.95; }
      if(lo) sw(p,n,vec2(1.09,0.),e); sw(p,n,vec2(1.35,0.),a); if(k==2||k==5||k==7) p.x*=mix(1.,.55,smoothstep(1.12,.82,position.y)); }
    if(part==10.) ty(p,n,vec2(-.2,.1),uTime*9.+aA.y);
    if(part==11.&&k==5) sw(p,n,vec2(1.35,0.),.55+1.05*s); if(part==11.&&k==7) sw(p,n,vec2(1.35,0.),.25+.45*s);
    bool up=part!=1.&&part!=2.&&part!=5.;
    if(k==5&&up) sw(p,n,vec2(.92,0.),-.42+.3*s); // bending to the work
    if(k==7&&up) sw(p,n,vec2(.92,0.),-.30+.16*s);   // a hewer in a low passage

    if(k==2&&up){ sw(p,n,vec2(.92,0.),-.14); ty(p,n,vec2(0.),aA.w*s*1.05); }
    if(k==0&&up) p.x+=.012*idle*(p.y-.8);
    if(k==1) p.y+=.02*abs(cos(ph)); if(k==2&&!up) ty(p,n,vec2(0.),aA.w*s*.25);
  }`;
function figureMaterials(uTime) {
  const mat = new THREE.MeshStandardMaterial({ roughness: .9, vertexColors: true, side: THREE.DoubleSide }), depth = new THREE.MeshDepthMaterial();
  mat.onBeforeCompile = sh => { sh.uniforms.uTime = uTime; sh.vertexShader = FIG + '\nvarying vec4 vF; varying vec3 vT;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n vec3 posed=position; pose(posed,objectNormal);').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed=posed; vF=vec4(position.y,aTint,aB.z,atan(position.z,position.x)); vT=aTwo;').replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb=color*(aTint<.5?vec3(1.):aTint<1.5?instanceColor.rgb:aTint<2.5?vec3(aB.y):aTwo);');
    sh.fragmentShader = 'varying vec4 vF; varying vec3 vT;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if(vF.y>.5&&vF.y<1.5){ if(vF.z>.5&&vF.z<1.5&&vF.x>.98){ float rw=floor(vF.x*30.); vec2 q=vec2(fract(vF.w*5.5+mod(rw,2.)*.5)-.5,fract(vF.x*30.)); float e=smoothstep(.30,.5,length(vec2(q.x,(1.-q.y)*.55))); diffuseColor.rgb=mix(vec3(.30,.285,.26),vec3(.10,.09,.08),e); } // coat of scales
        else if(vF.z>1.5) diffuseColor.rgb=mix(diffuseColor.rgb,vT,step(.74,fract(vF.x*7.))*.8); diffuseColor.rgb*=.94+.08*sin(vF.w*9.+vF.x*6.); }`); };
  depth.onBeforeCompile = sh => { sh.uniforms.uTime = uTime; sh.vertexShader = FIG + '\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec3 dn=vec3(0.,1.,0.); pose(transformed,dn);'); };
  mat.customProgramCacheKey = depth.customProgramCacheKey = () => 'lachishFigure'; return [mat, depth];
}
function partPeople(ctx) {
  const { r, land, st, ground } = ctx, sets = [0, 1].map(() => ({ M: new Many(), a4: [], b4: [], two: [] })), H = (x, z) => x > -230 && x < 236 && z < 356 ? land.surface(x, z) : ground(x, z) + .3, safe = (x, z) => Math.hypot(x - st.ramp.x, z - st.ramp.z) > 3.1 && Math.hypot(x - st.wall.x, z - st.wall.z) > 3.1;
  const put = (x, z, yaw, o) => { if (!o.path && !safe(x, z)) return -1; const h = r.range(.95, 1.05), lo = !o.path && Math.min(Math.hypot(x - st.ramp.x, z - st.ramp.z), Math.hypot(x - st.wall.x, z - st.wall.z)) > 13 || o.far ? 1 : 0, { M, a4, b4, two } = sets[lo]; M.add(xf(x, o.y ?? H(x, z), z, h, h, h, yaw), o.col); a4.push(o.pose ?? 0, o.phase ?? r() * 6.283, o.speed ?? 1, o.amp ?? 0); b4.push(o.flags ?? 0, r.range(.82, 1.12), o.pat ?? 0, o.skirt ?? .8); two.push(...(o.two ?? C.robe[0])); return [lo, M.n - 1]; };
  const labourer = () => ({ col: vary(r, r.pick(C.robe), .12), two: vary(r, r.pick([C.robe[0], C.robe[3], C.red, C.tent[0]]), .1), flags: r() < .6 ? FL.scarf : FL.hair, skirt: r.range(.6, .95) }); // who the labourers were is not known
  const soldier = () => ({ col: vary(r, r.pick([C.red, C.robe[2], C.blue, C.robe[4]]), .1), two: vary(r, r.pick([C.bronze, C.hide[0], C.red]), .1), flags: FL.helmet, pat: r() < .65 ? 1 : 0, skirt: r.range(.75, .95) });
  const townsman = () => ({ col: vary(r, r.pick(C.robe), .1), two: vary(r, r.pick([C.robe[0], C.tent[2], C.blue, C.red]), .1), flags: FL.scarf, pat: r() < .15 ? 2 : 0, skirt: r.range(.85, 1.3) }), aim = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  // human chains: neighbours turn in opposite time, so each stone is handed on
  ctx.haul.forEach((path, c) => path.forEach(([x, z, s], i) => { const n = path[Math.min(i + 1, path.length - 1)], p = path[Math.max(0, i - 1)], tx = n[0] - p[0], tz = n[1] - p[1], face = Math.atan2(-tz * s, tx * s), left = Math.sign(tx * Math.cos(face) - tz * Math.sin(face)), w = labourer(); put(x, z, face, { ...w, flags: w.flags | FL.stone, pose: POSE.pass, phase: (i % 2) * Math.PI + c * .9, speed: 1.9, amp: left }); }));
  // the head of the ramp: men behind the great shields, tipping stones over the edge
  for (const [d, l, k] of [[31.2, -1.6, 0], [31.6, .1, 0], [31, 1.7, 0], [33.4, -.6, 1], [34.6, .9, 1]]) { const [x, z] = rampPoint(d, l), w = k ? soldier() : labourer(); put(x, z, aim(x, z, K.x, K.z) + r.range(-.3, .3), { ...w, flags: w.flags | (k ? FL.spear : 0), pose: k ? 0 : POSE.brace }); }
  // bowmen in pairs behind tall reed shields, slingers behind them [S, reliefs]
  for (const s of [-1, 1]) for (let i = 0; i < 17; i++) { const d = 26 + (i % 6) * 6.4 + r.range(-1.2, 1.2), l = s * (15 + Math.floor(i / 6) * 9 + (i % 6) * 1.3 + r.range(-1.5, 1.5)), [x, z] = rampPoint(d, l); edgeOf(REVET, x, z); if (edge.d < 9 || rampAt(x, z) > land.mesh(x, z) - .2 || Math.abs(x - roadX(z)) < 9 && z < 178) continue; const y = aim(x, z, K.x, K.z), P = (f, q) => [x + Math.sin(y) * f + Math.cos(y) * q, z + Math.cos(y) * f - Math.sin(y) * q];
    const sp = P(.75, 0); ctx.reeds.add(xf(sp[0], H(...sp) - .05, sp[1], 1, 1, 1, y), vary(r, [1, 1, 1], .1)); const h = P(.05, -.42), b = P(-.2, .45), hs = soldier(), bs = soldier(); put(...h, y, { ...hs, pose: POSE.brace }); put(...b, y, { ...bs, flags: bs.flags | FL.bow, pose: POSE.shoot, speed: r.range(.8, 1.2) }); ctx.shots.push([b[0], H(...b) + 1.5, b[1]]);
    if (i % 2) { const q = P(-5, r.range(-1, 1)), w = soldier(); put(...q, y, { ...w, flags: w.flags | FL.sling, pose: POSE.sling, pat: 0 }); } }
  // spearmen waiting, officers, crews of the engines
  for (let i = 0; i < 40; i++) { const [x, z] = rampPoint(100 + Math.floor(i / 10) * 1.9, 16 + (i % 10) * 1.5), w = soldier(); put(x, z, aim(x, z, K.x, K.z), { ...w, flags: w.flags | FL.spear | FL.shield }); }
  for (let i = 0; i < 22; i++) { const [x, z] = rampPoint(97 + Math.floor(i / 11) * 2, -18 - (i % 11) * 1.6), w = soldier(); put(x, z, aim(x, z, K.x, K.z), { ...w, flags: w.flags | FL.spear | FL.shield }); }
  ctx.engineAt.forEach(([x, z, y]) => { for (const [f, q] of [[-3.4, -.7], [-3.5, .6], [-1, 1.9], [1, -1.9], [.4, 2.1]]) { const w = soldier(); put(x + Math.sin(y) * f + Math.cos(y) * q, z + Math.cos(y) * f - Math.sin(y) * q, f < -3 ? y : y + (q > 0 ? -1.4 : 1.4), { ...w, pose: f < -3 ? POSE.brace : 0 }); } });
  // quarrymen
  for (let i = 0; i < 30; i++) { const a = -34 + i * 2.4 + r.range(-.6, .6), q = r.range(3, 5), x = Q.x + Q.ax * a + Q.nx * q, z = Q.z + Q.az * a + Q.nz * q, w = labourer(); put(x, z, Math.atan2(-Q.nx, -Q.nz) + r.range(-.6, .6), { ...w, flags: w.flags | FL.pick, pose: POSE.pick, speed: r.range(2, 3) }); }
  // defenders on the wall, on the balcony of the outer line and on the towers
  const T = DIMENSIONS.wallThickness, WH = DIMENSIONS.wallHeight, onWall = along(WALL, 1, false); for (const q of onWall) { const d = Math.hypot(q.x - K.x, q.z - K.z), p = d < 42 ? .33 : .035; if (r() > p) continue; const o = r.range(1.05, d < 42 && r() < .4 ? 4 : 1.4), x = q.x - q.nx * o, z = q.z - q.nz * o, w = townsman(), out = Math.atan2(q.nx, q.nz), k = o < 1.5 ? r() : 1; if (ctx.towers.some(t => Math.hypot(t.x - q.x, t.z - q.z) < 5.6)) continue; put(x, z, k < .8 ? out + r.range(-.2, .2) : r() * 6.3, { ...w, y: q.y + WH, flags: w.flags | (k < .4 ? FL.bow : k < .6 ? FL.sling : k < .8 ? FL.spear | FL.shield : 0), pose: k < .4 ? POSE.shoot : k < .6 ? POSE.sling : 0, speed: r.range(.6, 1) }); }
  for (const q of along(REVET, 1.6, true)) { const d = Math.hypot(q.x - A.revetmentSW.x, q.z - A.revetmentSW.z); if (d > 25 || r() < .35) continue; const w = townsman(), k = r(); put(q.x - q.nx * 1.1, q.z - q.nz * 1.1, Math.atan2(q.nx, q.nz) + r.range(-.2, .2), { ...w, y: q.y + DIMENSIONS.revetmentHeight, flags: w.flags | (k < .5 ? FL.bow : FL.spear | FL.shield), pose: k < .5 ? POSE.shoot : 0, speed: r.range(.6, 1) }); }
  for (const q of ctx.towers) { const near = Math.hypot(q.x - K.x, q.z - K.z) < 60; for (let i = 0; i < (near ? 4 : 1); i++) { const u = (i - 1.5) * 1.6, x = q.x + q.nx * (near ? 2.2 : 1) - q.nz * u, z = q.z + q.nz * (near ? 2.2 : 1) + q.nx * u, w = townsman(); put(x, z, Math.atan2(q.nx, q.nz), { ...w, y: q.y + WH + 3.3, flags: w.flags | (i % 2 ? FL.bow : FL.spear), pose: i % 2 ? POSE.shoot : 0, speed: .8 }); } }
  // townspeople, and men heaping up the counter-ramp
  for (let i = 0; i < 26; i++) { const a = r.range(-2.2, .4), q = r.range(9, 26), x = K.x + 9 + Math.cos(a) * q, z = K.z - 9 + Math.sin(a) * q; edgeOf(WALL, x, z); if (edge.d > -8) continue; const w = townsman(); put(x, z, r() * 6.3, { ...w, flags: w.flags | (i % 3 ? FL.pick : 0), pose: i % 3 ? POSE.pick : 0, speed: 2.2 }); }
  for (const [x, z] of ctx.lanes) { const w = townsman(); put(x, z, r() * 6.3, { ...w, skirt: r.range(.9, 1.6) }); }
  for (let i = 0; i < 36; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * .85, x = A.camp.x + Math.cos(a) * q * DIMENSIONS.camp.rx, z = A.camp.z + Math.sin(a) * q * DIMENSIONS.camp.rz, w = soldier(); put(x, z, r() * 6.3, { ...w }); }
  // walkers follow lines on the ground, there and back
  const walkers = [], route = (pts, n, make, loop) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), loop, 'centripetal'), L = c.getLength(), N = Math.round(L / 1.2), P = c.getSpacedPoints(N).map(v => [v.x, H(v.x, v.z), v.z]); for (let i = 0; i < n; i++) { const o = make(), v = r.range(1.05, 1.3), back = !loop && i % 2; const id = put(P[0][0], P[0][2], 0, { ...o, path: true, far: true, pose: POSE.walk, speed: v * 4.4, amp: .42 }); walkers.push({ id, P, L, v: back ? -v : v, at: (i + r() * .6) / n * L, side: back ? -.7 : .7, h: r.range(.95, 1.05) }); } };
  const E = (d, l) => rampPoint(d, l), load = f => { const w = f(); return { ...w, flags: w.flags | FL.basket }; };
  route([[A.camp.x + 70, A.camp.z - 65], [-190, 325], [-165, 275], E(112, 14), E(98, 12)], 26, () => r() < .5 ? soldier() : load(labourer)); route([E(100, -30), E(80, -34), E(60, -36), E(74, -24), E(96, -20)], 9, () => load(labourer), true); route([[Q.x + 22, Q.z - 4], E(120, -16), E(96, -12), E(80, -13)], 14, () => load(labourer));
  route([[-66, 70], [-44, 72], [-26, 66], [-8, 72], [20, 96], [10, 120], [-24, 124], [-40, 122]], 22, () => r() < .6 ? load(townsman) : townsman());
  const [mat, depth] = figureMaterials(ctx.uTime), meshes = sets.map(({ M, a4, b4, two }, i) => { const geo = figure(!i), mesh = M.mesh(geo, mat); for (const [n, a, k] of [['aA', a4, 4], ['aB', b4, 4], ['aTwo', two, 3]]) geo.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(a), k)); mesh.customDepthMaterial = depth; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); ctx.group.add(mesh); mesh.name = 'people' + i; return mesh; }), mesh = meshes[1]; ctx.people = sets[0].M.n + sets[1].M.n;
  ctx.tick = t => { for (const w of walkers) { const s = (((w.at + w.v * t) % w.L) + w.L) % w.L, f = s / w.L * (w.P.length - 1), i = Math.min(w.P.length - 2, Math.floor(f)), k = f - i, a = w.P[i], b = w.P[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, g = Math.sign(w.v), e = Math.min(1, s / 1.5, (w.L - s) / 1.5); xf(mix(a[0], b[0], k) - dz / l * w.side, mix(a[1], b[1], k), mix(a[2], b[2], k) + dx / l * w.side, w.h, w.h * Math.max(.02, e), w.h, Math.atan2(dx * g, dz * g)).toArray(mesh.instanceMatrix.array, w.id[1] * 16); } mesh.instanceMatrix.needsUpdate = true; };
}

function partAir(ctx) { // smoke from hearths and camp fires; arrows in flight
  const r = rng(70), per = 20, base = [], seed = [], spots = [...ctx.fires.filter((_, i) => i % 2 === 0).slice(0, 9), ...ctx.yards.slice(0, 40).filter((_, i) => i % 6 === 0).map(([x, z]) => [x, ctx.land.surface(x, z) + 1, z])]; spots.forEach((o, i) => { for (let k = 0; k < per; k++) { base.push(...o); seed.push((k + r() * .6) / per, r(), i * .37); } });
  const q = new THREE.PlaneGeometry(1, 1), inst = (n, at) => { const g = new THREE.InstancedBufferGeometry(); g.index = at.index; g.setAttribute('position', at.attributes.position); g.setAttribute('uv', at.attributes.uv); g.instanceCount = n; return g; }, g = inst(spots.length * per, q), attr = (g, n, a, k) => g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(a), k)); attr(g, 'aBase', base, 3); attr(g, 'aSeed', seed, 3);
  const mat = new THREE.MeshBasicMaterial({ color: 0xcfc6b8, transparent: true, depthWrite: false }); mat.onBeforeCompile = sh => { sh.uniforms.uTime = ctx.uTime; sh.vertexShader = 'uniform float uTime; attribute vec3 aBase,aSeed; varying vec3 vS;\n' + sh.vertexShader.replace('#include <project_vertex>', `float l=fract(aSeed.x+uTime*.04); vec3 c=aBase+vec3(l*l*13.+sin(l*9.+aSeed.z*9.+uTime*.3)*l*1.3,l*22.,-l*l*5.+cos(l*7.+aSeed.y*6.)*l*.9); vec4 mvPosition=modelViewMatrix*vec4(c,1.); mvPosition.xy+=position.xy*(.7+l*6.5)*length(modelMatrix[0].xyz); vS=vec3(position.xy*2.,smoothstep(0.,.06,l)*pow(1.-l,1.6)); gl_Position=projectionMatrix*mvPosition;`); sh.fragmentShader = 'varying vec3 vS;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float sd=max(0.,1.-dot(vS.xy,vS.xy)); diffuseColor.a*=sd*sd*vS.z*.42;'); };
  const sm = new THREE.Mesh(g, mat); sm.frustumCulled = false; sm.renderOrder = 6; ctx.group.add(sm);
  const from = [], to = []; for (let i = 0; i < 70; i++) { const s = r.pick(ctx.shots), d = r.pick(ctx.towers.filter(t => Math.hypot(t.x - K.x, t.z - K.z) < 40)), e = r.range(-14, 14); from.push(...s, r()); to.push(d.x - d.nz * e * .6 + d.nx * 1, d.y + 5 + r.range(-2, 5), d.z + d.nx * e * .6); }
  const bx = new THREE.BoxGeometry(.022, .022, .8), ag = inst(70, bx); attr(ag, 'aFrom', from, 4); attr(ag, 'aTo', to, 3); const am = new THREE.MeshBasicMaterial({ color: 0x4a3a28 }); am.onBeforeCompile = sh => { sh.uniforms.uTime = ctx.uTime; sh.vertexShader = 'uniform float uTime; attribute vec4 aFrom; attribute vec3 aTo;\n' + sh.vertexShader.replace('#include <begin_vertex>', `float l=fract(uTime*.09+aFrom.w)*7.; vec3 D=aTo-aFrom.xyz; vec3 c=aFrom.xyz+D*l; c.y+=7.*l*(1.-l); D.y+=7.*(1.-2.*l); vec3 f=normalize(D),sx=normalize(cross(vec3(0.,1.,0.),f)),uy=cross(f,sx); vec3 transformed=l<1.?c+sx*position.x+uy*position.y+f*position.z:vec3(0.,-60.,0.);`); }; const arrows = new THREE.Mesh(ag, am); arrows.frustumCulled = false; ctx.group.add(arrows);
}

// ------------------------------------------------------------------------------------------------ assembly
export async function build({ ground }) {
  const group = new THREE.Group(), uTime = { value: 0 }, land = landform(ground), mats = await makeMaterials(), r = rng(701); group.name = 'lachish-701';
  const ctx = { group, uTime, land, ground, r, yards: [], shots: [], keep: [], fires: [] };
  for (const k of ['mud', 'stone', 'dirt', 'plain', 'ramp']) ctx[k] = new Shape(); ctx.soil = new Shape(4); for (const k of ['round', 'reeds', 'screens', 'engines', 'tents', 'trees', 'shrubs', 'tufts', 'pebNear', 'pebFar', 'rocks', 'jars']) ctx[k] = new Many();
  ctx.jar = (x, y, z) => ctx.jars.add(xf(x, y - .02, z, 1, r.range(.9, 1.15), 1, r() * 6), vary(r, lin('#b07650'), .12));
  // viewpoints
  const wallPts = along(WALL, .5, false), spot = wallPts.reduce((m, q) => { const d = Math.abs(rampFrame(q.x, q.z)[1] - 1.5) + (Math.hypot(q.x - K.x, q.z - K.z) > 14 ? 99 : 0); return d < m[0] ? [d, q] : m; }, [1e9])[1], [rx, rz] = rampPoint(66, 0), wx = spot.x - spot.nx * 1.0, wz = spot.z - spot.nz * 1.0, bear = (x, z, tx, tz) => (Math.atan2(tx - x, -(tz - z)) / DEG + 360) % 360;
  ctx.st = { ramp: { x: rx, z: rz }, wall: { x: wx, z: wz } };
  // lines of men from the quarry to the ramp: [x, z, side they face]
  const line = (pts, face) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'); return c.getSpacedPoints(Math.round(c.getLength() / 1.2)).map(v => [v.x, v.z, face]); }, qp = (a, q) => [Q.x + Q.ax * a + Q.nx * q, Q.z + Q.az * a + Q.nz * q], up = s => [86, 80, 74, 66, 60, 54, 46, 40, 34].map(d => rampPoint(d, s * (rampHalf(d) - .75)));
  ctx.haul = [line([qp(-9, 11), qp(-12, 30), rampPoint(102, 6), ...up(1)], 1), line([qp(17, 10), qp(8, 28), rampPoint(102, -5), ...up(-1)], -1), line([qp(29, 9), qp(24, 26), rampPoint(100, -14), rampPoint(82, -13), rampPoint(64, -11.5), rampPoint(52, -11.5)], -1)];
  const thin = ctx.haul.flat().filter((_, i) => i % 3 === 0); ctx.nearHaul = (x, z) => { let b = 1e9; for (const q of thin) b = Math.min(b, (q[0] - x) ** 2 + (q[1] - z) ** 2); return Math.sqrt(b); };
  ctx.engineAt = [[...rampPoint(90, 13), 0], [...rampPoint(95, -9.5), 0]].map(([x, z]) => [x, z, Math.atan2(-AX.x, -AX.z)]);
  partGround(ctx); await breathe(); partWalls(ctx); await breathe(); partGate(ctx); await breathe(); partPalace(ctx); await breathe(); partHouses(ctx); await breathe(); partRamp(ctx); await breathe(); partCamp(ctx); await breathe();
  for (const [x, z, y] of ctx.engineAt) ctx.engines.add(xf(x, land.surface(x, z), z, 1, 1, 1, y), [1, 1, 1]);
  { const y = Math.atan2(-AX.x, -AX.z), B = DIMENSIONS.rampBuiltTo; for (const l of [-1.75, 0, 1.75]) { const [x, z] = rampPoint(B + 1.4, l); ctx.screens.add(xf(x, rampAt(x, z) - .1, z, 1, 1, 1, y + r.range(-.04, .04)), vary(r, [1, 1, 1], .08)); } for (const s of [-1, 1]) for (const d of [32.2, 34.2]) { const [x, z] = rampPoint(d, s * 3); ctx.screens.add(xf(x, rampAt(x, z) - .1, z, 1, 1, 1, y - s * .55), vary(r, [1, 1, 1], .08)); } }
  partPlants(ctx); await breathe(); partPeople(ctx); await breathe(); partAir(ctx); await breathe();
  for (const [x, y, z] of ctx.roofs) for (let k = 0; k < 2; k++) ctx.jar(x + k * .5, y, z + r.range(-.4, .4));
  const add = (g, m, cast = true, order = 0, name) => { const k = new THREE.Mesh(g, m); k.castShadow = cast; k.receiveShadow = true; k.frustumCulled = false; k.renderOrder = order; k.name = name; group.add(k); };
  add(ctx.soil.geometry(), mats.soil, false, 1, 'ground'); for (const k of ['mud', 'stone', 'plain', 'ramp']) { add(ctx[k].geometry(), mats[k], true, 0, k); await breathe(); } add(ctx.dirt.geometry(), mats.dirt, false, 0, 'dirt');
  const olive = [lin('#3c4229'), lin('#666c47'), lin('#8b8f68')], bush = [lin('#3f4427'), lin('#686a3e'), lin('#93905a')], many = (k, g, m, cast) => { const q = ctx[k].mesh(g, m, cast); q.name = k; group.add(q); };
  await breathe(); many('round', roundShield(), mats.plain); many('reeds', reedShield(1, 2.15, .75), mats.plain); many('screens', reedShield(1.72, 2.5, 1.5), mats.plain); many('engines', siegeEngine(), mats.plain); many('tents', tent(), mats.plain); many('jars', jarShape(), mats.plain);
  await breathe(); many('trees', foliage([[0, 2.9, 0, 1.5], [1.1, 2.6, .4, 1.1], [-1, 2.6, -.5, 1.15], [.2, 2.5, -1.1, 1]], 90, .17, 3, olive, 1.8), mats.leaf); many('shrubs', foliage([[0, .35, 0, .55], [.35, .25, .2, .38]], 18, .14, 8, bush, 0), mats.leaf); many('tufts', tuft(), mats.leaf, false);
  await breathe(); many('pebNear', lump(1, 3, .2), mats.rock); many('pebFar', lump(0, 4, .3), mats.rock); many('rocks', ledge(), mats.rock);
  const stands = [
    { id: 'ramp', name: 'On the siege ramp', x: rx, z: rz, y: rampAt(rx, rz) + 1.65, yaw: bear(rx, rz, K.x, K.z), pitch: 7, fov: 62 },
    { id: 'wall', name: 'On the city wall', x: wx, z: wz, y: spot.y + DIMENSIONS.wallHeight + 1.9, yaw: bear(wx, wz, A.rampFoot.x, A.rampFoot.z), pitch: -13, fov: 66 },
  ];
  group.userData = { height: land.surface, people: ctx.people, houses: ctx.houses }; const update = t => { uTime.value = t; ctx.tick(t); }; update(0);
  return { group, update, clearRadius: 0, stands, hotspots: [] };
}

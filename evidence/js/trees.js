// Shared trees: a trunk that forks into limbs, and leaf sprays on uneven masses. Grown once per kind in three weights; the nearest to where people stand are the finest.
import * as THREE from 'three';
import { breathe } from './earth.js';
const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rng = a => { const f = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.range = (p, q) => p + f() * (q - p); return f; };
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sphere = r => { const y = r.range(-1, 1), a = r() * TAU, h = Math.sqrt(1 - y * y); return [h * Math.cos(a), y, h * Math.sin(a)]; };
const OAK = 0, OLIVE = 1, BROAD = 2, PINE = 3, CYPRESS = 4, FROND = 5, W = 1536, H = 1024;

/** six sprays on one sheet, drawn on a canvas; stems start at the bottom middle of each cell */
let sheet; const leafSheet = () => sheet ??= (async () => {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true }), r = rng(31);
  const leaf = (x, y, a, len, wid, h, s, l, lobes = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); for (const e of [1, -1]) for (let i = 0; i <= 10; i++) { const t = e > 0 ? i / 10 : 1 - i / 10, w = Math.pow(Math.sin(Math.PI * Math.pow(t, .85)), .8) * wid * (1 + (i % 2 ? lobes : -lobes)); g.lineTo(t * len, e * w); } g.closePath(); const q = g.createLinearGradient(0, -wid, 0, wid); q.addColorStop(0, `hsl(${h},${s}%,${l + 7}%)`); q.addColorStop(1, `hsl(${h + 4},${s}%,${l - 6}%)`); g.fillStyle = q; g.fill(); g.restore(); };
  const L = { [OAK]: [34, 58, 8, 14, 66, 90, 20, 34, 25, .1], [OLIVE]: [44, 72, 4.5, 7.5, 74, 96, 12, 22, 34, 0], [BROAD]: [54, 84, 17, 27, 76, 94, 28, 42, 28, .05] };
  for (let kind = 0; kind < 6; kind++) {
    await breathe(); const cx = kind % 3 * 512, cy = kind > 2 ? 512 : 0, x0 = cx + 256, y0 = cy + 502; g.save(); g.beginPath(); g.rect(cx + 3, cy + 3, 506, 506); g.clip(); g.lineCap = 'round';
    const line = (x, y, X, Y, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); };
    const stem = (x, y, a, len, n) => { for (let i = 0; i <= n; i++) { const X = x + Math.cos(a) * len / n, Y = y + Math.sin(a) * len / n; if (i < n) line(x, y, X, Y, 4, '#54432c');
      if (kind < 3) { const q = L[kind]; if (i) for (const s of [-1, 1]) leaf(x, y, a + s * r.range(.45, 1.25), r.range(q[0], q[1]), r.range(q[2], q[3]), r.range(q[4], q[5]), r.range(q[6], q[7]), q[8] + r() * 12, q[9]); }
      else if (kind === PINE) for (let k = 0; k < 11; k++) { const b = a + r.range(-1.25, 1.25), l = r.range(34, 62); line(x, y, x + Math.cos(b) * l, y + Math.sin(b) * l, 2.6, `hsl(${r.range(74, 96)},${r.range(24, 36)}%,${r.range(18, 33)}%)`); }
      else for (let k = 0; k < 6; k++) { const b = a + r.range(-.75, .75), l = r.range(22, 48); line(x, y, x + Math.cos(b) * l, y + Math.sin(b) * l, 8.5, `hsl(${r.range(88, 108)},${r.range(20, 30)}%,${r.range(13, 25)}%)`); }
      x = X; y = Y; a += r.range(-.2, .2); } };
    if (kind === FROND) { for (let i = 0; i < 46; i++) { const t = i / 46, y = y0 - t * 486, l = 235 * Math.pow(Math.sin(Math.PI * Math.min(1, .10 + t * .88)), .6); for (const s of [-1, 1]) line(x0, y, x0 + s * l * .93, y - l * .55, 8.5 - t * 3, `hsl(${r.range(70, 86)},${r.range(26, 38)}%,${r.range(24, 38)}%)`); } line(x0, y0, x0, cy + 14, 8, '#8a7d4c'); }
    else { stem(x0, y0, -Math.PI / 2, 420, 9); for (let i = 0; i < 8; i++) stem(x0 + r.range(-6, 6), y0 - 30 - i * 46, -Math.PI / 2 + (i % 2 ? 1 : -1) * r.range(.5, 1.3) * (kind === CYPRESS ? .6 : 1), r.range(150, 260), 6); }
    g.restore();
  }
  await breathe(); const d = new Uint8Array(g.getImageData(0, 0, W, H).data.buffer), F = [[62, 74, 38], [92, 99, 74], [74, 90, 44], [54, 64, 34], [40, 50, 28], [96, 104, 58]];
  for (let y = 0; y < H; y++) { if (y % 64 === 0) await breathe(); for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (d[i + 3] < 40) { const f = F[(x / 512 | 0) + (y > 511 ? 3 : 0)]; d[i] = f[0]; d[i + 1] = f[1]; d[i + 2] = f[2]; } } }
  const t = new THREE.DataTexture(d, W, H); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
})();

class Mesh { // one list for limbs and one for leaves
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  v(p, n, u, c) { this.p.push(...p); this.n.push(...n); this.u.push(...u); this.c.push(...c); return this.p.length / 3 - 1; }
  card(b, d, s, len, wid, cell, nor, col) { const uo = cell % 3 / 3, vo = cell > 2 ? .5 : 0, k = this.p.length / 3; for (let q = 0; q < 4; q++) { const a = q === 0 || q === 3 ? -.5 : .5, t = q < 2 ? 0 : 1; this.v(b.map((x, j) => x + s[j] * a * wid + d[j] * t * len), nor, [uo + .003 + (a + .5) * .327, vo + (t ? .004 : .496)], col.map(x => x * (t ? 1.06 : .86))); } this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  limb(P, R, S, col) { const base = this.p.length / 3; P.forEach((p, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], d = norm(b.map((x, j) => x - a[j])), s = norm(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), t = cross(d, s); for (let j = 0; j < S; j++) { const q = j / S * TAU, n = s.map((x, m) => x * Math.cos(q) + t[m] * Math.sin(q)); this.v(p.map((x, m) => x + n[m] * R[k]), n, [0, 0], col.map(x => x * (.8 + .4 * ((j * 7 + k * 3) % 5) / 4))); } }); for (let k = 1; k < P.length; k++) for (let j = 0; j < S; j++) { const a = base + (k - 1) * S + j, b = base + (k - 1) * S + (j + 1) % S; this.i.push(a, a + S, b, b, a + S, b + S); } }
  geometry() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.i); return g; }
}
// height: metres the drawing stands for; the rest shapes the crown
const KINDS = {
  oak: { height: 7.2, crown: 4.2, wide: 3.7, tall: 3.0, fork: 1.6, clear: .8, trunk: .28, cell: OAK, tint: [1, 1, 1] },
  olive: { height: 5.4, crown: 3.4, wide: 2.8, tall: 2.0, fork: 1.0, clear: 1.0, trunk: .30, cell: OLIVE, tint: [1.12, 1.12, 1.12], stems: 2 },
  broad: { height: 8.0, crown: 4.9, wide: 3.5, tall: 3.4, fork: 1.9, clear: 1.2, trunk: .26, cell: BROAD, tint: [1, 1, 1] },
  pine: { height: 9.0, crown: 6.2, wide: 3.4, tall: 2.8, fork: 3.6, clear: 3.0, trunk: .24, cell: PINE, tint: [1.15, 1.15, 1.05], flat: .6 },
};
function grow(kind, level, seed) {
  const r = rng(seed), wood = new Mesh(), leaves = new Mesh(), bark = [.155, .125, .09];
  if (kind === 'palm') { const pts = [0, .25, .5, .75, 1].map(t => [Math.sin(t * 1.5) * .35, t * 7.4 - (t ? 0 : .5), 0]); wood.limb(level > 1 ? [pts[0], pts[4]] : pts, level > 1 ? [.25, .18] : [.30, .22, .20, .19, .22], [10, 7, 4][level], [.20, .155, .10]);
    const n = [46, 26, 13][level], top = pts[4]; for (let i = 0; i < n; i++) { const a = i * 2.39996, e = mix(1.25, -.55, i / n) + r.range(-.12, .12), len = r.range(2.7, 3.5), seg = level ? 2 : 4; let p = top, el = e; for (let k = 0; k < seg; k++) { const d = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)], s = [-Math.sin(a), 0, Math.cos(a)], nor = norm([d[0] * .3 - Math.cos(a) * Math.sin(el) * .4, Math.cos(el) + .3, d[2] * .3 - Math.sin(a) * Math.sin(el) * .4]), sh = mix(1.12, .62, i / n) * r.range(.9, 1.1), base = leaves.p.length / 3; leaves.card(p, d, s, len / seg, .95, FROND, nor, [sh, sh, sh]);   // one frond bent over several cards
      for (let q = 0; q < 4; q++) leaves.u[(base + q) * 2 + 1] = mix(.996, .504, (k + (q < 2 ? 0 : 1)) / seg); p = p.map((x, j) => x + d[j] * len / seg); el -= (1.5 + .3 * r()) / seg; } } return [wood.geometry(), leaves.geometry(), 9]; }
  if (kind === 'cypress') { wood.limb([[0, -.5, 0], [0, 1.6, 0]], [.2, .14], level > 1 ? 3 : 6, bark); const n = [620, 170, 46][level], k = [1, 1.7, 2.9][level]; for (let i = 0; i < n; i++) { const t = Math.pow(r(), .85), a = r() * TAU, R = 1.05 * Math.pow(Math.sin(Math.PI * Math.min(1, .13 + t * .84)), .8) * r.range(.55, 1), y = .5 + t * 9.6, d = norm([Math.cos(a) * .30, 1, Math.sin(a) * .30]), s = norm(cross(d, [Math.cos(a + r.range(-.8, .8)), 0, Math.sin(a + r.range(-.8, .8))])), sh = r.range(.7, 1.25) * mix(.75, 1.1, t), len = .85 * k; leaves.card([Math.cos(a) * R, y - len * .45, Math.sin(a) * R], d, s, len, .6 * k * (1 - t * .45), CYPRESS, norm([Math.cos(a), .35, Math.sin(a)]), [sh, sh, sh]); } return [wood.geometry(), leaves.geometry(), 10.6]; }
  const o = KINDS[kind], lobes = [], big = level ? [1.2, 1.8] : [.8, 1.35], want = [24, 13, 7][level];
  for (let i = 0; i < 500 && lobes.length < want; i++) { const d = sphere(r); if (d[1] < -.6) continue; const k = r.range(.4, .95), R = r.range(...big) * o.wide / 3.7, p = [d[0] * o.wide * k, o.crown + d[1] * o.tall * k, d[2] * o.wide * k]; if (p[1] - R * .7 < o.clear || lobes.some(l => Math.hypot(...l.p.map((x, j) => x - p[j])) < (l.R + R) * .43)) continue; lobes.push({ p, R }); }
  const bend = (a, b) => { const j = [r.range(-.3, .3), 0, r.range(-.3, .3)]; return [0, .33, .66, 1].map(t => a.map((x, m) => mix(x, b[m], m === 1 ? Math.pow(t, .85) : t) + j[m] * Math.sin(t * Math.PI))); }, forks = [], stems = o.stems ?? 1;
  for (let s = 0; s < stems; s++) { const a = s / stems * TAU + r(), q = stems > 1 ? .2 : 0, top = [Math.cos(a) * q * 3 + r.range(-.25, .25), o.fork, Math.sin(a) * q * 3 + r.range(-.25, .25)]; wood.limb(bend([Math.cos(a) * q, -.5, Math.sin(a) * q], top), [1.25, .9, .78, .64].map(k => k * o.trunk / Math.sqrt(stems)), [9, 6, 4][level], bark); forks.push(top); }
  if (level < 2) for (const l of lobes) { const f = forks.reduce((a, b) => Math.hypot(a[0] - l.p[0], a[2] - l.p[2]) < Math.hypot(b[0] - l.p[0], b[2] - l.p[2]) ? a : b), w = o.trunk * r.range(.28, .42); wood.limb(bend([f[0], f[1] - .2, f[2]], l.p), [w, w * .7, w * .45, w * .15], level ? 3 : 5, bark); if (!level) for (let k = 0; k < 3; k++) { const d = sphere(r); wood.limb([f.map((x, j) => mix(x, l.p[j], .78)), l.p.map((x, j) => x + d[j] * l.R * .8)], [w * .32, w * .05], 3, bark); } }
  const per = [36, 9, 5][level], size = [.80, 1.55, 2.3][level] * o.wide / 3.7;
  for (const l of lobes) { const n = Math.round(per * l.R * l.R * (3.7 / o.wide) ** 2); for (let i = 0; i < n; i++) { const d = sphere(r), k = Math.pow(r(), .4) * r.range(.72, 1.08), p = l.p.map((x, j) => x + d[j] * l.R * k * (j === 1 ? o.flat ?? .8 : 1)), out = norm([p[0], p[1] - o.crown + o.tall * .35, p[2]]), dir = norm(d.map((x, j) => x * (j === 1 ? .7 : 1) + (j === 1 ? .1 : out[j] * .4) + r.range(-.65, .65))), side = norm(cross(dir, sphere(r))), len = size * r.range(.75, 1.25), depth = Math.hypot(p[0] / o.wide, (p[1] - o.crown) / o.tall, p[2] / o.wide), sh = mix(.40, 1.08, smooth(.25, 1, depth) * .6 + smooth(-.9, .7, d[1]) * .4) * r.range(.82, 1.18), warm = r.range(-.08, .1);
    leaves.card(p.map((x, j) => x - dir[j] * len * .5), dir, side, len, len * .95, o.cell, norm(d.map((x, j) => x * .8 + out[j] * .6 + (j === 1 ? .25 : 0) + r.range(-.25, .25))), [sh * (1 + warm) * o.tint[0], sh * o.tint[1], sh * (1 - warm) * o.tint[2]]); } }
  return [wood.geometry(), leaves.geometry(), o.height];
}
const uTime = { value: 0 }; let mats; const materials = async () => {
  if (mats) return mats; const map = await leafSheet(), leaf = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, map, alphaTest: .36, side: THREE.DoubleSide });
  leaf.onBeforeCompile = s => { s.uniforms.uTime = uTime;
    s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n{ float ph=instanceMatrix[3].x*.31+instanceMatrix[3].z*.23, up=clamp(position.y*.16,0.,1.)*.03; transformed.x+=up*(sin(uTime*1.1+ph)+.45*sin(uTime*2.7+position.x*3.1+position.y*2.3+ph)); transformed.z+=up*(.7*sin(uTime*.9+ph*1.7)+.45*sin(uTime*3.1+position.z*3.7)); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `vec2 ax=dFdx(vMapUv)*vec2(1536.,1024.),ay=dFdy(vMapUv)*vec2(1536.,1024.); diffuseColor.a*=1.+.13*max(0.,.5*log2(max(dot(ax,ax),dot(ay,ay))));   // far leaves do not thin out\n#include <alphatest_fragment>`).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nreflectedLight.directSpecular*=.12;\n#if NUM_DIR_LIGHTS > 0\n reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vec3(1.,1.,.45)*.10*pow(clamp(.5-.5*dot(normal,directionalLights[0].direction),0.,1.),1.5);\n#endif`); };
  return mats = { leaf, wood: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }) };
};
const grown = {};
/** list of {kind: oak|olive|broad|pine|cypress|palm, x, y, z, h: height in metres, wide: 1, tone: 1}. eyes: [[x, z], …] where people stand. near: metres for the finest and the middle weight */
export async function plant(list, { eyes = [], near = [45, 380], shadow = true } = {}) {
  const M = await materials(), out = new THREE.Group(), by = {}, r = rng(77), o = new THREE.Object3D(), c = new THREE.Color(); out.name = 'trees';
  for (const t of list) { const d = Math.min(1e9, ...eyes.map(e => Math.hypot(e[0] - t.x, e[1] - t.z))), l = d < near[0] ? 0 : d < near[1] ? 1 : 2, v = r() * (l === 2 ? 1 : 2) | 0; (by[`${t.kind}|${l}|${v}`] ??= []).push(t); }
  for (const [key, L] of Object.entries(by)) {
    await breathe(); const [kind, l, v] = key.split('|'), [w, f, h] = grown[key] ??= grow(kind, +l, 11 + v * 17 + kind.length * 5);
    for (const [g, m, tint] of [[w, M.wood, false], [f, M.leaf, true]]) { const q = new THREE.InstancedMesh(g, m, L.length); L.forEach((t, i) => { const s = t.h / h, W = s * (t.wide ?? 1), k = t.tone ?? 1, e = (i * .618) % 1; o.position.set(t.x, t.y, t.z); o.rotation.set(0, i * 2.4, 0); o.scale.set(W, s, W); o.updateMatrix(); q.setMatrixAt(i, o.matrix); q.setColorAt(i, tint ? c.setRGB(k * (.9 + e * .22), k * (.94 + e * .14), k * (.98 - e * .16)) : c.setRGB(1, 1, 1)); }); q.castShadow = shadow; q.receiveShadow = true; q.frustumCulled = false; q.name = 'tree ' + key; if (tint) q.userData.shade = false; out.add(q); }
  }
  out.userData.tick = t => { uTime.value = t; }; return out;
}

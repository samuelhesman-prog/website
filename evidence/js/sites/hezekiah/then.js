// The tunnel about 700 BCE, at the moment the inscription describes: the last rock between the two crews gives way.
// The course and the cuts that lead nowhere are recorded [S]. Crew size, dress, lamps, baskets and the shape of the last hole are imagined [C].
import * as THREE from 'three';
import { figure, FIG } from '../lachish/then.js';
import * as T from './tunnel.js';
import { route, ancientCity } from './surface.js';
const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export async function build({ ground }) {
  const group = new THREE.Group(), below = new THREE.Group(), above = new THREE.Group(); group.add(below, above);
  const rock = T.rockMaterial(), wall = T.passage(rock), line = route(ground, true), M = T.path.meet, L = T.walk.length; below.add(wall, ...T.ends(rock)); above.add(line, ...ancientCity(ground));
  const hole = { x: -0.06, y: 1.22, r: 0.19 }; for (const d of [-1, 1]) below.add(T.plug(rock, M + d * 0.16, d, hole));
  // ---- lamps: open clay saucers with a pinched lip, set in small ledges along the wall
  const lamps = [], flames = [], pottery = [], put = (s, side, y, bright = 1) => { const p = T.place(s, side, y); p.out = T.right(s).multiplyScalar(Math.sign(side)); pottery.push(p); const f = p.clone().add(new THREE.Vector3(0, 0.045, 0)); flames.push({ p: f, size: 0.045 }); lamps.push({ s, p: f.clone().add(new THREE.Vector3(0, 0.05, 0)), color: [1.0 * bright, 0.56 * bright, 0.22 * bright], reach: 5.5 }); };
  const onWall = (s, sd, y, b) => put(s, sd * (T.wallAt(s, sd, y) - 0.055), y, b);
  onWall(M - 1.75, 1, 1.12, 1.2); onWall(M + 1.8, -1, 1.12, 1.2); onWall(M - 4.6, 1, 1.3, 0.8); onWall(M + 5.2, 1, 1.2, 1); for (let s = M - 15; s > 4; s -= 14) onWall(s, (s | 0) % 2 ? 1 : -1, 1.25, 0.8); for (let s = M + 15; s < L - 6; s += 14) onWall(s, (s | 0) % 2 ? 1 : -1, 1.25, 0.8);
  const daylight = { s: L, p: T.place(L - 0.3, 0, 2.6), color: [3.2, 3.0, 2.6], reach: 13, steady: true };
  const inst = (g, list, mat, color) => { const m = new THREE.InstancedMesh(g, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color(); list.forEach((e, i) => { o.position.copy(e.p ?? e); o.rotation.set(...(e.r ?? [0, 0, 0])); o.scale.setScalar(1); if (e.k) o.scale.set(...e.k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setRGB(...(e.c ?? color))); }); m.frustumCulled = false; below.add(m); return m; }, plain = T.propMaterial({ instanced: true });
  const white = g => { g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
  inst(white(new THREE.LatheGeometry([[0, 0], [0.028, 0], [0.05, 0.012], [0.066, 0.03], [0.062, 0.031], [0.045, 0.016], [0, 0.008]].map(([x, y]) => new THREE.Vector2(x, y)), 18)), pottery, plain, [0.50, 0.27, 0.14]);
  inst(white(new THREE.DodecahedronGeometry(0.11, 1)), pottery.map(({ x, y, z, out }) => ({ p: new THREE.Vector3(x, y - 0.034, z).addScaledVector(out, 0.05), k: [1, 0.33, 1], c: [0.60, 0.51, 0.38] })), plain);
  below.add(T.flames(flames));
  // ---- broken stone on the floor, thicker near the working faces, and baskets to carry it out
  let a = 11; const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, chips = [];
  for (let i = 0; i < 900; i++) { const d = 0.35 + r() ** 2.4 * 26, s = M + (i % 2 ? d : -d), sd = r() < 0.5 ? -1 : 1, u = sd * T.half(s, sd) * (0.35 + 0.6 * Math.sqrt(r())), k = 0.012 + r() ** 3 * 0.06, c = 0.75 + r() * 0.4; chips.push({ p: T.place(s, u, k * 0.5 + 0.02), r: [r() * 6, r() * 6, r() * 6], k: [k * 1.3, k * 0.8, k], c: [0.62 * c, 0.54 * c, 0.42 * c] }); }
  inst(white(new THREE.DodecahedronGeometry(1, 0)), chips, plain);
  const basket = white(new THREE.LatheGeometry([[0, 0], [0.13, 0], [0.165, 0.10], [0.18, 0.20], [0.165, 0.205], [0.15, 0.13], [0, 0.15]].map(([x, y]) => new THREE.Vector2(x, y)), 16)), bs = [T.place(M - 2.35, -0.14, 0.03), T.place(M + 2.6, 0.15, 0.03), T.place(M + 5.0, 0.75, 0.03)]; inst(basket, bs, plain, [0.42, 0.29, 0.14]);
  inst(white(new THREE.DodecahedronGeometry(1, 0)), bs.flatMap(b => Array.from({ length: 7 }, () => ({ p: b.clone().add(new THREE.Vector3((r() - 0.5) * 0.2, 0.17 + r() * 0.05, (r() - 0.5) * 0.2)), r: [r() * 6, r() * 6, 0], k: [0.05, 0.04, 0.045], c: [0.6, 0.52, 0.4] }))), plain);
  // ---- the crews
  const people = [[M - 0.98, -0.20, 1, 7, 512 | 32, 2.7, '#8d7a5c'], [M + 1.0, 0.22, -1, 7, 512 | 32, 2.4, '#9a8a70'], [M + 5.2, 1.0, 0, 8, 512, 1, '#6f5a44']], geo = figure(true), fm = T.propMaterial({ head: FIG, body: 'vec3 p=position,n=normal; pose(p,n);', instanced: true, colour: '(color*(aTint<.5?vec3(1.):aTint<1.5?instanceColor:aTint<2.5?vec3(aB.y):aTwo))' });
  const crew = new THREE.InstancedMesh(geo, fm, people.length), o = new THREE.Object3D(), A = [], B = [], C = []; people.forEach(([s, u, dir, pose, flags, speed, robe], i) => { const p = T.place(s, u, 0.03), t = T.path.dir(s); let y = Math.atan2(t.x * dir, t.z * dir); if (!dir) { const x = T.right(s); y = Math.atan2(-x.x - t.x * 0.8, -x.z - t.z * 0.8); } o.position.copy(p); o.rotation.set(0, y, 0); o.scale.setScalar(0.94); o.updateMatrix(); crew.setMatrixAt(i, o.matrix); crew.setColorAt(i, new THREE.Color(robe)); A.push(pose, i * 2.1, speed, 0); B.push(flags, 0.95, 0, 0.62); C.push(...lin('#b9a88a')); });
  for (const [n, v, k] of [['aA', A, 4], ['aB', B, 4], ['aTwo', C, 3]]) geo.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(v), k)); crew.frustumCulled = false; below.add(crew);
  const look = (s, id, name) => { const e = T.stand(s), h = T.place(M, hole.x * 0.4, hole.y), x = h.x - e.x, z = h.z - e.z; return { ...e, id, name, fov: 64, yaw: Math.atan2(x, -z) * 180 / Math.PI, pitch: Math.atan2(h.y - e.y, Math.hypot(x, z)) * 180 / Math.PI }; };
  return {
    group, walk: { ...T.walk, limits: s => s < M ? [1.6, M - 1.9] : [M + 1.9, L - 2.2] },
    stands: [look(M - 2.45, 'north', 'Crew from the spring'), look(M + 2.5, 'south', 'Crew from the pool')],
    update(t, camera, inside) {
      below.visible = inside; above.visible = !inside; line.userData.tick(t); if (!inside) return;
      const s = T.path.near(camera.position.x, camera.position.z); T.light.uTime.value = t; T.light.uAge.value = 0; T.light.uBeam.value = 0; T.light.uHand.value.set(1, 0.60, 0.27, 0.42); T.light.uEye.value.copy(camera.position); camera.getWorldDirection(T.light.uDir.value); T.useLamps([...lamps, daylight], s, t); wall.userData.window(s);
    },
  };
}

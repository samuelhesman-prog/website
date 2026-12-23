// The Lachish room soon after it was built, about 700-690 BCE, while carvers still work on its south wall.
// Rooms, doorways and the order of the reliefs are recorded [S]; people, lamps, paint and ceilings are imagined [C].
import * as THREE from 'three';
import { lampFolk, LAMPLIT, MOVE, SKIN } from '../../people.js';
import * as T from '../hezekiah/tunnel.js';
import * as P from './palace.js';
import { ancientNineveh } from './city.js';
const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export async function build({ ground }) {
  const group = new THREE.Group(), below = new THREE.Group(), above = new THREE.Group(); group.add(below, above);
  below.add(P.shell(), P.daylight(), await P.frieze(), P.colossi()); const city = await ancientNineveh(ground); above.add(...city); group.userData.stats = city.stats;
  const plain = T.propMaterial({ instanced: true }), white = g => { g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
  const inst = (g, list) => { const m = new THREE.InstancedMesh(white(g), plain, list.length), o = new THREE.Object3D(), c = new THREE.Color(); list.forEach((e, i) => { o.position.copy(e.p); o.rotation.set(...(e.r ?? [0, 0, 0])); o.scale.set(...(e.k ?? [1, 1, 1])); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setRGB(...e.c)); }); m.frustumCulled = false; below.add(m); };
  // ---- bronze lampstands
  const lamps = [], flames = [], stands = [], put = (s, u, k = 1, h = 1.55) => { stands.push({ p: P.place(s, u), k: [1, h / 1.5, 1], c: [0.36, 0.20, 0.075] }); const f = P.place(s, u, h + 0.10); flames.push({ p: f, size: 0.075 }); lamps.push({ s, p: f.clone().add(new THREE.Vector3(0, 0.12, 0)), color: [9.5 * k, 5.9 * k, 2.7 * k], reach: 10 }); };
  put(43.45, -5.3, 0.4); put(43.45, 5.3, 0.4); put(38.95, -2.0, 0.8); put(38.95, 2.0, 0.8); put(33.8, -2.6); put(33.8, 2.6); put(29.6, -3.6, 1); put(29.6, 3.6, 1); put(22.6, -3.3, 1.15); put(22.6, 3.3, 1.15); put(17.5, -6); put(17.5, 6);
  lamps.push({ s: 41.2, p: P.place(41.2, 0.6, 4.6), color: [13, 10.6, 7.6], reach: 13, steady: true });   // soft fill, as if from openings high in the wall [C]
  const daylight = { s: 13, p: P.place(12.4, 0, 3.2), color: [26, 25, 23], reach: 19, steady: true };
  inst(new THREE.LatheGeometry([[0, 0], [0.20, 0], [0.20, 0.03], [0.05, 0.09], [0.022, 0.16], [0.020, 0.7], [0.034, 0.74], [0.020, 0.78], [0.020, 1.38], [0.05, 1.42], [0.14, 1.47], [0.15, 1.50], [0.12, 1.49], [0, 1.45]].map(([x, y]) => new THREE.Vector2(x, y)), 22), stands); below.add(T.flames(flames));
  // ---- the carvers' corner: ladders are left out, but there are chips, a trestle and mallets
  let a = 23; const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  inst(new THREE.DodecahedronGeometry(1, 0), Array.from({ length: 420 }, () => { const d = r() ** 2 * 1.5, k = 0.006 + r() ** 3 * 0.035, c = 0.8 + r() * 0.3; return { p: P.place(39.4 + r() * 3.6, -5.72 + d, k * 0.5), r: [r() * 6, r() * 6, r() * 6], k: [k * 1.4, k * 0.7, k], c: [0.68 * c, 0.63 * c, 0.53 * c] }; }));
  const box = new THREE.BoxGeometry(1, 1, 1), ry = P.heading(1, 0), wood = [0.26, 0.145, 0.06]; inst(box, [{ p: P.place(41.2, -4.35, 0.46), r: [0, ry, 0], k: [0.42, 0.05, 1.5], c: wood }, ...[[-0.6, -0.14], [-0.6, 0.14], [0.6, -0.14], [0.6, 0.14]].map(([s, u]) => ({ p: P.place(41.2 + s, -4.35 + u, 0.22), r: [0, ry, 0], k: [0.05, 0.44, 0.05], c: wood })), { p: P.place(41.0, -4.32, 0.515), r: [0, 0.6, 0], k: [0.03, 0.03, 0.30], c: [0.3, 0.29, 0.28] }, { p: P.place(41.5, -4.4, 0.53), r: [0, 1.2, 0], k: [0.09, 0.09, 0.15], c: [0.4, 0.26, 0.13] }]);
  // ---- people: two carvers, the official who oversees them, attendants, and guards at the doorway
  const people = [ // s, u, faces (ds, du), who, pace, clothes, second colour
    [40.1, -5.02, 0, -1, 'carver', 5.5, '#a08a63', '#6d5637'], [42.4, -5.02, 0.15, -1, 'carver', 4.7, '#8d7650', '#57432b'], [41.0, -4.0, -0.25, -1, 'official', 1, '#d9b25e', '#8c2f22'], [42.0, -3.9, -0.5, -1, 'listener', 1, '#c9b78f', '#2f4a78'],
    [34.2, -3.5, -1, 0.1, 'spearman', 1, '#7c2f22', '#a5813f'], [34.2, 3.5, -1, -0.1, 'spearman', 1, '#7c2f22', '#a5813f'], [23.3, -4.3, -1, 0.1, 'spearman', 1, '#24456b', '#8c6a35'], [23.3, 4.3, -1, -0.1, 'spearman', 1, '#24456b', '#8c6a35']];
  below.add(await lampFolk(people.map(([s, u, ds, du, kind, pace, tunic, mantle], i) => { const p = P.place(s, u, 0.005); return { kind, x: p.x, y: p.y, z: p.z, ry: P.heading(ds, du), skin: SKIN[i % 4], hair: '#17110d', tunic, mantle, phase: i * 2.1, pace, move: kind === 'carver' ? MOVE.carve : MOVE.idle }; }), T.propMaterial(LAMPLIT), T.light.uTime));
  return {
    group, walk: P.walk, wideShadows: true,
    stands: [{ ...P.stand(39.3, 0, -1), id: 'room', name: 'The Lachish room', fov: 72 }, { ...P.stand(41.0, 88, -4), id: 'king', name: 'The king', fov: 58 }, { ...P.stand(29.6, 0, 4), id: 'lions', name: 'The lions', fov: 62 }, { ...P.stand(17.6, 0, 7), id: 'bulls', name: 'The bulls', fov: 60 }],
    update(t, camera, inside) {
      below.visible = inside; above.visible = !inside; if (!inside) return;
      const s = P.near(camera.position.x, camera.position.z), l = T.light; l.uTime.value = t; l.uAge.value = 0; l.uBeam.value = 0; l.uHand.value.set(1, 0.78, 0.52, 1.5); l.uEye.value.copy(camera.position); camera.getWorldDirection(l.uDir.value); T.useLamps([...lamps, ...(s < 27 ? [{ ...daylight, s }] : [])], s < 37.5 ? s + 1.5 : s, t);
    },
  };
}
